// Single place that maps HA entities to dashboard panels.
// Empty arrays are intentional: the panel renders a designed empty state until a device exists.

export type ControlKind = "light" | "switch" | "vacuum" | "climate" | "curtain" | "mode";

export interface RoomControl {
  entity: string;
  name: string;
  kind: ControlKind;
  icon: "ceiling" | "strip" | "curtain" | "lamp" | "ring" | "vacuum" | "climate" | "shower" | "fan" | "tv" | "washer" | "spot";
  /** mode: automation this switch pauses while on (shown as the status line). */
  pauses?: string;
  /** curtain on a relay: which relay state means "open". */
  openState?: "on" | "off";
  /** light: colour temperature buttons (K), a segmented control under the brightness slider. Tapping one turns the light on at that temperature. */
  kelvinPresets?: number[];
}

export interface Room {
  id: string;
  name: string;
  icon: "bed" | "desk" | "sofa" | "bath" | "kitchen" | "dining" | "laundry";
  controls: RoomControl[];
  /** Room climate sensors (temperature/humidity). Not the drybox. */
  climate: { temperature?: string; humidity?: string; thermostat?: string };
  motion?: string;
  /** One-tap routines (HA button entities, e.g. Roborock app scenes). */
  routines?: { entity: string; name: string; icon: "sofa" | "door" | "utensils" | "mop" | "briefcase" | "sunset" }[];
  /** Heading for the routines block (default "Routines"). */
  routinesTitle?: string;
  /** Drybox (enclosure) climate shown inside the room card. Not counted as room climate. */
  drybox?: { humidity: string; temperature?: string; battery?: string; goodMax: number; watchMax: number };
  /** Read-only appliances (e.g. SmartThings washer/dryer): state, job, progress, finish time. No power: SmartThings only ever reports 0 W (#84). */
  appliances?: Appliance[];
  /** Water leak sensors (moisture binary_sensor), shown as a status row; a leak also shows in the card header and the Security panel. */
  leaks?: LeakSensor[];
}

export interface LeakSensor {
  name: string;
  /** binary_sensor with device_class moisture: on = water detected. */
  water: string;
  battery?: string;
}

export interface Appliance {
  name: string;
  icon: "washer" | "dryer";
  machineState: string;
  jobState?: string;
  progress?: string;
  completionTime?: string;
  /** Daily utility meter (kWh) on the machine's cumulative energy sensor. */
  energyToday?: string;
}

const samsung = (name: string, icon: Appliance["icon"], p: string): Appliance => ({
  name, icon, machineState: `${p}_machine_state`, jobState: `${p}_job_state`, progress: `${p}_progress`, completionTime: `${p}_completion_time`, energyToday: `${p}_energy_today`,
});

export const ROOMS: Room[] = [
  // Order on the dashboard: Living Room, Dining Room, Office, Bathroom, Kitchen, Master Bedroom, Master Bathroom, Junior Bedroom, Laundry Room
  {
    id: "living_room",
    name: "Living Room",
    icon: "sofa",
    climate: {},
    controls: [
      { entity: "switch.living_room_switch_top", name: "Ceiling Fan", kind: "switch", icon: "fan" },
      { entity: "switch.living_room_switch_center", name: "LED Cove", kind: "switch", icon: "strip" },
      { entity: "switch.living_room_switch_bottom", name: "TV Light", kind: "switch", icon: "tv" },
      { entity: "light.tv_spotlights", name: "TV Spotlights", kind: "light", icon: "spot" },
      { entity: "light.sofa_spotlights", name: "Sofa Spotlights", kind: "light", icon: "spot" },
      // Z2M group 4, powered by the Dining Switch top rocker (Walkway); motion 80 % / clear 20 %, off at 00:00 (#114)
      { entity: "light.walkway_spotlights", name: "Walkway Spotlights", kind: "light", icon: "spot" },
      { entity: "light.sofalamp", name: "Sofalamp", kind: "light", icon: "lamp" },
      // Matter LED driver (#99), re-paired as Cabinet LED (#129); weekday schedule automation (#101, #194)
      { entity: "light.living_room_cabinet_led", name: "Cabinet LED", kind: "light", icon: "strip", kelvinPresets: [3500, 4000, 6000] },
      { entity: "vacuum.living_room_qrevo_2_breeze", name: "Roborock", kind: "vacuum", icon: "vacuum" },
    ],
    // Roborock app routines, exposed by the roborock integration as buttons
    routines: [
      { entity: "button.living_room_qrevo_2_breeze_living_room_cleaning", name: "Living room clean", icon: "sofa" },
      { entity: "button.living_room_qrevo_2_breeze_room_cleaning", name: "Room cleaning", icon: "door" },
      { entity: "button.living_room_qrevo_2_breeze_after_meals", name: "After meals", icon: "utensils" },
      { entity: "button.living_room_qrevo_2_breeze_vac_followed_by_mop", name: "Vac then mop", icon: "mop" },
    ],
  },
  {
    id: "dining_room",
    name: "Dining Room",
    icon: "dining",
    climate: {},
    // Center rocker is the relay that powers the spotlights (decision A): the group is unavailable while it is off
    controls: [
      { entity: "light.dining_spotlights", name: "Dining Spotlights", kind: "light", icon: "spot" },
      // Top rocker also powers the Living Room Walkway Spotlights (#114)
      { entity: "switch.dining_switch_top", name: "Walkway", kind: "switch", icon: "lamp" },
      { entity: "switch.dining_switch_center", name: "Spotlight", kind: "switch", icon: "spot" },
      { entity: "switch.dining_switch_bottom", name: "Dining Table", kind: "switch", icon: "ceiling" },
    ],
  },
  {
    id: "office",
    name: "Office",
    icon: "desk",
    // Room sensor: Office Temperature Sensor (#80). The drybox sensor below is separate.
    climate: { temperature: "sensor.office_temperature_sensor_temperature", humidity: "sensor.office_temperature_sensor_humidity" },
    // Office-only scenes: ceiling light colour temperature (brightness and ring untouched)
    routinesTitle: "Lighting",
    routines: [
      { entity: "scene.office_hour", name: "Office hour", icon: "briefcase" },
      { entity: "scene.after_office", name: "After office", icon: "sunset" },
    ],
    drybox: {
      humidity: "sensor.drybox_sensor_humidity",
      temperature: "sensor.drybox_sensor_temperature",
      battery: "sensor.drybox_sensor_battery",
      goodMax: 40, // <= 40% RH good
      watchMax: 50, // 40–50% watch, > 50% replace/recharge desiccant
    },
    controls: [
      { entity: "light.aqara_ceiling_light_t1_white", name: "Ceiling light", kind: "light", icon: "ceiling" },
      { entity: "light.aqara_ceiling_light_t1_rgb", name: "Ambient ring", kind: "light", icon: "ring" },
    ],
  },
  {
    id: "bathroom",
    name: "Bathroom",
    icon: "bath",
    motion: "binary_sensor.bathroom_presence_sensor_occupancy_2", // Meross presence sensor; stand-in for the P1, off the network since 12-25 (#188)
    climate: {},
    // Bathroom Switch D1 (QBKG26LM): left = LED Cove, center = Main Light, right = decoupled (no load control)
    controls: [
      { entity: "switch.bathroom_switch_d1_center", name: "Main Light", kind: "switch", icon: "ceiling" },
      { entity: "switch.bathroom_switch_d1_left", name: "LED Cove", kind: "switch", icon: "strip" },
      // Right rocker (decoupled): ON pauses the 15-min no-motion auto-off; 2 h safety timeout
      { entity: "switch.bathroom_switch_d1_right", name: "Bath mode", kind: "mode", icon: "shower", pauses: "automation.bathroom_no_motion_15_min_turns_off_lights" },
    ],
  },
  {
    id: "kitchen",
    name: "Kitchen",
    icon: "kitchen",
    motion: "binary_sensor.kitchen_presence_sensor_presence",
    climate: {},
    // Switch 1 (Z1 Pro): top = Cabinet LED, center = Walkway, bottom = decoupled (toggles Main Light; its relay mirrors it for the LED).
    // Switch 2 (D1): left = Laundry Light (shown in the Laundry Room), right = Main Light relay.
    controls: [
      { entity: "switch.kitchen_switch_2_right", name: "Main Light", kind: "switch", icon: "ceiling" },
      { entity: "switch.kitchen_switch_1_center", name: "Walkway", kind: "switch", icon: "lamp" },
      { entity: "switch.kitchen_switch_1_top", name: "Cabinet LED", kind: "switch", icon: "strip" },
    ],
    // Aqara SJCGQ11LM under the dishwasher (#167); HA sends a critical push every 10 min while wet.
    leaks: [
      { name: "Dishwasher", water: "binary_sensor.kitchen_dishwasher_leak_sensor_water_leak", battery: "sensor.kitchen_dishwasher_leak_sensor_battery" },
    ],
  },
  {
    id: "master_bedroom",
    name: "Master Bedroom",
    icon: "bed",
    // No motion sensor: the Aqara P1 moved to the Master Bathroom (#163)
    climate: {},
    controls: [
      { entity: "switch.smart_wall_switch_z1_pro_top", name: "Main light", kind: "switch", icon: "ceiling" },
      { entity: "switch.smart_wall_switch_z1_pro_center", name: "LED Cove", kind: "switch", icon: "strip" },
      // Curtain on the Z1 Pro bottom relay: relay ON = curtain OPEN, OFF = closed.
      { entity: "switch.smart_wall_switch_z1_pro_bottom", name: "Night Curtain", kind: "curtain", icon: "curtain", openState: "on" },
      { entity: "light.bedlamp", name: "Bedlamp", kind: "light", icon: "lamp" },
      // Matter LED driver: comes on at 80 % / 3500 K (#129)
      { entity: "light.master_bedroom_curtain_led", name: "Curtain LED", kind: "light", icon: "strip", kelvinPresets: [3500, 4000, 6000] },
      // Aqara Spotlight T3 (#117)
      { entity: "light.bedroom_spotlight", name: "Bedroom Spotlight", kind: "light", icon: "spot" },
    ],
  },
  {
    id: "master_bathroom",
    name: "Master Bathroom",
    icon: "bath",
    // Motion: Master Bathroom Motion Sensor P1 (moved here from the Master Bedroom in #163, renamed in #186); on with motion, off after 15 min without it (#163)
    motion: "binary_sensor.master_bathroom_motion_sensor_p1_occupancy",
    climate: {},
    // Master Bathroom Switch (D1): left = relay that powers the Bedroom Spotlight (T3, Master Bedroom), center = Cove LED, right = Light
    controls: [
      { entity: "switch.master_bathroom_switch_right", name: "Light", kind: "switch", icon: "ceiling" },
      { entity: "switch.master_bathroom_switch_center", name: "Cove LED", kind: "switch", icon: "strip" },
      { entity: "switch.master_bathroom_switch_left", name: "Bedroom Spotlight", kind: "switch", icon: "spot" },
    ],
  },
  {
    id: "junior_bedroom",
    name: "Junior Bedroom",
    icon: "bed",
    // Room sensor: Junior Bedroom Temperature Sensor (#96). No controls yet: the card shows the climate badge + the empty state.
    climate: { temperature: "sensor.junior_bedroom_temperature_sensor_temperature", humidity: "sensor.junior_bedroom_temperature_sensor_humidity" },
    controls: [],
  },
  {
    id: "laundry_room",
    name: "Laundry Room",
    icon: "laundry",
    climate: {},
    // Laundry Light: wired to the Kitchen Switch 2 left rocker (#60).
    controls: [
      { entity: "switch.kitchen_switch_2_left", name: "Laundry Light", kind: "switch", icon: "ceiling" },
    ],
    // Samsung washer + dryer (SmartThings), read-only. Finish time shows only while running.
    appliances: [
      samsung("Washer", "washer", "sensor.laundry_room_washer"),
      samsung("Dryer", "dryer", "sensor.laundry_room_dryer"),
    ],
    // Aqara SJCGQ11LM on the Laundry Room floor (#172); same alerts as the Kitchen one.
    leaks: [
      { name: "Floor", water: "binary_sensor.laundry_room_leak_sensor_water_leak", battery: "sensor.laundry_room_leak_sensor_battery" },
    ],
  },
];

/** Power sensors (W) summed for "Power draw now". Only per-device meters exist today. */
export const POWER_SENSORS = ["sensor.smart_wall_switch_z1_pro_power", "sensor.living_room_switch_power", "sensor.kitchen_switch_1_power", "sensor.kitchen_switch_2_power", "sensor.dining_switch_power", "sensor.master_bathroom_switch_power"];
/** Energy sensors (kWh, total_increasing) summed for today/yesterday and the 24h chart. */
export const ENERGY_SENSORS = ["sensor.smart_wall_switch_z1_pro_energy", "sensor.living_room_switch_energy", "sensor.kitchen_switch_1_energy", "sensor.kitchen_switch_2_energy", "sensor.dining_switch_energy", "sensor.master_bathroom_switch_energy", "sensor.laundry_room_washer_energy", "sensor.laundry_room_dryer_energy"];
export const TARIFF_SGD_PER_KWH = 0.3;
export const CURRENCY = "SGD";

export const WEATHER = "weather.home";

export interface SecurityItem { entity: string; name: string }
export const LOCKS: SecurityItem[] = [];
export const DOORS: SecurityItem[] = [
  { entity: "binary_sensor.front_door_sensor_contact", name: "Front Door" },
];
export const CAMERAS: SecurityItem[] = [];
/** Every room leak sensor, for the Security panel (name = "Dishwasher · Kitchen"). */
export const LEAKS: SecurityItem[] = ROOMS.flatMap((r) => (r.leaks ?? []).map((l) => ({ entity: l.water, name: `${l.name} · ${r.name}` })));

/** Entities shown in the "recent events" timeline. */
export const TIMELINE_ENTITIES = [
  ...ROOMS.flatMap((r) => r.controls.map((c) => c.entity)),
  "binary_sensor.master_bathroom_motion_sensor_p1_occupancy",
  "binary_sensor.front_door_sensor_contact",
  ...LEAKS.map((l) => l.entity),
  "automation.kitchen_dishwasher_water_leak_alert",
  "automation.laundry_room_water_leak_alert",
  "automation.leak_sensors_unavailable_alert",
  "automation.living_room_front_door_opens_back_home",
  "automation.living_room_cabinet_led_daily_schedule",
  "binary_sensor.walkway_motion_sensor_occupancy",
  "automation.living_room_walkway_motion_lights",
  "automation.living_room_walkway_lights_off_at_midnight",
  "automation.master_bedroom_tradfri_button_toggles_led_cove",
  "automation.office_e1_switch_turns_on_ceiling_light",
  "automation.office_switch_lighting_scene_by_time",
  "binary_sensor.bathroom_presence_sensor_occupancy_2",
  "automation.bathroom_motion_turns_on_lights",
  "automation.bathroom_no_motion_15_min_turns_off_lights",
  "switch.bathroom_switch_d1_right",
  "automation.bathroom_right_rocker_pauses_auto_off",
  "automation.master_bathroom_motion_turns_on_lights",
  "automation.master_bathroom_no_motion_15_min_turns_off_lights",
  "scene.office_hour",
  "scene.after_office",
];

export interface SceneDef { entity: string; name: string; icon: "sunrise" | "film" | "plane" | "moon"; hint: string }
export const SCENES: SceneDef[] = [
  { entity: "scene.good_morning", name: "Good morning", icon: "sunrise", hint: "Lights up, curtain open" },
  { entity: "scene.movie", name: "Movie", icon: "film", hint: "Sofalamp + TV spots 50%, sofa spots off" },
  { entity: "scene.away", name: "Away", icon: "plane", hint: "All lights off" },
  { entity: "scene.goodnight", name: "Goodnight", icon: "moon", hint: "Living, Dining, Kitchen, Laundry, Office off" },
];

/** Lights and switches counted in the devices-on KPI (curtains and vacuums excluded). */
export const DEVICE_ENTITIES = ROOMS.flatMap((r) => r.controls.filter((c) => c.kind === "light" || c.kind === "switch").map((c) => c.entity));

/** Bus arrivals: REST sensor in HA (ha-config/rest.yaml) holding the API response in attributes. */
export const BUS_SENSORS = ["sensor.ng_shuttle_arrivals", "sensor.yishun_mrt_shuttle_arrivals"];

/** Stock quotes: REST sensors in HA (ha-config/rest.yaml), state = price, attributes = Yahoo chart meta. Shown before the bus cards. */
export const STOCK_SENSORS = [{ entity: "sensor.qqq_price", name: "Nasdaq QQQ" }];
