#!/usr/bin/env bash
# ha-agent entrypoint (#137). Modes (chosen by the container args, so the manifests need no plain env values):
#
#   ha-agent remote [name]          (default, Deployment) long-running Remote Control server:
#                                   `claude remote-control --name <name> --permission-mode bypassPermissions` in /opt/ha-lab.
#                                   Sessions opened from claude.ai/code or the Claude app use the home-assistant agent
#                                   (project setting "agent").
#   ha-agent "<request>"            (Job / docker run) one request, model provider from the Secret:
#                                   `claude -p "<request>" --agent home-assistant --dangerously-skip-permissions`, then exit.
#   ha-agent claude <args…>         run the Claude Code CLI directly (e.g. `claude mcp list`).
#
# Permissions: both modes skip permission checks (bypassPermissions; the container runs as non-root uid 10001).
# `claude remote-control` has no --dangerously-skip-permissions flag; --permission-mode bypassPermissions is its equivalent.
# Explicit deny rules in /opt/ha-lab/.claude/settings.json (git, gh pr/issue, env/printenv, Edit, Write) still apply under
# bypassPermissions; otherwise the agent's own guardrails are what stop writes.
#
# Remote Control needs a full claude.ai login (`claude auth login`, stored under ~/.claude). A `claude setup-token` /
# CLAUDE_CODE_OAUTH_TOKEN token is inference-only and Remote Control refuses it, so remote mode drops that variable and,
# until a login exists, waits (so `kubectl exec` can log in) instead of exiting and crash-looping.
set -euo pipefail

# Seed $HOME (the PVC in the Deployment, an emptyDir in the Job; the root filesystem is read-only) with the user-scope files, without overwriting.
# The agent is also installed at user scope so `--agent home-assistant` resolves from any working directory.
seed=/opt/ha-agent/home
mkdir -p "$HOME/.claude/agents"
[[ -e "$HOME/.claude/settings.json" ]] || cp "$seed/.claude/settings.json" "$HOME/.claude/settings.json"
[[ -e "$HOME/.claude/agents/home-assistant.md" ]] || cp "$seed/.claude/agents/home-assistant.md" "$HOME/.claude/agents/"
[[ -e "$HOME/.claude.json" ]] || cp "$seed/.claude.json" "$HOME/.claude.json"

# Model provider (both from the Secret): ANTHROPIC_BASE_URL, an Anthropic-compatible endpoint, and ANTHROPIC_AUTH_TOKEN,
# sent as `Authorization: Bearer`. With them, -p runs need no claude.ai login: ANTHROPIC_API_KEY is set empty (Claude Code
# would prefer it) and any CLAUDE_CODE_OAUTH_TOKEN left in an old Secret is dropped.
if [[ -n "${ANTHROPIC_AUTH_TOKEN:-}" ]]; then
  export ANTHROPIC_API_KEY=""
  unset CLAUDE_CODE_OAUTH_TOKEN
fi

# Project settings (.mcp.json, .claude/settings.json, CLAUDE.md) only apply with this as the working directory.
cd /opt/ha-lab

if [[ "${1:-}" == "claude" ]]; then
  shift
  exec claude "$@"
fi

missing=()
for v in HA_URL HA_TOKEN; do
  [[ -n "${!v:-}" ]] || missing+=("$v")
done
if ((${#missing[@]})); then
  echo "ha-agent: missing ${missing[*]} (set HA_URL in the ConfigMap, tokens in the Secret)" >&2
  exit 64
fi
HA_URL="${HA_URL%/}"
export HA_URL

if [[ "${1:-remote}" == "remote" ]]; then
  name="${2:-ha-agent}"
  # Remote Control runs on the claude.ai login, so the provider variables are not used here.
  unset CLAUDE_CODE_OAUTH_TOKEN ANTHROPIC_AUTH_TOKEN ANTHROPIC_BASE_URL ANTHROPIC_API_KEY
  full_login() {
    claude auth status --json 2>/dev/null | jq -e '.loggedIn and .authMethod != "oauth_token" and .authMethod != "none"' >/dev/null
  }
  until full_login; do
    echo "ha-agent: Remote Control needs a claude.ai login. Run:" \
      "kubectl -n ha-agent exec -it deploy/ha-agent -- env -u CLAUDE_CODE_OAUTH_TOKEN claude auth login" >&2
    sleep 60
  done
  exec claude remote-control --name "$name" --permission-mode bypassPermissions
fi

if [[ -z "${ANTHROPIC_AUTH_TOKEN:-}" || -z "${ANTHROPIC_BASE_URL:-}" ]]; then
  echo "ha-agent: set both ANTHROPIC_AUTH_TOKEN and ANTHROPIC_BASE_URL in the Secret; Claude Code has no model provider" >&2
  exit 64
fi

request="$*"
exec claude -p "$request" \
  --agent home-assistant \
  --dangerously-skip-permissions
