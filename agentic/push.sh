#!/usr/bin/env bash
# Build and push the multi-arch ha-agent image (#137) to Docker Hub.
#
#   agentic/push.sh [tag]          push melvinlee/ha-agent:<tag> (default latest), plus :<short git sha> if the tree is clean
#   DRY_RUN=1 agentic/push.sh      print the commands instead of running them
#   agentic/push.sh --help
#
# The docker-container builder keeps no multi-arch image locally, so a push is a rebuild (mostly from cache).
# Needs `docker login` to Docker Hub first. Credentials are never read or printed: only the registry names in
# ~/.docker/config.json are checked.
set -euo pipefail

usage() { sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'; }
case "${1:-}" in
  -h|--help) usage; exit 0 ;;
  -*) usage >&2; exit 64 ;;
esac

cd "$(dirname "$0")/.."
# shellcheck source=agentic/builder.sh
. agentic/builder.sh

tag="${1:-latest}"
tags=(-t "$HA_AGENT_IMAGE:$tag")
if [[ -z "$(git status --porcelain 2>/dev/null)" ]] && sha="$(git rev-parse --short HEAD 2>/dev/null)"; then
  tags+=(-t "$HA_AGENT_IMAGE:$sha")
else
  echo "push: working tree not clean (or not a git checkout): no git-SHA tag" >&2
fi

run() {
  if [[ -n "${DRY_RUN:-}" ]]; then
    printf '+'; printf ' %q' "$@"; printf '\n'
  else
    "$@"
  fi
}

# Logged in to Docker Hub? Look only at registry names (keys), never at the stored auth values.
docker_config="${DOCKER_CONFIG:-$HOME/.docker}/config.json"
if ! jq -e '[(.auths // {} | keys[]), (.credHelpers // {} | keys[])]
            | any(test("(^|//)(index\\.)?docker\\.io"))' "$docker_config" >/dev/null 2>&1; then
  echo "push: not logged in to Docker Hub. Run: docker login" >&2
  [[ -n "${DRY_RUN:-}" ]] || exit 1
fi

if [[ -n "${DRY_RUN:-}" ]]; then
  echo "+ ensure_builder $HA_AGENT_BUILDER (docker-container driver)"
else
  ensure_builder
fi
run docker buildx build --builder "$HA_AGENT_BUILDER" --platform "$HA_AGENT_PLATFORMS" \
  -f agentic/Dockerfile "${tags[@]}" --push .
run docker buildx imagetools inspect "$HA_AGENT_IMAGE:$tag"
