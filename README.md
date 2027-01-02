# ha-lab

[![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.11-41BDF5?logo=homeassistant&logoColor=white)](https://www.home-assistant.io/)
[![Zigbee2MQTT](https://img.shields.io/badge/Zigbee2MQTT-SLZB--06-FFC135?logo=zigbee&logoColor=black)](https://www.zigbee2mqtt.io/)
[![Claude Code](https://img.shields.io/badge/Claude%20Code-MCP-D97757?logo=claude&logoColor=white)](https://claude.com/claude-code)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](premium/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](premium/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](premium/)
[![pre-commit](https://img.shields.io/badge/pre--commit-gitleaks%20%2B%20trufflehog-FAB040?logo=pre-commit&logoColor=white)](.pre-commit-config.yaml)
[![Last commit](https://img.shields.io/github/last-commit/melvinlee/ha-lab)](https://github.com/melvinlee/ha-lab/commits/main)
[![Open issues](https://img.shields.io/github/issues/melvinlee/ha-lab)](https://github.com/melvinlee/ha-lab/issues)
[![Open PRs](https://img.shields.io/github/issues-pr/melvinlee/ha-lab)](https://github.com/melvinlee/ha-lab/pulls)

Claude Code ↔ Home Assistant (http://ha.home, 192.168.1.40) via HA's built-in
**Model Context Protocol Server** integration (streamable HTTP at `/api/mcp`).

**What's been done, current state and open items: [docs/WORKLOG.md](docs/WORKLOG.md).**

| Path | Contents |
|---|---|
| `.claude/skills/` | Project agent skills: ha-zigbee-device, ha-automation, ha-scene, ng-premium-deploy, sleepy-device-settings, issue-workflow |
| `.claude/agents/pr-reviewer.md` | Project subagent (Sonnet, read-only): "review PR #N" checks the diff against the issue, live HA and repo conventions, then reports a verdict |
| `.claude/agents/home-assistant.md` | Project subagent (Haiku): operates live HA on request (brightness, colour temperature, on/off, scenes, reading states). MCP first, REST API fallback; never edits repo files or commits; asks before Away and restarts |
| `CLAUDE.md` | Guidance for Claude Code: commands, architecture, gotchas, conventions |
| `README.md` | Setup and reference (areas/devices, MCP, Zigbee/MQTT, automations, dashboard, scripts, workflow) |
| `docs/WORKLOG.md` | Dated log of changes, findings and open items |
| `docs/HomeKit.md` | HomeKit Bridge entries: where HA keeps them, settings, filter and the entities each bridge shares with Apple Home (#155, #157, #161) |
| `dashboards/home.yaml` | Lovelace dashboard (phone + 10" landscape tablet) |
| `automations/office_e1_switch_light_on.yaml` | Office Mini Switch: single toggles the main light, double toggles the ring (#122), exported from HA |
| `automations/master_bedroom_tradfri_button.yaml` | Bedroom Mini Switch → LED Cove toggle, exported from HA |
| `automations/master_bedroom_tradfri_double_click.yaml` | Bedroom Mini Switch double-click → Bedlamp toggle (3 s fade), exported from HA |
| `automations/kitchen_*.yaml` | Kitchen: Switch 1 bottom → Main Light, Main Light status mirror, presence lights, Switch 1 4th rocker → Roborock Kitchen Cleaning, dishwasher water leak alert (#167) and its battery-low alert (#169), exported from HA |
| `automations/master_bedroom_slider_dims_bedlamp.yaml` | Z1 Pro slider → Bedlamp brightness, exported from HA |
| `automations/bathroom_motion_lights_on.yaml`, `bathroom_no_motion_lights_off.yaml` | Bathroom motion on / 15-min auto-off, exported from HA |
| `automations/master_bathroom_motion_lights_on.yaml`, `master_bathroom_no_motion_lights_off.yaml` | Master Bathroom motion on / 15-min auto-off (#163), exported from HA |
| `automations/office_scene_schedule.yaml` | Office hour / After office by time and on light-on, exported from HA |
| `automations/living_room_front_door_back_home.yaml` | Front door opens → Back Home (powers the spotlight rockers if off, then runs `scene.back_home`), exported from HA |
| `automations/living_room_mini_switch_hold_away.yaml` | Living Room Mini Switch hold → `scene.away` (whole house off), exported from HA |
| `automations/living_room_switch_slider_toggles_sofalamp.yaml` | Living Room Switch slider → Sofalamp (tap toggles, slide dims), exported from HA |
| `automations/living_room_cabinet_led_schedule.yaml` | Weekday morning lights: Cabinet LED + Master Bedroom Bedroom Spotlight on 06:45 (spotlight relay on first), off 07:30, Monday to Friday (#101, #194), exported from HA |
| `automations/living_room_switch_4th_rocker_movie.yaml` | Living Room Switch 4th (wireless) rocker → `scene.movie`, exported from HA |
| `automations/dining_switch_slider_dims_spotlights.yaml` | Dining Switch slider → TV, Sofa and Dining Spotlights brightness (#127), exported from HA |
| `automations/living_room_presence_clear_fan_off_lights_fade.yaml`, `living_room_presence_detected_fan_on_lights_up.yaml` | Living Presence Sensor: empty 10 min → Ceiling Fan off + TV/Sofa lights fade out; arrive → Ceiling Fan on + lights 50% (#146), exported from HA |
| `automations/laundry_room_water_leak_alert.yaml`, `laundry_room_leak_sensor_battery_low_alert.yaml` | Laundry Room leak sensor: leak alert (critical, every 10 min while wet) and battery-low alert (daily 10:00 while low), copies of the Kitchen ones (#172), exported from HA |
| `automations/leak_sensors_unavailable_alert.yaml` | Both leak sensors: offline (Z2M availability) for 5 min → push, daily 10:00 reminder, back-online push (#172), exported from HA |
| `automations/z1_pro_overload_warning.yaml` | Z1 Pro switches (4): power, current or temperature above the limit for 1 min → notify iPhone + both iPads (#159), exported from HA |
| `ha-config/` | Copies of HA YAML managed here: `configuration.yaml` (adds `rest: !include rest.yaml`), `rest.yaml` (bus API sensors, QQQ quote) |
| `scenes/*.yaml` | Good morning / Movie / Away / Goodnight / Office hour / After office / Back Home, exported from HA |
| `scenes/README.md` | Every scene: entities and states (brightness %, K), what runs it, what it leaves alone, how to change one (#132) |
| `zigbee2mqtt/app-config.yaml` | Z2M app `serial` config (reference copy, not exported) |
| `zigbee2mqtt/devices-availability.yaml` | Reference copy of the per-device Z2M availability: 5 min on the 10 Spotlight T2 bulbs (7 from #35, 3 Walkway from #114), 180 min on the 2 leak sensors (#172), with how to apply it (#35) |
| `scripts/push-dashboard.sh` | Push the dashboard YAML to HA (websocket API) |
| `scripts/start-issue-branch.sh` | Start an issue branch `feature/<n>-<slug>` from the latest `main` (refuses a dirty tree) |
| `scripts/mqtt-listen.mjs` | Watch an MQTT topic through HA (e.g. to check button payloads) |
| `scripts/ha-ws.mjs` | Send raw HA websocket commands (areas, device registry, …) |
| `helpers/` | Reference copies of helpers created via the config-flow API (not loaded by HA) |
| `premium/` | Premium SaaS-style dashboard app (issue #3), see `premium/README.md` |
| `scripts/deploy-premium.sh` | Build the premium app, copy to HA `/config/www/premium`, create the **NG Premium** dashboard |
| `.pre-commit-config.yaml`, `.gitleaks.toml` | Pre-commit hooks: gitleaks + TruffleHog secret scans + basic file checks |
| `.github/workflows/secret-scan.yml` | CI: TruffleHog secret scan on pushes to `main` and on PRs, full history weekly and by hand (`workflow_dispatch`) (#125) |
| `.mcp.json` | Project MCP server config (uses `HA_URL`, `HA_TOKEN`) |
| `agentic/Dockerfile`, `agentic/entrypoint.sh` | `melvinlee/ha-agent` image (#137): Ubuntu 24.04, Node.js 22, Claude Code (pinned), `curl`, `jq`, `gh`, non-root uid 10001. One request per run (`claude -p … --agent home-assistant`), model endpoint from the Secret |
| `agentic/config/` | Files the image copies: `mcp.json` (HA MCP at `${HA_URL}/api/mcp`, `Bearer ${HA_TOKEN}`), project `settings.json` (agent, deny rules), user `settings.json` (MCP approval, `defaultMode: bypassPermissions`), `claude.json` (onboarding/trust), `CLAUDE.md` (container notes) |
| `agentic/build.sh`, `agentic/push.sh`, `agentic/builder.sh` | `docker buildx`: `--load` (native arch) or multi-arch `linux/amd64,linux/arm64` on the shared `ha-agent-builder` (docker-container driver); `push.sh [tag]` pushes to Docker Hub (`DRY_RUN=1` prints only) |
| `agentic/k8s/` | Kubernetes manifests applied by hand: Namespace (Pod Security `restricted`) + ServiceAccount (no token), ConfigMap (`HA_URL`), `secret.example.yaml` (placeholders only; real `secret.yaml` / `*.ignore` are git-ignored), `networkpolicy.yaml` (no ingress; Cilium FQDN egress), Job (one request, image pinned by digest), `job-escape-test.yaml` (sandbox check) |
| `.dockerignore` | Allow-list build context for `agentic/Dockerfile` (no `.envrc`, `.git`, `node_modules`) |
| `agentic/config/agents/ha-daily-report.md`, `agentic/config/bin/ha-offline-spells` | Daily report agent (container only) and its helper: offline spells of 10 min or more per entity from HA history |
| `agentic/k8s/cronjob-daily-report.yaml` | CronJob `ha-agent-daily-report`, 08:00 Asia/Singapore |
| `agentic/config/skills/ha-update-check/SKILL.md` | Update-check skill (#192, container only): pending `update.*`, GitHub release notes, 2 to 3 line summary, **Update now** / **Wait** per update, one push (tap opens Settings > Updates) and a persistent HA notification (`ha_update_check`). The image copies `agentic/config/skills/` to `.claude/skills/` (project and user scope) |
| `agentic/k8s/cronjob-update-check.yaml` | CronJob `ha-agent-update-check`, 20:00 Asia/Singapore, runs `/ha-update-check` with the `home-assistant` agent |

## Areas & devices

| Area | Device | Model | Integration | Key entities |
|---|---|---|---|---|
| Office | **Office Light** (was Aqara Ceiling Light T1; renamed #90, name only) | Aqara Ceiling Light T1 HCXDD12LM | Z2M `0x54ef44100130d787` (topic `zigbee2mqtt/Office Light`) | `light.aqara_ceiling_light_t1_white` (main), `..._rgb` (ring). Entity IDs kept on purpose: 2 automations, 5 scenes and both dashboards use them |
| Office | **Office Mini Switch** (was Aqara E1 Switch; renamed #111, IDs follow) | Aqara Wireless mini switch E1 WXKG20LM (battery) | Z2M `0x54ef441001328ec0` | presses on MQTT `zigbee2mqtt/Office Mini Switch`; `sensor.office_mini_switch_battery` / `_voltage` / `_device_temperature` |
| Office | **Drybox Sensor** (**drybox**, not room climate; was Aqara Sensor, renamed #92) | WSDCGQ11LM | Z2M `0x00158d008bbd8791` | `sensor.drybox_sensor_humidity`, `_temperature`, `_battery`, `_pressure`, `_voltage` |
| Office | **Office Temperature Sensor** (room climate) | Aqara temperature and humidity sensor WSDCGQ11LM (battery) | Z2M `0x00158d008cd53909` | `sensor.office_temperature_sensor_temperature`, `_humidity`, `_pressure`, `_battery`, `_voltage`. NG Premium Office card badge + Indoor KPI and its 24 h temperature + humidity graph (#80, #86, #88) |
| Living Room | **SLZB-MR5U** Zigbee coordinator (since #105; radio 1 = coordinator) | SMLIGHT SLZB-MR5U, Ethernet, `192.168.1.42` | `smlight` | `sensor.living_room_slzb_mr5u_*` (`_zigbee_type` = `coordinator`, `_connection_mode` = `eth`, `_firmware_channel`). Radio 2 entities end in `_2` |
| Office | SLZB-06 (old coordinator, **off and removed from HA** since 2026-11-23, #105) | SMLIGHT SLZB-06 | (was `smlight`) | none: device, config entry and `sensor.office_slzb_06_*` entities deleted |
| Junior Bedroom | **Junior Bedroom Temperature Sensor** (room climate; added #96) | Aqara temperature and humidity sensor WSDCGQ11LM (battery) | Z2M `0x00158d008ccfb909` | `sensor.junior_bedroom_temperature_sensor_temperature`, `_humidity`, `_pressure`, `_battery`, `_voltage`. NG Premium **Junior Bedroom** card badge; counts in the Indoor KPI average and its 24 h graph (now 2 room sensors, #96). Not on North Gaia |
| Living Room | Qrevo 2 Breeze + dock | Roborock a294 | `roborock` | `vacuum.living_room_qrevo_2_breeze`, map `image.living_room_qrevo_2_breeze_ng_29` |
| Living Room | Living Room Switch | Aqara Smart wall switch Z1 Pro (Z2M: quadruple rocker; 3 relay rockers wired) | Z2M `0x54ef441001251769` | Top **Ceiling Fan** `switch.living_room_switch_top`, Center **LED Cove** `switch.living_room_switch_center`, Bottom **TV Light** `switch.living_room_switch_bottom` (relay that **powers the TV Spotlights**; off = bulbs unpowered, shown `unavailable` within ~5 min, see Z2M availability); touch **slider** → Sofalamp (tap `slider_single` toggles, `slider_up`/`slider_down` dim, #78); 4th (wireless) rocker `single_wireless` → **Movie** scene (#78); `sensor.living_room_switch_power` / `_energy` |
| Living Room | TV Spotlight 1 | Aqara Spotlight T2 (SSWQD03LM, 2702-6535 K) | Z2M `0x54ef441001163f74` | `light.tv_spotlight_1`, `switch.tv_spotlight_1_power_outage_memory` (**on**: restores the last state after a power cut) |
| Living Room | TV Spotlight 2 | Aqara Spotlight T2 (SSWQD03LM, 2702-6535 K) | Z2M `0x54ef4410012aee86` | `light.tv_spotlight_2`, `switch.tv_spotlight_2_power_outage_memory` (**on**: restores the last state after a power cut) |
| Living Room | Sofa Spotlight 1 | Aqara Spotlight T2 (SSWQD03LM, 2702-6535 K) | Z2M `0x54ef4410012aee3f` | `light.sofa_spotlight_1`, `switch.sofa_spotlight_1_power_outage_memory` (**on**: restores the last state after a power cut) |
| Living Room | Sofa Spotlight 2 | Aqara Spotlight T2 (SSWQD03LM, 2702-6535 K) | Z2M `0x54ef4410012ae78b` | `light.sofa_spotlight_2`, `switch.sofa_spotlight_2_power_outage_memory` (**on**: restores the last state after a power cut) |
| Living Room | Front Door Sensor | Aqara door and window sensor (battery, sleepy) | Z2M `0x00158d008bbf6e42` | `binary_sensor.front_door_sensor_contact` (door; on = open), `sensor.front_door_sensor_battery` / `_voltage` / `_device_temperature` |
| Living Room | Living Room Mini Switch | Aqara Wireless mini switch E1 (battery, sleepy; no press entity, MQTT trigger on `zigbee2mqtt/Living Room Mini Switch`) | Z2M `0x54ef4410013efd93` | `sensor.living_room_mini_switch_battery` / `_voltage` / `_device_temperature`; **hold → Away scene** (#76); single and double press do nothing (double-press all-off removed in #76) |
| Living Room | TV Spotlights / Sofa Spotlights | Z2M groups (id 1: TV Spotlight 1+2, id 2: Sofa Spotlight 1+2), one Zigbee broadcast each | Z2M group | `light.tv_spotlights`, `light.sofa_spotlights`; set once to 3500 K / 50% (no default scene/automation) |
| Living Room | Walkway Spotlight 1 (#114) | Aqara Spotlight T2 (SSWQD03LM, 2702-6535 K) | Z2M `0x54ef4410011a97df` | `light.walkway_spotlight_1`, `switch.walkway_spotlight_1_power_outage_memory` (**on**), Z2M availability timeout 5 min (set via `device/options`, not read back from the live file yet); powered by the Dining Switch top rocker (Walkway), `sensor.walkway_spotlight_1_device_temperature` |
| Living Room | Walkway Spotlight 2 (#114) | Aqara Spotlight T2 (SSWQD03LM, 2702-6535 K) | Z2M `0x54ef441001289291` | `light.walkway_spotlight_2`, `switch.walkway_spotlight_2_power_outage_memory` (**on**), Z2M availability timeout 5 min (set via `device/options`, not read back from the live file yet); powered by the Dining Switch top rocker (Walkway), `sensor.walkway_spotlight_2_device_temperature` |
| Living Room | Walkway Spotlight 3 (#114) | Aqara Spotlight T2 (SSWQD03LM, 2702-6535 K) | Z2M `0x54ef44100128921c` | `light.walkway_spotlight_3`, `switch.walkway_spotlight_3_power_outage_memory` (**on**), Z2M availability timeout 5 min (set via `device/options`, not read back from the live file yet); powered by the Dining Switch top rocker (Walkway), `sensor.walkway_spotlight_3_device_temperature` |
| Living Room | Walkway Spotlights (#114) | Z2M group (id 4: Walkway Spotlight 1-3), one Zigbee broadcast | Z2M group | `light.walkway_spotlights`; group device in Living Room; NG Premium Living Room tile (toggle + brightness) |
| Living Room | Walkway Motion Sensor (#114) | Aqara High precision motion sensor RTCGQ13LM (battery, sleepy) | Z2M `0x54ef44100136b369` | `binary_sensor.walkway_motion_sensor_occupancy`, `select.walkway_motion_sensor_motion_sensitivity`, `number.walkway_motion_sensor_detection_interval`, `sensor.walkway_motion_sensor_battery` / `_voltage` / `_device_temperature`; drives `living_room_walkway_motion_lights` |
| Living Room | Sofalamp | IKEA TRADFRI bulb E26/E27, white spectrum, globe, clear, 806 lm (2202-4000 K) | Z2M `0x04cd15fffe6bf316` | `light.sofalamp`, `select.sofalamp_power_on_behavior` (**previous**), `sensor.sofalamp_color_options`, `button.sofalamp_identify`, `update.sofalamp`. Not the Sofa Spotlights |
| Living Room | **Cabinet LED** (was Display LED / Smart Light, #99; re-paired as Matter node 4, IDs now `living_room_cabinet_led`, #129) | Chuan Dian Intelligent drive power supply (LED driver, colour temperature only, 2702-6535 K), firmware 1.1.0 | Matter over Thread (serial `10021945800140`, node 4) | `light.living_room_cabinet_led`, `select.living_room_cabinet_led_power_on_behavior`, `number.living_room_cabinet_led_on_level` / `_power_on_level` / `_power_on_color_temperature` / `_on_transition_time` / `_off_transition_time` / `_on_off_transition_time`, `button.living_room_cabinet_led_identify`, `update.living_room_cabinet_led_firmware`. NG Premium Living Room tile with 3500 / 4000 / 6000 K swatches (#103, entity switched in #129). **Unavailable** (Thread) on and off since 16:17 on 2026-11-27, last since 21:09. The weekday schedule automation targets `light.living_room_cabinet_led` (#131, #194; see below) |
| Living Room | **Living Presence Sensor** (#146; renamed from "Presence Sensor" in HA, `name_by_user` only, entity IDs keep `living_room_presence_sensor`) | Meross Smart Presence Sensor MS605 (battery), firmware 1.1.19, hw 9.0 | Matter (node 14, serial `660704260503128`), added 2026-12-08 | `binary_sensor.living_room_presence_sensor_occupancy_2` (**used as presence**: follows presence in the walk test, sit-still test pending; drives the two presence automations), `_occupancy_3` / `_occupancy_4` (never changed since pairing), `sensor.living_room_presence_sensor_illuminance`, `sensor.living_room_presence_sensor_battery` / `_battery_type` / `_battery_quantity`, `binary_sensor.living_room_presence_sensor_battery` |
| Dining Room | Dining Switch | Aqara Smart wall switch Z1 Pro (Z2M: quadruple rocker; 3 relay rockers wired, all `control_relay`) | Z2M `0x54ef441000be746f` | Top **Walkway** `switch.dining_switch_top` (relay that **powers the Living Room Walkway Spotlights**, #114; left on, the automations switch the bulbs, not the rocker), Center **Spotlight** `switch.dining_switch_center` (relay that **powers the Dining Spotlights**, decision A: while it is off the bulbs lose power and show `unavailable` within ~5 min, via Z2M availability, #35), Bottom **Dining Table** `switch.dining_switch_bottom`; touch **slider** `slider_up`/`slider_down` → dims the TV, Sofa and Dining Spotlights together (#127, tap/other gestures unused); `sensor.dining_switch_power` / `_energy` |
| Dining Room | Dining Spotlight 1 | Aqara Spotlight T2 (SSWQD03LM, 2702-6535 K) | Z2M `0x54ef441001261f11` | `light.dining_spotlight_1`, `switch.dining_spotlight_1_power_outage_memory` (**on**) |
| Dining Room | Dining Spotlight 2 | Aqara Spotlight T2 (SSWQD03LM, 2702-6535 K) | Z2M `0x54ef4410012624ee` | `light.dining_spotlight_2`, `switch.dining_spotlight_2_power_outage_memory` (**on**) |
| Dining Room | Dining Spotlight 3 | Aqara Spotlight T2 (SSWQD03LM, 2702-6535 K) | Z2M `0x54ef4410012b25e9` | `light.dining_spotlight_3`, `switch.dining_spotlight_3_power_outage_memory` (**on**) |
| All spotlights | Z2M availability | Per-device `availability: {timeout: 5}` on the 7 Spotlight T2s only (global availability stays off) | Z2M config | An unpowered bulb is pinged after 5 min of silence and goes `unavailable`, and so does its group. It comes back when it rejoins. Needed one Z2M restart. |
| Dining Room | Dining Spotlights | Z2M group (id 3: Dining Spotlight 1-3), one Zigbee broadcast | Z2M group | `light.dining_spotlights`; set once to 3500 K / 50%; only works while the center rocker is on |
| Kitchen | Kitchen Switch 1 | Aqara Z1 Pro (Z2M: quadruple rocker; 3 relay rockers wired) | Z2M `0x54ef4410011f846e` | Top **Cabinet LED** `switch.kitchen_switch_1_top`, Center **Walkway** `switch.kitchen_switch_1_center`, Bottom **decoupled** `switch.kitchen_switch_1_bottom` (press → Main Light; relay mirrors Main Light for the LED); 4th (wireless) rocker **double press** `double_wireless` → Roborock **Kitchen Cleaning** (#138); `click_mode` **multi** (needed for double presses; every rocker waits briefly for a second press) |
| Kitchen | Kitchen Switch 2 | Aqara D1 with neutral, double rocker | Z2M `0x00158d008b849b39` | Left **Laundry Light** `switch.kitchen_switch_2_left` (Laundry Room light; entity renamed in HA only, #60), Right **Main Light** `switch.kitchen_switch_2_right` (the Main Light relay) |
| Kitchen | Kitchen Presence Sensor | Aqara presence sensor (mmWave) | Z2M `0x54ef4410011f6f8e` | `binary_sensor.kitchen_presence_sensor_presence` |
| Kitchen | Kitchen Dishwasher Leak Sensor | Aqara water leak sensor SJCGQ11LM (battery) | Z2M `0x00158d008cd197d8` | `binary_sensor.kitchen_dishwasher_leak_sensor_water_leak` (under the dishwasher; alert automation below, #167), `binary_sensor.kitchen_dishwasher_leak_sensor_battery_low`, `sensor.kitchen_dishwasher_leak_sensor_battery` (CR2032; battery-low alert, #169); Z2M availability 180 min + offline alert (#172) |
| Master Bedroom | **Bedroom Switch** (Z2M: Smart wall switch Z1 Pro) | ZNQBKG45LM, 4-rocker | Z2M `0x54ef4410011fd575` | `switch.smart_wall_switch_z1_pro_top` = **Main light**, `_center` = **LED Cove**, `_bottom` = **Night Curtain** (a curtain on the relay: **ON = open, OFF = closed**) |
| Master Bedroom | Bedlamp | IKEA TRADFRI bulb E26/E27 white spectrum 806 lm (LED2004G8) | Z2M `0x04cd15fffe73e97e` | `light.bedlamp` (2200–4000 K) |
| Master Bedroom | **Bedroom Spotlight** (#117) | Aqara Spotlight T3 (TDL01LM, 2702-6024 K, colour temperature only); powered by the Master Bathroom Switch left rocker, on at 06:45 on weekdays (#194) | Z2M `0x54ef4410011b5686` | `light.bedroom_spotlight`, `select.bedroom_spotlight_power_on_behavior`, `number.bedroom_spotlight_min_brightness` / `_max_brightness`, `sensor.bedroom_spotlight_device_temperature`; NG Premium Master Bedroom tile (toggle + brightness) |
| Master Bedroom | **Curtain LED** (#129) | Chuan Dian Intelligent drive power supply (LED driver, colour temperature only, 2702-6535 K), firmware 1.1.0 | Matter (serial `10019619600042`, node 10) | `light.master_bedroom_curtain_led`, `number.master_bedroom_curtain_led_on_level` (**204** = 80 %), `_power_on_level` (**204**), `_power_on_color_temperature` (**3500 K**, reads 3508), `_on_transition_time` / `_off_transition_time` / `_on_off_transition_time` (0 s), `select.master_bedroom_curtain_led_power_on_behavior` (**on**), `button.master_bedroom_curtain_led_identify`, `update.master_bedroom_curtain_led_firmware`. Entity IDs renamed from `*.intelligent_drive_power_supply*` (#129). Every turn-on comes back at 80 %; colour temperature keeps its last value on turn-on and resets to 3500 K only after power returns. NG Premium Master Bedroom tile with 3500 / 4000 / 6000 K swatches (reads 3508 / 4000 / 6024 K) |
| Master Bedroom | **Bedroom Mini Switch** (was TRADFRI; re-paired and renamed 2026-11-24, IDs follow) | IKEA TRADFRI shortcut button E1812 (battery) | Z2M `0xb4e3f9fffe249914` | presses on MQTT `zigbee2mqtt/Bedroom Mini Switch` (`action: "on"` single, `"off"` double); `sensor.bedroom_mini_switch_battery` |
| Bathroom | **Bathroom Switch D1** | Aqara D1 triple rocker, with neutral (QBKG26LM) | Z2M `0x54ef441000d3a1ee` | `switch.bathroom_switch_d1_left` = **LED Cove**, `_center` = **Main Light**, `_right` = **Bath mode** (decoupled; toggled by its rocker via HA; ON pauses the auto-off) |
| Bathroom | **Bathroom Motion Sensor P1** (**off the network** since 2026-12-25, won't rejoin; deleted from Z2M, HA entities are leftovers; to be replaced, #188) | RTCGQ14LM | Z2M `0x54ef4410013de0db` (gone) | `binary_sensor.bathroom_motion_sensor_p1_occupancy`, `_illuminance`, `_battery` (stale); no automation uses it since #188 |
| Bathroom | **Presence Sensor** (`name_by_user`; Meross MS605) | Meross Smart Presence Sensor MS605 (battery), firmware 1.1.19, hw 9.0 | Matter (serial `660704260502811`) | `binary_sensor.bathroom_presence_sensor_occupancy_2` (**drives the Bathroom motion automations** since #188, stand-in for the P1), `_occupancy_3` / `_occupancy_4` (unchanged since 12-25, unused), `sensor.bathroom_presence_sensor_illuminance`, `sensor.bathroom_presence_sensor_battery` / `_battery_type` / `_battery_quantity`, `binary_sensor.bathroom_presence_sensor_battery`; NG Premium Bathroom `motion` |
| Master Bathroom | **Master Bathroom Switch** (#163) | Aqara D1 triple rocker, with neutral | Z2M `0x54ef44100117a922` | `switch.master_bathroom_switch_left` = **Bedroom Spotlight** (relay that **powers the Master Bedroom T3**, `light.bedroom_spotlight`; `control_relay`, keep it on), `_center` = **Cove LED**, `_right` = **Light** (all `control_relay`); `sensor.master_bathroom_switch_power` / `_energy` / `_voltage` / `_device_temperature`; NG Premium Master Bathroom card |
| Master Bathroom | Master Bathroom Motion Sensor P1 (was Aqara Motion sensor P1; moved from the Master Bedroom in #163, renamed in #186) | RTCGQ14LM | Z2M `0x54ef4410013ddb88` | `binary_sensor.master_bathroom_motion_sensor_p1_occupancy`, `_illuminance`, `_battery`; drives the Master Bathroom motion automations |
| Laundry Room | Samsung washer / Samsung dryer | SmartThings (washer `DA_WM_TP1_21_COMMON`) | SmartThings cloud | `sensor.laundry_room_{washer,dryer}_{machine_state,job_state,progress,completion_time,power}`; shown read-only on NG Premium (#47). `_power` has only ever reported **0 W** (even mid-cycle), so the card doesn't show power (#84). `_energy` is real **kWh** in **0.1 kWh steps**, updated every **15 min** (SmartThings power consumption report), display precision 1 (#84) |
| Laundry Room | Washer / Dryer **Energy today** | Utility Meter helpers (daily, config flow, no YAML) | HA helper | `sensor.laundry_room_washer_energy_today`, `sensor.laundry_room_dryer_energy_today` (sources `sensor.laundry_room_*_energy`, kWh `total_increasing`); options in `helpers/utility_meter_laundry.yaml`; display precision 1 (entity registry, #84); summed on NG Premium to 1 decimal, with the cost at the `TARIFF_SGD_PER_KWH` tariff (SGD 0.30/kWh) under it |
| Laundry Room | Laundry Room Leak Sensor | Aqara water leak sensor SJCGQ11LM (battery, CR2032) | Z2M `0x00158d008cd19319` | `binary_sensor.laundry_room_leak_sensor_water_leak` (on the floor; leak, battery-low and offline alerts, #172), `binary_sensor.laundry_room_leak_sensor_battery_low`, `sensor.laundry_room_leak_sensor_battery`; Z2M availability 180 min |
| Bedroom | Body Composition Scale | Xiaomi MJTZC01YM | `xiaomi_ble` | `binary_sensor.bedroom_body_composition_scale_6bd0_stabilized` |
| (none) | NG Shuttle bus arrivals | REST API | `rest` (`ha-config/rest.yaml`) | `sensor.ng_shuttle_arrivals` (stop NG), `sensor.yishun_mrt_shuttle_arrivals` (stop Yishun MRT) |
| (none) | Nasdaq QQQ quote | REST API (Yahoo Finance public chart endpoint, no key, unofficial) | `rest` (`ha-config/rest.yaml`, every 5 min) | `sensor.qqq_price` (USD; attributes `chartPreviousClose`, `regularMarketTime`, day high/low, `exchangeName`). Shown as the **Nasdaq QQQ** card in NG Premium, before the bus stops (#46) |
| Living Room | SHIELD | NVIDIA SHIELD Android TV | `cast` | `media_player.shield` |
| Living Room | HASS Bridge:21064 | HomeKit Bridge (HomeBridge) | `homekit` (bridge, port 21064) | exposes Office and drybox entities to Apple Home (device area in HA: Office); no entities of its own. See [docs/HomeKit.md](docs/HomeKit.md) |
| Living Room | **HASS Bridge ID:21065** (#155) | HomeKit Bridge (HomeBridge) | `homekit` (bridge, port 21065, entry `01M9MSZ7N9XHDVEJRMHMGZNY1K`) | exposes `switch.living_room_switch_top` (Ceiling Fan rocker, as a Switch), `light.sofa_spotlights`, `light.tv_spotlights`, `light.sofalamp`, and from the Dining Room (#161) `light.dining_spotlights`, `switch.dining_switch_center` (Spotlight rocker) and `switch.dining_switch_bottom` (Dining Table), as Switches; Dining top rocker (Walkway) not shared; no entities of its own. See [docs/HomeKit.md](docs/HomeKit.md) |
| Bathroom | **HASS Bridge 2D:21066** (#157) | HomeKit Bridge (HomeBridge) | `homekit` (bridge, port 21066, entry `01M9PVY7SX2V8DSNQJHZYV74ZT`) | exposes `switch.bathroom_switch_d1_left` (LED Cove) and `switch.bathroom_switch_d1_center` (Main Light) to Apple Home, as Switches; Bath mode (`_right`) not shared; no entities of its own. See [docs/HomeKit.md](docs/HomeKit.md) |

Wireless buttons (E1, IKEA E1812) have **no press entity** in Z2M 2.x. Their automations
use MQTT triggers on `value_json.action`.

**Renaming:** rename in **Z2M** (with "update HA entity ID") to change entity IDs and the MQTT topic. Rename in **HA** (device
`name_by_user` / entity name) for display only. "Bedroom Switch" and the rocker names are HA-only, so the entity IDs are unchanged.

## Setup

1. In HA: **Settings → Devices & services → Model Context Protocol Server** must be
   added (it is). Entities are only visible to Claude if they're *exposed* to Assist:
   **Settings → Voice assistants → Expose**.
2. Create a token: HA profile (bottom-left) → **Security → Long-lived access tokens → Create token**.
3. Export it in your shell (e.g. `~/.zshrc`), then start Claude Code from this directory:

   ```bash
   export HA_TOKEN='<token>'
   cd ha-lab && claude
   ```

4. Approve the project MCP server when prompted; check with `/mcp`.

`HA_URL` defaults to the IP because the Mac's resolver (8.8.8.8) can't resolve `ha.home`.
If you point macOS DNS at Pi-hole (192.168.1.250), set `HA_URL=http://ha.home`.

## Zigbee via MQTT (Zigbee2MQTT)

Status (2026-11-23): **working**. Mosquitto + MQTT integration loaded, Z2M 2.14.3 running on the **SLZB-MR5U** at 192.168.1.42 (`ember`).
Until 2026-11-23 the coordinator was the Office SLZB-06 at 192.168.1.41 (`zstack`); see "Coordinator move" below and WORKLOG step 56 (#105).
The MCP tools can only start/stop/restart *installed* apps. They can't install apps
or run integration config flows, so these steps are done in the HA UI.

### 1. Mosquitto broker

- **Settings → Apps → Install app (store) → Mosquitto broker → Install**
- Turn on **Start on boot**, then **Start**

### 2. MQTT integration

- Usually auto-discovered: **Settings → Devices & services → MQTT: Discovered → Configure → Submit**
- Otherwise: **Add Integration → MQTT** (broker `core-mosquitto`, port `1883`)

### 3. Zigbee2MQTT app

- **App store → ⋮ → Repositories** → add
  `https://github.com/zigbee2mqtt/hassio-zigbee2mqtt`
- Install **Zigbee2MQTT**, then set the coordinator in its **Configuration** tab (see below)
- **Start** it and turn on **Show in sidebar** (pairing happens in the Z2M UI)

### Coordinator: SMLIGHT SLZB-MR5U (network)

Living Room, Ethernet, `192.168.1.42`. Silicon Labs radio running **EmberZNet 7.4.2**, so the Z2M adapter is **`ember`**.
It has two radios: radio 1 is the Zigbee coordinator (`sensor.living_room_slzb_mr5u_zigbee_type`); radio 2 entities end in `_2`.
Firmware channel reads `dev` (consider `release`, #105).

Prep on the SLZB web UI (`http://192.168.1.42`):

1. Give it a **DHCP reservation / static IP**. Z2M connects by IP.
2. Use **Ethernet** (PoE or USB power + LAN), which is more stable than Wi-Fi.
3. **Mode → Zigbee coordinator**, connection type **LAN / Ethernet**.
4. Update **Zigbee firmware** to the latest *coordinator* build (Settings → Firmware update).
   Don't use router firmware.

Z2M app config (`serial` section):

```yaml
serial:
  port: tcp://192.168.1.42:6638
  adapter: ember
  baudrate: 115200
```

**Coordinator move (2026-11-23, #105).** The previous coordinator was the Office SLZB-06 (TI CC2652P, `zstack`, `.41`).
Z2M 2.14.3 can't restore a `zstack` `coordinator_backup.json` onto `ember` (`Current backup file is not for EmberZNet stack`),
so it formed a new network with the same channel/PAN/key and every device had to rejoin. While the old routers still expected the
old coordinator, unicasts failed (`ROUTE_ERROR_ADDRESS_CONFLICT`, `Delivery failed`). Most routers moved over once pairing was open;
others needed a factory reset. Groups and per-device settings (power-outage memory, decoupled rockers) had to be re-applied.
The old zstack backup is kept as `/config/zigbee2mqtt/coordinator_backup-bak.json`.
**Never run two coordinators with the same network settings at once.**

Notes:
- Port `6638` is the SLZB's Zigbee socket (shown on its web UI dashboard).
- Only one client can hold the socket. Don't run ZHA against the same SLZB.
- Optional: the **SMLIGHT** HA integration (Settings → Devices & services → Add → SMLIGHT)
  gives firmware updates and device sensors. It doesn't conflict with Z2M.

Z2M finds the Mosquitto broker automatically, so you don't enter MQTT credentials.
Paired devices appear in HA under the MQTT integration.

> Don't run ZHA and Zigbee2MQTT on the same coordinator.

### Verify (ask Claude)

- MQTT config entry is `loaded` (`config__get_config_entries` with domain `mqtt`)
- Apps are running: `core_mosquitto`, `45df7312_zigbee2mqtt`
- No MQTT/Z2M errors in `system_log__get_entries`
- Z2M log shows the coordinator connected (firmware version line, no `tcp://` connection errors)

### Troubleshooting

- **Z2M exits with code 1 and the watchdog restart-loops it**: check the Z2M app's **Log** tab
  (Supervisor logs only show the exit code). Usual causes: `serial.port` left as a placeholder,
  wrong `adapter`, or another client (ZHA) holding the SLZB socket.
- Check the socket from the Mac: `nc -z 192.168.1.42 6638`
- **Settings on battery (sleepy) devices**, e.g. the P1 detection interval: send the change **once** and press the device's button
  to wake it. Z2M queues the write. Re-sending replaces the queued write (`Request superseded` in the debug log).
- To see Z2M write errors, set `select.zigbee2mqtt_bridge_log_level` to `debug` and watch `node scripts/mqtt-listen.mjs zigbee2mqtt/bridge/logging 60`. Set it back to `info` afterwards.
- SLZB health in HA: `sensor.living_room_slzb_mr5u_zigbee_type` should be `coordinator` and
  `sensor.living_room_slzb_mr5u_connection_mode` should be `eth`.

## Automations

Each automation entity has an **area** (entity registry, not stored in `automations/*.yaml`), so the HA Automations page
groups and filters them by room. This table is the record of that mapping (#66).

| Area | Automations |
|---|---|
| Master Bedroom | `master_bedroom_tradfri_button_toggles_led_cove`, `master_bedroom_tradfri_double_click_toggles_bedlamp`, `master_bedroom_bedroom_switch_slider_dims_bedlamp` |
| Office | `office_e1_switch_turns_on_ceiling_light`, `office_switch_lighting_scene_by_time` |
| Bathroom | `bathroom_motion_turns_on_lights`, `bathroom_no_motion_15_min_turns_off_lights`, `bathroom_right_rocker_toggles_its_light`, `bathroom_right_rocker_pauses_auto_off` |
| Master Bathroom | `master_bathroom_motion_turns_on_lights`, `master_bathroom_no_motion_15_min_turns_off_lights` |
| Kitchen | `kitchen_switch_1_bottom_toggles_main_light`, `kitchen_switch_1_bottom_status_follows_main_light`, `kitchen_presence_lights`, `kitchen_switch_1_4th_rocker_starts_kitchen_cleaning`, `kitchen_dishwasher_water_leak_alert`, `kitchen_dishwasher_leak_sensor_battery_low` |
| Living Room | `living_room_front_door_opens_back_home`, `living_room_mini_switch_hold_runs_the_away_scene` (whole house), `living_room_switch_slider_toggles_sofalamp`, `living_room_switch_4th_rocker_runs_movie`, `living_room_cabinet_led_daily_schedule`, `living_room_walkway_motion_lights`, `living_room_walkway_lights_off_at_midnight`, `living_room_no_presence_ceiling_fan_off_tv_sofa_lights_fade_out`, `living_room_presence_detected_ceiling_fan_on_tv_sofa_lights_fade_up_to_50` |
| Dining Room | `dining_room_dining_switch_slider_dims_the_spotlights` |
| Laundry room | `laundry_room_washer_finished_notification`, `laundry_room_dryer_finished_notification`, `laundry_room_water_leak_alert`, `laundry_room_leak_sensor_battery_low` |
| (none, whole house) | `leak_sensors_unavailable_alert`: watches the leak sensors in Kitchen and Laundry Room (#172). `z1_pro_switches_overload_overheat_warning`: watches the Z1 Pro switches in Kitchen, Living Room, Dining Room and Master Bedroom, so it has no area and shows under "Unassigned" on the HA Automations page (#159) |

(Entity IDs, i.e. `automation.<name>`.) Set with `config/entity_registry/update` (`area_id`) via `scripts/ha-ws.mjs`.

### Office: Mini Switch toggles main light and ring

`automation.office_e1_switch_turns_on_ceiling_light` (id `office_e1_switch_light_on`; entity id kept
from the original name), created via `POST /api/config/automation/config/<id>`
(the MCP tools can't create automations).

| Mini Switch press | Action |
|---|---|
| single-click | `light.toggle` → `light.aqara_ceiling_light_t1_white` (main light) |
| double-click | `light.toggle` → `light.aqara_ceiling_light_t1_rgb` (ambient ring, last colour / brightness) |

Until #122 (2026-11-25) a double press turned the main light on and a single press turned it off; the ring had no button.

- Trigger: MQTT topic `zigbee2mqtt/Office Mini Switch` (was `zigbee2mqtt/Aqara E1 Switch` until #111), matched on `value_json.action`
  (Aqara Wireless mini switch E1, WXKG20LM, `0x54ef441001328ec0`)
- Light: **Office Light** (Aqara Ceiling Light T1, `0x54ef44100130d787`): main white channel and ambient ring. Mode `queued`, alias "Office: Mini Switch toggles main light and ring"
- The topic uses the Z2M friendly name. If the device is renamed in Z2M, update the triggers.

### Master Bedroom: Mini Switch toggles LED Cove and Bedlamp

`automation.master_bedroom_tradfri_button_toggles_led_cove` (id `master_bedroom_tradfri_button`),
exported to `automations/master_bedroom_tradfri_button.yaml`.

| Bedroom Mini Switch press | Action |
|---|---|
| single press (`action: "on"`) | `switch.toggle` → `switch.smart_wall_switch_z1_pro_center` (LED Cove) |
| double-click (`action: "off"`, firmware ≥ 604241926) | `light.toggle` → `light.bedlamp` with `transition: 3` (ramps up / down over 3 s; automation `master_bedroom_tradfri_double_click`, `automations/master_bedroom_tradfri_double_click.yaml`) |

- Trigger: MQTT topic `zigbee2mqtt/Bedroom Mini Switch` (was `zigbee2mqtt/TRADFRI` until 2026-11-24), `value_json.action` (IKEA E1812, `0xb4e3f9fffe249914`).
  Payloads confirmed on the old topic (2026-11-24, step 69); watch with `node scripts/mqtt-listen.mjs 'zigbee2mqtt/Bedroom Mini Switch' 60`. The automation IDs keep `tradfri`.
- Long press (`brightness_move_up` / `brightness_stop`) isn't used.

### Master Bedroom: Bedroom Switch slider dims Bedlamp

`automation.master_bedroom_bedroom_switch_slider_dims_bedlamp` (id `master_bedroom_slider_dims_bedlamp`),
exported to `automations/master_bedroom_slider_dims_bedlamp.yaml`.

- Trigger: MQTT `zigbee2mqtt/Smart wall switch Z1 Pro`, `action` in `slider_up` / `slider_down` (several messages stream per slide).
- `action_slide_speed` = displacement **delta** since the last message (signed; a full slider ≈ 0–100). Each message runs
  `light.turn_on` `light.bedlamp` with `brightness_step_pct` = that delta (0.2 s transition), mode `queued` (max 30).
- Up from off turns it on; down to 0 turns it off. The relays are not affected by sliding.

### Dining Room: Dining Switch slider dims the Spotlights

`automation.dining_room_dining_switch_slider_dims_the_spotlights` (id `dining_switch_slider_dims_spotlights`),
exported to `automations/dining_switch_slider_dims_spotlights.yaml` (#127).

- Trigger: MQTT `zigbee2mqtt/Dining Switch` (Z1 Pro, `0x54ef441000be746f`), `action` in `slider_up` / `slider_down`
  (captured 2026-11-25: a message every ~200–300 ms while sliding, with `action_slide_speed`, `action_slide_relative_displacement`,
  `action_slide_time`, `action_slide_time_delta`). Tap and the other gestures are not mapped (user decision).
- Each message runs `light.turn_on` on `light.tv_spotlights`, `light.sofa_spotlights` and `light.dining_spotlights` with
  `brightness_step_pct` = the `action_slide_speed` delta (0.2 s transition), mode `queued` (max 30). Up from off turns a group on; down to 0 turns it off.
- **All three groups move by the same step**, so they keep their offset (chosen default; syncing them to one level was the alternative).
- **Step cap:** when a new slide segment starts mid-gesture, this switch sometimes reports a bogus speed (87–94 with a relative
  displacement of 3), which would jump the lights to nearly full. The step is the speed, or the relative displacement when the speed
  is larger. End-of-slide messages (speed 0) are ignored.
- **Known issue:** with fast slides the group brightness HA steps from can lag. Once (2026-11-26) a slide down turned the Dining
  Spotlights off and the next queued step turned them back on at 1 % 0.4 s later. Possible fix: on `slider_down`, target only groups that are on.
- The relay rockers are not touched. The TV Spotlights need the Living Room Switch bottom rocker on, the Dining Spotlights the Dining Switch
  center rocker; while a rocker is off its bulbs are unpowered and the slider can't reach them.

### Living Room: Cabinet LED weekday schedule

`automation.living_room_cabinet_led_daily_schedule` (id `living_room_cabinet_led_schedule`, alias still "Living Room: Cabinet LED daily schedule"),
exported to `automations/living_room_cabinet_led_schedule.yaml` (#101, target fixed in #131, times changed in #194).

- **06:45** (`id: on`): `light.turn_on` `light.living_room_cabinet_led`, then `switch.turn_on` `switch.master_bathroom_switch_left` (the relay that powers the Master Bedroom **Bedroom Spotlight** T3),
  then `wait_template` until `light.bedroom_spotlight` is not `unavailable`/`unknown` (timeout 60 s, continues on timeout), then `light.turn_on` `light.bedroom_spotlight` (#194).
- **07:30** (`id: off`): `light.turn_off` both lights. The relay stays on. `choose` on the trigger id, mode `single`.
- The alias still says Cabinet LED, so the entity ID stays `automation.living_room_cabinet_led_daily_schedule`.
- Condition `time` with `weekday: [mon, tue, wed, thu, fri]`: no run on Saturday or Sunday (#194; before that it ran every day at 08:30 / 09:30).
- `turn_on` without brightness/colour, so it comes on at its last level (power-on behaviour `on`, on level 255).
### Living Room: walkway motion lights and midnight off

`automation.living_room_walkway_motion_lights` (id `living_room_walkway_motion_lights`) and
`automation.living_room_walkway_lights_off_at_midnight` (id `living_room_walkway_midnight_off`),
exported to `automations/living_room_walkway_*.yaml` (#114).

- Motion lights, mode `restart`, condition: the Dining Switch top rocker (Walkway, `switch.dining_switch_top`) is **on**:
  - `binary_sensor.walkway_motion_sensor_occupancy` off→on → `light.walkway_spotlights` **80 % / 3500 K**, fading up over **2 s** (`transition: 2`).
  - on→off (the sensor's own clear) → **20 % / 3500 K**, or **off** between **00:00 and 07:00**, fading over **5 s** (`transition: 5`).
- Midnight off: every day at **00:00** → `light.walkway_spotlights` off with a **5 s** fade. The rocker stays on, so the bulbs keep power and motion turns them on again.
- Neither automation switches the rocker. With the rocker off the bulbs have no power (`unavailable` ~5 min later).
- Since #153 Away no longer cuts the Walkway rocker (it sets `light.walkway_spotlights` off instead), so the motion automation keeps running while nobody is home: motion (e.g. the robot vacuum) lights the walkway, and the clear drops it to 20 % rather than off outside 00:00–07:00, so it can stay at 20 % until the midnight off. Whether to skip it while away is still open (user decision).
- `power_outage_memory` stays **on** (user decision): after an outage or a rocker off/on the bulbs restore their last state, so after the midnight off a rocker flip leaves them **off** until motion.

### Living Room: Living Room Switch slider toggles Sofalamp

`automation.living_room_switch_slider_toggles_sofalamp` (id `living_room_switch_slider_toggles_sofalamp`),
exported to `automations/living_room_switch_slider_toggles_sofalamp.yaml` (#78).

| Slider gesture (captured) | Action |
|---|---|
| tap (`action: "slider_single"`, one message) | `light.toggle` → `light.sofalamp` (turns on at its last level) |
| slide up / down (`slider_up` / `slider_down`, several messages per slide) | `light.turn_on` `light.sofalamp`, `brightness_step_pct` = `action_slide_speed` delta (0.2 s transition) |

- Trigger: MQTT `zigbee2mqtt/Living Room Switch` (Z1 Pro, `0x54ef441001251769`). A template condition only lets through
  `slider_single`, or `slider_up`/`slider_down` with a non-zero delta (the last message of a slide has delta 0). Mode `queued` (max 30).
- Same dimming as the Bedroom slider: up from off turns it on; down to 0 turns it off.
- The relay rockers (Ceiling Fan, LED Cove, TV Light) are not touched. No double tap was seen in the capture, so none is mapped.
- The **4th (wireless) rocker** sends `action: "single_wireless"`. It does not toggle the Sofalamp (user decision: only a tap on the slider strip toggles); it runs the Movie scene (next section).
- Tap detection on the strip is unreliable (re-test #78): taps often arrive as tiny slides (dim slightly), `slider_hold` or `single_wireless`. Sliding is the reliable way to turn it on and off.

### Living Room: Living Room Switch 4th rocker runs Movie

`automation.living_room_switch_4th_rocker_runs_movie` (id `living_room_switch_4th_rocker_movie`; entity renamed from the generated doubled
`living_room_living_room_…`), exported to `automations/living_room_switch_4th_rocker_movie.yaml` (#78).

- Trigger: MQTT `zigbee2mqtt/Living Room Switch`, `value_json.action == "single_wireless"` (captured: a single press on the 4th, wireless rocker,
  which has no relay). Action: (TV Light rocker on + 3 s if it was off), then `scene.turn_on` `scene.movie`. Mode `single`.
- Movie (Living Room only since #78, 4 entities): TV Light rocker `switch.living_room_switch_bottom` on, TV Spotlights on at 50% (brightness 128, colour temp kept), Sofa Spotlights off, Sofalamp on at 50%. At the user's request it no longer touches the Master Bedroom (Main light, LED Cove, Night Curtain, Bedlamp) or the Office (ceiling light, ring).
- A scene can't sequence, and the TV Spotlights are unpowered while the TV Light rocker is off. So, like Back Home, the automation first turns the rocker on if it is off and waits 3 s for the bulbs to boot, then runs `scene.movie`.
- The NG Premium **Movie button** runs the plain scene: if the TV Light rocker was off, the TV Spotlights may miss their 50% and need a **second press**.

### Office: switch lighting scene by time

`automation.office_switch_lighting_scene_by_time` (id `office_scene_schedule`), exported to `automations/office_scene_schedule.yaml`.

- Triggers: **09:00**, **18:00**, and the ceiling light turning **on**.
- Condition: the ceiling light is **on**, so it never turns the light on by itself (e.g. holidays or an empty office).
- Action: weekdays 09:00–18:00 → `scene.office_hour` (6000 K); otherwise → `scene.after_office` (4000 K). Both turn the ring off.

### Master Bathroom: motion lighting (#163)

| Automation | Trigger | Action |
|---|---|---|
| `automation.master_bathroom_motion_turns_on_lights` (`master_bathroom_motion_lights_on`) | `binary_sensor.master_bathroom_motion_sensor_p1_occupancy` `off` → `on`, if Cove LED or Light is off | `switch.master_bathroom_switch_center` (Cove LED) + `_right` (Light) **on** |
| `automation.master_bathroom_no_motion_15_min_turns_off_lights` (`master_bathroom_no_motion_lights_off`) | occupancy `off` 15 min **or** Cove LED / Light `on` 15 min; condition: occupancy off ≥ 15 min and one of them on | Cove LED + Light **off** |

- Motion comes from the **Master Bathroom Motion Sensor P1** (`0x54ef4410013ddb88`), moved from the Master Bedroom in #163 and renamed from Aqara Motion sensor P1 in #186 (entity IDs now `*.master_bathroom_motion_sensor_p1_*`; no Master Bedroom automation used it since #70).
- The left rocker (`switch.master_bathroom_switch_left`) is the relay that **powers the Bedroom Spotlight (T3)**. It stays `control_relay`. The motion automations never touch it; the weekday morning schedule (#194) turns it **on** at 06:45 before the spotlight, never off:
  switching it off makes the T3 lose power and ignore HA until the relay is on again (seen 2026-12-17; on 2026-12-29 and 2027-01-02 the T3's temperature reports started within a minute of the relay going on and stopped after it went off).
- Exported to `automations/master_bathroom_*.yaml`.

### Bathroom: motion lighting

| Automation | Trigger | Action |
|---|---|---|
| `automation.bathroom_motion_turns_on_lights` (`bathroom_motion_lights_on`) | `binary_sensor.bathroom_presence_sensor_occupancy_2` `off` → `on` (Meross presence sensor, #188; was the P1), if either light is off | LED Cove + Main Light **on** |
| `automation.bathroom_no_motion_15_min_turns_off_lights` (`bathroom_no_motion_lights_off`) | presence sensor occupancy `off` 15 min **or** a light `on` 15 min; condition: occupancy off ≥ 15 min and a light on | LED Cove + Main Light + **right-rocker light** **off** |

| `automation.bathroom_right_rocker_toggles_its_light` (`bathroom_right_rocker_toggle`) | MQTT `zigbee2mqtt/Bathroom Switch D1`, `action == "single_right"` | `switch.toggle` → `switch.bathroom_switch_d1_right` (its own relay) |

| `automation.bathroom_right_rocker_pauses_auto_off` (`bathroom_right_rocker_override`) | right-rocker light `on` / `off` | **on** → disable the 15-min auto-off (manual override, e.g. showering) · **off** → re-enable it and run its check once · **on for 2 h** → turn the right light off (safety; ends the override) |

Motion comes from the **Meross presence sensor** (`binary_sensor.bathroom_presence_sensor_occupancy_2`) since #188: the Bathroom Motion Sensor P1
left the network on 2026-12-25 and won't rejoin. Switch the trigger and condition back once the P1 is replaced.

Exported to `automations/bathroom_*.yaml`. No night mode (optional on #8). The right rocker is **decoupled**, so its relay only switches
through HA (if HA or Z2M is down, the right rocker does nothing).

### Kitchen: Switch 1 bottom, Main Light status, presence lights, 4th rocker → Kitchen Cleaning

| Automation (id) | Trigger | Action |
|---|---|---|
| `kitchen_main_light_sync` | MQTT `zigbee2mqtt/Kitchen Switch 1`, `action == "single_bottom"` | `switch.toggle` Main Light (`switch.kitchen_switch_2_right`) |
| `kitchen_main_light_indicator` | Main Light or Switch 1 bottom changes; HA start | Copies the state to the other side only when they differ (no loop). Switch 1 bottom stays `decoupled`; its relay just drives the rocker LED |
| `kitchen_presence_lights` (mode `restart`) | `binary_sensor.kitchen_presence_sensor_presence` off→on / on→off **for 5 min** | Present: Cabinet LED, Walkway, Main Light on (all hours). Empty 5 min: Walkway + Main Light off straight away, Cabinet LED off after 10 s (#44) |
| `kitchen_switch_1_4th_rocker_kitchen_cleaning` (`automation.kitchen_switch_1_4th_rocker_starts_kitchen_cleaning`, mode `single`, #138) | MQTT `zigbee2mqtt/Kitchen Switch 1`, `action == "double_wireless"` (**double press** on the 4th, wireless rocker; switch in `click_mode: multi`; captured 2026-12-01). Double, not single, because slider taps on a Z1 Pro can arrive as `single_wireless` | Conditions: only **08:00–21:00** (user decision); `vacuum.living_room_qrevo_2_breeze` is `docked` or `idle`; **10 min cooldown**: the routine button wasn't pressed and `sensor.living_room_qrevo_2_breeze_status` hasn't changed in the last 10 min (the robot stays `docked` for ~3 min while it washes the mop, also after cleans started from the Roborock app or a schedule). `button.press` `button.living_room_qrevo_2_breeze_kitchen_cleaning` (the Roborock app routine) |

- The **Laundry Light** rocker (`switch.kitchen_switch_2_left`, Switch 2 left; it lights the Laundry Room, #60) is not touched by the kitchen automations. The Laundry Room finished automations turn it **on**, then **off** after 10 min (#47). Away turns it **off** (#74).
- Verified on the devices 2026-11-17 (presence on/off, 10 s Cabinet LED delay, bottom press, rocker LED lights with the Main Light).
- 4th rocker → Kitchen Cleaning (#138): **verified** 2026-12-01 with a real single press (first version; the robot started the routine) and a captured
  double press (`double_wireless`). **Not yet verified:** a double press starting the robot (08:00–21:00), and the guards (press while cleaning,
  second press within 10 min, press after 21:00).

### Living Room: presence → Ceiling Fan and TV/Sofa lights (#146)

Two automations on the **Living Presence Sensor** (Meross MS605, Matter), exported to `automations/living_room_presence_*.yaml`.
"Sofa lights" = Sofa Spotlights **and** Sofalamp (user decision).

| Automation (id) | Trigger | Condition | Action |
|---|---|---|---|
| `living_room_presence_clear_fan_off_lights_fade` (`automation.living_room_no_presence_ceiling_fan_off_tv_sofa_lights_fade_out`, mode `single`) | `binary_sensor.living_room_presence_sensor_occupancy_2` on→off **for 10 min** (was 2 min until #149; entity ID renamed from `…_for_2_min_…` in #177) | Ceiling Fan or any of TV Spotlights / Sofa Spotlights / Sofalamp on | `switch.living_room_switch_top` (Ceiling Fan) off; `light.sofalamp` off with `transition: 10`; the TV / Sofa Spotlights that are on fade to **1%** over 10 s (`light.turn_on`, `transition: 10`), then 11 s later `light.turn_off`. Two steps because the Aqara T2 bulbs ignore a transition on OFF and go dark at once (seen 2026-12-08); a brightness transition fades smoothly (user). Side effect: they remember 1%, so a plain `light.turn_on` brings them back at 1% (Back Home, Movie and the arrive automation set the level explicitly) |
| `living_room_presence_detected_fan_on_lights_up` (`automation.living_room_presence_detected_ceiling_fan_on_tv_sofa_lights_fade_up_to_50`, mode `single`) | same sensor off→on | TV Spotlights, Sofa Spotlights and Sofalamp all **not on** (never overrides Movie or a level set by hand) | Power the TV Spotlights first: TV Light rocker off → on; rocker on but `light.tv_spotlights` `unavailable` → off, 2 s, on. Wait up to 15 s for them to be available. Then the three lights `brightness_pct: 50`, `transition: 3`; Ceiling Fan on |

- Triggers use `from`/`to` on↔off only, so the sensor going `unavailable` (Matter/Thread drop-outs) is never treated as empty or present.
- The fade-out leaves the TV Light rocker on, so the TV Spotlights go `unavailable` ~5 min later (#145); that is why the arrive automation power-cycles the rocker.
- Endpoint: only `_occupancy_2` has changed since pairing (20 on/off changes 20:24–20:54 on 2026-12-08; `_3` / `_4` stayed `off`). Walk test done (`_occupancy_2` follows presence); sit-still test not done yet (see WORKLOG step 82). The 10 min wait (#149, WORKLOG step 83) was chosen to exceed the ~8 min `off` spell seen on 8 Dec (only ~2 min of margin); sit-still test pending (#148 item 7).

### Living Room: front door opens → Back Home

| Automation (id) | Trigger | Condition | Action |
|---|---|---|---|
| `living_room_front_door_back_home` (`automation.living_room_front_door_opens_back_home`, mode `single`) | `binary_sensor.front_door_sensor_contact` off→on (door opens) | TV Light rocker (`switch.living_room_switch_bottom`) is off **or** `light.tv_spotlights` is off | If the Dining center, TV Light or Dining top (Walkway) rocker is off: all three on → 3 s (Walkway added #114). Then `scene.turn_on` **`scene.back_home`** (#82) |

- The TV Spotlights are powered by the Living Room **TV Light** rocker (`switch.living_room_switch_bottom`), and the Dining Spotlights by the Dining center rocker. The Walkway Spotlights are powered by the Dining top (Walkway) rocker (#114). The rockers go on 3 s before the scene sets the bulbs to 3500 K / 50%, so they can boot and rejoin. The condition includes the rocker because unpowered bulbs show `unavailable`, not `off`.
- Since #82 the automation **runs the scene**, so `scene.back_home` is the single definition of Back Home. It only powers the spotlight rockers first (3 s for the bulbs to boot and rejoin; unpowered bulbs show `unavailable` within ~5 min, #35), like the Movie automation.

### Living Room: Mini Switch hold runs the Away scene

| Automation (id) | Trigger | Action |
|---|---|---|
| `living_room_mini_switch_hold_away` (mode `single`) | MQTT `zigbee2mqtt/Living Room Mini Switch`, `action: hold` | `scene.turn_on` → `scene.away`: the whole house off, Night Curtain unchanged (see [Scenes](scenes/README.md#away)) |

- `hold` was captured from the device with `mqtt-listen.mjs` (2026-11-20). One long press sends one `hold` message, with no release message.
- Hold was picked over single press, which is too easy to hit by accident. Single and double press do nothing. The old double-press all-off (`living_room_mini_switch_double_all_off`, #58) was deleted in #76; it is recoverable from git history.

### Laundry Room: leak sensor, and offline alert for all leak sensors (#172)

The Laundry Room Leak Sensor gets the same two automations as the Kitchen dishwasher sensor (above), with the entity IDs and wording changed:
`laundry_room_water_leak_alert` (`automation.laundry_room_water_leak_alert`, mode `restart`: critical push + persistent notification `laundry_room_leak`,
a "Still leaking" push every 10 min while wet, an all-clear when dry) and `laundry_room_leak_sensor_battery_low_alert` (`automation.laundry_room_leak_sensor_battery_low`:
`battery_low` on or < 20 %, then daily at 10:00 while low). Both are in the Laundry room area.

**Offline check for both leak sensors.** Z2M per-device `availability: {timeout: 180}` on both sensors (`zigbee2mqtt/devices-availability.yaml`).
They are battery devices, so Z2M doesn't ping them; it marks one `offline` (HA: all its entities `unavailable`) when nothing has arrived for 180 min.
They check in about every 50 min, so that is roughly three missed check-ins.

| Automation (id) | Trigger | Action |
|---|---|---|
| `leak_sensors_unavailable_alert` (`automation.leak_sensors_unavailable_alert`, mode `queued`, no area) | Either `…_water_leak` `unavailable` **for 5 min** (id `down`); back from `unavailable` (id `up`, only if it was down ≥ 5 min, so restarts of Z2M or HA stay quiet); 10:00 daily (id `daily`, only while one is still down) | Normal push to the iPhone 16 Pro, iPad and iPad Air: "Leak sensor offline: <name>" / "Leak sensor back online: <name>" / "Leak sensor still offline" with the names. Manual run = **TEST:** push listing which are offline |

- To add a leak sensor: its `…_water_leak` entity goes in the two trigger lists and the `sensors` variable, and it needs the Z2M availability option.
- Availability needs a **Z2M restart** before it is published (learned in #35). Until the restart, HA shows the device `unavailable` (#172:
  22:28–22:34 on 2026-12-18; both sensors blind and two false "offline" pushes). Restarted 22:34; both publish `online` since.

### Laundry Room: washer / dryer finished

| Automation | Trigger | Action |
|---|---|---|
| `laundry_room_washer_finished` | `sensor.laundry_room_washer_machine_state` run → stop | Notify iPhone + iPad: "Washer finished, ready to unload."; turn on the Laundry Light (`switch.kitchen_switch_2_left`), off after 10 min |
| `laundry_room_dryer_finished` | `sensor.laundry_room_dryer_machine_state` run → stop | Notify iPhone + iPad: "Dryer finished."; turn on the Laundry Light (`switch.kitchen_switch_2_left`), off after 10 min |

- Mode `single`, one automation per machine. Both use the same rocker: if the second machine finishes within the first one's 10 min, the first turn-off ends it early (accepted, #47).
- Test notification sent to both devices on 2026-11-18. **Not yet verified:** a real cycle (`run` → `stop`, notification, rocker on/off).

### Kitchen: dishwasher water leak alert (#167)

Exported to `automations/kitchen_dishwasher_water_leak_alert.yaml`.

| Automation (id) | Trigger | Action |
|---|---|---|
| `kitchen_dishwasher_water_leak_alert` (`automation.kitchen_dishwasher_water_leak_alert`, mode `restart`, area Kitchen) | `binary_sensor.kitchen_dishwasher_leak_sensor_water_leak` → `on` (id `leak`); `on` → `off` (id `dry`) | In parallel to `notify.mobile_app_melvin_iphone_16_pro`, `notify.mobile_app_ipad`, `notify.mobile_app_melvins_ipad_air` (each `continue_on_error`). **Leak:** iOS **critical alert** (`push.sound.critical: 1`, volume 1.0, `interruption-level: critical`, sounds in silent mode / Focus), "💧 Water leak: Kitchen dishwasher", plus HA persistent notification `kitchen_dishwasher_leak`. **Still wet:** every **10 min** another critical push "💧 Still leaking" ("… 20 min since the first alert"), for as long as the sensor stays `on`. **Dry:** normal push "dry again", persistent notification dismissed |

- **Reminders stop** when the sensor goes `off` (the dry trigger restarts the automation, which cancels the loop) or `unavailable`. There is no cap: a sensor stuck at `on` keeps alerting every 10 min. An HA restart also ends the loop. Whether it starts again depends on the sensor going back to `on` after the restart (not tested); a manual run during a leak cancels it too.
- **Manual run = test:** `automation.trigger` has no trigger id, so it sends a normal (not critical) push titled **TEST:**.
- **Battery low (#169):** `kitchen_dishwasher_leak_sensor_battery_low_alert` (`automation.kitchen_dishwasher_leak_sensor_battery_low`, mode `single`, area Kitchen).
  Triggers: `binary_sensor.kitchen_dishwasher_leak_sensor_battery_low` → `on`, or `sensor.kitchen_dishwasher_leak_sensor_battery` below 20 %. Action: normal
  push to the same three devices, "Kitchen dishwasher leak sensor: battery low", with the level and "Replace the CR2032 soon". Each trigger fires once per
  crossing (one or two pushes), then a **daily reminder at 10:00** ("battery still low") while `_battery_low` is `on` or the level is below 20 %;
  it stops by itself once a new battery reports. Manual run = **TEST:** push.
- Critical alerts need "Critical Alerts" allowed for the HA Companion app on each device (iOS Settings → Notifications → Home Assistant).

### Z1 Pro switches: overload / overheat warning (#159)

The Z1 Pro has no overload or overheat entity in Z2M (2.14.4), so HA watches each switch's own sensors instead and warns before the
switch's built-in protection cuts a relay. Exported to `automations/z1_pro_overload_warning.yaml`.

| Automation (id) | Trigger | Action |
|---|---|---|
| `z1_pro_overload_warning` (`automation.z1_pro_switches_overload_overheat_warning`, mode `queued`, max 12, no area) | `numeric_state`, **above the limit for 1 min**, on the `_power` (`above: 320` W), `_current` (`above: 1.4` A) and `_device_temperature` (`above: 60` °C) sensors of `kitchen_switch_1`, `living_room_switch`, `dining_switch` and `smart_wall_switch_z1_pro` (Bedroom Switch). Trigger ids `power` / `current` / `temperature` | In parallel: `notify.mobile_app_melvin_iphone_16_pro`, `notify.mobile_app_ipad`, `notify.mobile_app_melvins_ipad_air` (each `continue_on_error`). Title e.g. "Dining Switch overload" / "Bedroom Switch too hot"; message "Dining Switch (Dining Room): Current 1.62 A, above the 1.4 A limit for 1 min." |

- **Limits.** Aqara's Z1 Pro user manual (ZNQBKG42LM–45LM, [PDF](https://www.aqara.com/wp-content/uploads/2023/12/Z1-Pro-User-Manual.pdf)) rates the load at
  ≤ 2,200 W incandescent or **≤ 400 W energy-saving / LED / fluorescent, total over all circuits**, 220 V~ 50 Hz. It gives no current rating.
  The loads here are LED, so the warning is 80 % of 400 W = **320 W**, and **1.4 A** ≈ 320 W / 230 V (nominal). Temperature: **60 °C** (the
  manual only gives the room operating range, −10 to 40 °C; normal readings are 35–37 °C). The current limit is derived, not from Aqara.
- **To change a limit**, edit the trigger's `above:` value. The message reads the limit from `trigger.above`, so there is one place per limit.
- **Once per excursion:** a `numeric_state` trigger only fires when a reading crosses the limit (and has stayed above it for 1 min). It fires again
  only after the reading has dropped below and crossed again. No repeats while it stays high.
- **Manual run = test.** `automation.trigger` has no trigger data, so the templates fall back to the Living Room Switch power reading and a
  320 W limit, and the title starts with **TEST:**.
- Not yet verified: a real excursion (nothing was overloaded on purpose).

## Scenes

7 scenes, created in HA with `POST /api/config/scene/config/<id>` and exported to `scenes/<id>.yaml`.
**Every entity, state, trigger and what each scene leaves alone: [scenes/README.md](scenes/README.md).**

| Scene | In one line | Run by |
|---|---|---|
| `scene.good_morning` | Master Bedroom main light, LED Cove, Bedlamp 100 % @ 4000 K on, Night Curtain open; Office light on | NG Premium |
| `scene.movie` | Living Room only (#78): TV Light rocker on, TV Spotlights + Sofalamp 50 %, Sofa Spotlights off | Living Room Switch 4th rocker, NG Premium |
| `scene.away` | Whole house off (#74; Bedroom Spotlight, Curtain LED and Cabinet LED added in #134; 23 entities since #153, which keeps the TV Light and Dining Walkway rockers on and turns the Walkway Spotlights off instead), Night Curtain unchanged | Living Room Mini Switch hold, NG Premium |
| `scene.goodnight` | Living, Dining, Kitchen, Laundry, Office off (#38); Master Bedroom and Dining Walkway untouched | NG Premium |
| `scene.office_hour` | Office ceiling light 6000 K (reports 6024 K), ring off, brightness kept | Office time automation, NG Premium Office card |
| `scene.after_office` | Office ceiling light 4000 K, ring off, brightness kept | Office time automation, NG Premium Office card |
| `scene.back_home` | Fan, Walkway and spotlight rockers on, TV + Dining Spotlights 50 % @ 3500 K (report 3508 K) (#82) | Front door, North Gaia tile (not in NG Premium) |

Night Curtain = relay **ON = open, OFF = closed**.

## Dashboard

`dashboards/home.yaml` is one responsive **sections** dashboard with built-in cards only (no HACS).

| Screen | Layout |
|---|---|
| Phone | 1 column; hourly weather; tablet header hidden |
| 10" tablet, landscape (≥1024px) | up to 4 columns; greeting/clock + daily forecast header (2 columns wide) |

| View | Sections |
|---|---|
| **Home** | tablet header (greeting, clock, weather, drybox RH) · weather (phone) · **Office** (ceiling light, ring, E1 automation, **Drybox** subsection: humidity gauge, desiccant alert >50% RH, temperature, 7-day history) · **Living Room** (Roborock controls, alerts, routines, mop settings) · Roborock map · **Master Bedroom** (Main light / LED Cove / Night Curtain toggles, Bedlamp brightness and colour temperature, power, Mini Switch, automation tiles, low-battery alert) · **Master Bathroom** (#165: motion + light-level badges, Light / Cove LED / Bedroom Spotlight power toggles, power, energy, the two motion automations, P1 low-battery alert) · Media (SHIELD) · Shopping list |
| **System** | Zigbee2MQTT · SLZB-MR5U coordinator · Roborock maintenance · Device health (batteries, temperatures) · Updates & backups |

Badges at the top: person, weather, Office light, Drybox RH, plus Bedroom motion / Roborock / SHIELD / Pairing
(shown only when active). Restart buttons ask for confirmation. Automation tiles: tap the icon to enable or disable.

Live in HA as **North Gaia**: `http://192.168.1.40/dashboard-north-gaia` (sidebar).

Push changes after editing the YAML (creates the dashboard if missing, then saves the config):

```bash
scripts/push-dashboard.sh            # dashboards/home.yaml -> /dashboard-north-gaia "North Gaia"
```

Needs `HA_TOKEN`, ruby and node ≥ 22. Edits made in the HA UI get overwritten by the next push,
so keep the YAML as the source of truth.

Wall tablet: use the HA Companion app or Fully Kiosk Browser in fullscreen, and set it as the
default dashboard on that device (Profile → Dashboard).

## NG Premium dashboard

SaaS-style dashboard app (issue #3) in `premium/` (details: `premium/README.md`). Live at
`http://192.168.1.40/dashboard-premium` (sidebar **NG Premium**), served from `/config/www/premium/` and reusing HA's own
websocket connection (no token). Deploy with `scripts/deploy-premium.sh` (needs the Samba share mounted at `/Volumes/config`).

| Area | Notes |
|---|---|
| Theme | Auto / Day / Night, saved per device. Day accent blue `#2563eb`, Night indigo `#7c7cf0` |
| Panels | top bar · scenes · KPIs · rooms (lights, curtain, Roborock + routines, drybox) · Laundry Room (washer/dryer status, progress, finish time, energy today) · bus stops · energy · security + timeline · Cmd/Ctrl+K |
| Bus card | Row under the KPIs, compact; ETAs in minutes for every bus today (`Tmr HH:MM` next day), HA polls every 10 min; `ServiceNotice` `NO_MORE_BUSES_TODAY` shows "No more buses today" + first bus; header shows Live / Timetable |
| Theme | Auto = by time (Day 07:00–18:59, Night otherwise); Day / Night lock it |
| Matter LED tiles | Living Room **Cabinet LED** and Master Bedroom **Curtain LED**: toggle, brightness and 3500 / 4000 / 6000 K swatches (#103, #129) |
| Data gaps | no whole-home meter, solar, room climate, locks/doors/cameras, or presence tracker → designed empty states |

## Scripts

All need `HA_TOKEN` (and optionally `HA_URL`, default `http://192.168.1.40`) and Node ≥ 22.

| Script | Use |
|---|---|
| `scripts/push-dashboard.sh [file] [url_path] [title] [icon]` | YAML → JSON (ruby) → create the dashboard if missing → save config → read back |
| `node scripts/ha-ws.mjs '<json>' ...` | Raw websocket commands. `"$1.area_id"` references an earlier result. E.g. create an area and assign a device:<br>`node scripts/ha-ws.mjs '{"type":"config/area_registry/create","name":"X"}' '{"type":"config/device_registry/update","device_id":"…","area_id":"$1.area_id"}'` |
| `scripts/deploy-premium.sh` | Build `premium/`, rsync to `/Volumes/config/www/premium/`, create/update the NG Premium dashboard |
| `node scripts/ota-on-wake.mjs <z2m name> <update.entity> [s]` | Firmware update for a sleepy device: waits for its next message (press it), then calls `update.install` **once** |
| `node scripts/mqtt-listen.mjs <topic> [seconds]` | Print MQTT messages through HA (read-only). E.g. `'zigbee2mqtt/Bedroom Mini Switch' 60` to see button payloads |

Automations are created with the REST config API (`POST /api/config/automation/config/<id>`), then exported:

```bash
curl -s "$HA_URL/api/config/automation/config/<id>" -H "Authorization: Bearer $HA_TOKEN" \
  | ruby -rjson -ryaml -e 'puts JSON.parse(STDIN.read).to_yaml' > automations/<id>.yaml
```

## Agentic: ha-agent container

`melvinlee/ha-agent` (#137) runs the `home-assistant` subagent headless in a container: one request in, one answer out
(Ubuntu 24.04, Node.js 22, Claude Code 2.1.332 pinned, `curl`, `jq`, `gh`, non-root uid 10001). The project dir `/opt/ha-lab` holds the agent,
`.mcp.json` (HA MCP server at `${HA_URL}/api/mcp`, `Authorization: Bearer ${HA_TOKEN}`, **no default URL**), `.claude/settings.json`,
the skills in `.claude/skills/` and a container `CLAUDE.md`. The agent is also installed at user scope (`~/.claude/agents/`), so `--agent home-assistant` resolves from any
working directory; so are the skills (`~/.claude/skills/`). No token is in the image; all come from the environment. The root filesystem is read-only: the entrypoint seeds `$HOME`
(an emptyDir) with the user-scope files. `tini` is PID 1: it reaps child processes and passes SIGTERM on to Claude Code.

| Variable | Kubernetes source | Use |
|---|---|---|
| `HA_URL` | ConfigMap `ha-agent-config` | HA base URL, e.g. `http://192.168.1.40` (the pod must reach it) |
| `HA_TOKEN` | Secret `ha-agent-secrets` | HA long-lived token (MCP + REST fallback) |
| `ANTHROPIC_BASE_URL` | Secret `ha-agent-secrets` | Anthropic-compatible model endpoint (Claude Code appends `/v1/messages`) |
| `ANTHROPIC_AUTH_TOKEN` | Secret `ha-agent-secrets` | Token for that endpoint, sent as `Authorization: Bearer`; the entrypoint sets `ANTHROPIC_API_KEY` empty and drops `CLAUDE_CODE_OAUTH_TOKEN` so this one is used |
| `GH_TOKEN` | Secret `ha-agent-secrets` | `gh` CLI (not used by the agent yet) |

| Args | Runs |
|---|---|
| `[--agent <name>] "<request>"` | `claude -p "<request>" --agent <name, default home-assistant> --dangerously-skip-permissions` in `/opt/ha-lab`, then exits. Stops with a message if `HA_URL`, `HA_TOKEN`, `ANTHROPIC_BASE_URL` or `ANTHROPIC_AUTH_TOKEN` is missing |
| `[--agent <name>] "/<skill> [args]"` | the same, with a skill as the request: the CLI expands `/ha-update-check` into its `SKILL.md` before the model sees it (checked in 2.1.332 with `--agent`, which doesn't need the `Skill` tool) |
| `claude <args…>` | the Claude Code CLI in `/opt/ha-lab`, e.g. `claude mcp list` |
| (none) | exits 64 with a usage line |

**Permissions.** Permission checks are skipped in every mode (the user's choice; allowed because the container is non-root): the user-scope `~/.claude/settings.json` sets `permissions.defaultMode: "bypassPermissions"` (so `claude <args…>` and an interactive `claude` via `kubectl exec` skip them too), with `skipDangerousModePermissionPrompt`, and `-p` runs also pass `--dangerously-skip-permissions`. The **deny** rules in
`.claude/settings.json` (`git`, `gh pr`, `env`/`printenv`, `Edit`, `Write`) still apply; `gh issue` is allowed. Beyond that, the agent's own guardrails are
all that stop writes.

**No Remote Control** (dropped 2026-12-19). Remote Control only runs on a claude.ai login (it refuses `CLAUDE_CODE_OAUTH_TOKEN` and doesn't use
`ANTHROPIC_BASE_URL`), and in a pod it also stopped at a one-time "Enable Remote Control?" prompt with no TTY to answer it, so the Deployment
crash-looped. The image now only runs requests, with the model endpoint from the Secret. `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1` is set.

Build and push (from the repo root, with `docker buildx`):

```bash
agentic/build.sh --load            # native arch into the local Docker, for docker run
agentic/build.sh                   # linux/amd64 + linux/arm64 on `ha-agent-builder` (docker-container driver, created once), no push
agentic/push.sh [tag]              # docker login first; pushes :<tag> (default latest) + :<short git sha> if the tree is clean, then imagetools inspect
DRY_RUN=1 agentic/push.sh          # print the commands only
```

The default `docker` driver can't build multi-platform images; `agentic/builder.sh` creates the docker-container builder and
`build.sh` and `push.sh` share it. That builder keeps no multi-arch image locally, so a push rebuilds (from cache).

Run locally (tokens from the environment, never echoed):

```bash
set -a; source .envrc; set +a; export HA_URL=http://192.168.1.40     # plus ANTHROPIC_BASE_URL and ANTHROPIC_AUTH_TOKEN
docker run --rm -e HA_URL -e HA_TOKEN melvinlee/ha-agent claude mcp list                  # home-assistant: ✔ Connected
docker run --rm -e HA_URL -e HA_TOKEN -e ANTHROPIC_BASE_URL -e ANTHROPIC_AUTH_TOKEN melvinlee/ha-agent "What is the Bedlamp brightness?"
```

Deploy to Kubernetes (by hand). It's a **Job**: `claude -p` answers once and exits, and a Deployment would restart the pod and repeat the
request (and any light change) forever.

```bash
kubectl apply -f agentic/k8s/namespace.yaml -f agentic/k8s/configmap.yaml
kubectl -n ha-agent create secret generic ha-agent-secrets \
  --from-literal=HA_TOKEN="$HA_TOKEN" --from-literal=ANTHROPIC_BASE_URL="$ANTHROPIC_BASE_URL" \
  --from-literal=ANTHROPIC_AUTH_TOKEN="$ANTHROPIC_AUTH_TOKEN" --from-literal=GH_TOKEN="$GH_TOKEN" \
  --dry-run=client -o yaml | kubectl apply -f -          # or fill a git-ignored copy of secret.example.yaml
# a request: edit args in job.yaml, then (a Job's pod template can't change in place)
kubectl -n ha-agent delete job ha-agent --ignore-not-found && kubectl apply -f agentic/k8s/job.yaml && kubectl -n ha-agent logs -f job/ha-agent
```

The Job has `backoffLimit: 0`, `restartPolicy: Never`, a 600 s deadline, a read-only root and emptyDirs for `/home/agent` and `/tmp`.

**Sandbox.** Claude runs with permissions skipped, so the pod is the boundary:

| Layer | Setting |
|---|---|
| Namespace | Pod Security `restricted` enforced (no root, privileged, capabilities, hostPath, host network/PID) |
| Pod | uid 10001, `allowPrivilegeEscalation: false`, `capabilities: drop ALL`, `seccompProfile: RuntimeDefault`, read-only root, CPU 1 / memory 1 Gi limits |
| Kubernetes API | ServiceAccount `ha-agent` with `automountServiceAccountToken: false` and no RoleBinding |
| Network (`networkpolicy.yaml`, Cilium 1.17) | No ingress. Egress only to DNS (answers only for the allowed names), HA `192.168.1.40:80`, and HTTPS to `llm-gateway.aisg.sg` (model endpoint), `api.github.com` and `github.com` (`gh` for issues). LAN, nodes, pods, services, metadata and every other host or port are dropped |
| Image | Pinned by digest in the Job and both CronJobs; update the digest after `agentic/push.sh` |
| Claude | deny rules: `git`, `gh pr`, `env`/`printenv`, `Edit`, `Write` (`gh issue` is allowed) |

**Daily report** (`cronjob-daily-report.yaml`, `ha-agent-daily-report`, 08:00 Asia/Singapore, `concurrencyPolicy: Forbid`, 900 s deadline, 7 runs kept).
The `ha-daily-report` agent checks unavailable devices (Spotlight T2 bulbs with their rocker off don't count), batteries under 25 %, both leak sensors
(`ha-offline-spells`), pending updates and automations switched off. It always writes the report to the Job log; pushes to the iPhone only when
something needs attention (time-sensitive if urgent); and opens at most 2 GitHub issues per run, label `agent-report`, after checking open ones.
It is read-only in HA apart from that push.

```bash
kubectl -n ha-agent create job --from=cronjob/ha-agent-daily-report ha-agent-daily-report-manual-$(date +%s)   # run once now
kubectl -n ha-agent get jobs; kubectl -n ha-agent logs job/<name>                                               # the report
```

**Update check** (`cronjob-update-check.yaml`, `ha-agent-update-check`, 20:00 Asia/Singapore, same pod spec, deadline and history as the daily report).
Its args are `--agent home-assistant /ha-update-check`: the `ha-update-check` skill (`agentic/config/skills/ha-update-check/SKILL.md`) holds the rules and
the `home-assistant` agent supplies the tools. It reads every `update.*` entity that is `on` (skipped versions left out), fetches each release's notes from
GitHub without a token (`GH_TOKEN` gets 401; unauthenticated calls allow 60 an hour), and gives each update 2 to 3 lines plus a verdict:
**Update now** (security fix, a fix for a problem seen here, a patch with nothing breaking for this house) or **Wait** (pre-release, beta or
`experimental` build, a `.0` release, breaking changes that need config work, or SLZB coordinator firmware, which needs a planned window).
The full summary goes to the Job log and one push to the iPhone, "⬆️ HA updates: N" with one line per update (no push when nothing is pending).
The push has `url: /config/updates`, so tapping it opens **Settings > Updates** in the HA app (iOS clears the notification on tap). The full summary
also goes to a persistent HA notification (`notification_id: ha_update_check`, replaced each run, dismissed when nothing is pending).
It never installs an update; it only calls `notify` and `persistent_notification`. `/ha-update-check dry-run` does everything but the push and the HA notification.
The daily report keeps its own updates line.

| Schedule (Asia/Singapore) | CronJob | Runs |
|---|---|---|
| 08:00 | `ha-agent-daily-report` | `--agent ha-daily-report` (agent) |
| 20:00 | `ha-agent-update-check` | `--agent home-assistant /ha-update-check` (skill) |

```bash
kubectl apply -f agentic/k8s/cronjob-update-check.yaml
kubectl -n ha-agent create job --from=cronjob/ha-agent-update-check ha-agent-update-check-manual-$(date +%s)   # run once now (sends the push)
kubectl -n ha-agent logs job/<name>                                                                             # the summary
```

After changing an agent or skill, rebuild and pin the image in **both** CronJobs:

```bash
agentic/push.sh <tag>                                        # from a clean tree: also tags :<short git sha>; prints the digest (imagetools inspect)
# set image: melvinlee/ha-agent@sha256:<digest> in cronjob-daily-report.yaml and cronjob-update-check.yaml (and job.yaml if wanted), then
kubectl apply -f agentic/k8s/cronjob-daily-report.yaml -f agentic/k8s/cronjob-update-check.yaml
```

Check it with `job-escape-test.yaml` (same pod spec, a script instead of Claude): every line should say PASS.

```bash
kubectl -n ha-agent delete job ha-agent-escape-test --ignore-not-found && kubectl apply -f agentic/k8s/job-escape-test.yaml
kubectl -n ha-agent wait --for=condition=complete --timeout=180s job/ha-agent-escape-test; kubectl -n ha-agent logs job/ha-agent-escape-test
```

Not covered: kernel isolation (runc; gVisor/Kata would add it) and what `HA_TOKEN` and `GH_TOKEN` can do once the pod reaches HA and GitHub. Give them a non-admin HA user and a fine-grained, issues-only GitHub token.

## Secret scanning (gitleaks + TruffleHog)

`.pre-commit-config.yaml` runs **gitleaks** (v8.30.1, config `.gitleaks.toml`: default rules + a `home-assistant-token` rule),
**TruffleHog** (local binary, `brew install trufflehog`; staged changes only, fails on **any** match, verified or not, so an unverifiable or offline secret still blocks) and
basic checks (YAML with HA `!include` tags allowed, JSON, end of file, trailing whitespace, large files, merge conflicts,
private keys) on every commit.

```bash
pre-commit install                                         # once per clone
SSL_CERT_FILE=/etc/ssl/cert.pem pre-commit run --all-files # first run downloads the hook envs; this Mac's uv Python needs the CA bundle
pre-commit run trufflehog-full --hook-stage manual          # TruffleHog over the whole git history (verified + unknown)
```

`--all-files` doesn't widen the TruffleHog hook: it always scans only the staged diff. Use `trufflehog-full` for a full scan.

- History scan (2026-11-16): 108 commits, **no leaks**.
- TruffleHog 3.100.0 (2026-11-25, #125): full git history (165 commits, 1004 chunks) and the working tree incl. git-ignored files
  (`.env*`, `.claude/settings.local.json`; `node_modules`, `premium/dist` excluded), `--no-verification`: **0 findings**.
- Verified (scratch repo, the hook's exact entry): a staged fake GitHub token is **caught** (exit 183). With `--results=verified` it passed
  (exit 0), which is why the hook doesn't filter. A fake HA token (JWT) isn't a TruffleHog detector at all; **gitleaks** blocks it.
  The whole history with *all* result types (unverified too, `--no-verification`): **0 findings**, so the strict hook flags nothing existing.
- No `trufflehog` binary: every commit fails ("Executable `trufflehog` not found"). Install it rather than skip the hook.
- CI: `.github/workflows/secret-scan.yml` runs TruffleHog v3.100.0 (`--results=verified,unknown`): pushed commits on `main`, a PR's commits,
  and the **whole history** weekly (Mondays 03:17 UTC) and by hand (`workflow_dispatch`). Actions pinned to commit SHAs, image pinned with
  `version`, checkout with `persist-credentials: false`. It contacts the detectors' providers to check whether a match is live.
  False positive: add `trufflehog:ignore` on that line.
- `unknown` means verification couldn't finish (provider down, rate limit), so the weekly full scan can go red with no leak. Re-run it
  before rotating anything.
- After a history rewrite (force-push to `main`) the push run can't resolve the old commit and fails: run the workflow by hand for a full scan.
- The repo is **public**: rotate any secret that is found first, then remove it from history (ask before rewriting history).
- Verified: a commit containing a fake `HA_TOKEN="eyJ…"` is **blocked** (rules `jwt` + `home-assistant-token`).

## Claude Code skills

Project skills in `.claude/skills/` (loaded when a Claude Code session starts in this repo):

| Skill | Triggers on |
|---|---|
| `ha-zigbee-device` | rename / move a Zigbee device, create an area, name rockers |
| `ha-automation` | "when X do Y", auto-off, button/slider mappings (payload capture → create → trace → export) |
| `ha-scene` | create or change scenes (range check, create, test, export, dashboard) |
| `ng-premium-deploy` | changes to the NG Premium app, build, deploy, verify what HA serves |
| `sleepy-device-settings` | settings/OTA on battery devices (send once, wake; `ota-on-wake.mjs`; debug log) |
| `issue-workflow` | create/update issues, branch, worklog, PR without attribution |

## Workflow

- One GitHub issue per piece of work, on a branch `feature/<issue>-<slug>`, with a PR to `main` ("Closes #n").
  Example: issue #1 Master Bedroom → PR #2.
- Changes are applied to live HA first, then recorded here (exported automations, dashboard YAML, worklog entry).
- Commit messages have **no `Co-Authored-By` trailer**.
