# shellcheck shell=bash
# Shared by agentic/build.sh and agentic/push.sh (#137): the multi-arch buildx builder.
# The default `docker` driver can't build multi-platform images, so use a docker-container builder, created once.

# shellcheck disable=SC2034  # used by the scripts that source this file
HA_AGENT_IMAGE="${IMAGE:-melvinlee/ha-agent}"
HA_AGENT_BUILDER="${BUILDER:-ha-agent-builder}"
# shellcheck disable=SC2034
HA_AGENT_PLATFORMS="linux/amd64,linux/arm64"

ensure_builder() {
  if ! docker buildx inspect "$HA_AGENT_BUILDER" >/dev/null 2>&1; then
    docker buildx create --name "$HA_AGENT_BUILDER" --driver docker-container >/dev/null
  fi
  docker buildx inspect "$HA_AGENT_BUILDER" --bootstrap >/dev/null
}
