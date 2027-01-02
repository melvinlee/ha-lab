# ha-lab work log

What was done to the Home Assistant instance (http://192.168.1.40) from Claude Code, in order.
How-to and reference details live in the [README](../README.md).

## Summary

| Area | State |
|---|---|
| Claude ↔ HA | MCP Server integration, `/api/mcp`, token in `HA_TOKEN` |
| MQTT | Mosquitto broker app + MQTT integration: **loaded** |
| Zigbee | Zigbee2MQTT 2.14.3 app: **running**; SMLIGHT SLZB-06 coordinator (192.168.1.41, Ethernet, `zstack`) |
| Areas | Office, Living Room, Master Bedroom, **Bathroom** (new), Bedroom, Kitchen (empty; now has switches, presence and the dishwasher leak sensor, #167) |
| Zigbee devices | **Office:** E1 switch, Ceiling Light T1, drybox sensor · **Master Bedroom:** Motion sensor P1, Bedroom Switch (Z1 Pro: Main light / LED Cove / Night Curtain), Bedroom Mini Switch (IKEA E1812, was TRADFRI), Bedlamp (IKEA bulb) |
| Other devices | Roborock Qrevo 2 Breeze + dock (Living Room), SHIELD (no area), body composition scale (Bedroom) |
| Scenes | 7: Good morning, Movie, Away (whole house off), Goodnight, Office hour, After office, Back Home (`scenes/`) |
| Matter | Master Bedroom **Curtain LED** (node 10, 80 % / 3500 K on power-on, #129) · Living Room **Cabinet LED** (node 4, was Display LED, Thread; `off` and reachable on 2027-01-02; schedule Mon–Fri 06:45–07:30, #194) |
| Secret scanning | gitleaks + TruffleHog pre-commit hooks; TruffleHog CI on push / PR / weekly full history (`.github/workflows/secret-scan.yml`, #125) |
| Agentic | `melvinlee/ha-agent` image (`agentic/`, #137): home-assistant agent, one `-p` request per Job, model endpoint from the Secret; daily report CronJob 08:00 (agent), update check 20:00 (`ha-update-check` skill, #192, image not pushed yet) |
| REST sensors | NG Shuttle bus arrivals for NG + Yishun MRT; Nasdaq QQQ quote `sensor.qqq_price` (`ha-config/rest.yaml`) |
| HomeKit | 3 bridges: HASS Bridge:21064 (Office/drybox entities), HASS Bridge ID:21065 (Living Room: fan rocker, Sofa/TV Spotlights, Sofalamp, #155; Dining Spotlights, Dining center and bottom rockers, #161) and HASS Bridge 2D:21066 (Bathroom: LED Cove, Main Light, #157); WB/TS bridges gone. See `docs/HomeKit.md` |
| Automations | Weekday morning lights: Living Room Cabinet LED + Master Bedroom Bedroom Spotlight on 06:45, off 07:30, Mon–Fri (#194). Older: E1 single = office light off / double = on; Mini Switch (was TRADFRI) single = toggle LED Cove, double = Bedlamp with 3 s fade; motion = Main light on; no motion 5 min = Main light + LED Cove off (Master Bedroom) |
| Dashboards | **North Gaia** `/dashboard-north-gaia` (Lovelace, `dashboards/home.yaml`) · **NG Premium** `/dashboard-premium` (app in `premium/`) |
| Repo / tracking | github.com/melvinlee/ha-lab. Issue #1 → PR #2 `feature/1-master-bedroom` (open). Issue #3 → `feature/3-premium-dashboard` (stacked on #2, no PR yet) |

---

## 2026-11-15

### 1. MCP connection and tool inventory
- Connected Claude Code to HA's built-in **Model Context Protocol Server** (see README → Setup).
- Tools available: turn on/off, live context, `call_action`, `search_actions`,
  `render_template`, entity search, media player controls, config entries
  (list/reload/search integrations), history, system log, Supervisor logs, system health,
  to-do lists, broadcast, timers, date/time.
- **Limits:** the tools can't install apps, run integration config flows, or create
  automations/dashboards. Only *exposed* entities show in `GetLiveContext`.
  `render_template` can read all entities.
- At the start only 2 entities were exposed: `media_player.shield`, `todo.shopping_list`.

### 2. Log review (no errors, warnings only)
| Finding | Assessment |
|---|---|
| 13× invalid-auth from the Mac (192.168.1.150) on `/api/mcp`, `/mcp_server/sse`, `/api/` (21:30–21:38) | Our own MCP/curl setup attempts before the token was right. If `ip_ban_enabled` is set, check `ip_bans.yaml` when locked out. |
| Custom integration `xiaomi_home` not tested by HA | Standard notice for custom integrations. Harmless. |
| Supervisor: can't connect to PulseAudio | Audio plugin not responding. Only matters for local audio. Fix: `ha audio restart`. |
| HA Core restarted ~21:17 and ~21:21 | Seen in startup output. |

### 3. Zigbee via MQTT
- Checked state: no MQTT, no ZHA, no Mosquitto app (`hassio.addon_start core_mosquitto` →
  "App is not installed"). Note that this HA version calls add-ons **Apps**.
- Documented the setup steps (README → Zigbee via MQTT). The user installed in the UI:
  1. **Mosquitto broker** app → MQTT integration (config entry `mqtt`: loaded)
  2. **SMLIGHT** integration for the SLZB-06 (config entry `smlight`: loaded)
  3. **Zigbee2MQTT** app (`45df7312_zigbee2mqtt`, image 2.14.3-1, installed 22:09)
- Coordinator identified: **SLZB-06**, TI CC2652P → `adapter: zstack`,
  `port: tcp://192.168.1.41:6638`. (SLZB-06U was briefly considered. It's the same radio.)

### 4. Zigbee2MQTT crash loop (diagnosed)
- Supervisor logs: Z2M **exited with code 1** at 22:35, 22:37, 22:41 and the watchdog restarted it each time.
- Checks:
  - SLZB-06 via SMLIGHT entities: Ethernet up, `zigbee_type = coordinator`,
    `connection_mode = eth`, core v3.3.1 / zigbee 20240710, no updates pending
  - TCP `192.168.1.41:6638` reachable from the Mac (`nc -z`): **open**
- Result: stable since the manual restart at **22:43:47**. The bridge entities are online
  (`binary_sensor.zigbee2mqtt_bridge_connection_state = on`).
- Likely cause: an incomplete config while it was being edited. **Not confirmed**, because the Z2M
  app's own log isn't reachable through MCP (only the exit code is).

### 5. Devices paired (by user, via Z2M)
| Device | Model | IEEE | Area |
|---|---|---|---|
| Aqara E1 Switch | Wireless mini switch E1 (WXKG20LM) | `0x54ef441001328ec0` | Office |
| Aqara Ceiling Light T1 | Ceiling light T1 | `0x54ef44100130d787` | Office |
| Aqara Sensor | Temperature & humidity sensor (WSDCGQ11LM), **inside the drybox** (not room climate) | n/a | Office |
| Aqara Motion sensor P1 | Motion sensor P1 (RTCGQ14LM) | `0x54ef4410013ddb88` | Master Bedroom |
| Smart wall switch Z1 Pro (HA name **Bedroom Switch**) | Smart wall switch Z1 Pro, quadruple rocker (ZNQBKG45LM) | `0x54ef4410011fd575` | Master Bedroom |
| TRADFRI | IKEA TRADFRI shortcut button (E1812) | `0xb4e3f9fffe249914` | Master Bedroom |
| Bedlamp | IKEA TRADFRI bulb E26/E27, white spectrum, 806 lm (LED2004G8) | `0x04cd15fffe73e97e` | Master Bedroom |

The T1 has two light entities: `light.aqara_ceiling_light_t1_white` (main) and `..._rgb` (ambient ring).

### 6. Automation: E1 switch → ceiling light
Created through the HA REST config API (`POST /api/config/automation/config/office_e1_switch_light_on`),
because MCP can't create automations.

| Iteration | Behaviour |
|---|---|
| v1 | single press → light on. **Verified**: fired at 22:54:18 when the user pressed it |
| v2 | double press → light on |
| v3 (current) | **double → on, single → off**, one automation with trigger ids + `choose`, mode `queued` |

- Entity: `automation.office_e1_switch_turns_on_ceiling_light`. The entity id kept the v1 name;
  the alias is now "Office: E1 switch controls ceiling light".
- Trigger: MQTT topic `zigbee2mqtt/Aqara E1 Switch` (Z2M friendly name), `value_json.action`.
- v2/v3 were saved and read back from HA. Double and single presses haven't been seen firing yet.

## 2026-11-16

### 7. Lovelace dashboard
- `dashboards/home.yaml`: one **sections** dashboard, built-in cards only (no HACS).
  - Phone: 1 column, hourly weather, tablet header hidden.
  - 10" landscape tablet (≥1024px): up to 4 columns, plus a greeting/clock/weather/sunset header and daily forecast.
  - Views: **Home** (Office, Media, Shopping list) and **System** (Zigbee2MQTT, SLZB-06,
    device health, updates & backups). Restart buttons require confirmation.
- Validated: YAML parses. Both markdown templates rendered correctly against HA.
- **Not applied in HA yet.** Steps are in README → Dashboard.

### 8. Config copies saved in repo
- `automations/office_e1_switch_light_on.yaml`: exported from HA
  (`GET /api/config/automation/config/office_e1_switch_light_on`). Matches v3.
- `zigbee2mqtt/app-config.yaml`: **reference copy**. The app options aren't readable via the HA API
  (`/api/hassio/{apps,addons}/45df7312_zigbee2mqtt/info` → 401).
- `dashboards/home.yaml` was already in the repo.

### 9. Office climate sensor added to dashboard
- New device **Aqara Sensor** (WSDCGQ11LM): `sensor.aqara_sensor_{temperature,humidity,pressure,battery,voltage}`.
- Dashboard: Office heading badges (temp, humidity), 24h line graphs for temp and humidity,
  pressure tile, Office temp badge at the top, temp/RH line in the tablet header, and battery/voltage under
  System → Device health.
- E1 switch only has battery/voltage/temperature entities. Z2M 2.x creates no press entity
  unless **experimental event entities** is turned on (pending decision).

### 10. Roborock in Living Room
- Roborock integration (`roborock`) already loaded. **Qrevo 2 Breeze** (`roborock.vacuum.a294`) and its
  dock are already assigned to the **Living Room** area. Entity prefix: `living_room_qrevo_2_breeze`.
- Dashboard → Home → **Living Room**: vacuum tile with start/pause, stop, dock and locate; battery and status badges;
  alerts shown only when active (vacuum error, dock error, water shortage, dirty water box);
  progress and current room shown while cleaning; routine buttons (living room, after meals, vac then mop,
  room cleaning); mop mode/intensity selectors; map (`image.living_room_qrevo_2_breeze_ng_29`).
- Home badge: Roborock (shown when not docked).
- Dashboard → System → **Roborock maintenance**: brush, filter, sensor and strainer hours left, totals,
  do-not-disturb, child lock, dust empty mode.
- All 62 entity ids in `dashboards/home.yaml` checked against `/api/states`: none missing.
- Note: **sensor cleaning due in ~26 h** (`sensor_time_left`).

### 11. Dashboard live in HA: "North Gaia"
- Before this: HA had only the auto-generated **Overview** (no stored config) and **Map**. home.yaml wasn't in HA.
- Added `scripts/push-dashboard.sh` + `push-dashboard.mjs`: YAML → JSON (ruby) → websocket
  `lovelace/dashboards/create` (if missing) + `lovelace/config/save`, then reads it back.
- Created storage-mode dashboard **North Gaia** at `/dashboard-north-gaia` (icon `mdi:home`, in sidebar,
  not admin-only). Read back: views Home (7 sections), System (5 sections).
- Overview and Map weren't touched. The YAML stays the source of truth, and UI edits get overwritten by the next push.

### 12. Git
- `ha-lab` is now its own repo, pushed to `git@github.com:melvinlee/ha-lab.git` (branch `main`).
  Scanned for secrets first: none found (the token comes from `$HA_TOKEN`, and `.env` is gitignored).

---

## 2026-11-16 (cont.)

### 13. Office Aqara sensor is a drybox sensor
- The Aqara temp/humidity sensor measures a **drybox**, not the office. Its readings were removed from the
  Office section and the "Office" temp badge.
- New **Drybox** section on Home: humidity gauge (green ≤40%, yellow 40–50%, red >50%), alert tile
  "Replace / recharge desiccant" when RH > 50%, 24h temperature graph, 7-day humidity history,
  temp and battery badges. The top badge is now Drybox humidity, and the tablet header shows a drybox RH status line.
- Pushed to HA (North Gaia: Home has 8 sections now).
- At the time: **58% RH**, which is above the 50% alert threshold.
- Then merged into the **Office** section under a "Drybox" subheading (Home has 7 sections again). The device was
  already in the Office area in HA.

### 14. TRADFRI double-click toggles Bedlamp (#5)

- TRADFRI firmware OTA finished: 587290161 → **604241926** ("Enables double-clicks"), via `scripts/ota-on-wake.mjs`.
- Captured with `mqtt-listen.mjs`: **double-click publishes `action: "off"`**, single press still `"on"`.
- New automation `master_bedroom_tradfri_double_click` (MQTT trigger `off` → `light.toggle` `light.bedlamp`), exported.
- **Verified on the device**: 4 double-click traces toggled the Bedlamp, single presses only fired the LED Cove automation (separate traces, no cross-trigger).

### 15. Bus card ETA fix + theme Auto by time (#13)

- Root cause: after the last bus the API returns **tomorrow's timetable**, shown as minutes (~519 min). The API's `ServiceNotice`
  (`NO_MORE_BUSES_TODAY`, `Message`, `NextArrival`) wasn't kept by HA.
- `rest.yaml`: `ServiceNotice` added to `json_attributes` (both stops), `rest.reload`, verified live. Backup `rest.yaml.bak-20261116-notice` on HA.
- Card: notice → "No more buses today · First bus Tmr 06:30"; ETA = minutes ≤ 60, then clock time, `Tmr HH:MM` next day;
  header "Updated HH:MM" (was `last_updated`, only changes with the next-bus time) → **Live / Timetable** from `Monitored`.
- Theme **Auto** now follows the clock (Day 07:00–18:59, Night otherwise, re-checked every minute) instead of the device dark-mode setting.
- Deployed. **Not yet verified** on the tablet/phone, or with live ETAs during service hours.

### 16. Issue skill: always branch from the latest main (#15)

- `issue-workflow` skill and `CLAUDE.md`: before a new issue branch, check the tree is clean, `git fetch`, `git pull --ff-only` on `main`,
  confirm `main` = `origin/main`, then branch. If `main` moves while a branch is open, merge `origin/main` in (no force-push) before the PR.
- Why: PR #12 conflicted twice after #11 and #14 merged.

### 17. Living Room Switch (#17)

- Z1 Pro `0x54ef441001251769` renamed in Z2M to **Living Room Switch** (`homeassistant_rename: true`), area Living Room. 0 old entities left.
- Rockers: Top **Ceiling Fan** (`mdi:ceiling-fan`), Center **LED Cove**, Bottom **TV Light**. All `control_relay`.
- **Verified**: each rocker switched off/on (TV Light on/off) from HA and restored (logbook 13:50).
- North Gaia: 3 tiles in Living Room. NG Premium: Living Room controls + power/energy sensors added (deployed).

### 18. Kitchen: switches, presence sensor, automations (#19)

- Z2M renames: **Kitchen Switch 1** (Z1 Pro), **Kitchen Switch 2** (D1), **Kitchen Presence Sensor**; area Kitchen; 0 old IDs left.
- Rockers: Switch 1 Cabinet LED / Walkway / bottom **decoupled**; Switch 2 **Left = Washing Machine, Right = Main Light** (user corrected an initial Left/Right swap).
- Automations: `kitchen_main_light_sync` (`single_bottom` → toggle Main Light), `kitchen_main_light_indicator` (two-way status mirror so the
  decoupled rocker's LED follows the Main Light), `kitchen_presence_lights` (on at all hours; off: Walkway + Main Light now, Cabinet LED +10 s).
- ⚠️ Before the Left/Right correction, testing switched the Washing Machine socket on/off 6 times (14:26–14:28); it ended off as before, 0 W.
- **Verified on the devices**: presence on/off, 10 s Cabinet LED delay, bottom press toggles Main Light, the rocker LED lights with the Main Light (user).
  **Not yet verified**: Switch 2 Right pressed by hand → Switch 1 LED follows.
- Dashboards: North Gaia Kitchen section; NG Premium Kitchen room (presence, 4 controls) + both switches in power/energy. Deployed.

### 19. NG Premium: room order, bus row, 10-min bus polling (#21, part 1)

- Room cards in the user's order: Living Room → Office → Bathroom → Kitchen → Master Bedroom (Dining requested, but no Dining area/devices yet).
- Bus cards moved below the KPI row (2 side by side, stacked < 600 px) and made compact (one line per service, compact "No more buses today").
- ETA tiles: all same-day buses in minutes (bus 3 no longer switches to clock time); "Tmr HH:MM" only for tomorrow.
- `rest.yaml`: `scan_interval` 60 → **600 s** for both stops, `rest.reload`, backup `rest.yaml.bak-20261117-interval`. The card still recounts every 15 s.
- Deployed. **Not yet verified** on the tablet/phone. The visual refresh itself (#21) is still to do.

### 20. Living Room: TV and Sofa Spotlights (#23)

- Renamed 4x Aqara Spotlight T2 in Z2M (`homeassistant_rename`): TV Spotlight 1/2, Sofa Spotlight 1/2; devices in **Living Room**. No `0x...` entity IDs left.
- `switch.*_spotlight_*_power_outage_memory` = **on** for all four (read back on).
- Z2M groups **TV Spotlights** (id 1) and **Sofa Spotlights** (id 2) -> `light.tv_spotlights`, `light.sofa_spotlights` (group devices in Living Room).
- Both groups set once to 3500 K / 50%: read back on, brightness 128, 3508 K on groups and all four bulbs. No default scene/automation (decision).
- Lovelace Living Room: two light tiles (brightness + colour temp), pushed. NG Premium: two light controls (new `spot` icon = Lucide LampWallDown), built and deployed.
- **Verified:** HA states/attributes, Z2M group membership, deployed bundle contains the new entities. **Not yet verified:** physically in sync / correct white, dashboards on the tablet, behaviour after a real power cut.

### 21. Dining Room: Dining Switch and Dining Spotlights (#25)

- New area **Dining Room** (`dining_room`). Renamed in Z2M (`homeassistant_rename`): Dining Switch (Z1 Pro), Dining Spotlight 1/2/3 (Spotlight T2); all in Dining Room. No `0x...` entity IDs left.
- Rocker names (IDs unchanged): top **Walkway**, center **Spotlight**, bottom **Dining Table**. All three stay `control_relay` (decision A: the center relay powers the bulbs, so `light.dining_spotlights` is unavailable while it is off; memory restores the last state when powered).
- `switch.dining_spotlight_*_power_outage_memory` = **on** (read back on).
- Z2M group **Dining Spotlights** (id 3) -> `light.dining_spotlights`, group device in Dining Room. Set once to 3500 K / 50%: read back on, brightness 128, 3508 K on the group and all three bulbs.
- Lovelace: new Dining Room section after Living Room (3 rocker tiles + group tile with brightness/colour temp), pushed. NG Premium: Dining Room card after Living Room (new `dining` room icon = Lucide UtensilsCrossed), Dining Switch power/energy in the KPIs; built and deployed.
- **Verified:** HA states/attributes, Z2M group responses ok, operation modes, deployed bundle contains the new entities. **Not yet verified:** bulbs physically at 3500 K / 50%, which loads Walkway/Dining Table actually switch, dashboards on the tablet, behaviour after the center rocker is switched off and on.

### 22. Fix: TV Spotlight 2 and Sofa Spotlight 2 were swapped (#29)

- In #23 two bulbs were mislabelled: `0x54ef4410012aee86` (was "Sofa Spotlight 2") is physically a TV spotlight, `0x54ef4410012ae78b` (was "TV Spotlight 2") is a sofa spotlight.
- Swapped names in Z2M (`homeassistant_rename`) via a temporary name: aee86 -> Swap Temp, ae78b -> Sofa Spotlight 2, aee86 -> TV Spotlight 2 (all responses ok).
- Swapped group membership (all responses ok): **TV Spotlights** (id 1) = 163f74 + aee86, **Sofa Spotlights** (id 2) = aee3f + ae78b (confirmed in `zigbee2mqtt/bridge/groups`).
- `light.tv_spotlight_2` -> aee86, `light.sofa_spotlight_2` -> ae78b; companions (`_power_outage_memory`, `_device_temperature`, `update.`) followed; no `swap_temp_*` or suffixed `_2_2` entities. Memory switches still **on**.
- Both groups re-applied 3500 K / 50%: all four bulbs read back on, 3508 K, 50% (aee86 was off before).
- Dashboards use the group entities only: no change, no redeploy.
- Pre-existing, not changed: disabled-by-default `sensor.0x…_linkquality` / `_power_outage_count` registry entries for all Spotlight T2s keep their `0x…` IDs.
- **Verified:** Z2M responses, group membership, HA device identifiers and states. **Not yet verified:** in the room, each group switches the correct pair.

### 23. Front door sensor opens → Back Home scene (#32)

- Renamed `0x00158d008bbf6e42` (Aqara door and window sensor, battery) in Z2M to **Front Door Sensor** (`homeassistant_rename`, sent once; applied immediately): `binary_sensor.front_door_sensor_contact`, `sensor.front_door_sensor_battery` / `_voltage` / `_device_temperature`, `button.front_door_sensor_identify`. Device assigned to **Living Room**. Disabled-by-default `sensor.0x00158d008bbf6e42_linkquality` / `_power_outage_count` / `_trigger_count` keep their `0x…` IDs (same as the Spotlight T2s).
- Scene **Back Home** (`scene.back_home`): Ceiling Fan on, Dining center rocker on, TV + Dining Spotlights 128 / 3500 K (`color_mode: color_temp`).
- Automation `living_room_front_door_back_home` (entity `automation.living_room_front_door_opens_back_home`, mode single): door off→on, only if TV Spotlights are off; actions rocker on → 3 s → wait for the dining group (max 10 s) → scene. Rocker first because the scene would otherwise send the bulb commands while the bulbs are still unpowered. `check_config` valid.
- Scene test (once, same order as the automation): before = fan on, center off, TV on 153 / 3508 K, dining group "on" 120 / 3508 K. After: center on, TV and all three dining bulbs on 128 / 3508 K. Restored: TV 153, dining 120, center off; read back identical to before.
- **Stale dining state:** with the center rocker off, `light.dining_spotlights` and all three bulbs still read `on`. Z2M availability isn't marking unpowered bulbs offline, so HA never shows them unavailable. The wait_template in the automation therefore rarely waits; the 3 s delay does the work.
- Lovelace Living Room: Front Door badge + tile, Back Home scene tile (tap = `scene.turn_on`), automation tile; pushed. NG Premium: Front Door in `DOORS`, sensor + automation in the timeline (no scene button, user decision); built and deployed.
- **Verified:** rename + entity IDs, area, scene applies (rocker first) and state restored, automation config read back, dashboards pushed/deployed. **Not yet verified:** sensor contact (unknown until the door is opened once), the automation on a real door open, bulbs physically at 3500 K / 50%.

- **Fix after the first real door test (2026-11-17 21:35):** the automation ran to the end, but the TV Spotlights stayed dark. The **TV Light rocker** (`switch.living_room_switch_bottom`) had been switched off 2 s earlier, and it powers the TV Spotlights, so the group command reached unpowered bulbs (HA still showed them `on`).
  - The automation now switches on **both** relay rockers (TV Light + Dining center), waits 3 s, then runs the scene.
  - The condition is now "TV Light rocker off **or** TV Spotlights off", because the group state goes stale while the rocker is off.
  - The scene also includes the TV Light rocker.
  - **Verified** by the user with a real door open: all lights on.
- **Staged lights (user request):** the automation now brings the lights on one after another instead of all at once through the scene:
  - Dining center rocker → 3 s → **Dining Spotlights** → 3 s → **TV Light rocker** → 3 s (bulb boot) → **TV Spotlights** → 2 s → **Ceiling Fan** (lights at 3500K/50%). The TV Light rocker is delayed 3 s (user request).
  - **Verified** by the user with a real door open: all lights on, in order.
  - `scene.back_home` keeps the same end state for manual use.

### 24. README badges (#36)

- Badge row under the README title, all shields.io (no new services):
  - **Stack:** Home Assistant 2026.11, Zigbee2MQTT/SLZB-06, Claude Code (MCP), React 19, Vite 8, TypeScript 7, pre-commit/gitleaks.
  - **Repo status:** last commit, open issues, open PRs.
- **Verified:** all 10 badge URLs return an SVG with the right label; the 7 stack badges include their logo.
- No CI or license badge: the repo has no GitHub Actions and no LICENSE (open questions in #36).

### 25. Goodnight scene reworked (#38)

- `scene.goodnight` was updated via the config API (same id). The scene was **not applied**: the user will try it.
- It no longer touches the Master Bedroom (main light, cove, curtain, bedlamp removed). It now turns off:
  - Living Room: Ceiling Fan, LED Cove, TV Light rocker, TV/Sofa Spotlights.
  - Dining Room: Spotlight rocker, Dining Spotlights, Dining Table (Walkway kept).
  - Kitchen: Main Light, Walkway, Cabinet LED.
  - Office: Ceiling light, Ambient ring.
- User decisions:
  - Spotlight bulbs **and** their power rockers off.
  - Fan off.
  - Bathroom left out.
  - SLZB-06 LED switches untouched.
- NG Premium hint: "All off, curtain closed" → "Living, Dining, Kitchen, Office off".
- **Verified:** the config read-back has 13 entities, all `off`. **Not yet verified:** running it in the house.

### 26. Z2M availability for the spotlights (#35)

- User decisions: **5 min** timeout, **only the 7 Spotlight T2s**, Z2M restart OK now.
- Backup: `/config/zigbee2mqtt/configuration.yaml.bak-20261117-availability`.
- Repo record: `zigbee2mqtt/devices-availability.yaml` (the 7 device entries, which match the live config).
- `zigbee2mqtt/bridge/request/device/options` with `{"availability":{"timeout":5}}` for TV Spotlight 1/2, Sofa Spotlight 1/2 and Dining Spotlight 1–3:
  - all 7 returned `ok`, `restart_required: false`, and the config file now holds `availability: timeout: 5` under each bulb;
  - but no `…/availability` topic was published until a **Z2M restart** (`hassio.addon_restart` `45df7312_zigbee2mqtt`, about 30 s without Zigbee, approved by the user). Global availability stays off.
- **Verified (23:10):**
  - `zigbee2mqtt/<bulb>/availability` is published (retained).
  - With the TV Light and Dining center rockers **off**, all TV/Dining bulbs and `light.tv_spotlights` / `light.dining_spotlights` read **`unavailable`**; they used to read a stale `on`.
  - Bridge `online`. Other devices are fine (Office light, Kitchen, front door sensor report normally).
- **Unexpected:** the **Sofa Spotlights** (both bulbs + group) also read `unavailable`. Their power isn't on a known HA rocker, so check whether they are switched off at the wall.
- **Not yet verified:**
  - turning a rocker on brings its bulbs back to available;
  - Back Home and Goodnight still behave with unavailable bulbs.


### 27. Kitchen: lights off only after 5 min empty (#44)

- `kitchen_presence_lights`: the `clear` trigger (presence on → off) now has `for: 5 min`.
  - Once the kitchen has been empty for 5 min, Main Light + Walkway go off straight away and the Cabinet LED 10 s later.
  - Presence returning within the 5 min resets the timer. The `present` trigger is unchanged.
- Updated via the config API (same id). The export matches HA.
- **Not yet verified:** leaving the kitchen for 5 min (lights stay on, then turn off in order).

### 28. Laundry Room on NG Premium (#47)

- New **Laundry Room** card in `premium/src/config.ts` (`appliances`) with a read-only `ApplianceRow` in `Rooms.tsx`.
  - Washer and dryer (SmartThings): badge Running / Paused / Idle, job state, power (W).
  - Progress meter and "Done HH:MM" (`_completion_time`) only while running or paused.
- Entity IDs checked via `render_template` (all 10 exist; both machines `stop`, 0 W). Built and deployed; HA serves `index-BtRdkwlJ.js` containing the card.
- **Energy today**: two daily Utility Meter helpers created via the config-flow API (no YAML, no restart) on
  `sensor.laundry_room_{washer,dryer}_energy` (kWh, `total_increasing`; 83.8 / 145.6 kWh lifetime). Entity IDs renamed to
  `sensor.laundry_room_{washer,dryer}_energy_today`. Reference: `helpers/utility_meter_laundry.yaml`.
  - The card shows an "Energy today" row: washer + dryer total, per machine underneath.
  - Both read `unknown` (status `collecting`) until the source next updates; the card shows that as 0 kWh. Reset at local midnight.
- **Finished notifications**: `automations/laundry_room_{washer,dryer}_finished.yaml`. When `_machine_state` goes `run` → `stop`, `notify.send_message` goes to `notify.melvin_iphone_16_pro` + `notify.melvins_ipad_air` (HA app), then `switch.turn_on` the Kitchen **Washing Machine** rocker (`switch.kitchen_switch_2_left`), and off again after 10 min. Not fired yet; `run` is assumed from SmartThings, not yet seen live.
- **Not yet verified:** visual check on the tablet; a real wash/dry cycle (running state, progress, finish time).

### 29. README follow-up (#49)

- Laundry Room automations section moved to the end of Automations (room order), with notes: shared Washing Machine rocker overlap accepted, test notification sent, real cycle not yet verified.
- NG Premium Panels row lists the Laundry Room card.
- Back Home row, notes, file map and `scene.back_home` text now match the live staged automation (OR condition; the automation no longer calls the scene).
- Docs only; nothing changed in HA.

### 30. README Areas & devices matches live HA (#53)

- Checked against live HA: Aqara Sensor IEEE added, SHIELD moved to Living Room (`cast`), HomeKit bridge row added, Z1 Pro model noted as Z2M "quadruple rocker" (3 relay rockers wired).
- Also carries the step 29 fix for #49 (Back Home file map and scene text), which missed the PR #50 merge.
- Docs only; nothing changed in HA.

### 31. NG Premium Energy card: no Solar, This month (#55)

- Removed Solar (legend, chart line, "Solar today" box, `SOLAR_SENSORS`). Boxes are now Today · Cost today · **This month** (kWh + cost at S$0.30).
- `useDailyEnergy` also returns `month`: daily statistics `change` summed since the 1st (local).
- Laundry Room washer and dryer energy (`sensor.laundry_room_{washer,dryer}_energy`) added to `ENERGY_SENSORS`; both have recorder statistics (no change yet this month). Kitchen Switch 2 only added 0.09 kWh this month, so there is no sign the washer is metered twice.
- Footnote names the metered switches and the washer/dryer (was "Bedroom Switch only").
- Verified: build passes; HA serves `index-49x8XCos.js` with "This month" and no "Solar today"; November so far from recorder month stats = 1.80 kWh.
- Not yet verified: card on the tablet/phone.

### 32. Living Room Mini Switch: double press turns off Living, Dining, Kitchen lights (#58)

- Renamed `0x54ef4410013efd93` (Aqara Wireless mini switch E1) in Z2M to **Living Room Mini Switch** (`homeassistant_rename`), area Living Room. Entities: `sensor.living_room_mini_switch_battery` / `_voltage` / `_device_temperature`.
- Automation `living_room_mini_switch_double_all_off` (MQTT `action: double`): spotlight groups off, then LED Cove, TV Light, Dining center/bottom/top, Kitchen Cabinet LED, Walkway, Main Light (Switch 2 right; mirror keeps Switch 1 bottom LED in step). Per the user, also the **Ceiling Fan** and the Kitchen **Washing Machine** rocker; Roborock untouched.
- Defaults used (open questions on #58 unanswered): name as above; fan not off; Dining Walkway off; kitchen presence re-on accepted; single/long unused.
- Verified: rename, area, no `0x54ef4410013efd93` entity IDs left; automation created and exported.
- Not yet verified: `double` payload on this device (taken from the Office E1, same model); a real double press. Not triggered manually (would switch off real lights).

- **Verified on the device 2026-11-18 23:13** (user): real double press → trace `finished`, no error; all Living/Dining/Kitchen lights, Ceiling Fan and Washing Machine rocker read `off`. (The Dining Walkway went back on 13 s later, after the run: not by this automation.)
- Per the user, now **staged**: Dining Room → 2 s → Living Room → 2 s → Kitchen (each room: bulb groups first, then rockers). **Verified 2026-11-18 23:17** (user): trace finished after 4.0 s through all 7 steps, no error; all lights off.

### 33. NG Premium: Nasdaq QQQ card (#46)

- **REST sensor** `sensor.qqq_price`: Yahoo Finance chart `meta` for QQQ (no API key), `scan_interval: 300`, `User-Agent` header. Previous close and market time are in the attributes.
- **`rest.yaml` tracking (rule from #41):**
  - The repo copy matched live before the edit.
  - Backup on the share: `rest.yaml.bak-20261118-qqq`.
  - Edited the repo copy, copied it to live (byte-identical), `check_config` valid, `rest.reload` (no restart).
- **NG Premium:**
  - New `Stock` card (`components/Stock.tsx`, `STOCK_SENSORS` in `config.ts`), first in the bus row: price, ▲/▼ change and % vs previous close (badge colour + icon + label), "As of HH:MM".
  - Bus row: 3 columns on wide screens, 2 under 900 px, 1 under 600 px.
  - Built, deployed, and HA serves the bundle containing `qqq_price`.
- **Verified:** the sensor read 654.94 USD (previous close 661.75) on setup and 659.41 USD (previous close 656.95) later the same day, and HA serves the new bundle.
- **Not yet verified:** the card on the tablet and phone. Market-closed and weekend display (it shows the last trade and its time).

### 34. Laundry Light: Kitchen Switch 2 left rocker renamed, in the Laundry Room card and Goodnight (#60)

- The Kitchen Switch 2 **left** rocker lights the **Laundry Room**; it isn't a washing machine power switch (per the user; the washer ran at 0 W on this rocker).
- **Entity:** registry `name` **Laundry Light**, icon `mdi:ceiling-light`. Entity ID stays `switch.kitchen_switch_2_left`; the Z2M device stays "Kitchen Switch 2" (no Z2M rename), so HA shows "Kitchen Switch 2 Laundry Light".
- **Automations (text only, actions unchanged):** descriptions of `laundry_room_washer_finished`, `laundry_room_dryer_finished`, `kitchen_presence_lights`, and description + alias of `living_room_mini_switch_double_all_off`; re-exported.
- **NG Premium:** the toggle moved from Kitchen to the **Laundry Room** card ("Laundry Light", ceiling icon), above the washer/dryer rows; it counts in the room's lights badge. Goodnight hint now lists Laundry. Built, deployed.
- **Goodnight:** `switch.kitchen_switch_2_left: off` added via the scene config API; exported. Not activated.
- README: Kitchen Switch 2 row, Kitchen note, Mini Switch section, Laundry automations, Goodnight list, file map.
- **Verified:** registry update succeeded, state `friendly_name` "Kitchen Switch 2 Laundry Light", icon `mdi:ceiling-light`; automation configs equal apart from text; scene config contains the entity; HA serves the bundle containing "Laundry Light".
- **Not yet verified:** the card on the tablet/phone; Goodnight run with the Laundry Light on; next washer/dryer finish turning it on.

- **Display name:** HA 2026 prefixes the device name, so HA shows "Kitchen Switch 2 Laundry Light". User chose to keep it (option 1): NG Premium shows its own label "Laundry Light", and the North Gaia tile (`dashboards/home.yaml`) is now "Laundry Light" with `mdi:ceiling-light` (pushed).
- **Real washer cycle 2026-11-19 07:34-07:49:** `laundry_room_washer_finished` fired at 07:49:51; the user got the notification; the Laundry Light came on at 07:49:52 and turned itself off ~07:59:52 (10 min).
- **Washer energy not reported:** `sensor.laundry_room_washer_energy` stayed 83.8 kWh (unchanged since 22:18 the day before) and power 0 W during and after the cycle, so Energy today stays 0. Open item: check later whether SmartThings reports it late or not at all.

### 35. NG Premium: washer and dryer animate while running (#62)

- `ApplianceRow` (`premium/src/components/Rooms.tsx`): only while `machine_state = run`, the "Running" badge's `Loader` icon rotates (1.2 s/turn, linear) and the washer/dryer icon tile gets a gentle drum wobble (±8°, 2 s ease-in-out). Paused/idle: static. `Badge` (`ui.tsx`) gained a `spin` prop.
- `styles.css`: keyframes `badge-spin`, `drum-wobble`; classes `.badge.spin`, `.row-icon.drum`; off under `prefers-reduced-motion: reduce`.
- Deployed from a temporary local worktree with #61 merged in (before #61 merged), so the live Laundry Light stayed. Served bundle checked for both.
- **Verified:** typecheck/build; served bundle contains the new classes and "Laundry Light".
- **Not yet verified:** a real wash/dry cycle on the dashboard and on the tablet.

### 36. Living Room: Sofalamp (IKEA TRADFRI bulb) set up (#64)

- Z2M `0x04cd15fffe6bf316` (IKEA TRADFRI E26/E27 white spectrum globe, 806 lm, 2202-4000 K) renamed to **Sofalamp** with `homeassistant_rename: true`: entities `light.sofalamp`, `select.sofalamp_power_on_behavior`, `sensor.sofalamp_color_options`, `button.sofalamp_identify`, `update.sofalamp`; no `0x04cd15…` IDs left.
- Device in the **Living Room** area. `power_on_behavior` set to `previous`.
- Firmware: `update.sofalamp` off, installed = latest (65554).
- NG Premium: Sofalamp light control in the Living Room card (deployed). North Gaia: Sofalamp tile with brightness + colour temperature in the Living Room section (pushed).
- **Verified:** `/get` refresh answered (on, 255, 2702 K); rename, area, power_on_behavior = previous read back from HA; build passes; served bundle contains `light.sofalamp`; North Gaia saved.
- **Not yet verified:** on/off, brightness and colour temperature on the real bulb (user test); power-cut restore with `previous`; dashboards visually.

### 37. Automations grouped by area (#66)

- Set `area_id` on all 18 `automation.*` entities with `config/entity_registry/update` (registry only; automation configs and entity IDs unchanged). Area = name prefix: Master Bedroom 5, Office 2, Bathroom 4, Kitchen 3, Living Room 2 (Mini Switch all-off filed under Living Room, where the switch is), Laundry room 2. Mapping in the README Automations section.
- `ha-automation` skill: new automations get an area right after creation.
- **Verified:** 18/18 updates returned `success: true`; `area_name()` in `render_template` returns the expected area for every automation.
- **Not yet verified:** the Automations page grouped by area in the HA UI (user check).
- Follow-up (not done): optional HA **categories** (Button, Motion, Notification) as a second grouping.

### 38. issue-worker agent works in its own git worktree (#68)

- `.claude/agents/issue-worker.md`: step 2 now does `git fetch`, then `git worktree add -b feature/<n>-<slug> ../ha-lab-worktrees/<n>-<slug> origin/main`, and does all work there (`npm ci` for `premium/`; `.env.local` copied only if needed, never committed). The report includes the worktree path.
- issue-workflow skill: hand-offs skip `start-issue-branch.sh`; before `gh pr merge --delete-branch`, run `git worktree remove <path>`. CLAUDE.md notes the worktree location (outside the repo, so `.gitignore` is unchanged).
- **Not yet verified:** a real hand-off in a worktree, including a `premium/` build and deploy from the worktree, and the remove-then-merge step.

### 39. Master Bedroom: motion automations removed (#70)

- Deleted from HA via `DELETE /api/config/automation/config/<id>`: `master_bedroom_motion_main_light_on` (motion turns on Main light) and `master_bedroom_no_motion_lights_off` (no motion 5 min turns off Main light + LED Cove). Before deleting, the repo exports matched the live configs exactly, so both stay recoverable from git history.
- Removed `automations/` exports, the NG Premium timeline entries (`premium/src/config.ts`, rebuilt and deployed), the two North Gaia tiles (`dashboards/home.yaml`, pushed) and the README sections; Master Bedroom now has 3 automations. The P1 motion sensor stays.
- The Main light no longer follows motion. TRADFRI, double-click and slider automations are unchanged.
- **Verified:** both DELETEs returned `ok`; `/api/states/<entity>` returns 404 for both and neither is in the entity registry; deployed premium assets and the live North Gaia config contain no reference.
- **Not yet verified:** visual check of both dashboards (user).

### 40. Away scene turns off the whole house (#74)

- `scene.away` went from 5 to **21** entities (`POST /api/config/scene/config/away`, exported to `scenes/away.yaml`). It now covers every room: Living Room (incl. Ceiling Fan and Sofalamp), Dining Room (incl. Walkway), Kitchen, Laundry Room and **Bathroom**, plus the existing Master Bedroom and Office entities. Spotlight rockers are cut too, as in Goodnight.
- User decisions: include the Bathroom and the Ceiling Fan; Night Curtain stays unchanged.
- Left out: the decoupled Kitchen Switch 1 bottom (mirrored by `kitchen_main_light_indicator`), Bath mode, the unnamed Spotlight T3 `light.0x54ef4410011b5686`, SHIELD, config switches.
- **Verified:** the POST returned `ok`; the live config read back has 21 entities, all `off`, and matches the export. Activated on 2026-11-20 at ~11:40: all 21 entities read `off` after 8 s, and `kitchen_main_light_indicator` turned the decoupled Switch 1 bottom off. The house was then put back from a `scene.create` snapshot, applied twice so the bulbs behind rockers came back after the rocker. Afterwards all 22 states matched the snapshot.
- **Not yet verified:** the bulbs physically, and the NG Premium Away button (it calls the same `scene.away`; no dashboard change).

### 41. Living Room Mini Switch: hold runs the Away scene (#76)

- Captured the hold payload: `action: "hold"` (3 holds, one message each, no release). Created `living_room_mini_switch_hold_away` (MQTT trigger, `hold` → `scene.turn_on` `scene.away`, mode `single`), area **Living Room**, exported. Relies on the whole-house Away from #74.
- **Verified:** a real hold at 11:42:05 started the automation, and its trace finished. The logbook shows every Away entity switched off by it. The Kitchen Cabinet LED and Walkway came back on at 11:42:31 with no automation context, most likely from someone pressing the rocker by hand. The house was restored from a snapshot. The Office ambient ring came back on during the restore and was turned off by hand, after which all 22 states matched.
- Note: restoring a snapshot with the T1 ceiling light on can turn its ambient ring on too.
- **Double press removed** (user request): deleted `living_room_mini_switch_double_all_off` (#58) via `DELETE /api/config/automation/config/<id>`. The repo export had matched live, so it stays recoverable from git history. Removed the export and README section. The Mini Switch now only has hold → Away.
- **Verified:** DELETE `ok`; `/api/states/automation.living_room_mini_switch_double_press_turns_off_living_dining_kitchen_lights` returns 404. No dashboard referenced it.

### 42. Living Room Switch: slider controls the Sofalamp, 4th rocker runs Movie (#78)

- Captured the slider with `mqtt-listen.mjs` (2026-11-20 13:24): a tap sends one `action: "slider_single"`. A slide streams `slider_up` / `slider_down` messages with a signed `action_slide_speed` delta (e.g. up 3.5, 40.2, 49.7, 0; down -3.5, -67.3, -23.6), the same as the Bedroom Z1 Pro. No double-tap action was seen. The 4th (wireless) rocker sends `single_wireless`; it does not toggle the lamp (user decision: only the strip toggles); it runs Movie instead (see the scope extension below).
- Created `living_room_switch_slider_toggles_sofalamp` (MQTT `zigbee2mqtt/Living Room Switch`; `slider_single` → `light.toggle` `light.sofalamp`; `slider_up`/`slider_down` → `light.turn_on` with `brightness_step_pct` = delta, 0.2 s; mode `queued`, max 30), area **Living Room**, exported. Entity renamed from the generated `automation.living_room_living_room_switch_slider_toggles_sofalamp` to `automation.living_room_switch_slider_toggles_sofalamp` (`config/entity_registry/update`, `new_entity_id`); automation id unchanged.
- Decisions: a tap toggles (Q1 option a, since the Z1 Pro sends a distinct tap); sliding dims (Q2); a tap turns it on at its last level with a plain `light.toggle` (Q3 proposed default, not yet confirmed by the user). Relays untouched.
- **Verified (real switch, 2026-11-20):**
  - Sliding: logbook shows the automation turning the Sofalamp on at 13:29:11 (slide up from off), off at 13:29:15 (slide down to 0) and on at 13:29:17. Later slides dimmed and brightened it, and a slide down turned it off at 13:44:22. Traces `finished` at `action/0/default/0`.
  - Tap: the strip tap at 13:43:01 (`slider_single`) toggled the Sofalamp on, exactly once.
  - Messages from the 4th rocker (`single_wireless`) and zero-delta slide messages stop at the condition (`failed_conditions`), so nothing runs.
  - Ceiling Fan, LED Cove and TV Light relays: no state change during any test (last changed 10:52 / 11:53).
  - POST `ok`; `area_name()` = Living Room; export matches the live config. The Sofalamp was off at the start and is off at the end (13:44:22; the agent also turned it off at 13:41:34 between rounds).
- **Not yet verified / open:**
  - **Tap detection is unreliable.** In the strip re-test (13:43), only the first of the user's taps arrived as `slider_single`. The others arrived as tiny slides (`slider_down`, delta -2.5 to -5, which dim slightly instead of toggling), one `slider_hold` and, at 13:44, several `single_wireless`. A tap turning it **off** has not been seen. Follow-up to decide: also map `slider_hold`, or rely on sliding for on/off.
  - Q3 (tap turns it on at the last level, plain `light.toggle`) is the proposed default, not confirmed by the user.
- **Scope extended (user decisions): Movie on the 4th rocker.**
  - `scene.movie` updated (`POST /api/config/scene/config/movie`, re-exported) and is now **Living Room only, 4 entities**: TV Light rocker `switch.living_room_switch_bottom` on, `light.tv_spotlights` on at brightness 128 (colour temp kept), `light.sofa_spotlights` off, `light.sofalamp` on at brightness 128 (50%). At the user's request (in steps) the Office ceiling light ("don't turn off office light"), the Master Bedroom lights (Main light, LED Cove, Bedlamp), the Office ring and the Night Curtain were removed, and the TV Spotlights were added.
  - New automation `living_room_switch_4th_rocker_movie` (MQTT `single_wireless`, captured above; if the TV Light rocker is off, turn it on and wait 3 s for the bulbs to boot, like Back Home; then `scene.turn_on` `scene.movie`; mode `single`), area **Living Room**, exported. The entity was generated doubled and renamed to `automation.living_room_switch_4th_rocker_runs_movie`.
  - NG Premium Movie hint now reads "Sofalamp + TV spots 50%, sofa spots off". The dashboard button runs the plain scene, so with the TV Light rocker off it may need a second press (noted in the README). Built and deployed; the served bundle contains it.
  - **Verified:** a real 4th-rocker press at 13:49:33 (one `single_wireless` message), trace `73dea8f9…` `finished`. Logbook: Sofalamp on (128), Sofa Spotlights off, Office ceiling light off, all from the automation, and every entity read back at its Movie state. This run used an earlier, 8-entity version (the original 6 entities plus the two sofa lights; the press came before the bedroom and office entities were removed). Someone switched the Office light back on with the E1 switch at 13:49:48. The other entities were restored from a temporary pre-test snapshot (`scene.before_movie_78`, made with `scene.create`; no longer in HA) with `scene.apply`, applied twice and leaving the Office light alone. All 8 states then matched the snapshot (Sofa Spotlights on 138 @ 3508 K, Sofalamp off, Bedroom main/cove/curtain off, Bedlamp off, Office white on 255 @ 6024 K, ring off).
  - **Not yet verified:** an activation of the final 4-entity Movie, including the rocker-off path (rocker on, 3 s, TV Spotlights at 50%); its config was read back and matches the export. The NG Premium hint has not been checked visually.

### 43. Laundry energy-today statistics set to kWh (#72)

- Repairs showed **units changed** for `sensor.laundry_room_washer_energy_today` and `sensor.laundry_room_dryer_energy_today`. These are the daily utility meters from #47. HA started recording statistics before they had a unit, so the metadata was `unit_class: unitless` with no unit.
- Ran `recorder/update_statistics_metadata` (`unit_class: energy`, `unit_of_measurement: kWh`) for both via `scripts/ha-ws.mjs`. The stored data is kept (two days, all `state 0` / `sum 0`).
- CLAUDE.md gotcha: give a new utility meter or template sensor its unit before HA records statistics.
- **Verified:** both updates returned `success`. `recorder/get_statistics_metadata` shows `statistics_unit_of_measurement: kWh` and `unit_class: energy` for both. `recorder/statistics_during_period` (the call the NG Premium Energy card makes in `premium/src/lib/data.ts`) still returns rows for both ids.
- **Verified:** both repairs cleared by themselves: 0 active at 2026-11-20 09:59 SGT, about 24 h after they were raised (none cleared during the first 10 minutes of polling, so HA re-checks roughly daily).
- **Not yet verified:** the Energy card on the dashboard (user).

### 44. Office: room temperature sensor (#80)

- New Aqara WSDCGQ11LM `0x00158d008cd53909` (paired, no name/area) renamed in Z2M to **Office Temperature Sensor** (`homeassistant_rename: true`) and assigned to the **Office**. Entities: `sensor.office_temperature_sensor_temperature` / `_humidity` / `_pressure` / `_battery` / `_voltage`. Before the rename it read 29.92 °C, 77.79 % RH, 1008.7 hPa.
- NG Premium: the Office `climate` now points at the new sensor, so the **Indoor** KPI averages it (the first room sensor). Room cards show a climate badge (`°C · % RH`, or `Temp unknown` until the sensor reports). The drybox sensor stays separate.
- No `climate.*` / aircon entity exists, so there is no actual temperature *control*. That would be a separate issue.
- **Verified:** Z2M rename applied; 5 new entity IDs, 0 `0x00158d008cd53909` IDs left; device area = Office; `npm run build` passes; the sensor reported 29.41 °C / 78.07 % RH after the rename; deployed with `deploy-premium.sh`, and the served bundle (`index-Db55ysml.js`, same as the local build) contains both Office sensor IDs.
- **Not yet verified:** the Office badge and Indoor KPI visually (refresh the dashboard).

### 45. Back Home: Dining Walkway on; front door runs the scene (#82)

- `scene.back_home` now also turns on the **Dining Walkway** (`switch.dining_switch_top`), 6 entities. Otherwise it is the automation's old end state: rockers, Ceiling Fan, TV + Dining Spotlights 50% / 3500 K.
- `living_room_front_door_back_home` no longer runs its own staged steps. If the Dining center or TV Light rocker is off, it turns both on and waits 3 s, then runs `scene.back_home` (same pattern as Movie). The scene is now the one definition of Back Home. Trigger and condition are unchanged.
- User decisions: Walkway in both; the automation calls the scene.
- **Verified:** both configs saved (`ok`) and exported. Test on 2026-11-21 ~21:30: `automation.trigger` (`skip_condition: true`) with both rockers off and the bulbs `unavailable`. The trace finished at `action/1`; rockers, Ceiling Fan and both spotlight groups came on at 50% / 3508 K. The house was put back afterwards (spotlights off, then rockers off).
- **Not yet verified:** Walkway turning on from off (it was already on during the test); a real door opening.

### 46. Laundry Room card: Energy today unit and precision (#84)

- **The unit is correct.** Cumulative `sensor.laundry_room_{washer,dryer}_energy`, the daily utility meters and their recorder statistics are all `kWh` / `energy`. The amounts are realistic for kWh: a washer cycle on 2026-11-20 (11:36–13:35) used 0.7 kWh, and the dryer used 0.5 kWh on 2026-11-21. Lifetime: washer 85.0 kWh with 18,219 L of water, dryer 146.9 kWh.
- **The resolution is coarse.** SmartThings' power consumption report updates every **15 min** in **0.1 kWh steps**. The card showed 2 decimals ("0.10 kWh"), so it now shows **1 decimal** for each machine and the total. HA display precision on the 4 energy sensors was also set to 1 (entity registry `display_precision`).
- **Power is never reported.** `sensor.laundry_room_{washer,dryer}_power` has only held `0` (or `unavailable`) since it was added, including mid-cycle on 2026-11-22 with both machines running. The card showed "Rinse · 0 W"; power is now removed from the card and from `config.ts` (`Appliance.power`), so the row reads "Rinse", or "Off" when idle.
- **Cost:** the Energy today total now has the cost under it, at the same flat tariff the Energy card uses (`TARIFF_SGD_PER_KWH`, SGD 0.30/kWh), e.g. 0.3 kWh → SGD 0.09.
- **Verified:** history and statistics checked; `npm run build` passes; deployed, and the served bundle (`index-DqtN3J51.js`) formats kWh to 1 decimal, shows the cost line and has no laundry `_power` reference; registry update `success` on all 4 sensors.
- **Not yet verified:** a cycle compared against the SmartThings app's energy figure (user), and the card visually.

### 47. NG Premium: 24-hour graph in the Indoor KPI tile (#86)

- The **Indoor** tile now has a 24 h temperature sparkline along its bottom, like Power now and Devices on. Data: 5-minute `mean` statistics of the room temperature sensors (`ROOMS[].climate.temperature`; today only the Office sensor, #80), **averaged** across sensors per bucket (new `useMeanSeries` in `lib/data.ts`). The drybox stays excluded.
- `Sparkline` got a `fit` option: the y-axis spans the data's own range (±0.2) instead of starting at 0. Otherwise a 29.6–29.8 °C day would be a flat line at the top.
- The footer adds the 24 h low–high: "Average of 1 room sensor · 24 h 29.6–29.8°".
- **Verified:** `npm run typecheck` and `npm run build` pass; the Office sensor has 287 five-minute means in the last 24 h (29.64–29.75 °C); deployed, and the served bundle (`index-BmFNIw8B.js`) has the series, the fitted scale and the range text.
- **Not yet verified:** the tile visually on the dashboard.

### 48. NG Premium: humidity line in the Indoor KPI graph (#88)

- The Indoor tile's sparkline now carries **humidity** too: a second series from `useMeanSeries` over `ROOMS[].climate.humidity` (today only `sensor.office_temperature_sensor_humidity`). It is drawn as a **dashed, muted** line (`--text-3`) on its own hidden y-axis fitted to the data (±1), so the blue temperature line stays the accent.
- `Sparkline` got optional `data2` / `color2` / `pad2`; it joins the two series by timestamp in a `ComposedChart`. Single-series callers (Power now, Devices on) still use the old `AreaChart` path unchanged.
- Footer: "Average of 1 room sensor · 24 h 29.6–29.8° · 76–76% RH".
- **Found: the Office sensor has gone silent.** Its last report was 2026-11-21 15:17 (29.75 °C, 76.36 %, battery 100 %), and nothing has arrived since. The 24 h statistics are therefore one repeated value, so both lines are flat. It is still paired in Z2M (interview successful, not disabled). It probably dropped off after it was mounted. Next: press its button once; if it still doesn't report, re-pair it near a router.
- **Verified:** `npm run typecheck` and `npm run build` pass; deployed, and the served bundle (`index-WEfjKyWT.js`) has the humidity series, the dashed line and the `% RH` range.
- **Not yet verified:** the tile visually, and a moving humidity line (needs the sensor reporting again).

### 49. Office ceiling light renamed to Office Light (#90)

- The Aqara Ceiling Light T1 (`0x54ef44100130d787`) is renamed in Z2M to **Office Light**, with `homeassistant_rename: false`. The HA device name followed, so entities now show as "Office Light White" / "Office Light Rgb" etc. Area stays **Office**.
- **Name only (user decision):** the entity IDs stay `light.aqara_ceiling_light_t1_white` / `_rgb` and the other `aqara_ceiling_light_t1_*` entities. They are used by `office_e1_switch_light_on`, `office_scene_schedule`, 5 scenes (Office hour, After office, Good morning, Goodnight, Away), the North Gaia dashboard and NG Premium.
- No automation listened on the old topic `zigbee2mqtt/Aqara Ceiling Light T1`; only the `office_e1_switch_light_on` description named it. The description was updated and re-exported.
- **Verified:** device name `Office Light`, area Office, all 10 entity IDs unchanged, no `0x54ef44100130d787` IDs; a `get` on `zigbee2mqtt/Office Light` answered (white ON, 254, 250 mired, linkquality 65); the automation saved `ok` and is `on`.
- **Not yet verified:** the E1 switch press and a scene on the renamed light (the IDs and command path are unchanged).

### 50. Drybox sensor renamed to Drybox Sensor (#92)

- The Office drybox sensor (Aqara WSDCGQ11LM `0x00158d008bbd8791`, was "Aqara Sensor") is renamed in Z2M to **Drybox Sensor** with `homeassistant_rename: true`. Entity IDs moved: `sensor.aqara_sensor_{humidity,temperature,battery,pressure,voltage}` → `sensor.drybox_sensor_*`. Area stays Office.
- No automation or scene used it. The two dashboards were updated: `dashboards/home.yaml` (12 references, pushed) and `premium/src/config.ts` drybox mapping (built and deployed).
- **Verified:** device name Drybox Sensor, area Office, 5 new IDs, no `aqara_sensor_*` or `0x00158d008bbd8791` IDs left. History (113 rows since 2026-11-22) and statistics metadata moved to `sensor.drybox_sensor_humidity`. Saved North Gaia config: 12 new references, 0 old. NG Premium served bundle `index-BZKTAYQ2.js` uses only the new IDs.
- **Verified after the rename (2026-11-23):** the sensor reported under the new IDs: humidity 60.47 %, temperature 30.26 °C, battery 83 %, pressure 1010.2 hPa, voltage 2975 mV. PR review: no live automation, scene, script or config file references the old IDs or name.
- **Not yet verified:** the drybox meter on both dashboards, visually.

### 51. Office Temperature Sensor rejoined (#88)

- The sensor (`0x00158d008cd53909`) had been silent since 2026-11-21 15:17, probably after it was mounted. A short button press did nothing.
- Re-paired on 2026-11-23: Z2M `permit_join` opened for 240 s at 08:21, the user held the button ~5 s, and the device announced at 08:21:54 and 08:22:25. Pairing was closed early at 08:22:49 (`time: 0`). Nothing else joined.
- It came back under the same friendly name and entity IDs, so nothing else changed.
- **Verified:** new readings at 08:22:36: 31.09 °C, 74.34 % RH. The Indoor KPI, its 24 h graph and the Office badge are live again.
- **Not yet verified:** the battery report (sent less often), and the 24 h lines moving on the dashboard.

### 52. Junior Bedroom temperature sensor added (#96)

- New Aqara WSDCGQ11LM (battery) `0x00158d008ccfb909` renamed in Z2M to **Junior Bedroom Temperature Sensor** with `homeassistant_rename: true`, so the IDs follow: `sensor.junior_bedroom_temperature_sensor_{temperature,humidity,pressure,battery,voltage}`. Before the rename it read 29.56 °C, 66 %, 1008.9 hPa.
- New area **Junior Bedroom** (`junior_bedroom`); the device (HA `680e9e5b0b58114a0195aef4d7710093`) is assigned to it.
- NG Premium: new **Junior Bedroom** room card (after Master Bedroom, `bed` icon, no controls, `climate` = the new temperature + humidity). The card shows the temperature badge and the "No climate control" empty state.
- **Indoor KPI now averages 2 room sensors** (Office + Junior Bedroom), and so does its 24 h temperature/humidity graph. The user accepted this. North Gaia is unchanged.
- **Verified:** device name, area Junior Bedroom, all 5 new entities in the area, no `0x00158d008ccfb909` IDs left. `npm run build` passes; deployed, and the served bundle references `junior_bedroom_temperature_sensor`. The sensor reported under the new IDs at 11:10:05 (03:10 UTC): 29.56 °C, 75.59 % RH, 1008.9 hPa (MQTT listener + HA states).
- **Not yet verified:** battery and voltage (still `unknown`; the sensor sends them less often), and the Junior Bedroom card / 2-sensor Indoor KPI on the tablet, visually.
- Merged as PR #97 (rebase). A 10-min MQTT watch after the rename saw one report (11:10:05, sent twice): 29.56 °C, 75.59 %, ~1009 hPa, linkquality 61–65. It carried no battery or voltage.

### 53. Living Room Matter Smart Light renamed Display LED (#99)

- The Matter LED driver (Chuan Dian Intelligent drive power supply, serial `10021945800140`) in the Living Room was **Smart Light**. Its device `name_by_user` is now **Display LED**.
- Nothing referenced it (`search/related`: no automation, scene or script; no repo or dashboard file), so all 10 entity IDs were renamed too: `*.living_room_smart_light*` became `*.living_room_display_led*` (`light`, `select` power-on behavior, 6 `number`s, `button` identify, `update` firmware). Not on either dashboard.
- **Verified:** device name, 10 new IDs, friendly names "Display LED …", area Living Room, no `smart_light` IDs left. `light.turn_on` on the new ID succeeded while it was already on (no visible change): on, 255, 6535 K.
- **Not yet verified:** nothing on the device side. The rename does not reach the device itself, and the Matter/vendor app may still show the old name.

### 54. Display LED: NG Premium tile + daily 08:30 on / 09:30 off (#101)

- New automation `automation.living_room_display_led_daily_schedule` (id `living_room_display_led_schedule`, area Living Room). Time triggers at 08:30 (`on`) and 09:30 (`off`) every day, with `choose` on the trigger id turning `light.living_room_display_led` on or off. No conditions, mode `single`. Exported.
- NG Premium: **Display LED** light tile in the Living Room card (after Sofalamp, `strip` icon). It counts in the devices-on KPI, and the automation is in the events timeline. Built and deployed: the served bundle `index-Csq0sYrD.js` contains both IDs.
- **Verified:** automation saved (`ok`), enabled, area Living Room. The served bundle contains the new entities. `light.turn_on` on the light works (#99).
- **Not yet verified:** the first real runs (08:30 and 09:30 on 2026-11-24, checked via the trace or logbook); the tile on the tablet.

### 55. Display LED: colour temperature swatches (3500 / 4000 / 6000 K) on NG Premium (#103)

- New optional `kelvinPresets` on a room control (`config.ts`). `ControlRow` draws it as a segmented control under the brightness slider, in the theme switch `.seg` style with `role="radiogroup"`. A tap calls `light.turn_on` with `color_temp_kelvin` (turning the light on if it is off, optimistic state). A button is highlighted when the reported K is within 75 K. The buttons are **colour swatches, not text** (user request): `kelvinColor()` interpolates warm amber → cool blue-white, so 3500 is amber, 4000 warm white and 6000 cool white. The K value stays in `aria-label` and `title`. The swatch group is centred under the slider, and each swatch is centred in a fixed 32 px button (`.k-btn`, not `:has()`, which older tablet webviews ignore). The swatch border is `--border-strong` with a 12% inset ring, so the near-white 6000 K swatch stays visible on the Day theme surface.
- Display LED: `[3500, 4000, 6000]` (the light supports 2702–6535 K).
- **Verified:** build passes and is deployed (served bundle `index-GOkATxLR.js` contains the swatch class `k-swatch`). Each preset was sent live and read back: 3500 → 3508, 4000 → 4000, 6000 → 6024 (all within 1 s and inside the 75 K match). The light was put back to 6535 K at 100 %.
- **Not yet verified:** the buttons on the tablet (tap, highlight, Day/Night).

### 56. Zigbee coordinator moved to SLZB-MR5U; devices re-paired (#105, in progress)

**What happened (2026-11-23)**
- ~20:28: Z2M `configuration.yaml` was switched from the Office **SLZB-06** (`tcp://192.168.1.41:6638`, `zstack`) to the Living Room **SLZB-MR5U** (`tcp://192.168.1.42:6638`, `ember`, EmberZNet 7.4.2, firmware channel `dev`). Z2M then failed to start 5 times: `[BACKUP] Current backup file is not for EmberZNet stack`. This Z2M (2.14.3) can't restore a zstack backup onto ember.
- At the user's request `coordinator_backup.json` was renamed to `coordinator_backup-bak.json` on the share (the zstack backup, kept). Z2M then started at 20:42 with **no valid backup** and **formed a new network** from config: same channel 11, PAN, extended PAN and network key, new coordinator IEEE `0x982ac3fffe77f520`, 0 devices.
- HA dropped the old device/entity entries. Devices that rejoined were rediscovered from their Z2M friendly names, so most IDs came back unchanged. The exception was the Office Light, whose IDs are HA-only (#90): it came back as `light.office_light_*`.
- Both coordinators ran the same network identity until the SLZB-06 was shut down (~20:55). Even after that, the old routers still expected the old coordinator IEEE: constant `ROUTE_ERROR_ADDRESS_CONFLICT for "0"`, and `Delivery failed` for every unicast to the Office Light. Delivery worked once the routers had rejoined the MR5U.
- 21:12:05–21:12:36: 9 more failed Z2M starts with `adapter: ember` but the old `192.168.1.41` address (`EHOSTUNREACH`, the SLZB-06 was off); the config was back on `.42` for the 21:13:11 start. Z2M logs from before 21:12 have rotated away.
- User decision: **stay on the MR5U** and re-pair everything (the alternative was going back to the SLZB-06).

**Done**
- Office Light: entity IDs renamed back to `light.aqara_ceiling_light_t1_*` (all 10 entities), twice: after the first drop, and after a forced remove + re-pair (Z2M name restored with `homeassistant_rename: false`). The Office automations (`office_e1_switch_turns_on_ceiling_light`, `office_switch_lighting_scene_by_time`) and 5 scenes resolve again; the live automation configs match the repo exports.
- **25 of 27 devices on the MR5U**, names and HA entity IDs unchanged. Most routers moved over without a reset once pairing was open. The Dining Spotlights only rejoined after a factory reset done by cycling `switch.dining_switch_center` 5× from HA (1.5 s off / 1.5 s on); a cycle from the wall rocker did not register. The TRADFRI bind failed 13× while it slept; it configured at 21:42:58 after `bridge/request/device/configure` was retried (about every 6 s) while the user pressed it.
- Re-applied: Z2M groups 1–3 (TV / Sofa / Dining Spotlights) were empty, so members were re-added; `power_outage_memory` on for all 7 spotlights. The Bathroom Switch D1 right rocker had come back `control_relay` and was set to `decoupled` again. Kitchen Switch 1 bottom was still `decoupled`; the Living Room, Bedroom and Dining Z1 Pro rockers are `control_relay` (correct).

**Verified**
- Office Light: E1 single press = off, double press = on (21:22, delivered within a second). Reads of the Bathroom D1 and TV Spotlight 1 were answered.
- Front Door Sensor: open/close at 21:26 reported `on`/`off`. Back Home did not run on that opening because the state came from `unknown`; the next opening should trigger it.
- Drybox Sensor: full report after a button press (29.9 °C, 57.9 %, battery 83 %).
- 105 repo entity references checked against live HA; the 15 still missing are in the open items.

**Not yet verified / not done**
- Sofalamp and Aqara Motion sensor P1 not migrated.
- TRADFRI presses (single = LED Cove, double = Bedlamp) not tested.
- Bathroom Motion Sensor P1: configure timed out 3× (sleepy).
- Dining Switch operation modes read back as `unknown`.
- The Dining bulbs may be at factory brightness / colour temperature after the reset.
- Display LED (Matter over Thread) has been `unavailable` since **20:23:14** (logbook), which is before the 20:28 coordinator switch, so probably not caused by it. Not investigated.
- CLAUDE.md, README and `zigbee2mqtt/app-config.yaml` still describe the SLZB-06 / zstack.

### 57. MR5U follow-ups: docs, decoupled rockers, Bathroom motion sensor re-paired (#105)

- **Docs and dashboard (PR #107):** CLAUDE.md, README and `zigbee2mqtt/app-config.yaml` now describe the SLZB-MR5U (`192.168.1.42`, `ember`). The North Gaia System view coordinator card and badge use `*living_room_slzb_mr5u_*` (radio 1) and were pushed. Live: `binary_sensor.zigbee2mqtt_bridge_connection_state_2` was renamed back to `binary_sensor.zigbee2mqtt_bridge_connection_state`, so existing references work. Every System view entity exists. `binary_sensor.living_room_slzb_mr5u_internet` is `off` (Zigbee doesn't need internet).
- **Bathroom Switch D1** (read from the device): left / center `control_relay`, right **`decoupled`**. Presses between 21:38 and 22:24 arrived as `single_right`; `bathroom_right_rocker_toggles_its_light` toggled Bath mode, and `bathroom_right_rocker_pauses_auto_off` paused / resumed the auto-off each time.
- **Kitchen Switch 1** (read from the device): top / center `control_relay`, bottom **`decoupled`**. `single_bottom` → Main Light, and the LED mirror is in step (both off).
- **Kitchen Switch 2**: left reads `control_left_relay`. The right rocker's operation mode can't be read back (`genBasic.read` on endpoint 2 fails; the device is otherwise responsive and reports `state_right`), so `select.kitchen_switch_2_operation_mode_right` stays `unknown`. The right rocker is the Main Light relay and isn't meant to be decoupled.
- **Bathroom Motion Sensor P1:** silent since 21:37:41. It flashed blue on motion, but no messages reached Z2M: it was orphaned after the router re-pairs, and its configure had never completed (3 timeouts at 21:18–21:19). It was re-paired (`device_announce` 22:28:12) and `bridge/request/device/configure` was retried while the user tapped its button: configured at 22:28:49, linkquality 88. IDs unchanged; detection interval 30 s.
- **Verified:** walk-in at 22:29:31 → occupancy `on` → `bathroom_motion_turns_on_lights` → LED Cove + Main Light on (same second). Auto-off automation enabled.
- The old SLZB-06 has been **removed from HA**: its smlight device, config entry and `*office_slzb_06*` entities are gone (the only smlight entry is the SLZB-MR5U).
- **Not yet verified:** Kitchen Switch 2 right rocker physical press (Main Light toggles, the Switch 1 bottom LED follows); the 15-min no-motion auto-off after this re-pair. The Bathroom P1 has reported **`battery: 0`** (voltage 2800 mV) in every payload since the re-pair (before: 53–63 %). It may be a stale reading until its next battery report, or the batteries may really be low. It would trip a low-battery alert.
- Lesson: after a coordinator migration, sleepy end devices can lose their parent when routers re-pair and go silent while still looking alive (the LED flashes). Fix: re-pair, then retry `device/configure` while keeping the device awake.

### 58. Weak mesh after the MR5U move: router records, Kitchen Switch 1 back (#105)

**Router records were wrong (2026-11-23 ~22:55)**
- Z2M had the **Bathroom Switch D1** (`lumi.switch.n3acn3`) as `EndDevice` / `Battery`, which is impossible for a mains switch reporting power. The user pointed out it is a router. A re-interview (`bridge/request/device/interview`) fixed it: **Router, Mains**. The **Office Light** (T1, `lumi.light.acn031`) was the same: re-interviewed, now **Router**. The bad records came from devices rejoining on their own during the coordinator conflict (step 56).
- The 4 **Z1 Pro** switches (`lumi.switch.acn059`: Living Room, Dining, Kitchen 1, Bedroom) report `EndDevice` after a fresh interview. That is correct: the **Z1 Pro is not a router** (confirmed by the user). They never relay, and they need a powered router nearby.
- Routers now: Office Light, Bathroom Switch D1, Kitchen Switch 2, Bedlamp, Spotlight T3, and the 7 spotlights.

**Why end devices keep dropping off**
- The 7 spotlights sit behind the TV Light and Dining centre rockers. When those rockers are off, the bulbs are unpowered (`unavailable` ~5 min later) and stop routing. End devices whose parent was one of them lose their route and go silent while looking normal. Seen so far: the Office E1 Switch (silent since 21:34), the Bathroom Motion Sensor P1 (fixed in step 57) and Kitchen Switch 1 (silent 03:04–06:57).
- Before the move, the SLZB-06 coordinator sat in the Office and was always on, which covered the Office and Bathroom.
- Fix still to do: an **always-on router** near the Office/Bathroom, either the SLZB-06 flashed to **router** firmware (never as a coordinator with the old settings again) or a mains Zigbee smart plug.

**Kitchen Switch 1 (2026-11-24)**
- The presence automation ran at ~05:55 (present) and 06:00:53 (clear), but every command to Kitchen Switch 1 failed (`Delivery failed`); its last message was at 03:04:46. It came back with `device_announce` at 06:57:30 / 06:57:54, after the user reset it.
- The reset had put the bottom rocker back to `control_relay`. Set to `decoupled` again; the device confirmed it at 06:58:22. Top / center stay `control_relay`. Names and IDs unchanged.
- The Main Light had come on at 06:56:35 while Switch 1 was unreachable, so the LED mirror missed it. `switch.kitchen_switch_1_bottom` was turned on to match (06:59:49).
- **Verified:** walk-in at 06:59:16 → `kitchen_presence_lights` → Cabinet LED + Walkway on; no Kitchen Switch 1 delivery failures since 06:57.
- **Verified later (logbook):** presence cleared 06:59:29 → at 07:04:29 Walkway + Main Light off, Cabinet LED off 10 s later (07:04:39), as designed.
- The Office E1 Switch (renamed Office Mini Switch in step 59) came back without a re-pair. See step 59.

### 59. Aqara E1 Switch renamed Office Mini Switch (#111)

- Z2M rename `0x54ef441001328ec0` → **Office Mini Switch** with `homeassistant_rename: true` (response `ok`). IDs followed: `sensor.aqara_e1_switch_{battery,voltage,device_temperature}` → `sensor.office_mini_switch_*`, still in the Office.
- The MQTT topic changes with the name, so the `office_e1_switch_light_on` automation (`automation.office_e1_switch_turns_on_ceiling_light`) now triggers on `zigbee2mqtt/Office Mini Switch` (both triggers). Saved live (`ok`) and exported. The automation ID/entity ID are unchanged.
- North Gaia: 4 entity references and their tile labels updated ("Office Mini Switch", "Office Mini battery" / "voltage" / "temperature"); pushed.
- **Verified:** Z2M config `friendly_name: Office Mini Switch`; the 3 new entities exist in the Office; no `aqara_e1_switch` IDs left; automation enabled with the new topic.
- **Verified (2026-11-24):** the switch came back online without a re-pair (probably via the Office Light, now correctly a router, step 58). Single press 07:26:58 → Office Light off, double 07:27:01 → on, on the new topic `zigbee2mqtt/Office Mini Switch`. `sensor.office_mini_switch_battery` 78 %, linkquality 92.

### 60. Living Room walkway: 3 Spotlight T2 + High precision motion sensor named and grouped (#114)

- The devices were already paired to the MR5U (T2s 2026-11-24 09:20, motion sensor 09:29), unnamed and with no area.
- Z2M group **id 4 Walkway Spotlights** (`light.walkway_spotlights`), members `0x54ef4410011a97df`, `0x54ef441001289291`, `0x54ef44100128921c`.
- Z2M renames with `homeassistant_rename: true`: **Walkway Spotlight 1 / 2 / 3** (in that IEEE order) and **Walkway Motion Sensor** (`0x54ef44100136b369`). IDs followed (`light.walkway_spotlight_*`, `binary_sensor.walkway_motion_sensor_occupancy`, …).
- Area **Living Room** for the 3 bulbs, the group device and the sensor (the issue first said Dining Room; corrected by the user).
- **Verified:** `bridge/groups` lists the 3 members in group 4; all new entities exist in the Living Room; no `0x…` IDs left for these 4 devices; after a `/get` the 3 bulbs report on, 255, 4000 K and the group follows.
- **Not yet verified here:** a group command reaching all 3 bulbs and the motion sensor's first report under the new name. Both were later seen working in step 61 (occupancy clear at 09:46:11 → all 3 bulbs at 20 %).

### 61. Walkway: power, availability, motion lights and midnight off (#114)

- Power: the **Dining Switch top rocker (Walkway)** `switch.dining_switch_top` powers the 3 Walkway Spotlights (user).
- `switch.walkway_spotlight_{1,2,3}_power_outage_memory` **on** (read back: on on on).
- Z2M per-device `availability: {timeout: 5}` for the 3 bulbs via `bridge/request/device/options` (reference copy `zigbee2mqtt/devices-availability.yaml` updated; the live file was not read back).
- New automations (Living Room area, exported):
  - `living_room_walkway_motion_lights`: motion → 80 % / 3500 K; clear → 20 % / 3500 K, or off between 00:00 and 07:00; only while the Walkway rocker is on; mode `restart`.
  - `living_room_walkway_midnight_off`: 00:00 daily → `light.walkway_spotlights` off, rocker stays on.
- **Verified:** a direct group command 80 % / 3500 K reached Spotlights 2 and 3. Spotlight 1 was briefly `unavailable`, then online (linkquality 128). Real motion clear at **09:46:11** → the motion automation ran → all 3 bulbs and the group at **20 % / 3508 K**.
- **Verified later (walk-in):** occupancy on at **09:55:23** → `living_room_walkway_motion_lights` ran the same instant → all 3 bulbs and the group at **80 % / 3508 K**.
- **Not yet verified:** the 00:00–07:00 clear → off; the 00:00 off (tonight); whether the availability option is active before a Z2M restart (Spotlight 1 publishes `availability: online`).

### 62. Walkway Spotlights on NG Premium (#114)

- `premium/src/config.ts`: Living Room control **Walkway Spotlights** (`light.walkway_spotlights`, kind `light`, icon `spot`) after Sofa Spotlights; comment on the Dining Room Walkway rocker that it powers them. Activity timeline: `binary_sensor.walkway_motion_sensor_occupancy` and the two walkway automations.
- Built (tsc + vite, ok) and deployed with `scripts/deploy-premium.sh`.
- **Verified:** HA serves `assets/index-BTuUh_ac.js`, which contains `light.walkway_spotlights` and the walkway timeline entities.
- **Not yet verified:** the tile on the tablet (toggle, brightness slider, motion changes showing in the Living Room badge / timeline).

### 63. Walkway: fade instead of jumps (#114 follow-up)

- The user asked for the walkway to dim slowly instead of jumping to 20 % / 80 %. Added `transition` to every light action:
  - `living_room_walkway_motion_lights`: motion → 80 % / 3500 K with `transition: 2` (short, so the walkway is lit quickly when someone walks in); clear → 20 % / 3500 K, or off between 00:00 and 07:00, with `transition: 5`.
  - `living_room_walkway_midnight_off`: off with `transition: 5`.
- Saved live (`ok` ×2) and re-exported.
- Before the change, the real clear at **09:56:25** (after the 09:55:23 walk-in) took the group to 20 %.
- **Verified:** direct group commands with the same data were accepted: 80 % with `transition: 2` (09:57:31, brightness 203) and 20 % with `transition: 5` (09:57:42, brightness 51). Z2M reports the target level straight away, so this does not show the fade itself.
- **Not yet verified:** that the fade is visible on the bulbs; a real walk-in / clear through the automation with the transitions.

### 64. Back Home powers the Walkway rocker first (#114 follow-up)

- Checked that Back Home turns on the Dining Spotlight rocker (`switch.dining_switch_center`) and the Walkway rocker (`switch.dining_switch_top`), from the logbook:
  - 09:16 door open: center on 09:16:48 (power-first step), top on 09:16:51 (only with the scene, after the 3 s wait: the power-first step did not include it yet), Dining Spotlights on 09:16:52. They stayed on from that run; the rocker flips at 09:20 (walkway bulb pairing) and the 09:24 offs were outside the automation.
  - 08:29 door open: center on 08:29:52 (power-first), top on 08:29:55 (scene). The Mini Switch hold (Away scene) turned both off at 08:29:56, one second later (leaving the house).
- Gap: the power-first step only covered the Dining center and TV Light rockers, so with the Walkway rocker off the walkway bulbs got power only with the scene.
- Change (user): `living_room_front_door_back_home` also checks and turns on `switch.dining_switch_top` before the 3 s wait. The scene is unchanged (it already has `switch.dining_switch_top: on`; the Walkway Spotlights are not in the scene, the motion automation drives them).
- Saved live (`ok`) and re-exported; README automation row updated.
- **Verified:** live config has the third `or` condition and `switch.dining_switch_top` in the `switch.turn_on` target.
- **Not yet verified:** a real door open with the Walkway rocker off (all three rockers on, 3 s, then the scene).

### 65. Spotlight T3 named Bedroom Spotlight, Master Bedroom (#117)

- Z2M rename `0x54ef4410011b5686` → **Bedroom Spotlight** with `homeassistant_rename: true`; device area **Master Bedroom**.
- IDs followed: `light.bedroom_spotlight`, `select.bedroom_spotlight_power_on_behavior`, `number.bedroom_spotlight_min_brightness` / `_max_brightness`, `sensor.bedroom_spotlight_device_temperature`, `update.bedroom_spotlight`; no `0x54ef4410011b5686` IDs left.
- **Not reachable:** `zigbee2mqtt/Bedroom Spotlight/get` at 10:11:04 failed (`genOnOff.read` timeout). The HA "on, 100 %, 4000 K" before the rename was a stale value. Matches the 2026-11-24 network map, where it was the only router with no links. The HA device dates from 2026-11-16 (paired to the old SLZB-06), so it may never have rejoined the MR5U properly, or it has no power.
- **Not yet verified:** state, power-on behaviour, which rocker powers it.

### 66. Bedroom Spotlight reachable, NG Premium tile (#117)

- **Reachable:** a `get` at **10:26:18** answered: on, brightness 254, `color_temp` 250 (4000 K), linkquality **140**, device temperature 32 °C. HA `light.bedroom_spotlight` on, 100 %, 4000 K.
- `select.bedroom_spotlight_power_on_behavior` still `unknown` (options `on` / `previous` / `off`); the bulb did not report it on a `get`, so it shows a value only once set.
- `premium/src/config.ts`: Master Bedroom control **Bedroom Spotlight** (`light.bedroom_spotlight`, kind `light`, icon `spot`) after the Bedlamp. Built and deployed with `scripts/deploy-premium.sh`.
- **Verified:** HA serves `assets/index-DjqQKsO_.js`, which contains `light.bedroom_spotlight`.
- **Not yet verified:** the tile on the tablet; which rocker powers the bulb; power-on behaviour.

### 67. Walkway fades running on real motion; Bedroom Spotlight state (#114, #117)

- **Walkway with fades (step 63), real motion:** `living_room_walkway_motion_lights` ran on every occupancy change from 10:02:24 to 10:36:27 (on 10:02:24 / 10:06:31 / 10:08:26 / 10:22:08 / 10:23:45 / 10:25:01 / 10:35:25, off 10:06:25 / 10:07:33 / 10:09:28 / 10:23:10 / 10:24:47 / 10:26:03 / 10:36:27).
- **Verified:** the 5 stored traces (10:24:47 to 10:36:27) all `stopped` / `finished` with no error. After the 10:36:27 clear, all 3 bulbs and the group read **20 % / 3508 K**. `sensor.walkway_motion_sensor_battery` 100 %.
- The sensor clears about **62 s** after the last motion (on 10:22:08 → off 10:23:10, 10:23:45 → 10:24:47, 10:35:25 → 10:36:27), so the 80 % phase lasts about a minute after someone passes.
- **Not yet verified:** that the fade is visible (HA stores only the end levels); the 00:00 off and the 00:00–07:00 clear → off (tonight).
- **Bedroom Spotlight (#117):** after the rename its state was `unknown` (10:05:58), then on at 10:23:44, before the 10:26:18 `get` answered (step 66). Still on; `select.bedroom_spotlight_power_on_behavior` still `unknown`. PR #118 merged; #117 stays open for the power rocker, the power-on behaviour and the tablet check.

### 68. Network map at 10:42: walkway and bedroom spotlights join the mesh (#105)

Raw map (`bridge/request/networkmap`, `type: raw`, `routes: true`), answered 10:42:16. Compared with the 07:49 map.

- **32 nodes, 247 links** (07:49: 26 nodes, 118 links). New: Walkway Spotlight 1–3, Walkway Motion Sensor; now linked: Bedroom Spotlight (no links at 07:49), Sofalamp.
- **Bathroom Switch D1** still parents 8 end devices: Bedroom Z1 Pro 118, Bathroom Motion Sensor P1 117, Office Temperature Sensor 101, Office Mini Switch 87, Drybox Sensor 83, Living Room Switch 82, Junior Bedroom Temperature Sensor 72, Dining Switch 59. Its direct link to the coordinator is still weak (**46**).
- **New always-powered routers near the D1:** Walkway Spotlight 3 (D1 link 110), Bedroom Spotlight (100), Walkway Spotlight 1 (92), Walkway Spotlight 2 (91), besides the Office Light. Walkway Spotlights 2 and 3 and the Bedroom Spotlight have the D1 as parent (154 / 190 / 154). Walkway Spotlight 1 reaches the coordinator directly (111) and via TV Spotlight 1 (193), so the D1 now has a strong path to the coordinator through the walkway bulbs.
- **Caveat:** the walkway bulbs are only powered while the Dining Switch top rocker (Walkway) is on. The automations keep it on, but the Away scene (Mini Switch hold) turns it off (seen 08:29:29 and 08:29:56). With it off, the mesh falls back to the D1's weak 46 link.
- **Walkway Motion Sensor:** child of Walkway Spotlight 1, lqi **239**.
- **Bedroom Spotlight:** parent Bathroom Switch D1 154, Bedlamp 140 / Office Light 138 as siblings, coordinator only 25. Bedlamp's parent is the Bedroom Spotlight (199).
- **Sofalamp:** in the map as a router (coordinator 165, parent Sofa Spotlight 1 207). In HA `light.sofalamp` on since 10:25:30, so it is back on the network (open item since step 56).
- **Master Bedroom Aqara Motion sensor P1:** still a child of Sofa Spotlight 2 at lqi **24** (weak). It reports in HA (`binary_sensor.aqara_motion_sensor_p1_occupancy` last reported 10:38:41, battery 89 %), so it has rejoined the MR5U.
- **Kitchen Switch 2:** coordinator 51; children Kitchen Presence Sensor 161, Kitchen Switch 1 107, Front Door Sensor 64 (unchanged).
- TRADFRI not in the map (sleepy; not seen at 07:49 either). Sofa Spotlight 2 still lists Kitchen Switch 1 at lqi 0 (stale entry).
- **Not yet verified:** Sofalamp and Master Bedroom P1 entity IDs and a press / walk test; the mesh with the Walkway rocker off.

### 69. TRADFRI button re-paired to the MR5U (#105)

- **Symptom:** the Master Bedroom TRADFRI (IKEA E1812, `0xb4e3f9fffe249914`) did nothing. Both automations last ran before the migration (LED Cove 2026-11-23 16:18, Bedlamp 2026-11-22). Z2M listed it as interviewed and bound to the MR5U (`0x982ac3fffe77f520`), but no press reached `zigbee2mqtt/TRADFRI` (listened 19:56–20:04).
- Pairing button presses only gave `device_announce` (19:58:18, 19:59:10, 20:00:36). `device/configure` at 20:00:15 failed: `Bind … genOnOff … Delivery failed for '62656'`, followed by `ROUTE_ERROR_INDIRECT_TRANSACTION_EXPIRY` (the parent held messages the button never collected). Log level set to `debug` for this and back to `info`.
- **Fix (with the user's OK):** `device/remove` `{"id":"TRADFRI","force":true}` at 20:01:24, `permit_join` 254 s, reset with the pairing button 4×, next to the Bedroom Spotlight. Joined 20:02:15; first interview **failed** at 20:02:24 (fell asleep), second **successful** at 20:02:37 while the main button was pressed about once a second. Renamed `0xb4e3f9fffe249914` → **TRADFRI** (`homeassistant_rename: true`); pairing closed.
- **Verified:** firmware 24.4.6; bound `genOnOff`, `genLevelCtrl`, `genPollCtrl`, `genPowerCfg` to the coordinator; entity IDs unchanged (`sensor.tradfri_battery`, `button.tradfri_identify`, `update.tradfri`) and still in the Master Bedroom; no `0x…` IDs left. Presses arrive at lqi 104–108: `on` (single) ran `master_bedroom_tradfri_button_toggles_led_cove` (last 20:03:22), `off` (double) ran `master_bedroom_tradfri_double_click_toggles_bedlamp` (last 20:03:20). No automation change needed.
- **Not yet verified:** the battery level after the re-pair (`unknown` until its next report; it read 30 % before, so a new CR2032 is advised).

### 70. TRADFRI renamed Bedroom Mini Switch; Bedlamp double-click fades (#105)

- Z2M rename **TRADFRI → Bedroom Mini Switch** (`homeassistant_rename: true`). "Mini Switch" alone would clash with the Office and Living Room Mini Switches. IDs followed: `sensor.bedroom_mini_switch_battery`, `button.bedroom_mini_switch_identify`, `update.bedroom_mini_switch`, still in the Master Bedroom; no `tradfri` entity left except the automation IDs.
- The MQTT topic changes with the name, so both automations now trigger on `zigbee2mqtt/Bedroom Mini Switch` (saved live, `ok`, exported). Aliases: "Master Bedroom: Mini Switch toggles LED Cove" / "… Mini Switch double-click toggles Bedlamp"; entity IDs unchanged.
- At the user's request the double-click now runs `light.toggle` on `light.bedlamp` with **`transition: 3`**, so it ramps up to its last brightness when turning on and fades down when turning off.
- North Gaia: 4 `sensor.tradfri_battery` references → `sensor.bedroom_mini_switch_battery`, labels "Mini Switch …"; pushed.
- **Not yet verified:** a press on the new topic (single = LED Cove, double = Bedlamp) and that the 3 s fade is visible.

### 71. Office Mini Switch: single toggles the main light, double toggles the ring (#122)

- Automation `office_e1_switch_light_on` (`automation.office_e1_switch_turns_on_ceiling_light`, id and entity id unchanged) updated live via the REST config API (`ok`) and exported. Alias now "Office: Mini Switch toggles main light and ring".
- **single** → `light.toggle` `light.aqara_ceiling_light_t1_white` (main light); **double** → `light.toggle` `light.aqara_ceiling_light_t1_rgb` (ring, comes back in its last colour and brightness). Mode stays `queued`. Before: double = main light on, single = off.
- **Verified 2026-11-25** with presses on `zigbee2mqtt/Office Mini Switch` (battery 81 %): single 08:04:46 → main off, single 08:04:48 → on, double 08:04:50 → ring on, single 08:04:51 → main off, double 08:04:54 → ring off, single 08:04:56 → main on. Each press ran the automation (traces `stopped` / `finished`, no error).

### 72. TruffleHog secret scanning: history scan, pre-commit hook, CI (#125, 2026-11-25)

- **History scan** with TruffleHog 3.100.0 (local, `--no-verification`, so nothing was sent anywhere): `trufflehog git file://.` over 165 commits / 1004 chunks: **0 findings**. Working tree incl. git-ignored files (`node_modules`, `premium/dist` excluded): **0 findings**.
- **pre-commit:** local hook `trufflehog git file://. --since-commit HEAD --fail` (all result types; local binary, `language: system`, needs `brew install trufflehog`; staged diff only, pre-commit stage only), next to gitleaks, which stays for pattern rules such as `home-assistant-token`. Manual hook `trufflehog-full` scans the whole history (`pre-commit run trufflehog-full --hook-stage manual`). Both pass.
- **Verified** (scratch repo, the hook's exact entry, 2026-11-25 20:47): a staged fake GitHub token is caught (exit 183). The earlier
  `--results=verified` entry let the same token through (exit 0). A fake HA token (JWT) isn't detected by TruffleHog with any setting;
  gitleaks blocks it (`home-assistant-token` + `jwt`). Whole history with all result types (`--no-verification`): 0 findings.
- **CI:** new `.github/workflows/secret-scan.yml` (the repo had no `.github/`): TruffleHog v3.100.0 with `--results=verified,unknown` on pushes to `main` and on PRs; whole history weekly (Mon 03:17 UTC) and by hand. Actions pinned to commit SHAs (`actions/checkout` v7.0.1, `trufflesecurity/trufflehog` v3.100.0), image pinned with `version`, `persist-credentials: false`, `contents: read`.
- **Review fixes (PR #126):** dropped the `pre-push` stage (it scanned nothing at push time); dropped `--trust-local-git-config` (a staged fake token is still caught without it, exit 183); docs say `--all-files` doesn't widen the TruffleHog hook and a force-push to `main` needs a manual full scan.
- **Second review:** the local hook now fails on **every** result (verified-only let unverifiable and test tokens through, so public CI
  would be the first to see them); a missing binary fails the commit on purpose; docs note the weekly scan can go red on a provider outage.
- Choices (the issue's open questions): keep gitleaks; CI fails on verified + unknown, the local hook on any result; verification allowed.
- **Verified:** the workflow passed on PR #126 at every head, including `5aa0f14` with the SHA pins, image pin, `persist-credentials: false`
  and schedule (run 45541957269). The schedule and `workflow_dispatch` full scans have **not** run yet.

### 73. Master Bedroom Curtain LED: 80 % / 3500 K, renamed, NG Premium tile (#129, 2026-11-27)

- **Rename:** 10 entities of the Matter Curtain LED (node 10, serial `10019619600042`) moved from `*.intelligent_drive_power_supply*` to `*.master_bedroom_curtain_led*` via `config/entity_registry/update` (`new_entity_id`, all `success: true`). Nothing referenced the old IDs first: `search/related` lists only the device/area/integration, no automation or script; the North Gaia, NG Premium and Map Lovelace configs, `dashboards/home.yaml`, `premium/src/config.ts` and `scenes.yaml` / `automations.yaml` / `scripts.yaml` on the share have no match. Device `name_by_user` Curtain LED and area Master Bedroom unchanged.
- **Defaults** (`number.set_value`): `on_level` 255 → **204**, `power_on_level` 255 → **204**, `power_on_color_temperature` 0 (unset) → **3500** (the entity takes K; reads back **3508**, so the firmware holds it). `power_on_behavior` stays **on**. No automation needed.
- **Light now:** 100 % / 6535 K → brightness **204**, **3508 K** (`light.turn_on` brightness 204, color_temp_kelvin 3500).
- **Off → on with no data** (21:32:40): brightness **205**, **3508 K**. After `6000 K / 50 %` then off → on: brightness **205**, **6024 K**: the on level applies on every turn-on, the colour temperature only after power returns (Matter StartUpColorTemperature). Left on at 204 / 3508 K.
- **NG Premium:** Master Bedroom card gets a **Curtain LED** tile (toggle, brightness, 3500 / 4000 / 6000 K swatches, same as #103). The Living Room tile pointed at the gone `light.living_room_display_led` ("Not found"); it now uses `light.living_room_cabinet_led`, named **Cabinet LED**. `npm run build` passed; deployed with `scripts/deploy-premium.sh` (`?v=1795786837`); the served `assets/index-BUMoSOTk.js` contains `light.master_bedroom_curtain_led` and `light.living_room_cabinet_led`, no `living_room_display_led`. The tile's service calls on the Curtain LED read back: swatch 4000 → **4000 K**, 6000 → **6024 K**, 3500 → **3508 K**; slider 50 % → brightness **128**, 80 % → **204**.
- **Cabinet LED** (Living Room, same model, serial `10021945800140`, Matter node 4, re-paired; IDs `*.living_room_cabinet_led*`): Thread device, `unavailable` 16:17–20:00, briefly 20:02–20:07, 20:40–20:59 and since 21:09 on 2026-11-27. `automation.living_room_display_led_daily_schedule` still targets `light.living_room_display_led` (no such entity now), so it does nothing; not changed here.
- **Verified:** rename, readbacks above, off → on at 80 % / 3508 K, served build, tile service calls (all via HA API, Curtain LED only).
- **Not yet verified:** power cycle at the wall comes back at 80 % / 3500 K (needs the user); the tiles on the tablet (look, swatch highlight); Cabinet LED tile (device unavailable).

### 74. Dining Switch slider dims the TV, Sofa and Dining Spotlights (#127, 2026-11-25)

- New automation `dining_switch_slider_dims_spotlights` (`automation.dining_room_dining_switch_slider_dims_the_spotlights`, area **Dining Room**), created via the REST config API and exported. Same pattern as the Bedroom slider: MQTT `zigbee2mqtt/Dining Switch` (Z2M friendly name of `0x54ef441000be746f`, checked in the device registry), `slider_up` / `slider_down` → `light.turn_on` on `light.tv_spotlights`, `light.sofa_spotlights`, `light.dining_spotlights` with `brightness_step_pct` = delta, 0.2 s transition, mode `queued` (max 30). Tap and other gestures unused; relays untouched.
- Open question decided (default): **all groups move by the same step and keep their offset**.
- **Payload capture** (`mqtt-listen.mjs`, 22:04:40–22:05:03, 55 slider messages: 47 `slider_up`, 8 `slider_down`, plus one `single_bottom`): one message every ~200–300 ms with `action_slide_speed` (signed delta), `action_slide_relative_displacement` (since the slide started), `action_slide_time`, `action_slide_time_delta`. The last message of a slide has speed 0. The first message after a direction change is a new action with time 0 and relative displacement = speed.
- **Quirk found:** when the finger lifts and slides again within about a second, the switch starts a new segment (relative displacement back to ~3) but reports a **bogus speed of 87–94** (3 times in the capture: 22:04:48, 22:04:50, 22:04:56). The first live version (speed clamped to ±100) would have jumped the lights by ~90 %. Fixed in place (same id, 22:07): the step is the speed, or the relative displacement when the speed is larger; messages whose step rounds to 0 are ignored. Checked with `render_template` against the captured values: 2.5/2.5 → 3, 12.1/9.6 → 10, -25.1/-22.1 → -22, 3.5/86.9 → 4, 3.0/94.0 → 3, speed 0 → ignored, `single_bottom` / state reports → ignored.
- **Verified (real slides, first version, 22:04:41–22:05:04):** the automation ran on the slides (`last_triggered` 22:05:03; trace `456b1883…` `stopped` / `finished` at `action/0`; non-slider messages `failed_conditions`). The logbook shows all three groups updated together on each slide message, each attributed to this automation. Sofa Spotlights went off → on (slide up from off, 22:04:41) and on → off (slide down to 0, 22:04:55), then on again on the next slide up (22:05:00). The 22:05:05 Sofa off was the Movie scene (Living Room Switch 4th rocker), not this automation.
- **Verified (real slides, fixed version, 2026-11-26 09:29–09:31):** MQTT capture (91 slider messages) next to a brightness poll of the three groups every ~0.6 s, plus the logbook:
  - Slide down: all three dimmed together; TV Spotlights turned off (09:30:08.5) and Dining Spotlights turned off (09:30:10.98), both by this automation.
  - Slide up from off: all three turned on together (09:30:20.7, ~9 / 9 / 20 %) and rose together; the offset stayed until a group hit 100 %.
  - Step cap: 5 bogus-speed segment starts (speed 36–51, relative displacement 3.5–4.5) moved the lights by 3–5 %, not by ~40–50 %.
    The jumps to 100 % at 09:30:27 came from real fast slides (relative displacement ≈ speed, ~90 % of the slider in 0.2 s).
  - **Issue:** 0.4 s after the Dining Spotlights turned off, the next queued slide-down step turned them back **on at 1 %** (09:30:11.40, same automation),
    and their reported brightness then jumped (1 % → 49 %). Likely the group brightness HA steps from lags the bulbs during fast slides. Left as an open item (user decision).
- **Not yet verified:** a slide down that ends with all three groups off and staying off.

### 76. scenes/README.md: every scene and what it does (#132, 2026-11-29)

- New [`scenes/README.md`](../scenes/README.md): overview table (scene, entity, one line, what runs it), one section per scene (plain-words summary, entity → friendly name → state with brightness % and raw value / K, what runs it, what it leaves alone) and how to change a scene.
- Main README **Scenes** section trimmed to a summary table + link (decision on the issue's open question 1: move, so there aren't two copies). Every fact moved over (Away leaves the Night Curtain, Goodnight leaves the Master Bedroom and the Dining Walkway, Sofalamp not in Goodnight, Back Home not in NG Premium, 6024 K / 3508 K readbacks, the Away/Goodnight exclusions). File map row added; the Mini Switch hold row links to `scenes/README.md#away`. `automations/` README out of scope (open question 2).
- **Verified (read-only, 2026-11-29):** `GET /api/config/scene/config/<id>` for all 7 scenes, converted with the CLAUDE.md ruby pattern and diffed against `scenes/<id>.yaml`: identical except the export header comment, so nothing was re-exported. Friendly names and areas from live states (`render_template`). What runs each scene: all 22 live automation configs scanned for `scene.` (only `office_scene_schedule`, `living_room_front_door_back_home`, `living_room_mini_switch_hold_away`, `living_room_switch_4th_rocker_movie`), `dashboards/home.yaml` (only the Back Home tile), `premium/src/config.ts` (`SCENES`: Good morning, Movie, Away, Goodnight; Office routines: Office hour, After office). No scene or automation was changed in HA.
- **Found:** the old README listed the unnamed Spotlight T3 `light.0x54ef4410011b5686` as "not set up yet"; that ID is gone, it is now the **Bedroom Spotlight** `light.bedroom_spotlight` (#117). It, the Matter **Curtain LED** and **Cabinet LED** are **not in Away**, so "whole house off" leaves them on (open item).
- **Not yet verified:** nothing on real devices (docs only).

### 77. Away scene: Bedroom Spotlight, Curtain LED and Cabinet LED added (#134, 2026-11-29)

- `scene.away` updated via `POST /api/config/scene/config/away`: `light.bedroom_spotlight`, `light.master_bedroom_curtain_led` and
  `light.living_room_cabinet_led` added as `off` (21 → 24 entities); name, icon and the other 21 entities unchanged. Re-exported to `scenes/away.yaml`.
- Docs: `scenes/README.md` Away section (count, table, turn-off sequence, "Added in #134"), main README Scenes summary.
- **Verified:** the live config read back with 24 entities and the three new ones `off`; the export matches live.
- **Not yet verified:** running Away with the new entities (it turns the whole house off; not run). Both Matter LEDs were `unavailable`
  when the scene was saved, so how the scene behaves with an unavailable light is untested.


### 78. `home-assistant` subagent (Haiku) for device control (#135, 2026-11-30)

- New `.claude/agents/home-assistant.md`: changes live device state on request (`light.turn_on` with `brightness_pct` / `color_temp_kelvin`,
  on/off, `scene.turn_on`, `number`/`select` settings) and reads states. Looks entity IDs up with `render_template`, uses the HA MCP server first
  and falls back to the REST API (`/api/services`, `/api/states`) if MCP fails, then reads the state back.
- Guardrails: no file-editing tools; never commits, pushes or opens PRs; no automation/scene/dashboard/registry changes; asks before Away,
  restarts, config entry reloads, locks and the alarm; never prints tokens; never calls the SLZB `/api2`.
- README file map row.
- **Verified:** Claude Code lists the agent after the file was added (Haiku, the listed tools).
- **Not yet verified:** a real request run through the agent (MCP path and the REST fallback).

### 79. Kitchen Switch 1 4th rocker starts Roborock Kitchen Cleaning (#138, 2026-12-01)

- New automation `kitchen_switch_1_4th_rocker_kitchen_cleaning` (`automation.kitchen_switch_1_4th_rocker_starts_kitchen_cleaning`, area **Kitchen**, mode `single`),
  created via the REST config API and exported. Same pattern as the Living Room Switch 4th rocker (#78): MQTT `zigbee2mqtt/Kitchen Switch 1`,
  `value_json.action | default("")` == `single_wireless` → `button.press` `button.living_room_qrevo_2_breeze_kitchen_cleaning` (the Roborock app routine).
- Open question decided (default): condition `vacuum.living_room_qrevo_2_breeze` is `docked` or `idle`, so presses while it cleans or returns do nothing.
  (First version left the robot DND window, 22:00–08:00, to the robot; replaced by the 08:00–21:00 condition below.)
- The generated entity ID was doubled (`automation.kitchen_kitchen_…`, as in #78); renamed in the entity registry and the area set in the same call.
- README: file map, Automations area table, Kitchen section, Kitchen Switch 1 row in Areas & devices.
- **Verified:** payload captured on this device with `mqtt-listen.mjs`: a real press of the 4th rocker at 21:51:27 sent `action: "single_wireless"`.
  Automation `on`, area `Kitchen`, old doubled entity ID gone. Export matches live config.
- **Verified (real press, 21:54:40):** the user pressed the 4th rocker with the robot docked. Trace `e708e312…` `stopped` / `finished` at `action/0`,
  trigger `mqtt topic zigbee2mqtt/Kitchen Switch 1`. `button.living_room_qrevo_2_breeze_kitchen_cleaning` went from `unknown` to `2026-12-01T13:54:40Z`.
  The vacuum went docked / washing the mop (21:55) → cleaning / segment cleaning (21:58, `binary_sensor` cleaning on, no error), and was `returning` at 22:05.
  (The first captured press, 21:51:27, came 30 s before the automation was created, so it did not fire.)
- **Review of PR #139 → guards added (live + export):**
  - **Cooldown:** the robot reported `docked` from 21:54:40 to ~21:58 while it washed the mop, so a second press in that window passed the
    docked/idle check and would have sent the routine again. New template condition: the routine button was last pressed more than 10 min ago
    (`as_datetime(states(button…), none)`; `unknown` passes). Checked with `render_template`: `True` for the 21:54:40 press.
  - **Time window 08:00–21:00** (user decision: "only run before 9pm"). This also keeps it clear of the robot's DND (22:00–08:00).
  - **Slider:** on the Living Room Z1 Pro, slider taps sometimes arrive as `single_wireless` (#78). Kitchen Switch 1 has the same strip, so a
    wipe could start the robot; the cooldown and time window limit the damage.
- **Not yet verified:** a press while the robot is cleaning (should stop at the state condition); a second press within 10 min (should stop at the
  cooldown); a press after 21:00 (should stop at the time condition); whether slider taps/wipes on Kitchen Switch 1 send `single_wireless`
  (test skipped, user decision).
- **Second review → double press + status cooldown (user decisions, live + export):**
  - Kitchen Switch 1 `click_mode` `fast` → **`multi`** (`select.kitchen_switch_1_click_mode`): in `fast` the Z1 Pro sends no double presses. Trade-off: every
    rocker, including the bottom one for the Main Light, now waits briefly for a possible second press.
  - Captured with `mqtt-listen.mjs` (22:20:57): a double press on the 4th rocker sends `action: "double_wireless"`. Trigger changed from
    `single_wireless` to `double_wireless`, so slider taps that arrive as `single_wireless` no longer start the robot (slider test not needed).
  - Cooldown extended: `sensor.living_room_qrevo_2_breeze_status` must also be unchanged for 10 min, so cleans started from the Roborock app or a
    schedule are covered too (the status went `charging` → `washing_the_mop` right after the 21:54 start). The button check stays as a backstop.
    Template checked with `render_template` (`True`, status `charging` since 22:09).
  - **Not yet verified:** a double press between 08:00 and 21:00 starting the robot; whether the Main Light rocker's extra delay in `multi` is noticeable.

### 82. Living Room presence: empty 2 min → fan off + lights fade; arrive → fan on + lights 50% (#146, 2026-12-08)

- New device in the README Areas & devices table: **Living Presence Sensor**, Meross MS605 (Matter node 14, battery, firmware 1.1.19), Living Room,
  paired 20:24. Renamed in HA only (`name_by_user`), so the entity IDs keep `living_room_presence_sensor`.
- **Occupancy endpoint:** the MS605 exposes three occupancy endpoints. State history 20:24–21:00 (websocket `history/history_during_period`; the MCP
  history tool only returns numeric statistics): `_occupancy_2` changed 20 times (on/off, off spells of 17 s to ~8 min); `_occupancy_3` and `_occupancy_4`
  stayed `off` since pairing. The Matter Server app log has no per-endpoint description. So both automations use **`_occupancy_2`** (the only one
  that changes); a walk test still has to confirm it and show what `_3` / `_4` are.
- Created both automations from the designs in the issue via the REST config API (MCP can't create automations), same ids as the briefly created and
  deleted versions (20:57–21:00); area **Living Room** via `config/entity_registry/update` (`ha-ws.mjs`; MCP can't edit the registry):
  - `living_room_presence_clear_fan_off_lights_fade` → `automation.living_room_no_presence_for_2_min_ceiling_fan_off_tv_sofa_lights_fade_out`
  - `living_room_presence_detected_fan_on_lights_up` → `automation.living_room_presence_detected_ceiling_fan_on_tv_sofa_lights_fade_up_to_50`
- Not triggered by hand (`automation.trigger` would switch the fan and lights while people are home).
- README: file map, Automations area table, new "Living Room: presence" section, Areas & devices row.
- **Verified:** both automations `on`, `id` attributes match, area `Living Room`, `last_triggered` None (`render_template`, ~21:01).
  The exports parse equal to the issue designs (Ruby YAML vs JSON compare).
- **Not yet verified:** walk test (which endpoint is presence; what `_3` / `_4` mean); sit-still test (does `_occupancy_2` stay `on` while someone sits
  on the sofa? It was `off` 20:44–20:52 and again from 20:53:56 while the fan and all three lights were on, so it may drop out on a still person);
  leave → 2 min → fan off + 10 s fade; arrive → TV rocker power-up, three lights at 50%, fan on.
- **Tested on the real room (21:09-21:14, user):** sat down: `_occupancy_2` on 21:09:04 (arrive automation correctly skipped, lights already on); left: off 21:09:49;
  the empty automation ran at **21:11:49** (exactly 2 min): fan off 21:11:50, all three lights off. **But** only the Sofalamp faded (Z2M reported brightness 1
  before OFF); the TV and Sofa Spotlights went OFF within 0.4 s with brightness still 213 / 87, so the **Aqara T2 ignores a transition on OFF** (HA and Z2M
  both advertise transition support for the groups and bulbs).
- Test (presence automations paused during it): TV Spotlights on at 50%, then `light.turn_on` 1% with `transition: 10` at 21:14:06: **dimmed smoothly**
  (user); off 21:14:28; automations back on.
- **Fix:** the empty automation now fades the TV / Sofa Spotlights that are on to 1% over 10 s, waits 11 s, then turns them off; the Sofalamp keeps
  `light.turn_off` with `transition: 10`. Re-exported. Side effect: the T2 bulbs remember 1% for a plain turn-on (scenes and the arrive automation set the level).
- Edge case not handled: someone walking back in during the 21 s fade. The lights are still `on` (low level), so the arrive automation's condition
  blocks it, and they go off at the end of the fade.
- Daytime gating on illuminance: **deferred** (user, 8 Dec).
- **After the fix (real room, 8-9 Dec):** 23:47:51 the empty automation ran the full two-step fade (Spotlights off 11 s after the
  fade started; user: "it dim smoothly"); 23:49 the arrive automation ran on walking in; 00:04-00:08 it was correctly skipped (lights already on);
  00:11:19 empty again: fan and Sofalamp off at once, Spotlights off at 00:11:31 after the fade.

### 83. Living Room presence: empty wait 2 min → 10 min (#149, 2026-12-10)

- The empty-room automation fired too soon. `living_room_presence_clear_fan_off_lights_fade` now waits **10 min** of
  `binary_sensor.living_room_presence_sensor_occupancy_2` on→off (was 2 min) before the Ceiling Fan goes off and the TV / Sofa lights fade.
- Changed live via the REST config API (GET the config, change only `triggers[0].for` → `minutes: 10`, `alias` and `description` "2 min" → "10 min",
  POST to the same id). Conditions, the two-step fade (Sofalamp off over 10 s; Spotlights to 1% over 10 s, then off) and `mode: single` are unchanged.
  The arrive automation is unchanged.
- **Entity ID kept** as `automation.living_room_no_presence_for_2_min_ceiling_fan_off_tv_sofa_lights_fade_out` (default for the open question in the
  issue): HA keeps the entity ID when the alias changes; only the display name now says 10 min. Rename later if wanted (only README and WORKLOG reference it).
- No re-arm needed: the automation stayed `on`; the `for:` timer starts on the next on→off of the sensor.
- Not triggered by hand (it would switch off the fan and lights while people are home).
- Re-exported `automations/living_room_presence_clear_fan_off_lights_fade.yaml`; README file map and Living Room presence section updated.
- **Verified** (11:09, MCP `automation/get_config` + `render_template`): trigger `for: {minutes: 10}`, new alias and description, conditions and actions
  identical to before (Ruby JSON compare of the config before and after: only `alias`, `description`, `triggers` differ); state `on`, `id` matches,
  area Living Room, entity ID unchanged.
- **Verified (real room, user, 2026-12-10):** `_occupancy_2` off 12:21:26 → the automation ran at **12:31:26** (trace `automation:121f`, `for` 600 s): fan off, Sofalamp fade, TV / Sofa Spotlights to 1% then off at 12:31:37. An earlier run at 11:29:17 also came after the change (11:09).
- **Not yet verified:** whether 10 min also covers the sit-still drop-outs
  (#148 item 7: ~8 min `off` spell on 8 Dec) stays open until the sit-still test.

### 84. Away scene keeps the TV Light and Dining Walkway rockers on (#153, 2026-12-12)

- On 11 Dec at 18:25 the Away command to the TV Light rocker failed ("Delivery failed", link quality 28) and the rocker stayed on all evening.
  With the rockers out of the scene, the T2 bulbs keep power and stay reachable, and Away switches them off as lights.
- `scene.away` changed live via the REST config API (GET `/api/config/scene/config/away`, edit, POST to the same id):
  removed `switch.dining_switch_top` (Dining Switch Walkway) and `switch.living_room_switch_bottom` (Living Room Switch TV Light);
  added `light.walkway_spotlights: off` (open question 1, decided by default: otherwise the Walkway Spotlights would stay lit with the rocker on).
  `light.tv_spotlights` was already in the scene. 24 → **23** entities; name, icon and the other 21 entities unchanged.
- The repo export was stale (21 entities, missing Bedroom Spotlight, Curtain LED, Cabinet LED); re-exported `scenes/away.yaml` from live.
- README: Away device list (now matches live), new "Not included" note for the two rockers, walkway section note on motion while away.
- Not run: Away switches off the whole house while people are home.
- **Verified** (MCP `scene/get_config`, 2026-12-12): 23 entities, both rockers absent, `light.walkway_spotlights` `off` present, all other entries `state: off` as before.
- **Not yet verified:** run Away once and check in the logbook that every light goes off, including the TV and Walkway Spotlights with their rockers left on.
- **Still open (user decision):** with the Walkway rocker left on, `living_room_walkway_motion_lights` keeps running while nobody is home. Motion
  (e.g. the robot vacuum) lights the walkway, and on clear it drops to 20 % rather than off (except 00:00–07:00), so it could stay at 20 % until
  the midnight off. Not changed; options: skip the automation while away, or leave it.

### 85. HomeKit: Living Room bridge and docs/HomeKit.md (#155, 2026-12-12)

- New `docs/HomeKit.md`: where HomeKit Bridge entries live in HA (UI config entries, pairing data in `/config/.storage/homekit.*`, kept out of the repo),
  the 21064 bridge, and the new Living Room bridge. Read from `GET /api/diagnostics/config_entry/<entry_id>`, leaving out `pairing_id`, client IDs and `iid_storage`.
- New bridge **HASS Bridge ID:21065** (entry `01M9MSZ7N9XHDVEJRMHMGZNY1K`, `homekit:NY1K`), mode `bridge`, filter `include_entities` =
  `switch.living_room_switch_top`, `light.sofa_spotlights`, `light.tv_spotlights`, `light.sofalamp`. Created with the MCP config flow (domain step
  `water_heater` only, which has no entities), then the options flow switched it to the 4 entities straight away. Device put in the Living Room area.
- The planned name "HASS Bridge LR" and port 21067 weren't possible: the UI flow picks a random two-letter name and the next free port from 21065.
  No YAML was added and nothing was restarted.
- **HASS Bridge WB:21065 and HASS Bridge TS:21066 are gone.** The issue listed them as `loaded` earlier on 12 Dec; at 17:35 neither `config_entries/get`,
  MCP nor the device registry had them, and the core log has no HomeKit records for the day. So they couldn't be documented, and the new bridge took 21065.
- The 21064 bridge is unchanged. Its device area in HA is **Office**; the README row stays in the Living Room (#155 decision), and the doc notes it only shares Office/drybox entities.
- The fan rocker is a plain Switch in Apple Home (#155 decision). The TV Spotlights go `unavailable` when the TV Light rocker `switch.living_room_switch_bottom` is off.
- **Verified** (17:41-17:43, diagnostics + websocket): title `HASS Bridge ID:21065`, `data.port` 21065, `data.name` "HASS Bridge ID", `exclude_accessory_mode: true`,
  options `mode: bridge`, `include_entities` exactly the 4 entities, `include_domains` / `exclude_*` / `devices` empty; accessories = bridge (aid 1) + TV Spotlights,
  Sofa Spotlights, Sofalamp (Lightbulb) + Living Room Switch Ceiling Fan (Switch); state `loaded`; device area `living_room`. The 21064 entry's options were not touched.
  Diagnostics also show one paired admin controller at 17:41, and the HomeKit pairing notification was already dismissed.
- **Not yet verified:** the pairing in the Apple Home app (who paired it, and that the bridge shows the 4 accessories), and each accessory working from the Home app.
- **Open:** what happened to the WB and TS bridges (removed on purpose?).

### 86. HomeKit: Bathroom bridge for the LED Cove and Main Light (#157, 2026-12-13)

- New bridge **HASS Bridge 2D:21066** (entry `01M9PVY7SX2V8DSNQJHZYV74ZT`, `homekit:74ZT`), mode `bridge`, filter `include_entities` =
  `switch.bathroom_switch_d1_left` (LED Cove) and `switch.bathroom_switch_d1_center` (Main Light). Created like #155: MCP config flow with only
  `water_heater` in the domain step, then the options flow straight away (domain `switch`, the 2 entities, no device triggers). Device put in the Bathroom area.
- Decisions (#157): Bath mode `switch.bathroom_switch_d1_right` **not shared**; plain Switches (no `switch_as_x`); keep the flow's name "2D" and port 21066;
  own bridge, the 21064 and 21065 bridges unchanged. No YAML, no restart. The lights were not toggled and no automation was triggered.
- `docs/HomeKit.md`: new Bathroom bridge section and overview row. README: HomeKit row in Areas & devices.
- **Verified** (12:53, diagnostics + websocket): title `HASS Bridge 2D:21066`, `data.port` 21066, `data.name` "HASS Bridge 2D", `exclude_accessory_mode: true`,
  options `mode: bridge`, `include_entities` exactly the 2 entities, `include_domains` / `exclude_*` / `devices` empty; accessories = bridge (aid 1) +
  Bathroom Switch D1 LED Cove and Main Light (Switch service); state `loaded`; device area `bathroom`. 0 paired controllers. The other two entries are still `loaded`.
- **Not yet verified:** pairing in the Apple Home app (3 accessories), both lights switching from the Home app, and the motion automations behaving
  when a light is switched from Apple Home (e.g. on from Apple Home with nobody in the room → off after 15 min).

### 87. Z1 Pro switches: overload / overheat warning to iPhone and iPads (#159, 2026-12-13)

- New automation `z1_pro_overload_warning` (`automation.z1_pro_switches_overload_overheat_warning`), created with the REST config API,
  exported to `automations/z1_pro_overload_warning.yaml`. Three `numeric_state` triggers (ids `power`, `current`, `temperature`), each on the
  four Z1 Pros (Kitchen Switch 1, Living Room Switch, Dining Switch, Bedroom Switch `smart_wall_switch_z1_pro`), above the limit **for 1 min**.
  Action: the three `notify.mobile_app_*` services (iPhone 16 Pro, iPad, iPad Air) in parallel, `continue_on_error`. Mode `queued`, max 12.
- **Limits:** power **320 W**, current **1.4 A**, device temperature **60 °C**. Source: Aqara Z1 Pro user manual (aqara.com PDF, Dec 2023),
  "Rated Load: Incandescent lamps ≤ 2,200 W (all circuits); energy-saving lamps, LED lamps, and fluorescent lamps ≤ 400 W (all circuits)", 220 V~ 50 Hz.
  The loads are LED, so 80 % of 400 W = 320 W. The manual has **no current rating**; 1.4 A is derived (320 W / 230 V) and unconfirmed by Aqara.
  60 °C is our own choice (manual only gives the −10 to 40 °C room range). Each limit lives in one place, the trigger's `above:`; the message reads `trigger.above`.
- Decisions (#159): 1 min hold; one notification per excursion (crossing only, no repeats); only the four Z1 Pros (not the D1 switches);
  recipients changed during the work from iPhone only to **iPhone + both iPads**. No area: it covers four rooms (README area table row "(none, whole house)").
- Readings at creation: 0–15.9 W, 0–0.1 A, 35–37 °C, far below the limits. Voltage reads 250–266 V on the four switches.
- **Verified:** manual run `automation.trigger` (`skip_condition: true`) at 14:09:51, trace `e60ff0a474f40154570da88420874586`, `finished`:
  `is_test` true, all three notify calls made with title "TEST: Living Room Switch overload", message "Test only, nothing is overloaded. Living Room
  Switch (Living Room): Power 15.61 W, above the 320 W limit for 1 min." The real-trigger message templates were rendered with simulated
  `numeric_state` trigger data (Dining current 1.62 A, Bedroom temperature 61 °C) and gave the right switch, room, reading, unit and limit.
- **Not yet verified:** the notifications showing on the iPhone and both iPads (user to confirm), and a real excursion (nothing was overloaded or switched).

### 88. HomeKit: Dining Spotlights and Dining Switch on the Living Room bridge (#161, 2026-12-14)

- Added to **HASS Bridge ID:21065** (entry `01M9MSZ7N9XHDVEJRMHMGZNY1K`, `homekit:NY1K`) with the options flow: `light.dining_spotlights` (group),
  `switch.dining_switch_center` (Spotlight rocker, powers the Dining Spotlights) and `switch.dining_switch_bottom` (Dining Table). The 4 Living Room entities stay.
- Decisions (#161): the existing Living Room bridge, no new bridge or pairing; the group only, not the single bulbs; the top rocker `switch.dining_switch_top`
  (Walkway) **not shared**; plain Switches (no `switch_as_x`). No YAML, no restart. No light was toggled and no automation triggered.
- `docs/HomeKit.md`: overview row, Living Room bridge entity table (8 accessories), notes and how-it-was-changed step. README: HomeKit row in Areas & devices.
- **Verified** (diagnostics + `get_config_entries` + system log): title `HASS Bridge ID:21065`, port 21065, options `mode: bridge`, `include_entities`
  exactly the 7 entities, `include_domains` / `exclude_*` / `devices` empty; accessories = bridge (aid 1) + TV Spotlights, Sofa Spotlights, Dining Spotlights,
  Sofalamp (Lightbulb) + Living Room Switch Ceiling Fan, Dining Switch Spotlight, Dining Switch Dining Table (Switch); all three bridges `loaded`;
  no `homekit` warnings or errors in the system log. Diagnostics show 2 paired controllers (1 on 12 Dec).
- **Not yet verified:** the three Dining accessories showing up in the Apple Home app, moving them to the Dining Room there, and each one working from the Home app;
  the Dining slider automation and `scene.back_home` still behaving after a light is switched from Apple Home.

### 89. Master Bathroom: D1 switch and motion lights (#163, 2026-12-17)

- New area **Master Bathroom** (`master_bathroom`). D1 triple rocker `0x54ef44100117a922` renamed in Z2M to **Master Bathroom Switch** (`homeassistant_rename`),
  assigned to it; rockers named left **Bedroom Spotlight**, center **Cove LED**, right **Light**. No `0x…` entity IDs left.
- Motion automations `master_bathroom_motion_lights_on` / `master_bathroom_no_motion_lights_off` (Bathroom pattern), using the Master Bedroom's
  `binary_sensor.aqara_motion_sensor_p1_occupancy`; they switch only center + right. Area Master Bathroom.
- Left rocker: first set to `decoupled` with a `single_left` → `light.toggle light.bedroom_spotlight` automation and a two-way relay mirror (Kitchen pattern).
  The relay turned out to **power the T3**: the mirror switched it off with the spotlight, and the T3 then ignored `light.turn_on`. Reverted the same day:
  both automations deleted, left back to `control_relay`, relay on, T3 back on. The left rocker now simply cuts/restores the T3's power.
- NG Premium: **Master Bathroom** card after Master Bedroom (Light, Cove LED, Bedroom Spotlight power, motion), switch power/energy in the KPIs,
  the two automations in the timeline. Built and deployed.
- **Verified:** device in Master Bathroom, entity IDs and names; left `control_relay`, relay on, `light.bedroom_spotlight` on after the revert; left relay
  on/off changes no measured power by itself (36.5 W stays, T3 draw too small to show); payloads `single_left`, `double_left`, `single_center`, `single_right`
  seen in decoupled mode; both motion automations `on` with area Master Bathroom; HA serves the new bundle (Master Bathroom strings in the JS).
- **Not yet verified:** motion → Cove LED + Light on and the 15-min auto-off on the real devices; the card on the tablet (Day/Night); whether the P1 should
  move to the Master Bathroom area (done, see below).
- **P1 moved** to the Master Bathroom area (device area only; entity IDs kept, so the automations need no change). NG Premium: motion removed from
  the Master Bedroom card. North Gaia (`dashboards/home.yaml`, pushed): Master Bedroom heading badges (motion, illuminance) removed; the motion, light level and
  battery tiles and the header badge relabelled Master Bathroom / Master Bath. **Verified:** `area_name` = Master Bathroom for all 9 P1 entities; YAML parses; both dashboards saved.

### 90. North Gaia: Master Bathroom section (#165, 2026-12-17)

- `dashboards/home.yaml`: new **Master Bathroom** section after Master Bedroom. Heading badges: P1 motion + illuminance. Full-width toggles: Light (`_right`),
  Cove LED (`_center`), Bedroom Spotlight (power) (`_left`, powers the T3). Power, energy, the two motion automations (tap = more-info, icon = enable/disable),
  P1 battery-low alert (< 20 %). The P1 motion, light-level and battery-low tiles moved out of the Master Bedroom section.
- Pushed with `scripts/push-dashboard.sh`.
- **Verified:** YAML parses; saved config read back over the websocket: Home has 11 sections, Master Bathroom 9 cards, Master Bedroom 10.
- **Not yet verified:** the section on the tablet and a phone.

### 91. Kitchen dishwasher leak sensor and water leak alert (#167, 2026-12-18)

- Aqara water leak sensor SJCGQ11LM `0x00158d008cd197d8` (already paired) renamed in Z2M to **Kitchen Dishwasher Leak Sensor** (`homeassistant_rename`),
  device moved to **Kitchen**. Entities: `binary_sensor.kitchen_dishwasher_leak_sensor_water_leak`, `_battery_low`, `sensor.kitchen_dishwasher_leak_sensor_battery`, `_voltage`, `_device_temperature`.
- New automation `kitchen_dishwasher_water_leak_alert` (area Kitchen): leak → iOS critical push to the iPhone 16 Pro, iPad and iPad Air + HA persistent
  notification; dry again → normal push + dismiss. Manual run sends a non-critical TEST push.
- **Verified:** no `0x00158d008cd197d8` entity IDs left; device and automation in Kitchen; manual run trace `finished`, no errors (TEST push sent 20:42);
  critical `push` payload renders as intended.
- **Not yet verified:** the TEST push arriving on all three devices; a real leak (wet the contacts) → critical alert, then dry → all-clear; the sensor
  has not reported yet (all entities `unknown` until its first message).

### 92. Leak alert repeats every 10 min while wet (#167, 2026-12-18)

- `kitchen_dishwasher_water_leak_alert`: after the first critical alert, a `repeat` / `while` loop (sensor `on`) waits 10 min and sends another
  critical push, "💧 Still leaking: Kitchen dishwasher … N min since the first alert", to the same three devices. Mode `queued` → `restart`, so the
  dry trigger cancels the loop at once. No cap on the number of reminders.
- **Verified:** config accepted, automation `on`, mode `restart`, export updated.
- **Not yet verified:** reminders on a real leak (keep the contacts wet > 10 min) and that they stop once dry.

### 93. NG Premium: Kitchen dishwasher leak sensor (#167, 2026-12-18)

- `premium/src/config.ts`: new `Room.leaks` (`LeakSensor`: name, `water`, `battery`); Kitchen gets the Dishwasher sensor. `LEAKS` (for Security) is built
  from all rooms; the sensor and `automation.kitchen_dishwasher_water_leak_alert` added to the timeline.
- Kitchen card: **Dishwasher leak** row (Dry / Leak, flashing red / No report yet / Sensor unavailable; time since the last change; battery when < 20 %),
  plus a flashing **Leak** header badge while wet. Security panel: a leak row and the panel badge becomes **Leak** (red, flashing) while wet.
  Timeline: moisture sensors read "detected water" / "dry".
- Deployed with `scripts/deploy-premium.sh` (v=1797598219).
- **Verified:** `npm run build` passes; HA serves `index-CLREW7IR.js`, which contains the leak sensor entity and the new labels.
- **Not yet verified:** how the row and the Leak badges look on the tablet; the sensor still shows "No report yet" until its first message.

### 94. Kitchen dishwasher leak sensor: battery-low alert (#169, 2026-12-18)

- New automation `kitchen_dishwasher_leak_sensor_battery_low_alert` (area Kitchen): `_battery_low` → `on`, or `_battery` below 20 % → normal push to the
  iPhone 16 Pro, iPad and iPad Air with the level and "Replace the CR2032". Once per crossing, no reminders. A first version used a 12 h `last_triggered`
  de-dupe; dropped because a manual test run would have suppressed a real alert.
- The sensor's first report came at 20:47: `water_leak` `off`, `battery_low` `off`; `battery` / `voltage` still `unknown`.
- **Verified:** manual run trace `finished`, no errors (TEST push 21:10); automation `on`, area Kitchen; export matches HA.
- **Not yet verified:** the TEST push on all three devices; a real low-battery report (not testable until the battery is low).

### 95. Leak sensor battery-low alert: daily reminder (#169, 2026-12-18)

- `kitchen_dishwasher_leak_sensor_battery_low_alert`: new `time` trigger at **10:00** (id `daily`) with an `or` condition, so the daily run only sends while
  `_battery_low` is `on` or `_battery` < 20 % ("battery still low"); the first two triggers and manual runs are not affected. Decision: daily reminder (user).
- **Verified:** config accepted and exported; condition logic rendered with a `daily` trigger: blocked now (battery not low), title "battery still low".
- **Not yet verified:** a real 10:00 reminder (needs a low battery).

### 96. Laundry Room leak sensor; offline alert for both leak sensors (#172, 2026-12-18)

- New Aqara SJCGQ11LM `0x00158d008cd19319` joined at 22:21 (interview OK, left and rejoined once at 22:22). Renamed in Z2M to **Laundry Room Leak Sensor**
  (`homeassistant_rename`), device → Laundry room. Entities `binary_sensor.laundry_room_leak_sensor_water_leak`, `_battery_low`, `sensor.laundry_room_leak_sensor_battery`, `_voltage`, `_device_temperature`.
- `laundry_room_water_leak_alert` and `laundry_room_leak_sensor_battery_low_alert`: copies of the two Kitchen automations (read live, IDs and wording replaced), area Laundry room.
- New `leak_sensors_unavailable_alert` (no area): either sensor `unavailable` 5 min → push; back online after ≥ 5 min down → push; 10:00 daily while one is down.
- Z2M `bridge/request/device/options` `availability: {timeout: 180}` on both leak sensors (they check in about every 50 min: the Kitchen sensor reported at 20:47, then its battery at 21:37).
  Backup `/config/zigbee2mqtt/configuration.yaml.bak-20261218-leak-availability`. `zigbee2mqtt/devices-availability.yaml` gets the 2 entries.
- NG Premium: Laundry Room card gets a **Floor leak** row (`leaks`), and the Security panel lists "Floor · Laundry Room". Deployed (`index-BspcmTmK.js`).
- Kitchen dishwasher check: both automations live == repo and `on`. A wet test at 20:43:57 ran the leak branch, and the dry branch ran at 20:47:02, both `finished`.
- **Verified:** no `0x00158d008cd19319` IDs left; device and both room automations in Laundry room; TEST runs of all three new automations `finished`, no errors (22:27:34);
  offline / back-online titles render with the device name; live Z2M availability entries == repo copy (12); the served JS contains the Laundry Room sensor.
- **Not yet verified:** the TEST pushes on the devices; a wet test on the Laundry Room sensor; an offline test (battery out > 3 h); the Laundry Room leak row on the tablet.
- **Incident, 22:28–22:34:** setting the availability option made Z2M re-send HA discovery with an availability topic, which Z2M doesn't publish until a restart.
  HA marked **both leak sensors `unavailable` at 22:28:02**, so leak and battery alerts couldn't fire, and at 22:33:02 `leak_sensors_unavailable_alert` sent two
  false "Leak sensor offline" pushes. Not noticed until the user asked when the sensor last reported (22:34). Z2M restarted with approval
  (`hassio.app_restart` `45df7312_zigbee2mqtt`, 22:34); by 22:34:57 the bridge was `on`, kitchen `off`, laundry `unknown`; at 22:35 both
  `zigbee2mqtt/<name>/availability` were retained `{"state":"online"}`, no MQTT entity unavailable; "back online" pushes at 22:34:50.
  Lesson (CLAUDE.md, `devices-availability.yaml`): get the restart approved before setting availability, and restart straight after.

### 97. Living Room empty-room automation: entity ID without the delay (#177, 2026-12-19)

- The automation waits 10 min since #149, but its entity ID still said `2_min`. Renamed in the entity registry (`config/entity_registry/update` with `new_entity_id`):
  `automation.living_room_no_presence_for_2_min_ceiling_fan_off_tv_sofa_lights_fade_out` → `automation.living_room_no_presence_ceiling_fan_off_tv_sofa_lights_fade_out`.
  The new ID leaves out the delay so it can't go stale again. Automation `id` `living_room_presence_clear_fan_off_lights_fade`, alias, triggers, conditions and actions unchanged.
- README: Automations area table (Living Room row) and the Living Room presence section point at the new ID.
- **Verified:** old ID gone (`states[...]` is none); new ID `on`, area Living Room, `id` attribute `living_room_presence_clear_fan_off_lights_fade`,
  `last_triggered` 2026-12-18 17:05:13 UTC kept; `trace/list` under the new ID returns the 5 stored runs (newest `automation:c1a0`); live config == `automations/living_room_presence_clear_fan_off_lights_fade.yaml`
  (only the repo header comment differs); no other references to the old ID in the repo outside the WORKLOG history. Not triggered on purpose (it would turn off the fan and lights).
- **Not yet verified:** the next real run (room empty 10 min) shows in the logbook and traces under the new ID.

### 98. Master Bathroom motion sensor renamed (#186, 2026-12-29)

- Z2M rename of `0x54ef4410013ddb88` from **Aqara Motion sensor P1** to **Master Bathroom Motion Sensor P1** (`bridge/request/device/rename`,
  `homeassistant_rename: true`). The old name had no room in it, and the sensor sat in the Master Bedroom until #163.
- The 9 entity IDs moved from `*.aqara_motion_sensor_p1_*` to `*.master_bathroom_motion_sensor_p1_*` (occupancy, illuminance, motion_sensitivity,
  detection_interval, trigger_indicator, device_temperature, battery, voltage, update). HA history stays under the old IDs.
- Automations `master_bathroom_motion_lights_on` (trigger) and `master_bathroom_no_motion_lights_off` (trigger + condition) updated via the REST config API,
  descriptions too; exported to `automations/`.
- `dashboards/home.yaml` (7 refs) pushed to `/dashboard-north-gaia`. `premium/src/config.ts` (Master Bathroom `motion`, timeline) updated and built.
- README: Areas & devices row, Master Bathroom automation table and note.
- **Verified:** `bridge/response/device/rename` `status: ok` (13:26:01); same device (`0d193d8a…`, identifier `zigbee2mqtt_0x54ef4410013ddb88`) now named
  Master Bathroom Motion Sensor P1, area Master Bathroom, all 9 new entities in Master Bathroom; no `*aqara_motion_sensor_p1*` entity left in `states`;
  both automations saved (`result: ok`) and `on`, live config == the exports; live North Gaia config has 7 new refs and 0 old ones; `npm run build` passes;
  no old IDs left in the repo outside the WORKLOG history.
- **Not yet verified:**
  - The new entities are `unknown` until the sleepy sensor's next report (it doesn't need to wake for a rename). A first `unknown` → `on` won't
    match the `off` → `on` trigger, so the very first walk-in may not turn the lights on; after the first `off` report it should.
  - No trace yet under the new ID: the automations weren't triggered on purpose (they switch the bathroom lights).
  - NG Premium **not deployed**: `/Volumes/config` wasn't mounted, so `scripts/deploy-premium.sh` wasn't run. Until it is, the Master Bathroom card and
    the timeline point at the old occupancy ID.
  - Real test: walk in with both lights off, Cove LED + Light come on; leave 15 min, both go off.

### 99. Bathroom automations: Meross presence sensor instead of the dead P1 (#188, 2026-12-30)

- The **Bathroom Motion Sensor P1** (`0x54ef4410013de0db`) left the network on 2026-12-25 at 13:25:44 and won't rejoin, even with new batteries
  next to the coordinator; it is probably faulty. Its occupancy was stuck at `off` since 12-25 11:05, so motion no longer turned the lights on and
  the auto-off switched them off 15 min after they came on, even with someone inside.
- Both Bathroom automations now use the Meross presence sensor already in the Bathroom (MS605, Matter, `binary_sensor.bathroom_presence_sensor_occupancy_2`)
  as a stand-in until the P1 is replaced. Updated via the REST config API, everything else unchanged:
  - `bathroom_motion_lights_on`: trigger `off` → `on` on the presence sensor; description updated.
  - `bathroom_no_motion_lights_off`: `no_motion` trigger and the condition on the presence sensor, still `off` for 15 min; description updated.
  - Exported to `automations/`. `bathroom_right_rocker_override` / `_toggle` unchanged (they don't use the P1).
- NG Premium: Bathroom `motion` and the timeline entry in `premium/src/config.ts` switched to the presence sensor; built and deployed.
  `dashboards/home.yaml` has no Bathroom P1 cards (only the Master Bathroom P1), so North Gaia wasn't changed or pushed.
- README: Areas & devices (P1 marked off the network; presence sensor row added), Bathroom automation table and note.
- **Verified:** both POSTs `result: ok`; live config == the exports, with no `bathroom_motion_sensor_p1` reference left; both automations `on`
  (reloaded 08:10:44). At the change the presence sensor was `off` since 12-29 22:46 and LED Cove, Main Light and the right rocker were all `off`,
  so there was nothing for the `no_motion` `for:` trigger to act on and no re-arm was needed; if a light comes on without presence, the 15-min
  `light_on` trigger still covers it. `npm run build` passes; `deploy-premium.sh` ran, the served bundle (`index-FOEQ7nab.js`) holds the presence sensor ID
  and not the P1's.
- **Not yet verified:**
  - Real test: walk in with the lights off, LED Cove + Main Light come on; leave for 15 min, all three go off. No trace yet under the new trigger
    (not triggered on purpose: it switches the bathroom lights).
  - Whether 15 min still suits the Meross sensor's hold time (open question on #188).
  - NG Premium visual check (needs a refresh on the tablet).

### 100. ha-agent container: image and Kubernetes Job (#137, 2026-11-30 to 2026-12-19)

- New `agentic/`: `Dockerfile` (`ubuntu:24.04`, Node.js 22 from NodeSource, Claude Code 2.1.332 pinned, `curl`, `jq`, `gh` from the GitHub CLI
  apt repo, `tini`, non-root `agent` uid 10001), `entrypoint.sh`, `config/` (`.mcp.json` with `${HA_URL}/api/mcp` and no default URL,
  project + user settings, `~/.claude.json` with onboarding/trust, container `CLAUDE.md`), `build.sh` / `push.sh` / `builder.sh`, and
  `k8s/` (Namespace, ConfigMap `HA_URL`, `secret.example.yaml` with placeholders, Deployment, Job). Root `.dockerignore` is an allow-list.
  `.gitignore` adds `agentic/k8s/secret.yaml`, `*.secret.yaml` and `*.ignore` (a real `secret.ignore` was in the tree, untracked).
- Two modes, chosen by the args: `remote` (default, Deployment) runs `claude remote-control --name ha-agent --permission-mode bypassPermissions`
  in `/opt/ha-lab`, with `"agent": "home-assistant"` in the project settings; a request (Job) runs
  `claude -p "<request>" --agent home-assistant --dangerously-skip-permissions`.
- **Remote Control, how it's enabled (evidence):** `claude --help` documents `--remote-control` only as "Start an interactive session", so it
  isn't used with `-p`. `claude remote-control --help` is the headless server. `remoteControlAtStartup: true` is set at **user** scope because
  the CLI ignores `true` in project settings ("repo-scoped settings cannot enable Remote Control; set it at user scope"), and
  `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` is left out (the docs say it disables Remote Control).
  Remote Control refuses the setup-token: in the container `claude remote-control` with `CLAUDE_CODE_OAUTH_TOKEN` exits 1:
  "Remote Control requires a full-scope login token. Long-lived tokens (from `claude setup-token` or CLAUDE_CODE_OAUTH_TOKEN) are limited to
  inference-only". Without any login: "You must be logged in to use Remote Control". So remote mode unsets `CLAUDE_CODE_OAUTH_TOKEN`, checks
  `claude auth status --json`, and **waits** (hint every 60 s) until a claude.ai login exists
  (`kubectl exec … -- env -u CLAUDE_CODE_OAUTH_TOKEN claude auth login`), instead of crash-looping.
- Permissions: `--dangerously-skip-permissions` (user's choice). `claude remote-control` rejects it ("Unknown argument" in its parser), so it gets
  `--permission-mode bypassPermissions`. Deny rules (`git`, `gh pr`/`gh issue`, `env`/`printenv`, `Edit`, `Write`) stay; the CLI's own text:
  bypassPermissions "auto-approves every tool call (except explicit deny rules)". Beyond those, the agent's guardrails are what stop writes.
- The agent is also copied to `~/.claude/agents/`: the project-only copy wasn't found when the working directory wasn't `/opt/ha-lab`
  (`--agent 'home-assistant' not found`). The entrypoint `cd`s to `/opt/ha-lab` and seeds `$HOME` from `/opt/ha-agent/home`, so the root
  filesystem can be read-only (Deployment: `ha-agent-home` PVC for `/home/agent`, emptyDir for `/tmp`; Job: emptyDirs).
- Deployment: 1 replica, `Recreate`, `envFrom` ConfigMap + Secret only, read-only root, no probes (no port or health endpoint to check).
  Job: one request, `backoffLimit: 0`, `restartPolicy: Never`.
- Multi-arch: the `default` / `orbstack` builders use the `docker` driver ("Multi-platform build is not supported for the docker driver"), so
  `builder.sh` creates `ha-agent-builder` (docker-container driver) once. `push.sh [tag]` checks Docker Hub login by registry name only
  (never the credential), pushes `:<tag>` and `:<short sha>` (clean tree), then runs `imagetools inspect`.
- **Model provider (2026-12-19, user's decision):** `-p` runs take the model endpoint from the Secret: `ANTHROPIC_BASE_URL`
  (Anthropic-compatible, Claude Code appends `/v1/messages`) and `ANTHROPIC_AUTH_TOKEN` (sent as `Authorization: Bearer`). The entrypoint sets
  `ANTHROPIC_API_KEY` empty and drops `CLAUDE_CODE_OAUTH_TOKEN`, and a `-p` run without both variables stops with a clear message.
  Remote mode unsets all three, since Remote Control runs on the claude.ai login. This replaces `CLAUDE_CODE_OAUTH_TOKEN` in the Secret and
  an unfinished OpenRouter-only version (key in `OPENROUTER_API_KEY`, endpoint in the ConfigMap). The ConfigMap is back to `HA_URL`, with a
  commented `ANTHROPIC_DEFAULT_HAIKU_MODEL` for endpoints that don't know Claude Code's model names. Committed and merged with `main` (2026-12-19);
  `bash -n` and a YAML parse of the ConfigMap and Secret template pass. Not rebuilt or run yet (Docker/OrbStack not running).
- **Remote Control dropped (2026-12-19, user's decision).** The Deployment on the cluster (`ha-agent`, image from 30 Nov) was in
  CrashLoopBackOff, 5203 restarts in 18 days. Log: `Remote Control did not start: "Enable Remote Control?" got no answer`; the pod has no TTY to
  answer the one-time prompt, so it exited 1 every time. The 30 Nov entrypoint only dropped `CLAUDE_CODE_OAUTH_TOKEN`, so with
  `ANTHROPIC_AUTH_TOKEN` in the Secret the wait-for-login loop passed straight to `remote-control`.
  Remote Control needs a claude.ai login and the user wants Claude Code on the env endpoint, so it's gone: the entrypoint has only the request and
  `claude <args>` modes (no default; no args exits 64), `remoteControlAtStartup` is removed, the image sets `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1`,
  and `k8s/deployment.yaml` and `k8s/pvc.yaml` are deleted. `tini` stays as PID 1.
- **Rebuilt and pushed (2026-12-19):** `melvinlee/ha-agent:latest` and `:1f31255`, index `sha256:f37f6009…`, `linux/amd64` + `linux/arm64`.
  Local smoke test (read-only root, tmpfs home): no args → usage, exit 64; no env → "missing HA_URL HA_TOKEN ANTHROPIC_BASE_URL ANTHROPIC_AUTH_TOKEN",
  exit 64; uid 10001; entrypoint `tini -- ha-agent`, no default CMD; `claude mcp list` → `home-assistant … ✔ Connected`. `docker history`: no token values.
- **Why `~/.claude.json` is seeded:** without it `claude -p` prints "Ignoring 13 permissions.allow entries from .claude/settings.json: this workspace
  has not been trusted", so the project settings in `/opt/ha-lab` don't fully apply. `projects["/opt/ha-lab"].hasTrustDialogAccepted: true` is what
  turns them on; `hasCompletedOnboarding` skips first-run setup. `claude mcp list` works either way. The MCP server itself runs in HA; the image only
  has the client config.
- **Sandbox (2026-12-19).** Namespace: Pod Security `restricted` (enforce/warn/audit). New ServiceAccount `ha-agent`, no token, no RBAC. Job: CPU limit 1,
  image pinned by digest. `networkpolicy.yaml`: a NetworkPolicy with no ingress, plus a CiliumNetworkPolicy for egress: DNS to CoreDNS only for
  `llm-gateway.aisg.sg`, `api.github.com`, `github.com`; TCP 80 to `192.168.1.40`; TCP 443 `toFQDNs` for those three names. A first version allowed
  443 to any public address; the user narrowed it to the model gateway and GitHub. `gh issue` taken off the deny list (user: `gh` for issues).
  `job-escape-test.yaml` runs the same pod spec with a script. Image rebuilt and pushed: `:08db2ab`, `sha256:488cb99f…`, amd64 + arm64.
- **Escape test (2026-12-19, live on the cluster): first run 17 of 18 PASS.** uid 10001, CapEff 0, NoNewPrivs 1. Blocked: write to `/`, service-account token,
  sudo/su, API server `10.96.0.1:443`, Talos API `192.168.1.50:50000`, kubelet `192.168.1.55:10250`, router `192.168.1.1`, HA on `:8123`,
  `169.254.169.254`, CoreDNS pod direct, `http://example.com`, DNS for `example.com`, `https://1.1.1.1`. Open: DNS for the gateway, HA on `:80`,
  `https://llm-gateway.aisg.sg`, `https://api.github.com`. **FAIL: `HA_TOKEN` in the Secret gets 401 from HA** (the network is fine: `/` returns 200),
  so the token was expired or revoked. **Rerun after the user replaced `HA_TOKEN` (same token as `.envrc`): 18 of 18 PASS.** The CNP's status shows `Valid: False` ("FQDN regex compilation LRU not yet initialized"), but the test shows it enforced.
- **First real request (2026-12-19, Job `ha-agent`, image `:08db2ab`, model via `llm-gateway.aisg.sg`):** "What is the Bedlamp's state and brightness?
  Read only, change nothing." Completed in about 8 s. Answer: `light.bedlamp` (Master Bedroom) on at 171/255 (about 67 %), read with the MCP template
  tool. Live HA agreed (on, 171, Master Bedroom); `last_changed` 05:04:43 UTC, before the Job, so nothing was changed.
- **Daily report (2026-12-19).** New container agent `ha-daily-report` (`agentic/config/agents/`, not in the repo's `.claude/agents/`:
  the `home-assistant` agent forbids `gh issue`), entrypoint `--agent <name>`, CronJob `ha-agent-daily-report` (08:00 SGT) applied on the cluster,
  GitHub label `agent-report` created. First manual run (14:39, about 58 s): 3 items: Laundry Room leak sensor unavailable since 14:22 (urgent),
  `button.living_room_qrevo_2_breeze_after_meals` unavailable since 12-11, Bedroom Mini Switch 14 % (CR2032); updates for Bambu Lab and SLZB-MR5U
  core firmware. A time-sensitive push went to the iPhone. Wrong in that run: a UTC time labelled SGT, a guessed "5x in 24h" flap count in the push,
  and kitchen "unavailable episodes" that were the Z2M restart. Fixed with `ha-offline-spells` (only spells of 10 min or more; laundry: 2, 01:34 for
  587 min and since 14:22; kitchen: 0), a fixed battery template and SGT/accuracy rules; image `:65a848d` (`sha256:3e6c03de…`) pinned in all three
  manifests. **GitHub failed: `GH_TOKEN` gets 401**, so no issues were filed.
- **Second manual run (21:21, image `:65a848d`, 37 s):** report correct against live HA: Qrevo "after meals" button unavailable since 12-11 23:45 SGT,
  Bedroom Mini Switch 14 %, laundry leak sensor back (`off` since 14:53) but flapping (01:34 for 587 min, 14:22 for 21 min), kitchen 0 spells, no updates
  pending (both had been installed), no automations off. Times now SGT. Still wrong: the push title said "2 items" for 3. GitHub still 401.
- **Verified:**
  - Native arm64 image builds and loads; the multi-arch build (`linux/amd64,linux/arm64`, no push) succeeds. `claude --version` ran in both legs (amd64 under emulation).
  - `claude mcp list` in the container (HA_URL `http://192.168.1.40`, HA_TOKEN from `.envrc`): `home-assistant … ✔ Connected`
    (scope: project `.mcp.json`). A wrong token gives HTTP 401.
  - `--agent nope` lists `home-assistant` from both `/opt/ha-lab` and `/home/agent`, including through the entrypoint with `--read-only`.
  - `-p` path with a fake `CLAUDE_CODE_OAUTH_TOKEN` (read-only root): the CLI starts, loads the agent and stops at `401 OAuth access token is invalid`.
  - Remote mode without a claude.ai login (read-only root): stays **Up** and logs the login hint (the earlier exec-only version exited 1).
  - Entrypoint errors: missing `HA_URL` / no Claude token give clear messages.
  - Image: uid 10001; `docker history` and the exported filesystem have no `HA_TOKEN` / `GH_TOKEN` value, no JWT prefix and no `sk-ant-`/`ghp_`
    strings in `/home` or `/etc`; TruffleHog on `/home` + `/etc`: 0 findings. `pre-commit run --files` (gitleaks, TruffleHog, YAML/JSON): passed.
  - Shell scripts pass shellcheck 0.10.0. `kubectl apply --dry-run=client` passes for all manifests (the namespace, ConfigMap, Secret, Job and
    Deployment already exist on the cluster: "configured").
  - `DRY_RUN=1 agentic/push.sh` prints the buildx `--push` and `imagetools inspect` commands.
- **Not yet verified:**
  - A real `claude -p` request through the agent with `ANTHROPIC_BASE_URL` + `ANTHROPIC_AUTH_TOKEN`, then one change with the user's OK.
  - The image rebuilt with the provider change.
  - Remote Control end to end: `claude auth login` in the pod, the server starting, a session from claude.ai/code using the agent; whether
    the one-time "Enable Remote Control?" prompt blocks a server with no TTY.
  - Whether deny rules hold under bypassPermissions in practice (only the CLI's text, no live test).
  - The push (`agentic/push.sh`) and the pods on the cluster.
  - After OrbStack was restarted (it had stopped during the build), containers couldn't reach `192.168.1.40` (internet was fine), so the last
    `claude mcp list` timed out. The earlier `✔ Connected` was before that.

### 101. ha-agent: update-check skill and 20:00 CronJob (#192, 2027-01-01)

- **Skill** `agentic/config/skills/ha-update-check/SKILL.md` (the user chose a skill over a second agent). It reads every `update.*` that is `on`
  (skipped versions left out), fetches each release's notes from GitHub without a token (`GH_TOKEN` gets 401), writes 2 to 3 lines per update and a
  verdict: **Update now** (security fix, fix for a problem seen here, patch with nothing breaking for this house) or **Wait** (pre-release, beta or
  `experimental` build even when GitHub doesn't flag it, `.0` release, breaking changes needing config work, SLZB coordinator firmware). One push,
  "⬆️ HA updates: N", where N is counted from the lines actually written (the daily report miscounts; not copied). No push when nothing is pending.
  Read-only: `notify.mobile_app_melvin_iphone_16_pro` is the only action; never `update.install`/`skip`. `dry-run` in the request skips the push.
  Release-notes map: Core/OS/Supervisor in `home-assistant/*`, the Z2M app via `zigbee2mqtt/hassio-zigbee2mqtt` → `Koenkk/zigbee2mqtt`,
  others from `release_url`; SLZB firmware has no GitHub notes. GitHub release notes only: `networkpolicy.yaml` unchanged. The daily report keeps its updates line.
- **Image**: the Dockerfile copies `agentic/config/skills/` to `/opt/ha-lab/.claude/skills/`, `/opt/ha-agent/home/.claude/skills/` and
  `/home/agent/.claude/skills/`; the entrypoint seeds `~/.claude/skills/` into the emptyDir `$HOME` like the agents.
- **Invocation**: the CronJob passes `--agent home-assistant /ha-update-check`. In `claude -p` (2.1.332) the CLI expands `/ha-update-check` into the
  skill body (`<command-name>/ha-update-check</command-name>`, `<command-args>`, "Base directory for this skill: /home/agent/.claude/skills/ha-update-check")
  before the first model request, even with `--agent` and without the `Skill` tool in the agent's tool list. `project-settings.json` denies no `Skill`.
- **CronJob** `agentic/k8s/cronjob-update-check.yaml`: `ha-agent-update-check`, `0 20 * * *`, Asia/Singapore, same pod spec, Secret, ConfigMap,
  resources and deadline as the daily report. Image still the #137 digest with a TODO: the user pushes the new image.
- Pending on 2027-01-01, checked against GitHub by hand (what the first run should say):
  - Zigbee2MQTT 2.14.4-1 → 2.15.0-1: the app release only bumps Z2M to `2.15.0`; `Koenkk/zigbee2mqtt` 2.15.0 is features, Aqara/IKEA converter
    fixes, no breaking section. A `.0` release → **Wait**.
  - SLZB-MR5U Zigbee firmware 20251218 → 20260416: no GitHub notes; coordinator firmware → **Wait**.
  - Bambu Lab v3.0.2 → v3.0.3-experimental5: GitHub `prerelease: false`, but `experimental` and a "SEMI-BREAKING" cache rewrite → **Wait**.
- **Verified:**
  - `agentic/build.sh --load` (native arm64, tag `192-dev`) builds; `SKILL.md` is at all three paths in the image, and in `~/.claude/skills/`
    after the entrypoint runs with a tmpfs `$HOME`.
  - Skill expansion with `ha-agent "/ha-update-check dry-run"` against a fake local model endpoint (no real tokens): the first request carries the
    skill body and `dry-run` as args, with the home-assistant agent's system prompt.
  - `kubectl apply --dry-run=client -f agentic/k8s/cronjob-update-check.yaml` passes.
- **Not yet verified:**
  - Image pushed (the user runs `agentic/push.sh`), digest pinned in both CronJobs, both applied.
  - A manual run (`kubectl -n ha-agent create job --from=cronjob/ha-agent-update-check …`): the skill loaded in the log, the summary against the
    real release notes, unauthenticated GitHub calls from the pod, and the push on the iPhone (title count = lines).
  - The first scheduled 20:00 run.

### 102. Living Room Cabinet LED schedule: 06:45 on, 07:30 off, weekdays only (#194, 2027-01-02)

- **Live HA**: `automation.living_room_cabinet_led_daily_schedule` (id `living_room_cabinet_led_schedule`, area Living Room) updated in place via
  `POST /api/config/automation/config/living_room_cabinet_led_schedule`. Triggers `06:45:00` (`id: on`) and `07:30:00` (`id: off`), was 08:30 / 09:30 every day.
  New condition `time` with `weekday: [mon, tue, wed, thu, fri]`. Description updated. Id, alias, target `light.living_room_cabinet_led`, `choose` and mode `single` unchanged.
- **Repo caught up with live**: #131 retargeted the automation to `light.living_room_cabinet_led` and changed its id in HA, but its branch was never merged,
  so the repo still had `automations/living_room_display_led_schedule.yaml` (old id, old target). Exported to `automations/living_room_cabinet_led_schedule.yaml`
  and removed the stale file. README: file map, Cabinet LED device row, Living Room automations list and the section (now "Living Room: Cabinet LED weekday schedule";
  the "broken since #129" note is gone).
- **Master Bedroom Bedroom Spotlight added** (user request, same session): the `on` branch now also runs `switch.turn_on` `switch.master_bathroom_switch_left`
  (the Master Bathroom Switch left rocker, which powers the T3; the switch is mounted by the bedroom), waits up to 60 s for `light.bedroom_spotlight` to be reachable,
  then turns it on; the `off` branch turns off both lights and leaves the relay on. Which rocker powers the T3 was checked from history: `sensor.bedroom_spotlight_device_temperature`
  reported only while that relay was on (on 10:47:57 → first report 10:48 at 32 °C on 2026-12-29, off 13:22:16 → last report 13:17; on 21:23:30 → report 21:23 on 2027-01-02),
  and no Bedroom Switch rocker matched. The user confirmed the switch (option 1).
- **NG Premium**: `premium/src/config.ts` timeline list named `automation.living_room_display_led_daily_schedule`; now `automation.living_room_cabinet_led_daily_schedule`.
  `npm run build` passes. **Not deployed**: `/Volumes/config` was not mounted.
- **Verified:**
  - GET of the config returns the new triggers, the weekday condition and the unchanged target; `automation.living_room_cabinet_led_daily_schedule` is `on`, area Living Room.
  - Weekday condition on a Saturday: `automation.trigger` with `skip_condition: false` at 22:27 on Sat 2027-01-02 → trace `eefbb70b70a77d846931c0d40326b895`,
    `last_step` `condition/0`, `script_execution` `failed_conditions`; `light.living_room_cabinet_led` stayed `off`.
  - The old schedule still worked on 2027-01-02 under the new target: traces `7df3be1d…` (08:30, `choose/0`, turn on) and `ee3bae1d…` (09:30, `choose/1`, turn off), both `finished`.
- **Not yet verified:**
  - First weekday run: Monday 2027-01-04, 06:45 on and 07:30 off (traces, LED on/off in the cabinet; Bedroom Spotlight on after the relay, then off; relay stays on).
  - The spotlight branch (relay on → wait → light on) has not run yet; tonight's manual trigger stopped at the weekday condition.
  - No run on Saturday 2027-01-09 / Sunday 2027-01-10 at 06:45 (traces should show `failed_conditions`, or none if HA skips them).
  - NG Premium deploy and the automation showing in the events timeline.

## Open items

**Cabinet LED weekday schedule (#194)**
- [x] Live automation: 06:45 / 07:30, Mon–Fri condition; exported; README; `premium/src/config.ts` fixed and built.
- [ ] Deploy NG Premium (`scripts/deploy-premium.sh`, needs the Samba mount).
- [ ] Monday 2027-01-04: Cabinet LED and Bedroom Spotlight on at 06:45 (relay first), both off at 07:30 (traces).
- [ ] Weekend 2027-01-09/10: no run.
- [ ] Remove the stale #131 worktree and branch `feature/131-cabinet-led-online-schedule`.

**ha-agent update check (#192)**
- [x] Skill, Dockerfile, entrypoint, `cronjob-update-check.yaml`; local build and skill expansion checked.
- [ ] Push the image (`agentic/push.sh`), pin the digest in both CronJobs, apply both.
- [ ] Manual run: skill loaded, summary matches the release notes, one push with a matching count.
- [ ] First scheduled run at 20:00 SGT.

**ha-agent container (#137)**
- [x] `HA_TOKEN` in the Secret replaced; `job-escape-test.yaml` 18 of 18 PASS.
- [ ] Optional: switch `HA_TOKEN` to a token from a dedicated non-admin HA user (it's the same token as `.envrc` now).
- [ ] `GH_TOKEN` gets 401 from GitHub: replace with a fine-grained token (repo `melvinlee/ha-lab`, Issues read/write). Drop the unused `CLAUDE_CODE_OAUTH_TOKEN`.
- [ ] Daily report: check the 08:00 run on 2026-12-20 (fixed numbers, issues filed once `GH_TOKEN` works).
- [ ] Laundry Room leak sensor flaps (offline 01:34–11:22 and from 14:22 on 2026-12-19): check its Zigbee route / add a router nearby.
- [x] A real `claude -p` read through the Job via `llm-gateway.aisg.sg` (Bedlamp state, matches live HA).
- [ ] One change through the Job, with the user's OK.
- [ ] Optional: gVisor/Kata RuntimeClass for kernel isolation. Delete the unused `ha-agent-home` PVC if its contents aren't needed.

**Bathroom automations on the presence sensor (#188)**
- [x] Both automations use `binary_sensor.bathroom_presence_sensor_occupancy_2`; NG Premium deployed.
- [ ] Walk in with the lights off: LED Cove + Main Light on; leave 15 min: off.
- [ ] Decide whether 15 min suits the Meross hold time.
- [ ] Replace the P1, then switch both automations back.

**Master Bathroom motion sensor rename (#186)**
- [x] Renamed in Z2M; 9 entity IDs now `*.master_bathroom_motion_sensor_p1_*`; automations, North Gaia updated.
- [ ] Deploy NG Premium (`scripts/deploy-premium.sh`, needs the Samba mount).
- [ ] Sensor reports under the new IDs (not `unknown`).
- [ ] Walk in with both lights off: Cove LED + Light on; a trace appears under the new trigger.

**Living Room empty-room automation entity ID (#177)**
- [x] Renamed to `automation.living_room_no_presence_ceiling_fan_off_tv_sofa_lights_fade_out`.
- [ ] Next real run (room empty 10 min) appears under the new ID in the logbook and traces.

**Laundry Room leak sensor + offline alert (#172)**
- [x] Z2M restart (22:34) → `zigbee2mqtt/<leak sensor>/availability` published `online` for both.
- [ ] TEST pushes (22:27) on all three devices.
- [ ] Wet the Laundry Room sensor: critical alert, all-clear when dry.
- [ ] Offline test: battery out > 3 h → "Leak sensor offline" push; battery back → "back online".

**Leak sensor battery-low alert (#169)**
- [ ] TEST push (21:10) showed on the iPhone, the iPad and the iPad Air.
- [ ] `sensor.kitchen_dishwasher_leak_sensor_battery` reports a level (was `unknown` on 2026-12-18).

**Kitchen dishwasher leak sensor (#167)**
- [ ] TEST push (20:42) showed on the iPhone, the iPad and the iPad Air.
- [ ] Wet the sensor contacts: critical alert on all three; dry them: all-clear push, HA notification dismissed.
- [ ] Critical Alerts allowed for the HA Companion app on each device.
- [ ] NG Premium: Kitchen card and Security panel show Dry, then a flashing Leak while wet (tablet).
- [ ] Wet > 10 min: a "Still leaking" reminder every 10 min; they stop once dry.

**North Gaia Master Bathroom section (#165)**
- [ ] Check the section on the tablet and a phone.

**Master Bathroom (#163)**
- [ ] Walk in: Cove LED + Light come on; leave 15 min: both go off (the T3 rocker stays on).
- [ ] Check the Master Bathroom card on the tablet.
- [x] Aqara Motion Sensor P1 moved to the Master Bathroom area (entity IDs kept; renamed to Master Bathroom Motion Sensor P1 in #186).

**HomeKit Dining on the Living Room bridge (#161)**
- [ ] Dining Spotlights, Dining Switch Spotlight and Dining Table appear in the Apple Home app (no re-pairing); move them to the Dining Room there.
- [ ] Each one switches from the Home app; with the Spotlight rocker off, the Dining Spotlights tile stops responding until it is turned back on.
- [ ] Dining slider automation and `scene.back_home` still behave after a light is switched from Apple Home.

**Z1 Pro overload warning (#159)**
- [ ] The TEST notification from 14:09 showed on the iPhone, the iPad and the iPad Air.
- [ ] Check the traces after a few days for false alarms (e.g. switch-on surges or temperature spikes).
- [ ] Optional: confirm the current limit (1.4 A, derived) if Aqara publishes a current rating.

**HomeKit Bathroom bridge (#157)**
- [ ] Pair HASS Bridge 2D in the Apple Home app; it shows 3 accessories (bridge + LED Cove + Main Light).
- [ ] LED Cove and Main Light each switch on/off from the Home app.
- [ ] Motion automations still behave when a light is switched from Apple Home (on from Apple Home with nobody there → off after 15 min; motion still turns them on).

**HomeKit Living Room bridge (#155)**
- [ ] Pairing in Apple Home: confirm it is the user who paired HASS Bridge ID, and the bridge shows 4 accessories.
- [ ] Fan rocker, Sofa Spotlights, TV Spotlights and Sofalamp each work from the Home app.
- [ ] WB:21065 / TS:21066 bridges: confirm they were removed on purpose.

**Away scene keeps the rockers on (#153)**
- [x] `scene.away`: TV Light and Dining Walkway rockers removed, `light.walkway_spotlights` off added (23 entities).
- [ ] Run Away once and check every light is off (logbook), TV and Walkway Spotlights included.
- [ ] Decide: should `living_room_walkway_motion_lights` skip while away? With the rocker on, motion (robot vacuum) lights the walkway and the clear leaves it at 20 % until midnight.

**Living Room presence → fan and lights (#146)**
- [x] Walk test (partial): `_occupancy_2` went on when the user sat down and off when they left; `_3` / `_4` stayed off.
- [ ] Sit-still test: `_occupancy_2` stays `on` while someone sits on the sofa for 10+ min (else the lights fade on people watching TV). Also decides whether the 10 min wait (#149) is enough; tracked in #148 item 7.
- [x] Leave the room: after 2 min the Ceiling Fan goes off and the lights go off (21:11:49).
- [x] Leave the room again after the fix: TV / Sofa Spotlights fade to 1% then off (23:47:51 and 00:11:19, user: dims smoothly).
- [x] Walk in with the lights off: the arrive automation ran at 23:49 (lights up, fan on); skipped while the lights were already on (00:04-00:08).
- [x] Empty wait now 10 min (#149): verified 2026-12-10, sensor off 12:21:26 → automation ran 12:31:26 (trace `automation:121f`).
- [ ] Decide: gate the arrive automation on `sensor.living_room_presence_sensor_illuminance` in daylight? (deferred by the user, 8 Dec)

**Kitchen Switch 1 4th rocker → Kitchen Cleaning (#138)**
- [ ] Press while the robot is cleaning: stops at the docked/idle condition.
- [ ] Second press within 10 min of a start: stops at the cooldown.
- [ ] Press after 21:00: stops at the time condition.
- [ ] Double press between 08:00 and 21:00 starts Kitchen Cleaning (trigger is now `double_wireless`).
- [ ] `click_mode: multi`: is the bottom rocker (Main Light) noticeably slower? If so, decide between the delay and going back to a single press.

**Scenes (#132)**
- [x] Away: Bedroom Spotlight, Curtain LED and Cabinet LED added (#134, step 77).
- [ ] Away turn-off sequence (planned, `scenes/README.md`): needs a script with the 2 s delays; decide where the Walkway Spotlights go (step 1 or 2).
- [ ] Away and Goodnight don't follow the lights-before-rocker rule of thumb yet.
- [ ] Run Away once, including while a Matter LED is unavailable (turns the whole house off: user's go-ahead first). Now the 23-entity version (#153), same test as the #153 item.

**Curtain LED / Cabinet LED (#129)**
- [ ] Power-cycle the Curtain LED at the wall: comes back on at 80 % / 3500 K (~3508 K).
- [ ] Decide whether a plain turn-on should also reset the colour to 3500 K (today it keeps the last swatch until power is cut); that would need an automation.
- [ ] Tablet: Curtain LED tile in the Master Bedroom card and the renamed Cabinet LED tile in the Living Room card.
- [ ] Cabinet LED unavailable on Thread (since 21:09 on 2026-11-27): bring it back, then check its power-on settings.
- [x] `automation.living_room_display_led_daily_schedule` targets the gone `light.living_room_display_led`: retargeted to `light.living_room_cabinet_led` live in #131 (now `automation.living_room_cabinet_led_daily_schedule`), exported in #194.

**Dining Switch slider → Spotlights (#127)**
- [x] Slide with the fixed step cap: a quick lift-and-slide no longer jumps the lights to nearly full (2026-11-26 09:30).
- [x] Slide up from off turns all three on together; the offset stays below 100 % (2026-11-26 09:30).
- [ ] A slide down turned the Dining Spotlights off, then the next queued step turned them back on at 1 % (09:30:11). Fix if it recurs: on `slider_down`, target only groups that are on, so a slide down never turns a group on.
- [ ] The Bedroom and Living Room sliders use the uncapped speed; check whether they show the same bogus-speed jump and apply the same cap if so.

**Secret scanning (#125)**
- [ ] First weekly full-history run of `secret-scan.yml` (Mondays 03:17 UTC) passes.
- [ ] A manual `workflow_dispatch` full-history run passes.

**Zigbee migration to the SLZB-MR5U (#105)**
- [ ] Sofalamp and the **Master Bedroom** Aqara Motion sensor P1 `0x54ef4410013ddb88` are back on the network (map 10:42, step 68); check their entity IDs and test them. The P1 hangs off Sofa Spotlight 2 at lqi 24.
- [x] TRADFRI re-paired and tested 2026-11-24 (single = LED Cove, double = Bedlamp), step 69. Battery level still to read; 30 % before.
- [ ] Bedroom Mini Switch (was TRADFRI, step 70): press-test on the new topic and check the Bedlamp's 3 s fade.
- [ ] Re-read the Dining Switch operation modes; press-test the Kitchen Switch 2 right rocker.
- [x] Bathroom Motion Sensor P1 re-paired and configured; walk-in verified (22:29).
- [ ] Bathroom Motion Sensor P1 battery reads 0 % (2800 mV) since the re-pair: recheck after its next report; replace the batteries if it stays low.
- [x] Stale references: North Gaia System view moved to `living_room_slzb_mr5u_*`; bridge entity renamed back to `binary_sensor.zigbee2mqtt_bridge_connection_state` (#107).
- [x] **Office Mini Switch** (was Aqara E1 Switch, #111) back online 2026-11-24 without a re-pair; single = off / double = on verified 07:27.
- [ ] **Always-on router** near the Office/Bathroom: the SLZB-06 in router mode, or a Zigbee smart plug (step 58). Partly covered by the Walkway Spotlights and Bedroom Spotlight while their rockers are on (step 68); Away no longer turns the Walkway rocker off (#153).
- [ ] Display LED (now Cabinet LED, #129) unavailable on Thread; Spotlight T3 named Bedroom Spotlight (#117), reachable 10:26, NG Premium tile; MR5U firmware channel `dev`.
- [x] Docs: CLAUDE.md, README, `zigbee2mqtt/app-config.yaml` (#107).

**Living Room walkway (#114)**
- [x] Power: Dining Switch top rocker; `power_outage_memory` on; availability timeout 5 set (step 61).
- [x] Motion automation + midnight off created; clear → 20 % verified 09:46.
- [x] Walk-in → 80 % / 3508 K verified 09:55:23.
- [ ] 00:00 off; a clear between 00:00 and 07:00 → off.
- [ ] Fade visible on the bulbs (2 s up, 5 s down / off), step 63. Automation runs on real motion are clean (step 67).
- [ ] Door open with the Walkway rocker off powers it first (step 64).
- [x] NG Premium Living Room tile (step 62). [ ] Tablet check; North Gaia tile if wanted.

**Bedroom Spotlight (#117)**
- [x] Which rocker powers it: Master Bathroom Switch left (`switch.master_bathroom_switch_left`), confirmed from the T3 temperature reports in #194.
- [ ] Set power-on behaviour (e.g. `previous`).
- [ ] Tablet: Bedroom Spotlight tile in the Master Bedroom card.

**Display LED colour presets (#103)**
- [ ] Tablet: the 3 colour swatches show under the Display LED slider and read as amber / warm / cool, a tap changes the colour, and the active one is highlighted.

**Display LED schedule (#101)**
- [x] On at 08:30 and off at 09:30: traces on 2027-01-02 (times moved to 06:45 / 07:30 weekdays in #194).
- [ ] Display LED tile in the NG Premium Living Room card on the tablet.

**Junior Bedroom sensor (#96)**
- [ ] Battery and voltage report (next full report from the sensor).
- [ ] Tablet: Junior Bedroom card shows and the Indoor KPI says "Average of 2 room sensors".

**Living Room Switch slider → Sofalamp (#78)**
- [ ] Strip taps often arrive as tiny slides, `slider_hold` or `single_wireless`: decide whether to also map `slider_hold`, or rely on sliding for on/off.
- [ ] Confirm Q3: a tap turns it on at the last level.
- [ ] Run the final Movie once from the 4th rocker, ideally with the TV Light rocker off (TV Spotlights should come up at 50%) and check the NG Premium Movie hint.

**Laundry Light / washer energy (#60)**
- [ ] Washer energy: did `sensor.laundry_room_washer_energy` move after the 07:49 cycle? If not, find another way to meter the washer.
- [x] Laundry Light turned itself off at ~07:59:52, 10 min after the cycle (verified 2026-11-19).

**Front door / Back Home (#32)**
- [ ] Open and close the front door once so the sensor reports (entities read `unknown` until then).
- [ ] Test the real flow: TV Spotlights off, open the door → fan, TV + Dining Spotlights on at 3500 K / 50%.
- [x] Z2M availability for the 7 spotlights (#35)

**Dining Room (#25)**
- [ ] Check the 3 bulbs physically and the Dining tiles/card on both dashboards.
- [ ] Toggle the center rocker off/on once and confirm the bulbs return at their last state.
- [ ] Decide on automations for Walkway / Dining Table (e.g. presence), if any.

**Living Room spotlights (#23)**
- [ ] (#29) In the room: TV Spotlights and Sofa Spotlights each switch the correct pair after the swap.
- [ ] Check the 4 bulbs physically (3500 K, 50%, groups switch together) and the tiles on both dashboards.
- [ ] Optional: power-cycle to confirm power_outage_memory.

**Repo setup (issue #10)**
- [ ] New Claude Code session: check each skill triggers on a natural request.
- [ ] Optional: gitleaks in GitHub Actions on push/PR.

**Laundry Room (#47)**
- [ ] #62: check the running animation during a real cycle (and on the tablet).
- [ ] Check the card during a real washer/dryer cycle (energy today rises from 0).
- [x] "Cycle finished" notification to iPhone + iPad, plus the Laundry Light (Kitchen Switch 2 left, renamed in #60) on for 10 min (overlap between machines accepted).

**NG Premium (issue #3)**
- [ ] Visual QA on the 10" landscape tablet and a phone (Day and Night).
- [ ] Confirm the Day/Night switch changes the whole page (reported broken; selected-state visibility fixed, awaiting re-test).
- [ ] Test each scene, the Roborock routines, and the bus cards (red flash under 5 min).
- [ ] Decide whether Movie should pause the no-motion auto-off.
- [ ] PR `feature/3-premium-dashboard` → `main` after PR #2 is merged.

**Master Bedroom (issue #1 / PR #2)**
- [x] ~~Test motion → Main light on~~: fired 12:56:17. Still to check: auto-off after leaving (~5–6 min).
- [x] ~~Consider a darkness/night condition for motion → Main light~~: motion automations removed (#70).
- [ ] Merge PR #2 (closes issue #1).
- [x] TRADFRI firmware update (v587290161 → v604241926, adds double-click). Done 2026-11-16.

**Office**
- [ ] Drybox at ~50% RH (58% earlier): replace/recharge the desiccant. Adjust the thresholds in `dashboards/home.yaml` if your target differs.
- [ ] Test E1 **single** (off) and **double** (on) presses after the v3 change.
- [ ] Optional: turn on Z2M **experimental event entities** so wireless buttons get a press entity for the dashboard (restarts Z2M).

**General**
- [ ] **Automatic backups aren't configured.** All backup sensors read `unknown` (Settings → System → Backups).
- [ ] HA backup of `configuration.yaml` before the REST change is on HA as `configuration.yaml.bak-20261116`. Delete it once things are stable.
- [ ] Assign `media_player.shield` to an area (e.g. Living Room). Kitchen has no devices yet.
- [ ] Optional: expose more entities to Assist (Settings → Voice assistants → Expose) so voice/`GetLiveContext` can see them.
- [ ] Optional: restart the audio plugin (`ha audio restart`) if local audio is used.
