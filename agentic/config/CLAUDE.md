# ha-agent container

This is the `melvinlee/ha-agent` container image (ha-lab #137), not the ha-lab repo checkout. Only the agents (`home-assistant`, `ha-daily-report`), the `ha-update-check` skill,
the HA MCP server config and these notes are here.

- `HA_URL` and `HA_TOKEN` are already in the environment (Kubernetes ConfigMap + Secret). There is no `.envrc` and no
  `/Volumes/SSD/...` path: skip the `cd … && source .envrc` step of the REST fallback and call `curl` with `$HA_URL` and
  `$HA_TOKEN` directly. Never print them (`env`, `printenv`, `echo $HA_TOKEN`).
- The MCP server `home-assistant` points at `${HA_URL}/api/mcp`. Use it first; REST (`curl` + `jq`) only if it fails.
- There is no repo to edit, commit or push. Report back in text only.
