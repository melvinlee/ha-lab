#!/usr/bin/env bash
# ha-agent entrypoint (#137). Modes, chosen by the container args (the manifests need no plain env values):
#
#   ha-agent "<request>"            (Job / docker run) one request:
#                                   `claude -p "<request>" --agent home-assistant --dangerously-skip-permissions`, then exit.
#   ha-agent --agent <name> "<req>" (CronJob) the same with another agent from ~/.claude/agents/, e.g. ha-daily-report.
#   ha-agent "/<skill> [args]"      (CronJob) a skill from .claude/skills/ as the request, e.g. "/ha-update-check" (#192);
#                                   the CLI expands it into the skill's SKILL.md, also with --agent.
#   ha-agent claude <args…>         run the Claude Code CLI directly (e.g. `claude mcp list`).
#
# Model provider (both from the Secret): ANTHROPIC_BASE_URL, an Anthropic-compatible endpoint, and ANTHROPIC_AUTH_TOKEN,
# sent as `Authorization: Bearer`. No claude.ai login is used: ANTHROPIC_API_KEY is set empty (Claude Code would prefer it)
# and any CLAUDE_CODE_OAUTH_TOKEN left in an old Secret is dropped.
#
# Permissions: skipped in every mode: user setting permissions.defaultMode "bypassPermissions" (also `claude <args…>`),
# plus --dangerously-skip-permissions on -p runs. The container runs as non-root uid 10001. Explicit deny rules in
# /opt/ha-lab/.claude/settings.json (git, gh pr/issue, env/printenv, Edit, Write) still apply; otherwise the agent's own
# guardrails are what stop writes.
set -euo pipefail

# Seed $HOME (an emptyDir; the root filesystem is read-only) with the user-scope files, without overwriting.
# The agent is also installed at user scope so `--agent home-assistant` resolves from any working directory.
seed=/opt/ha-agent/home
mkdir -p "$HOME/.claude/agents"
[[ -e "$HOME/.claude/settings.json" ]] || cp "$seed/.claude/settings.json" "$HOME/.claude/settings.json"
for f in "$seed"/.claude/agents/*.md; do
  [[ -e "$HOME/.claude/agents/${f##*/}" ]] || cp "$f" "$HOME/.claude/agents/"
done
# Skills (e.g. ha-update-check) at user scope too; /opt/ha-lab/.claude/skills/ has the same copy at project scope.
mkdir -p "$HOME/.claude/skills"
for d in "$seed"/.claude/skills/*/; do
  [[ -d "$d" ]] || continue
  d="${d%/}"
  [[ -e "$HOME/.claude/skills/${d##*/}" ]] || cp -R "$d" "$HOME/.claude/skills/"
done
[[ -e "$HOME/.claude.json" ]] || cp "$seed/.claude.json" "$HOME/.claude.json"

unset CLAUDE_CODE_OAUTH_TOKEN
export ANTHROPIC_API_KEY=""

# Project settings (.mcp.json, .claude/settings.json, CLAUDE.md) only apply with this as the working directory.
cd /opt/ha-lab

if [[ "${1:-}" == "claude" ]]; then
  shift
  exec claude "$@"
fi

agent=home-assistant
if [[ "${1:-}" == "--agent" ]]; then
  agent="${2:-}"
  if [[ ! "$agent" =~ ^[a-z0-9-]+$ || ! -e "$HOME/.claude/agents/$agent.md" ]]; then
    echo "ha-agent: unknown agent '$agent' (see ~/.claude/agents/)" >&2
    exit 64
  fi
  shift 2
fi

if (($# == 0)); then
  echo 'ha-agent: no request. Usage: ha-agent [--agent <name>] "<request>"  |  ha-agent claude <args…>' >&2
  exit 64
fi

missing=()
for v in HA_URL HA_TOKEN ANTHROPIC_BASE_URL ANTHROPIC_AUTH_TOKEN; do
  [[ -n "${!v:-}" ]] || missing+=("$v")
done
if ((${#missing[@]})); then
  echo "ha-agent: missing ${missing[*]} (HA_URL in the ConfigMap; the rest in the Secret)" >&2
  exit 64
fi
HA_URL="${HA_URL%/}"
export HA_URL

request="$*"
exec claude -p "$request" \
  --agent "$agent" \
  --dangerously-skip-permissions
