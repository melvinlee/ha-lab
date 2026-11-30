# Scenes

Every scene in this folder is an **export** of a scene that lives in Home Assistant (`GET /api/config/scene/config/<id>`).
Live HA is the source of truth; these files are the record. Last checked against live HA: **2026-11-29** (all 7 match, #132).

A scene only sets the entities it lists. Anything not listed keeps its state, and a listed light without `brightness` or
`color_temp_kelvin` keeps its current level or colour temperature. A scene can't sequence (no "rocker on, wait, then bulb"),
which is why some automations power a rocker first and then run the scene.

Brightness is shown as % with HA's raw value (0-255) in brackets: % = round(raw / 255 × 100).

## Overview

| Scene | Entity | What it does | What runs it |
|---|---|---|---|
| [Good morning](#good-morning) | `scene.good_morning` | Master Bedroom up: main light, LED Cove, Bedlamp 100 % @ 4000 K, curtain open; Office light on | NG Premium scenes bar |
| [Movie](#movie) | `scene.movie` | Living Room movie light: TV Spotlights and Sofalamp 50 %, Sofa Spotlights off | Living Room Switch 4th rocker; NG Premium scenes bar |
| [Away](#away) | `scene.away` | Whole house off (24 lights, rockers and loads); Night Curtain left alone | Living Room Mini Switch **hold**; NG Premium scenes bar |
| [Goodnight](#goodnight) | `scene.goodnight` | Living, Dining, Kitchen, Laundry and Office off; Master Bedroom left alone | NG Premium scenes bar |
| [Office hour](#office-hour) | `scene.office_hour` | Office ceiling light 6000 K, ring off | Office time-based automation (weekdays 09:00-18:00); NG Premium Office card |
| [After office](#after-office) | `scene.after_office` | Office ceiling light 4000 K, ring off | Office time-based automation (outside office hours); NG Premium Office card |
| [Back Home](#back-home) | `scene.back_home` | Fan, Walkway and spotlight rockers on, TV + Dining Spotlights 50 % @ 3500 K | Front door opens; North Gaia Back Home tile |

Where the buttons are:
- **NG Premium** (`/dashboard-premium`): scenes bar = `SCENES` in [`premium/src/config.ts`](../premium/src/config.ts) (Good morning, Movie, Away, Goodnight);
  Office room card "Lighting" routines (Office hour, After office).
- **North Gaia** (`/dashboard-north-gaia`, [`dashboards/home.yaml`](../dashboards/home.yaml)): only a **Back Home** tile (Home view, front-door card).
- **Automations** that call `scene.turn_on` (checked live, 2026-11-29): `office_scene_schedule`, `living_room_front_door_back_home`,
  `living_room_mini_switch_hold_away`, `living_room_switch_4th_rocker_movie`. Nothing else in HA runs a scene.

The **Night Curtain** is a relay: `switch.smart_wall_switch_z1_pro_bottom` **on = open, off = closed**.

---

## Rules of thumb

1. **Turn the lights off before the rocker that powers them.** When a scene (or an automation that runs one) switches off both a light and
   the relay rocker that feeds it, turn the light off first and cut the rocker after it.
   - Why: the bulbs then save **off** as their last state and HA records them as `off`. If the rocker is cut first, the bulbs keep **on** as
     their last state (Spotlight T2 power-outage memory restores it), so they come back on by themselves the next time someone flips the rocker,
     and HA only ever sees them go `unavailable`, never `off`.
   - A scene sets all its entities at the same time, in no fixed order, so a scene alone can't guarantee this. Put the lights-off step in the
     automation or script that runs the scene: `light.turn_off` the bulbs, wait 1–2 s, then run the scene (or `switch.turn_off` the rocker).
   - Light → rocker pairs: TV Spotlights → Living Room Switch bottom (TV Light, `switch.living_room_switch_bottom`); Dining Spotlights → Dining
     Switch center (`switch.dining_switch_center`); Walkway Spotlights → Dining Switch top (Walkway, `switch.dining_switch_top`).
   - Not followed yet by **Away** and **Goodnight**, which turn the spotlights and their rockers off together (open item).

## Good morning

`scene.good_morning`, [`good_morning.yaml`](good_morning.yaml), icon `mdi:weather-sunset-up`.

Wakes up the Master Bedroom: main light and LED Cove on, the Bedlamp at full brightness and its coolest white, the Night Curtain opens.
It also turns the Office ceiling light on (at whatever colour temperature and brightness it had).

| Entity | Friendly name | State |
|---|---|---|
| `switch.smart_wall_switch_z1_pro_top` | Bedroom Switch Main light | on |
| `switch.smart_wall_switch_z1_pro_center` | Bedroom Switch LED Cove | on |
| `switch.smart_wall_switch_z1_pro_bottom` | Bedroom Switch Night Curtain | on (= **open**) |
| `light.bedlamp` | Bedlamp | on, 100 % (255), 4000 K (the bulb's maximum; range 2202-4000 K) |
| `light.aqara_ceiling_light_t1_white` | Office Light White | on (brightness and colour temperature kept) |

**Runs it:** the NG Premium scenes bar (hint "Lights up, curtain open"). No automation and no North Gaia button.

**Leaves alone:** the Office ring, the Bedroom Spotlight and Curtain LED, and every other room.

## Movie

`scene.movie`, [`movie.yaml`](movie.yaml), icon `mdi:movie-open`. Living Room only since #78 (4 entities).

Dims the Living Room for a film: TV Spotlights and Sofalamp at half brightness, Sofa Spotlights off. Colour temperatures are kept.

| Entity | Friendly name | State |
|---|---|---|
| `switch.living_room_switch_bottom` | Living Room Switch TV Light | on (the rocker that powers the TV Spotlights) |
| `light.tv_spotlights` | TV Spotlights | on, 50 % (128), colour temperature kept |
| `light.sofa_spotlights` | Sofa Spotlights | off |
| `light.sofalamp` | Sofalamp | on, 50 % (128), colour temperature kept |

**Runs it:**
- `automation.living_room_switch_4th_rocker_runs_movie` (`living_room_switch_4th_rocker_movie`): a single press on the Living Room Switch
  4th (wireless) rocker (`single_wireless`). If the TV Light rocker is off it turns it on and waits 3 s for the bulbs to boot, then runs the scene.
- NG Premium scenes bar (hint "Sofalamp + TV spots 50%, sofa spots off"). This runs the plain scene: if the TV Light rocker was off,
  the TV Spotlights may miss their 50 % and need a **second press**.

**Leaves alone (user decision, #78):** the Master Bedroom (Main light, LED Cove, Night Curtain, Bedlamp) and the Office (ceiling light, ring),
which the scene used to set. Also the Living Room Ceiling Fan and LED Cove.

## Away

`scene.away`, [`away.yaml`](away.yaml), icon `mdi:airplane`. Whole house since #74 (24 entities; Bedroom Spotlight, Curtain LED and Cabinet LED added in #134).

Turns **off** every light, fan and load in the scene. Only the **Night Curtain is left unchanged**, so leaving doesn't open or close it.

| Area | Entity | Friendly name | State |
|---|---|---|---|
| Master Bedroom | `switch.smart_wall_switch_z1_pro_top` | Bedroom Switch Main light | off |
| Master Bedroom | `switch.smart_wall_switch_z1_pro_center` | Bedroom Switch LED Cove | off |
| Master Bedroom | `light.bedlamp` | Bedlamp | off |
| Master Bedroom | `light.bedroom_spotlight` | Bedroom Spotlight | off (#134) |
| Master Bedroom | `light.master_bedroom_curtain_led` | Curtain LED | off (#134) |
| Living Room | `switch.living_room_switch_top` | Living Room Switch Ceiling Fan | off |
| Living Room | `switch.living_room_switch_center` | Living Room Switch LED Cove | off |
| Living Room | `switch.living_room_switch_bottom` | Living Room Switch TV Light | off |
| Living Room | `light.tv_spotlights` | TV Spotlights | off |
| Living Room | `light.sofa_spotlights` | Sofa Spotlights | off |
| Living Room | `light.sofalamp` | Sofalamp | off |
| Living Room | `light.living_room_cabinet_led` | Cabinet LED | off (#134) |
| Dining Room | `switch.dining_switch_top` | Dining Switch Walkway | off (powers the Walkway Spotlights) |
| Dining Room | `switch.dining_switch_center` | Dining Switch Spotlight | off (powers the Dining Spotlights) |
| Dining Room | `switch.dining_switch_bottom` | Dining Switch Dining Table | off |
| Dining Room | `light.dining_spotlights` | Dining Spotlights | off |
| Kitchen | `switch.kitchen_switch_2_right` | Kitchen Switch 2 Main Light | off |
| Kitchen | `switch.kitchen_switch_1_center` | Kitchen Switch 1 Walkway | off |
| Kitchen | `switch.kitchen_switch_1_top` | Kitchen Switch 1 Cabinet LED | off |
| Laundry Room | `switch.kitchen_switch_2_left` | Kitchen Switch 2 Laundry Light | off |
| Bathroom | `switch.bathroom_switch_d1_left` | Bathroom Switch D1 LED Cove | off |
| Bathroom | `switch.bathroom_switch_d1_center` | Bathroom Switch D1 Main Light | off |
| Office | `light.aqara_ceiling_light_t1_white` | Office Light White | off |
| Office | `light.aqara_ceiling_light_t1_rgb` | Office Light Rgb (ambient ring) | off |

(The Laundry Light rocker sits on Kitchen Switch 2 but lights the Laundry Room, #60.)

**Runs it:**
- `automation.living_room_mini_switch_hold_runs_the_away_scene` (`living_room_mini_switch_hold_away`): a long press (`hold`) on the
  Living Room Mini Switch. Hold was picked because a single press is too easy to hit by accident (#76).
- NG Premium scenes bar (hint "All lights off").

**Leaves alone on purpose:**
- the **Night Curtain** (`switch.smart_wall_switch_z1_pro_bottom`);
- the decoupled Kitchen Switch 1 bottom rocker (`switch.kitchen_switch_1_bottom`, it mirrors the Main Light);
- Bath mode (`switch.bathroom_switch_d1_right`, a mode flag, not a load);
- the SHIELD (`media_player.shield`) and config switches (lock relays, night LED, power-outage memory).

### Turn-off sequence (planned)

Away should switch the rooms off in this order instead of all at once (user decision, 2026-11-29). **Not implemented yet:** a scene sets
everything at the same time, so the order needs a script (or the automations that run Away) with a 2 s delay between the steps.

| Step | When | Rooms | Off, in this order within the step |
|---|---|---|---|
| 1 | 0 s | Master Bedroom, Bathroom, Office, Dining Room | **Lights:** Bedlamp, Bedroom Spotlight, Curtain LED, Office Light White + Rgb, Dining Spotlights. **Then rockers:** Bedroom Switch Main light + LED Cove, Bathroom Switch D1 LED Cove + Main Light, Dining Switch Spotlight, Walkway, Dining Table |
| 2 | +2 s | Living Room | **Lights:** TV Spotlights, Sofa Spotlights, Sofalamp, Cabinet LED. **Then rockers:** TV Light, LED Cove, Ceiling Fan |
| 3 | +4 s | Kitchen | Kitchen Switch 2 Main Light, Kitchen Switch 1 Cabinet LED + Walkway, Kitchen Switch 2 Laundry Light (Laundry Room light on a Kitchen rocker) |

- Inside each step the lights go off before the rockers that power them ([Rules of thumb](#rules-of-thumb)): Dining Spotlights before the
  Dining Switch Spotlight rocker, TV Spotlights before the TV Light rocker.
- **Open question:** the Walkway Spotlights (Living Room) are powered by the Dining Switch **Walkway** rocker, which step 1 cuts, so they would
  lose power before step 2 and before being turned off. Either turn `light.walkway_spotlights` off at the start of step 1, or move the Walkway
  rocker to step 2.
- The Night Curtain and the other entities under "Leaves alone on purpose" stay out of every step.

**Added in #134:** the Bedroom Spotlight (`light.bedroom_spotlight`, #117), the Matter Curtain LED (`light.master_bedroom_curtain_led`, #129)
and the Matter Cabinet LED (`light.living_room_cabinet_led`, #131) are switched off too. The Walkway Spotlights (`light.walkway_spotlights`)
aren't in the scene: they go dark because their rocker (Dining Switch Walkway) is cut. The Kitchen Cabinet LED is the Kitchen Switch 1
top rocker (`switch.kitchen_switch_1_top`), in Away since #74.

## Goodnight

`scene.goodnight`, [`goodnight.yaml`](goodnight.yaml), icon `mdi:weather-night`. Reworked in #38 (14 entities).

Turns off the living spaces and the Office at bedtime, and leaves the **Master Bedroom untouched** (no main light, cove or Bedlamp change,
curtain not moved).

| Area | Entity | Friendly name | State |
|---|---|---|---|
| Living Room | `switch.living_room_switch_top` | Living Room Switch Ceiling Fan | off |
| Living Room | `switch.living_room_switch_center` | Living Room Switch LED Cove | off |
| Living Room | `switch.living_room_switch_bottom` | Living Room Switch TV Light | off |
| Living Room | `light.tv_spotlights` | TV Spotlights | off |
| Living Room | `light.sofa_spotlights` | Sofa Spotlights | off |
| Dining Room | `switch.dining_switch_center` | Dining Switch Spotlight | off |
| Dining Room | `switch.dining_switch_bottom` | Dining Switch Dining Table | off |
| Dining Room | `light.dining_spotlights` | Dining Spotlights | off |
| Kitchen | `switch.kitchen_switch_2_right` | Kitchen Switch 2 Main Light | off |
| Kitchen | `switch.kitchen_switch_1_center` | Kitchen Switch 1 Walkway | off |
| Kitchen | `switch.kitchen_switch_1_top` | Kitchen Switch 1 Cabinet LED | off |
| Laundry Room | `switch.kitchen_switch_2_left` | Kitchen Switch 2 Laundry Light | off (#60) |
| Office | `light.aqara_ceiling_light_t1_white` | Office Light White | off |
| Office | `light.aqara_ceiling_light_t1_rgb` | Office Light Rgb (ambient ring) | off |

**Runs it:** the NG Premium scenes bar (hint "Living, Dining, Kitchen, Laundry, Office off"). No automation and no North Gaia button.

**Leaves alone:**
- the whole **Master Bedroom** (Main light, LED Cove, Night Curtain, Bedlamp, Bedroom Spotlight, Curtain LED);
- the Dining **Walkway** rocker (`switch.dining_switch_top`), so the Walkway Spotlights stay as they are;
- the **Sofalamp** (not in Goodnight yet);
- the decoupled Kitchen Switch 1 bottom rocker (it mirrors the Main Light);
- the **Bathroom** (its motion auto-off handles it).

The spotlight rockers (TV Light, Dining Spotlight) are cut too (user decision), so the bulbs lose power. The next "on" needs the rocker first;
Back Home does this.

## Office hour

`scene.office_hour`, [`office_hour.yaml`](office_hour.yaml), icon `mdi:briefcase`.

Cool white for working: the Office ceiling light on at 6000 K, the ambient ring off. Brightness is not touched.

| Entity | Friendly name | State |
|---|---|---|
| `light.aqara_ceiling_light_t1_white` | Office Light White | on, **6000 K** (the light reports **6024 K**, its nearest step), brightness kept |
| `light.aqara_ceiling_light_t1_rgb` | Office Light Rgb (ambient ring) | off |

**Runs it:**
- `automation.office_switch_lighting_scene_by_time` (`office_scene_schedule`): at 09:00, 18:00 and when the ceiling light turns on,
  only while the ceiling light is on (it never turns the light on by itself). Weekdays 09:00-18:00 → Office hour, otherwise → After office.
- NG Premium Office card, "Lighting" routines.

**Leaves alone:** everything outside the Office; the ceiling light's brightness.

## After office

`scene.after_office`, [`after_office.yaml`](after_office.yaml), icon `mdi:home-lightbulb`.

Warmer white after work: the Office ceiling light on at 4000 K, the ambient ring off. Brightness is not touched.

| Entity | Friendly name | State |
|---|---|---|
| `light.aqara_ceiling_light_t1_white` | Office Light White | on, **4000 K**, brightness kept |
| `light.aqara_ceiling_light_t1_rgb` | Office Light Rgb (ambient ring) | off |

**Runs it:** the same `office_scene_schedule` automation (outside weekdays 09:00-18:00, while the light is on); NG Premium Office card, "Lighting" routines.

**Leaves alone:** everything outside the Office; the ceiling light's brightness.

## Back Home

`scene.back_home`, [`back_home.yaml`](back_home.yaml), icon `mdi:home-import-outline`. Walkway added in #82 (6 entities).

Welcome light for the Living and Dining Room: fan on, the Walkway and spotlight rockers on, TV and Dining Spotlights at half brightness, warm white.

| Entity | Friendly name | State |
|---|---|---|
| `switch.living_room_switch_top` | Living Room Switch Ceiling Fan | on |
| `switch.living_room_switch_bottom` | Living Room Switch TV Light | on (powers the TV Spotlights) |
| `switch.dining_switch_center` | Dining Switch Spotlight | on (powers the Dining Spotlights) |
| `switch.dining_switch_top` | Dining Switch Walkway | on (powers the Walkway Spotlights, #82) |
| `light.tv_spotlights` | TV Spotlights | on, 50 % (128), **3500 K** (bulbs report **3508 K**) |
| `light.dining_spotlights` | Dining Spotlights | on, 50 % (128), **3500 K** (bulbs report **3508 K**) |

**Runs it:**
- `automation.living_room_front_door_opens_back_home` (`living_room_front_door_back_home`): the front door opens while the TV Light rocker
  or the TV Spotlights are off. If the Dining center, TV Light or Dining top (Walkway) rocker is off, it turns all three on and waits 3 s
  for the bulbs to boot and rejoin, then runs the scene. Since #82 the scene is the single definition of Back Home.
- North Gaia: **Back Home** tile (Home view, next to the Front Door sensor).
- **Not in NG Premium** (user decision).

**Leaves alone:** the Sofa Spotlights, Sofalamp, Living Room LED Cove, Dining Table, the Walkway Spotlight bulbs themselves
(only their rocker), the Kitchen and every other room.

---

## How to change a scene

1. Change it in **live HA first** (the ha-scene skill, [`.claude/skills/ha-scene/SKILL.md`](../.claude/skills/ha-scene/SKILL.md)):
   check the entity's range (`min_color_temp_kelvin` / `max_color_temp_kelvin`, relay vs light) with `render_template`, then
   ```bash
   curl -s -X POST "$HA_URL/api/config/scene/config/<id>" -H "Authorization: Bearer $HA_TOKEN" \
     -H "Content-Type: application/json" -d @scene.json   # {"id","name","icon","entities":{...}}
   ```
   Saving doesn't activate it. Test with `scene.turn_on` and read the states back (bulbs round to their own steps, e.g. 6000 → 6024 K).
2. **Export** it over the file here (see [CLAUDE.md](../CLAUDE.md)):
   ```bash
   curl -s "$HA_URL/api/config/scene/config/<id>" -H "Authorization: Bearer $HA_TOKEN" \
     | ruby -rjson -ryaml -e 'puts JSON.parse(STDIN.read).to_yaml' > scenes/<id>.yaml
   ```
3. Update this README (overview row + the scene's table), the summary table in the main [README](../README.md#scenes),
   NG Premium (`SCENES` or a room's `routines` in `premium/src/config.ts`) if the button or hint changes, and add a step to
   [docs/WORKLOG.md](../docs/WORKLOG.md).
