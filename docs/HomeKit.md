# HomeKit Bridge

Home Assistant shares some of its entities with Apple Home through the **HomeKit Bridge** integration (`homekit`).
Bridges are set up in the UI (**Settings → Devices & services → HomeKit Bridge**). None of them is in `configuration.yaml`.
HA keeps their settings in `/config/.storage/core.config_entries` and the pairing data in `/config/.storage/homekit.<entry_id>.*`.
The pairing files hold the HomeKit keys: don't copy them into this repo.

Live HA has three bridges: **HASS Bridge:21064**, **HASS Bridge WB:21065** and **HASS Bridge TS:21066**.
This page covers only the 21064 bridge so far.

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
| Area (README Areas & devices table) | Living Room |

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

### Changing it

- Add or remove entities with **Configure** on the bridge's entry. HA reloads the bridge and Apple Home picks up the change without re-pairing.
- Then refresh this page from the diagnostics. Leave out `pairing_id`, the client IDs and `iid_storage`.
