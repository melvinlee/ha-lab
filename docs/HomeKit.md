# HomeKit Bridge

Home Assistant shares some of its entities with Apple Home through the **HomeKit Bridge** integration (`homekit`).
Bridges are set up in the UI (**Settings → Devices & services → HomeKit Bridge**). None of them is in `configuration.yaml`.
HA keeps their settings in `/config/.storage/core.config_entries` and the pairing data in `/config/.storage/homekit.<entry_id>.*`.
The pairing files hold the HomeKit keys: don't copy them into this repo.

Live HA has three bridges (2026-12-14):

| Bridge | Entry ID | Port | Area (HA device registry) | Shares |
|---|---|---|---|---|
| [HASS Bridge:21064](#hass-bridge21064) | `01M8VFY1Q4QNEQP1H272J9G56S` | 21064 | Office | Office ceiling light (2 channels), Office and drybox temperature/humidity |
| [HASS Bridge ID:21065](#hass-bridge-id21065-living-room) | `01M9MSZ7N9XHDVEJRMHMGZNY1K` | 21065 | Living Room | Ceiling Fan rocker, Sofa Spotlights, TV Spotlights, Sofalamp; Dining Spotlights, Dining Switch Spotlight and Dining Table rockers (#161) |
| [HASS Bridge 2D:21066](#hass-bridge-2d21066-bathroom) | `01M9PVY7SX2V8DSNQJHZYV74ZT` | 21066 | Bathroom | Bathroom LED Cove and Main Light (D1 left and center relays) |

**HASS Bridge WB:21065** and **HASS Bridge TS:21066** were listed as `loaded` earlier on 2026-12-12 (#155), but by 17:35 they were gone:
see [WB and TS bridges](#wb-and-ts-bridges-removed).

### Names and ports

The UI flow doesn't let you pick either. It names a new bridge `HASS Bridge <two random letters>` and takes the next free port
from 21065 up. The entry title is `<name>:<port>`. The planned "HASS Bridge LR" on 21067 wasn't possible: the flow chose
"HASS Bridge ID" and 21065 (free again after the WB bridge was removed). Changing either would mean YAML (`homekit:` in
`configuration.yaml`) or deleting and re-creating the entry, which also breaks the Apple Home pairing.

## HASS Bridge:21064

Read on 2026-12-12 from the integration's diagnostics (`GET /api/diagnostics/config_entry/<entry_id>`).

| Setting | Value |
|---|---|
| Title | HASS Bridge:21064 |
| Config entry ID | `01M8VFY1Q4QNEQP1H272J9G56S` (MCP shows it shortened as `homekit:G56S`) |
| Name in Apple Home | HASS Bridge |
| Port | 21064 |
| Mode | `bridge` |
| `exclude_accessory_mode` | `true` |
| Filter | `include_entities` only (no include/exclude domains, no excluded entities, no devices) |
| Created | 2026-12-02 21:43 (SGT), set up in the UI (`source: user`) |
| Options last changed | 2026-12-04 19:29 (SGT) |
| State | `loaded` |
| Paired controllers | 1 (admin) |
| Area (HA device registry) | Office |
| Area (README Areas & devices table) | Living Room (left as it is, #155) |

### Entities sent to Apple Home

| HomeKit accessory | Entity | Device | HomeKit type |
|---|---|---|---|
| Office Light White | `light.aqara_ceiling_light_t1_white` | Aqara Ceiling light T1 (white channel) | Lightbulb |
| Office Light Rgb | `light.aqara_ceiling_light_t1_rgb` | Aqara Ceiling light T1 (RGB ring) | Lightbulb |
| Office Temperature Sensor Temperature | `sensor.office_temperature_sensor_temperature` | Aqara temperature and humidity sensor (Office) | Temperature sensor + battery |
| Office Temperature Sensor Humidity | `sensor.office_temperature_sensor_humidity` | Aqara temperature and humidity sensor (Office) | Humidity sensor + battery |
| Drybox Sensor Temperature | `sensor.drybox_sensor_temperature` | Aqara temperature and humidity sensor (drybox) | Temperature sensor + battery |
| Drybox Sensor Humidity | `sensor.drybox_sensor_humidity` | Aqara temperature and humidity sensor (drybox) | Humidity sensor + battery |

The bridge itself is accessory 1, so Apple Home sees 7 accessories in all.

It shares **only Office and drybox entities**, even though the README row puts it in the Living Room.

### Changing it

- Add or remove entities with **Configure** on the bridge's entry. HA reloads the bridge and Apple Home picks up the change without re-pairing.
- Then refresh this page from the diagnostics. Leave out `pairing_id`, the client IDs and `iid_storage`.

## HASS Bridge ID:21065 (Living Room)

Created on 2026-12-12 for #155 and read back from the diagnostics at 17:41. The Dining Room lights were added on 2026-12-14 (#161) and read back the same way.

| Setting | Value |
|---|---|
| Title | HASS Bridge ID:21065 |
| Config entry ID | `01M9MSZ7N9XHDVEJRMHMGZNY1K` (MCP: `homekit:NY1K`) |
| Name in Apple Home | HASS Bridge ID |
| Port | 21065 |
| Mode | `bridge` |
| `exclude_accessory_mode` | `true` |
| Filter | `include_entities` only (no include/exclude domains, no excluded entities, no devices / device triggers) |
| Created | 2026-12-12 17:39 (SGT), set up through the config flow (`source: user`) |
| State | `loaded` |
| Paired controllers | 1 (admin) at 17:41 on 2026-12-12; 2 on 2026-12-14 |
| Area (HA device registry) | Living Room (set after creation) |

### Entities sent to Apple Home

| HomeKit accessory | Entity | Device | HomeKit type |
|---|---|---|---|
| Living Room Switch Ceiling Fan | `switch.living_room_switch_top` | Living Room Switch (Aqara Z1 Pro, top rocker relay that powers the fan) | Switch |
| Sofa Spotlights | `light.sofa_spotlights` | Z2M group (`light.sofa_spotlight_1`, `_2`) | Lightbulb |
| TV Spotlights | `light.tv_spotlights` | Z2M group (`light.tv_spotlight_1`, `_2`) | Lightbulb |
| Sofalamp | `light.sofalamp` | IKEA TRADFRI bulb | Lightbulb |
| Dining Spotlights | `light.dining_spotlights` | Z2M group id 3 (`light.dining_spotlight_1`-`_3`), Dining Room (#161) | Lightbulb |
| Dining Switch Spotlight | `switch.dining_switch_center` | Dining Switch (Aqara Z1 Pro, center rocker relay that powers the Dining Spotlights), Dining Room (#161) | Switch |
| Dining Switch Dining Table | `switch.dining_switch_bottom` | Dining Switch (Aqara Z1 Pro, bottom rocker, Dining Table), Dining Room (#161) | Switch |

The bridge itself is accessory 1, so Apple Home sees 8 accessories in all. The bridge device is in the Living Room area in HA; in Apple Home each
accessory can be put in its own room, so move the three Dining ones to the Dining Room there.

- The fan rocker is a plain **Switch** in Apple Home (decided in #155). Showing it as a fan would need a template `fan` entity in HA.
- The TV Spotlights bulbs sit behind the **TV Light** rocker (`switch.living_room_switch_bottom`). When that rocker is off they lose
  power and go `unavailable` about 5 minutes later (Z2M availability), so the TV Spotlights tile in Apple Home stops responding until the rocker is on again.
- The same goes for the Dining Spotlights and the Dining **center** rocker (`switch.dining_switch_center`). That rocker is shared (#161), so it can be
  turned back on from Apple Home.
- The Dining **top** rocker (`switch.dining_switch_top`, Walkway) is **not** shared (#161): it powers the Living Room Walkway Spotlights and stays on.
  Only the group `light.dining_spotlights` is shared, not the single bulbs, as for the Sofa and TV Spotlights.

### How it was created

So the bridge never shared unrelated entities, even briefly:

1. Config flow (`homekit`), domain step: only `water_heater`, a domain with no entities in this house. Pairing step: submit. HA created the entry.
2. Options flow straight after: mode `bridge`, inclusion mode `include`, domains `light` + `switch`, then picked the 4 entities; no device triggers.
   Picking entities turns the filter into `include_entities` and clears `include_domains`.
3. #161: options flow again (MCP `start_flow` options on `homekit:NY1K`): mode `bridge`, `include`, domains `light` + `switch`, the 4 existing entities
   plus the 3 Dining ones, no device triggers. HA reloads the bridge; Apple Home gets the new accessories without re-pairing.

## HASS Bridge 2D:21066 (Bathroom)

Created on 2026-12-13 for #157 and read back from the diagnostics at 12:53.

| Setting | Value |
|---|---|
| Title | HASS Bridge 2D:21066 |
| Config entry ID | `01M9PVY7SX2V8DSNQJHZYV74ZT` (MCP: `homekit:74ZT`) |
| Name in Apple Home | HASS Bridge 2D |
| Port | 21066 |
| Mode | `bridge` |
| `exclude_accessory_mode` | `true` |
| Filter | `include_entities` only (no include/exclude domains, no excluded entities, no devices / device triggers) |
| Created | 2026-12-13 12:52 (SGT), set up through the config flow (`source: user`) |
| State | `loaded` |
| Paired controllers | 0 at 12:53 (not paired in Apple Home yet) |
| Area (HA device registry) | Bathroom (set after creation) |

### Entities sent to Apple Home

| HomeKit accessory | Entity | Device | HomeKit type |
|---|---|---|---|
| Bathroom Switch D1 LED Cove | `switch.bathroom_switch_d1_left` | Bathroom Switch D1 (Aqara D1 triple rocker QBKG26LM, left relay) | Switch |
| Bathroom Switch D1 Main Light | `switch.bathroom_switch_d1_center` | Bathroom Switch D1 (center relay) | Switch |

The bridge itself is accessory 1, so Apple Home sees 3 accessories in all.

- **Bath mode** (`switch.bathroom_switch_d1_right`, the decoupled right relay that pauses the auto-off) is **not shared** (#157 decision).
- Both lights stay plain **Switches** in Apple Home (#157 decision, no `switch_as_x` wrapper), so Apple Home scenes that only
  pick up lights won't include them.
- The Bathroom motion automations still act on these relays. By design, a light switched on from Apple Home with nobody in the room
  goes off again after 15 minutes (`bathroom_no_motion_15_min_turns_off_lights` also triggers on a light being on for 15 min). Not yet tested.

### How it was created

Same as the Living Room bridge: config flow with only `water_heater` in the domain step, submit the pairing step, then the options
flow straight after (mode `bridge`, inclusion mode `include`, domain `switch`, the 2 entities, no device triggers).
The name "2D" and port 21066 were picked by the flow (#157: keep them).

## WB and TS bridges (removed)

The issue text (#155, checked earlier on 2026-12-12) listed **HASS Bridge WB:21065** and **HASS Bridge TS:21066**, both `loaded`.
At 17:35 the same day, websocket `config_entries/get` (domain `homekit`), MCP and the device registry showed neither of them.
No HomeKit records were in the core log for that day, so this page can't say who removed them or what they shared.
The new Living Room bridge then took port 21065.
If they come back, document them here from their diagnostics.
