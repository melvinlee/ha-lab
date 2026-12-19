#!/usr/bin/env bash
# Build the ha-agent image (#137) from the repo root with docker buildx.
#
#   agentic/build.sh            multi-arch (linux/amd64,linux/arm64) build on ha-agent-builder, kept in its cache only
#   agentic/build.sh --load     native-arch build with the default builder, loaded into the local Docker (for docker run)
#   agentic/push.sh [tag]       multi-arch build pushed to Docker Hub (see that script)
#
# IMAGE (default melvinlee/ha-agent) and TAG (default latest) can be overridden.
set -euo pipefail

cd "$(dirname "$0")/.."
# shellcheck source=agentic/builder.sh
. agentic/builder.sh
tag="${TAG:-latest}"

case "${1:-}" in
  --load)
    exec docker buildx build -f agentic/Dockerfile -t "$HA_AGENT_IMAGE:$tag" --load .
    ;;
  "")
    ensure_builder
    exec docker buildx build --builder "$HA_AGENT_BUILDER" --platform "$HA_AGENT_PLATFORMS" \
      -f agentic/Dockerfile -t "$HA_AGENT_IMAGE:$tag" .
    ;;
  --push)
    exec agentic/push.sh "$tag"
    ;;
  *)
    echo "usage: $0 [--load|--push]" >&2
    exit 64
    ;;
esac
