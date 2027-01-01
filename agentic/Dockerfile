# ha-agent: Claude Code + the home-assistant subagent + the HA MCP server (#137): one -p request per run (Job / docker run).
#
# Build from the REPO ROOT (the agent file lives in .claude/agents/; .dockerignore keeps everything else out):
#   docker build -f agentic/Dockerfile -t melvinlee/ha-agent:dev .
#   agentic/build.sh            # multi-arch (linux/amd64 + linux/arm64), no push;  agentic/push.sh [tag] to publish
#
# No tokens are baked in. At run time the container needs (Kubernetes: Secret + ConfigMap, see agentic/k8s/):
#   HA_URL                   e.g. http://192.168.1.40 (no default)
#   HA_TOKEN                 HA long-lived access token (MCP server + REST fallback)
#   ANTHROPIC_BASE_URL       Anthropic-compatible model endpoint (Secret)
#   ANTHROPIC_AUTH_TOKEN     its token, sent as Bearer (Secret)
#   GH_TOKEN                 for `gh` (optional)
FROM ubuntu:24.04

ARG NODE_MAJOR=22
ARG CLAUDE_CODE_VERSION=2.1.332

ENV DEBIAN_FRONTEND=noninteractive \
    LANG=C.UTF-8 \
    TZ=Asia/Singapore

# Base tools, Node.js LTS (NodeSource) and gh (GitHub CLI apt repo). Keys go to /etc/apt/keyrings.
RUN set -eux; \
    apt-get update; \
    apt-get install -y --no-install-recommends ca-certificates curl gnupg jq tini; \
    install -d -m 0755 /etc/apt/keyrings; \
    curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key \
      | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg; \
    echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_${NODE_MAJOR}.x nodistro main" \
      > /etc/apt/sources.list.d/nodesource.list; \
    curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg \
      -o /etc/apt/keyrings/githubcli-archive-keyring.gpg; \
    chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg; \
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" \
      > /etc/apt/sources.list.d/github-cli.list; \
    apt-get update; \
    apt-get install -y --no-install-recommends nodejs gh; \
    apt-get purge -y --auto-remove gnupg; \
    rm -rf /var/lib/apt/lists/*

# Claude Code CLI, pinned (bump CLAUDE_CODE_VERSION to update).
RUN npm install -g "@anthropic-ai/claude-code@${CLAUDE_CODE_VERSION}" \
 && npm cache clean --force \
 && claude --version
# Non-root user. ubuntu:24.04 ships an `ubuntu` user at uid 1000; use a dedicated one at 10001.
RUN useradd --create-home --uid 10001 --user-group --shell /bin/bash agent

# Auto-update off (the version is pinned above); no telemetry or other non-essential traffic.
ENV HOME=/home/agent \
    DISABLE_AUTOUPDATER=1 \
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1

# Project dir (read-only at run time): the agents, the skills (agentic/config/skills/, e.g. ha-update-check), .mcp.json (client config for HA's MCP server, env references only), permissions, container notes.
WORKDIR /opt/ha-lab
COPY .claude/agents/home-assistant.md      .claude/agents/home-assistant.md
COPY agentic/config/agents/                .claude/agents/
COPY agentic/config/skills/                .claude/skills/
COPY agentic/config/project-settings.json  .claude/settings.json
COPY agentic/config/mcp.json               .mcp.json
COPY agentic/config/CLAUDE.md              CLAUDE.md
# User scope seed: ~/.claude/settings.json (MCP server approval, no dangerous-mode prompt)
# and ~/.claude.json (onboarding + trust for /opt/ha-lab). The entrypoint copies them into $HOME when missing, so $HOME
# can be a writable emptyDir/volume under a read-only root filesystem.
COPY agentic/config/user-settings.json     /opt/ha-agent/home/.claude/settings.json
COPY agentic/config/claude.json            /opt/ha-agent/home/.claude.json
COPY .claude/agents/home-assistant.md      /opt/ha-agent/home/.claude/agents/home-assistant.md
COPY agentic/config/agents/                /opt/ha-agent/home/.claude/agents/
COPY agentic/config/skills/                /opt/ha-agent/home/.claude/skills/
COPY --chown=agent:agent agentic/config/user-settings.json /home/agent/.claude/settings.json
COPY --chown=agent:agent agentic/config/claude.json        /home/agent/.claude.json
COPY --chown=agent:agent .claude/agents/home-assistant.md  /home/agent/.claude/agents/home-assistant.md
COPY --chown=agent:agent agentic/config/agents/              /home/agent/.claude/agents/
COPY --chown=agent:agent agentic/config/skills/              /home/agent/.claude/skills/
COPY --chmod=0755        agentic/entrypoint.sh             /usr/local/bin/ha-agent
COPY --chmod=0755        agentic/config/bin/               /usr/local/bin/

USER agent

# tini runs as PID 1: it reaps child processes (bash, curl, jq run by the agent) and forwards SIGTERM from Kubernetes.
# The MCP server is not in the container: it runs in Home Assistant (${HA_URL}/api/mcp); .mcp.json only points Claude Code at it.
ENTRYPOINT ["/usr/bin/tini", "--", "/usr/local/bin/ha-agent"]
# No default command: pass the request as args (Job / docker run), or `claude <args…>` for the CLI.
