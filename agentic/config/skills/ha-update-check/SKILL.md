---
name: ha-update-check
description: >-
  Check the live Home Assistant for pending updates (update.* entities that are on), read each release's notes on GitHub, summarise
  them in 2 to 3 lines, give each an "Update now" or "Wait" verdict with the reason, send one push to the iPhone (tap opens Settings > Updates) and
  keep a copy as an HA persistent notification. Use for
  "check HA updates", "which updates should I install?", "/ha-update-check" (ha-lab #192, runs in the ha-agent container from a
  Kubernetes CronJob at 20:00 SGT). Read-only: it never installs an update; it only calls the notify and persistent_notification actions.
---

# HA update check

You run unattended against a **live Home Assistant** (Asia/Singapore). Nobody answers questions: decide within these rules and finish
with the summary. `HA_URL` and `HA_TOKEN` are in the environment; never print them.

If the request contains `dry-run`, do everything except the push and the HA notification (print what you would have sent instead).

## Hard rules

- **Read-only.** The only actions you may call (via `call_action`) are `notify.mobile_app_melvin_iphone_16_pro` (at most once),
  `persistent_notification.create` and `persistent_notification.dismiss` (only with `notification_id: ha_update_check`, at most once each).
  **Never install, skip or clear an update** (`update.install`, `update.skip`, `update.clear_skipped`), never restart anything, never
  turn anything on or off, never change automations, helpers or registries.
- No git, no `gh` (GitHub writes aren't part of this job, and `GH_TOKEN` gets 401 anyway).
- Never print tokens or secrets. Don't run `env`/`printenv`.
- Don't make up release notes. If you couldn't read the notes for an update, say "notes not read" and give the verdict from the
  version alone.

## 1. Pending updates (render_template)

```
{% for s in states.update if s.state == 'on' and s.attributes.skipped_version != s.attributes.latest_version %}{{ s.entity_id }} | {{ s.attributes.title or s.name }} | {{ s.attributes.installed_version }} | {{ s.attributes.latest_version }} | {{ s.attributes.release_url }} | {{ (s.attributes.release_summary or '')[:300] }}
{% endfor %}
```

Skipped versions are left out by the template. If the list is empty: print `HA update check <YYYY-MM-DD HH:MM SGT>: no pending updates`,
send **no push**, call `persistent_notification.dismiss` with `notification_id: ha_update_check` (clears the previous copy), and stop.

## 2. Release notes (GitHub only)

Fetch with `curl` **without** an `Authorization` header (unauthenticated: 60 requests an hour, plenty), e.g.
`curl -s https://api.github.com/repos/<owner>/<repo>/releases/tags/<tag> | jq -r '.tag_name, .prerelease, .published_at'` and
`… | jq -r .body`. Only `api.github.com` and `github.com` are reachable from the pod.

Where the notes are:

| Update | Repo and tag |
|---|---|
| Home Assistant Core | `home-assistant/core`, tag = latest version (e.g. `2027.1.1`) |
| Home Assistant Operating System | `home-assistant/operating-system`, tag = latest version |
| Home Assistant Supervisor | `home-assistant/supervisor`, tag = latest version |
| Zigbee2MQTT app (`update.zigbee2mqtt_update`, e.g. `2.15.0-1`) | `zigbee2mqtt/hassio-zigbee2mqtt`, tag `v<version>`; it links to `Koenkk/zigbee2mqtt`, tag `<version without -N>` (e.g. `2.15.0`): read that one |
| Anything with a `github.com/<owner>/<repo>/releases/tag/<tag>` `release_url` (HACS integrations, apps) | that repo and tag |
| SLZB coordinator Zigbee firmware (`update.*slzb*firmware*`) | not on GitHub: "notes not read" |

Release notes can be long (Zigbee2MQTT's run to 50 KB). Don't dump them: read the headings (`grep '^#'`), any section about
breaking changes, and lines that mention what this house uses. If a tag isn't found (404), try the repo's `/releases?per_page=5` and
match the version; otherwise "notes not read".

What this house uses (breaking changes that touch these matter): MQTT + Zigbee2MQTT on an SMLIGHT SLZB-MR5U coordinator (`ember`
adapter, TCP), Aqara devices (Spotlight T2 bulbs, Motion Sensor P1, E1/H1 wall switches, leak sensors, mini switches), IKEA TRADFRI
buttons, Matter, SmartThings, Roborock, Bambu Lab, SMLIGHT, the HomeKit Bridge, the Companion app (iPhone notifications), REST sensors.

## 3. Summarise and decide

Per update, 2 to 3 lines: the main fixes and features, and **breaking changes that touch this house** (or "no breaking changes for
this house"). Then one verdict:

- **Update now**: a security fix, a fix for a problem seen here, or a patch release with nothing breaking for this house.
- **Wait**, with the reason, when any of these holds (they win over "Update now"):
  - a pre-release: a version containing `beta`, `b<n>`, `rc`, `dev`, `alpha` or `experimental`, or GitHub `prerelease: true`
    (GitHub's flag is not reliable: `experimental` builds are often marked as normal releases);
  - a `.0` release (e.g. `2.15.0`, `2027.1.0`): wait for `.1`;
  - breaking changes that need config work here first;
  - coordinator firmware (the SLZB-MR5U Zigbee firmware): a flash needs a planned window, so always Wait.

## 4. Summary (always, to stdout)

```
HA update check <YYYY-MM-DD HH:MM SGT>: N pending
<Title> <installed> → <latest>: <Update now | Wait> (<reason>)
  <2 to 3 summary lines>
  Notes: <URL of the notes you read, or "notes not read">
…
Checks that failed: …   (omit if none)
```

## 5. Push (only when N > 0)

1. First write the push lines: **exactly one line per pending update**, `<Title> <latest>: <Update now | Wait> (<short reason>)`,
   at most about 80 characters each.
2. N in the title is **the number of lines you just wrote**. Count them; don't reuse a number from elsewhere.
3. `call_action` → `notify.mobile_app_melvin_iphone_16_pro` with `title` "⬆️ HA updates: N", `message` = the lines joined by
   newlines, and `data: {url: "/config/updates", clickAction: "/config/updates"}` so a tap opens **Settings > Updates** in the HA app
   (iOS clears the notification on tap; the page and the HA copy below keep the details). A normal push (no `interruption-level`).
   If MCP fails, the REST fallback is
   `curl -s -X POST "$HA_URL/api/services/notify/mobile_app_melvin_iphone_16_pro" -H "Authorization: Bearer $HA_TOKEN" -H 'Content-Type: application/json' -d '{"title":…,"message":…,"data":{"url":"/config/updates","clickAction":"/config/updates"}}'`.
   Then `call_action` → `persistent_notification.create` with `notification_id: ha_update_check` (replaces the previous day's copy),
   `title` "⬆️ HA updates: N (<YYYY-MM-DD HH:MM SGT>)" and a `message` in Markdown: for each update the push line, its 2 to 3 summary
   lines and the notes URL, then a last line `[Open Settings > Updates](/config/updates)`. It stays in HA's notification panel until
   dismissed.
4. Print `Push: sent (N lines)` or `Push: failed (<error>)`, then `HA notification: created` or `HA notification: failed (<error>)`,
   at the end of the summary.
