# How the apartment model is built

The model is ONE self-contained HTML file (about 2 MB, no internet needed): Three.js is bundled inside, every texture is
painted in code, and the whole apartment is generated in the browser in about 30 seconds of start-up. The template is
`assets/template.html` (Bloomfields v2.3f, 29 Dec 2026). It opens on the home screen, the Home Assistant style panel over the
3D model ("Home screen" and "Devices" below); a window marked `shutter: false` has no roller shutter.

## Coordinates and units
- Metres. Plan origin = the outer north-west corner of the apartment. **x runs east, z runs south, y is up.**
- `CEIL` finished ceiling height (2.70), `DOOR_H` door head (2.20), `GLASS_H` glass head (2.40); `KCEIL` a lowered kitchen ceiling (2.40).
- A rectangle is always `[x0, z0, x1, z1]` with x0 < x1 and z0 < z1.
- Wall faces: `"S"` faces south (the wall is north of the room), `"N"`, `"E"`, `"W"`, `"C"` = ceiling, `"F"` = floor.

## Where things are (search anchors, not line numbers; lines move)
The script is split by `__mark("...")` calls, in this order:

| Section anchor | What it holds | Reuse |
|---|---|---|
| `__mark("tex-...")` | painted textures: oak, herringbone, porcelain, stone, travertine, fabrics, gravel | as is |
| `__mark("p1_setup.js")` | `const MAT = {` materials, `const LAYERS = [`, scene groups `G`, renderer, lights | as is (add a material if a finish is new) |
| `__mark("p2_kit.js")` | geometry kit: `box`, `ebox` (edged), `rbox` (rounded), `cyl`, `cylZ`, `lathe`, `tube`, `sphere`, `plane`, `grp`, `item()`, `bakeGroup` | as is |
| `__mark("p2b_structure.js")` | **`WALLS`, `WINDOWS`, `DOORS`**, wall splitting, recesses (`carveRecesses`), door/window/shutter movers, sliding pocket door (`PK`), **`FLOORS`**, `wallSkin` (wet-room tiles), **`CEILINGS`, `KBOX`, `BULKHEADS`** | tables from the layout sheet; pocket door and wet-room skins per apartment |
| `__mark("p3_builders.js")` | furniture library (see below) | as is |
| `__mark("p3b_fixtures.js")` | the furnished rooms: every `item("...", "...", "<Room>", (g) => {...})` with real positions | **rewritten per apartment** |
| `__mark("p4_rooms.js")` | per-room joinery and decor continued; lighting `LIGHT_TRACKS`, `LIGHT_SPOTS`, LED gaps | tables from the sheet; items rewritten |
| `__mark("p5_garden.js")` | garden / terrace / balcony | rewritten or removed |
| `__mark("p6_services")` | AC units, ducts, **`EP`** (every electrical point), circuit runs `RUN`/`SPINE`/`DRUN`, distribution board + low-voltage box (`DBX`, `DB_ROWS`), lobby storage (`LST`), 9U rack and its real devices (`RK`, `RKM`, `RACKX`) | EP and runs from the sheet; board and rack anchors moved |
| `__mark("p7_network")` | cameras `CAMS`, Wi-Fi points `APS`, `APS_OUT`, network cable runs, Wi-Fi coverage map with per-AP tick boxes, smart layer (`SWITCHES`, `SENSORS`, smart lock) | tables from the sheet |
| after p7 | **`ROOMS`** (room areas, `parts` for L-shapes), labels, camera/orbit/plan/walk views, `HOME` camera, room highlight shader, Components list + CSV, Doors/Windows/Shutters buttons, lighting moods (`ROOM_USE`, `GLOBAL_MOODS`, `MOOD_SETS`), furniture styles (`STYLES`), Rack 3D viewer | tables from the sheet; tools as is |
| `v1.8k: UPS load table` (a comment near the end of the main script) | the UPS load table: `ROWS` (every device on the UPS), `UPS_W`, `POE_W`, `PK`, `AD`, `RT_K`, `BAT`; its panel `#ups` and button `#btn-ups` | rows, ratings and text per apartment ("UPS load table" below) |
| `v1.8l: site, true north, sun, wind and temperature` (right after the UPS block) | `SITE`, `KEY`, climate data `AS`, winds `WIND` and `KHAMSIN`, openings `OPEN`, AC zones `ZONES`, the Egypt clock, sun position, clear-sky sunshine, cooling loads, real sun with shadows, wind arrow, true-north compass; panel `#clim`, button `#btn-clim` | site, data, openings and zones per apartment ("Sun, wind & temperature" below) |
| `v1.8o/v1.8p: home app interface` (a comment block at the end of the main script) | the home screen's 3D view (`HxView`), the doors, windows, cupboard doors and shutters that open with a click (`hxOpenings`, `HX_MOVERS`, `HX_WIN`, `HX_SHUT_NAME`), the device list and close-up camera (`hxDevices`, `hxDevView`), the settings it makes for a new apartment (`hxAutoConfig`), and the test hooks `window.__hxApi` | as is: the name maps are remade at start-up for a new apartment |
| the last `<script>` (its settings start at `var Zo={`) | the home screen itself (`bloomfields-panel`): its written settings `Zo` (Bloomfields' rooms, lights, sensors and Home Assistant names, made by the Home Assistant kit), the demo simulation (Try it), room sheets, scenes, security, the Design & layers tab, the rack view and the device sheets (`HXK` kinds, `HXS` settings) | as is; see "Home screen" below |

## Tables (read and written by `scripts/layout_io.js`)
See `layout-tables.md` for every field. `layout_io.js extract` turns them into one JSON layout sheet; `apply` writes
an edited sheet back. Everything else is code.

## Furniture library (`p3_builders.js` and around)
Seating: `sofa`, `outdoorSofa`, `loungeChair`, `tubChair`, `diningChair`, `officeChair`, `stool`, `cushion`, `throwPillows`.
Tables: `roundTable`, `ovalTable`, `legs`/`squareLeg`/`roundLeg`/`splayLeg`. Beds: `bed`, `girlsSide`.
Joinery: `runFrame` (a run along a wall, face S/N/E/W), `baseRun` (kitchen base units, sink, `skip` to leave an appliance gap),
`fronts`, `fluteFrontX/Z`, `wardrobe` (with open bay, rail, shelves), `barHandle`, `splitUnits`.
Bathroom: `wcPan`, `wcShape`, `flushPlate`, `vesselBasin`, `tallMixer`, `wallSpout`, `rainHead`, `mixerPlate`, `soapPump`, `towelStack`, `washer`.
Kitchen: `gasHob`, `coffeeMachine`, `grinder`, dishwasher item, `exhaustFan`.
Lights: `spot`, `sconce`, `deskLamp`, `tableLamp`, `floorLamp`, `swingArmLamp`, `paperLantern`, light tracks from the table.
Soft and decor: `rug`, `roundRug`, `curtainX`, `shortCurtain`, `books`, `bookStack`, `artwork`, `artworkZ`, `vase`, `bowl`, `candle`, `trayRound`, `jar`, `mug`, plants (`pot`, `standardTree`, `figTree`, `herbPot`, `driedFlowers`, `oliveBranches`, `foliage`).
Tech: `tv`, `monitor`, `laptop`, `keyboard`, `printerBox`, `acUnit`, the rack modules, `ezvizLock`, smart `plate`/`sensor`.

An item is always:
```js
item("Name shown on hover", "Details shown in the inspector and the Components CSV", "Room name", (g) => {
  box(g, x0, x1, y0, y1, z0, z1, MAT.oak, { r: 2e-3 });   // geometry in plan metres
}, { layer: "wood", solid: true });                         // layer id from LAYERS; solid = blocks walking
```
The room name must match a `ROOMS[].name` (case-insensitive) so the Components list finds it; otherwise the item's
centre decides the room.

## Built-in tools (work for any layout once the tables are right)
The home screen opens first: room labels with temperature and lights, a sheet per room (lights and moods, AC, shutter,
TV, fans, wall switches, doors and windows, its devices, design), scenes, security, a click on a door, window, cupboard
door or garden shutter opens or closes it, a click on a device opens its close-up and its sheet, a simulation (Try it),
and day and night from the real sun at the home. Its Design & layers tab and the Classic design screen keep these:
Rooms list and click-to-highlight (multi-rectangle rooms), Components list per room with CSV export and copy,
layers panel with "Only", 3D / Plan / Walk views, measure, cut-away walls, hover inspector, Doors / Windows / Shutters
(¼ closed by default) buttons, evening lighting with moods per room, furniture style selector (6 styles), electricity
layer with circuits, camera coverage, Wi-Fi coverage with an on/off tick box per access point, smart-home layer,
Rack 3D close-up with real devices and clearances, UPS load table (devices on the UPS, PoE budget, load, runtime,
battery options, CSV), Sun, wind & temperature panel (true-north compass, sun path by day and hour, real sun and
shadows in 3D, wind by month with an arrow in the model, monthly temperatures, AC size per room), Electrical plan
(switches, keypads, shutter buttons, sockets and outlets on a plan with heights, circuits, suggestions, CSV and print),
mobile layout, Help panel.

## Apartment-specific code outside the tables (check every one)
- Title, `<p class="lead">`, the About text (mentions Bloomfields and the IDAR plan), the notes panel. The home screen
  takes its title from the page title, before " · ".
- Home screen: the Bloomfields-only parts listed in "Home screen" below, and a `DEVICES` row per built-in device.
- Pocket door `PK`, the high-window/wet-room `wallSkin` calls, `carveRecesses` rectangles (board recesses).
- Board position `DBX`/`DBZ`, low-voltage box, lobby storage `LST`, rack position `RK.ox/oz` and the tower item, UPS socket.
- Washer closet, kitchen runs (`baseRun`, wall units, tall column), dishwasher position, `FANS` positions.
- `ROOM_USE` / `GLOBAL_MOODS` keys must equal the `ROOMS` ids; `LROOM`, `COMP_ROOM`, `EP_ROOM` name maps.
- Help bullets that name Bloomfields rooms.
- UPS block: `ROWS`, the ratings and the panel text ("UPS load table" below).
- Electrical plan: the `SUG` suggestions, `EKEY` and the fittings card ("Electrical plan" below).
- Climate block: `SITE`, `KEY`, `AS`, `WIND`, `OPEN`, `ZONES`, `PN()` when the main glass is not at the bottom of the
  plan, the clock, the sources line and the wind text ("Sun, wind & temperature" below).

## Home screen: what it makes for a new apartment
The template opens on the home screen. Its written settings (`var Zo={` in the last `<script>`) are Bloomfields' own,
made by the Home Assistant kit. At start-up the home screen compares them with `ROOMS`: when any room id or outline
differs, it makes its own settings from the layout tables (`hxAutoConfig` in the main script) and remakes the names of
the doors, windows and shutters. `?autocfg=1` forces this and `?autocfg=0` keeps the written settings;
`__hxApi.isAutoConfig()` says which is in use.

| On the home screen | Made from | Name (the Home Assistant kit's rule) |
|---|---|---|
| Rooms, their group, use, light level and icon | `ROOMS` (`area`: Reception, Service, Private, Outside), `ROOM_USE`, the room name | the `ROOMS` id |
| Lights, one per key | the keys on the room's `SWITCHES` rows except All, Fan, Room and scene keys (a key named after another room counts only in an outdoor area, where it names a light area); a room without keys gets one ceiling light | `light.<room>_<key>` |
| Door, window, leak, gas, heat, smoke, motion and presence sensors, each with its alert ring on the plan | `SENSORS` rows `door`, `win`, `leak`, `gas`, `heat`, `smoke`, `pir`, `mmw` | `binary_sensor.<room>_<kind>_<where>` |
| Temperature and humidity, water and gas valves, the siren | `SENSORS` rows `th`, `wvalve`, `gvalve`, `siren` | `sensor.<room>_temperature`, `valve.<room>_water_main`, `valve.<room>_gas`, `siren.home` |
| Roller shutters | every window that has one, in the room on its inside | `cover.<room>_shutter` |
| Exhaust fans | `FANS` | `fan.<room>_exhaust` |
| Cameras | `CAMS`, in the room each one looks into | `camera.<name>` |
| TVs, AC units, the lock and the peephole camera | `DEVICES` rows `tv`, `ac`, `lock`, `peephole` | `media_player.<room>_tv`, `climate.<room>_ac`, `lock.front_door`, `camera.front_door_viewer` |
| Moods and home moods | Bloomfields' mood sets by room use; each room gets the home mood a Bloomfields room of the same use has | |
| Open-plan rooms (a close-up camera may stand in any of them) | the rooms in the entry's group | |
| Plan and home framing | the outline of `WALLS` and `ROOMS` | |
| Which contact opens which door or window in the simulation | the door gap or window within 0.7 m of a `door` or `win` sensor | |

Still written for Bloomfields and worth rewriting in a project's patch script (search the last `<script>` for these
names): the garden's three light areas (`light.garden_dining`, `light.garden_bbq`, `light.garden_lounge` in
`_update3D`), `HX_GARDEN_OPENINGS` and the garden notes, the front door card (two EZVIZ devices; it shows only with the
written settings), the scene messages `HX_SCENES`, the device notes and makers' apps in `HXK`, the Help items, and Cairo
time for day and night (`Africa/Cairo` in `hxSunUp` and `sunTimes`) for a home outside Egypt. Rooms, devices and names
the home screen made itself need no change.

### Side menu tabs and the start look (v2.0g)
The whole-home side menu is split into tabs by `p_tidy` (search `v2.0g: a tidier side menu`): Home (mood, security,
climate, power), Rooms (areas and rooms), Doors (every door, window, cupboard door and shutter) and Design (focus,
layers, Wi-Fi, smart home, design review). Sections are sorted by their `data-sec` (or title) through `TIDY_IN`; a new
home-sheet section without one of those keys lands on Home. The arrow in the menu header hides the menu and the Menu tab
on the right edge brings it back. The screen starts in the night look with the dark menu (`tidyStartLook`;
`?look=auto` or `?look=day` to start otherwise). Nothing here is apartment-specific. Test hooks: `__tidy.tab(t)`,
`__tidy.state()`.

### Empty garden in Walls & openings, and the full shadow gap (v2.0h)
Walls & openings carries an item "Garden space (empty)": the garden's ground and edge with nothing in it, so the
walls-only view shows where the garden is. Its meshes have `userData.hideWith = "garden"`, and `refreshLayers` hides
any mesh whose `hideWith` layer is on, so it gives way to the real garden; set its rectangle from the project's garden
(`GX0`..`GZ1` plus any notch). The ceiling shadow gap runs round every room: `shadowGapRuns` gives the wall faces
(kitchen and garden walls included), and the runs added after it (search `GAP_DROPS`) follow the room faces of every
`BULKHEADS` rectangle and of the curtain drop walls (`GAP_DROPS`, one per room with a drop wall), so the gap turns
along a bulkhead instead of stopping. For a new flat, list its drop walls in `GAP_DROPS`.

## Devices: what a click opens
A click or tap on a device (on the home screen, not in Walk) flies to a close-up with a glowing outline and opens its
sheet: View (Close up, In the room, and What it sees for cameras), Now (live state and controls), Settings (kept in the
browser for the design) and About it (model, where, Home Assistant name, what it goes with). Back or Esc returns to the
room; a device hidden in a unit is shown from the room with its outline glowing through. The devices come from:
- `DEVICES` rows: devices built into joinery or the ceiling, with their click box (TVs, monitors, AC indoor units, the
  fridge, the deep freezer (v2.0k, kind `freezer`), oven, microwave, hob and hood). The lock and peephole rows have no box: theirs come from the front door leaf,
  so they swing with the door;
- model items found by name (`HX_DEV_ITEM`): sensors, keypads and light switches, shutter switches, cameras, Wi-Fi
  points, exhaust fans, the dishwasher, washing machine and water dispenser, AC outdoor units with their pipes, the
  board and the low-voltage box. Rack devices keep the Rack 3D view.
The kinds, icons and notes are `HXK` and the settings `HXS` (both in the last `<script>`). Appliances show their
settings greyed until "Connected model (Wi-Fi)" is on; the hob, hood and water dispenser have nothing to set.
A new appliance kind (v2.0k added `freezer`) needs five places: its `DEVICES` row with the click box, its `HXK`
entry, its `HXS` settings, the kitchen group in `hxDevLinks` (fridge, freezer, oven, microwave) and the `order` list
of the device panel; its socket is an `as` row in `EP`.

The simulation (Try it) starts with nobody moving. A motion, presence or person state set on (Try it, or Pretend in a
sensor's sheet) clears itself after that sensor's own setting: No movement after (motion, 1 min), Room empty after
(presence, 2 min), and 1 min for a person seen by a camera (`window.__hxHold(entity, kind)` gives the seconds).

## Sun, wind & temperature: what to set per apartment
Search for `v1.8l: site, true north` to find the block. The panel's labels and sources line are in the HTML
`<aside class="panel clim" id="clim">`.

| Name | What it holds | How to set it for a new home |
|---|---|---|
| `SITE.lat`, `SITE.lon` | where the home is | from the home's map pin (3 decimals is enough), otherwise the compound or district centre |
| `SITE.src` | `"pin"` or `"compound"` | `"pin"` only when the home's own pin was read; otherwise the panel says "(compound)" |
| `SITE.face0` | the true bearing (degrees clockwise from north) the main glass faces | from the plan's north arrow, or the satellite view at the pin; while it is a guess the panel shows "Not set yet" |
| `SITE.floors0` | floors above the home, for the building's shadow | from the brief or the developer's drawings [3] |
| `KEY` | the name the panel saves its settings under in the browser | unique per project, e.g. `"<slug>-climate-v1"`; change it whenever `face0` changes so old settings do not override it |
| `AS` | monthly data of the nearest weather station: mean temperature `avg`, daily range `rng`, 2% hot-day temperature `d2`, degree-days `cdd` and `hdd`, wind speed `ws`, clear-sky values `taub` and `taud` | ASHRAE Handbook – Fundamentals climatic design conditions for that station |
| `WIND.from`, `WIND.txt`, `KHAMSIN` | the usual wind each month (the bearing it blows from) and its wording; the hot seasonal wind | a wind climatology for the city; outside Egypt rename or drop the khamsin and edit the wind paragraph in `renderWind` |
| `OPEN` | every opening to the outside: `id` (a `WINDOWS` id), `name`, `what`, `d` (the plan side it faces: N, E, S or W), `court: true` for windows on a light well or side court | from the new plan |
| `ZONES` | one per AC unit or ducted zone: `id`, `name`, `sub`, `ac` label, `rooms` (`ROOMS` ids), `people`, `dev` and `devTxt` (device heat in W), `win` (`OPEN` ids), `wallLen` (outside wall in front of it, m), `corr` (wall area to an unconditioned corridor, m²) | from the plan, the AC layout and how each room is used |
| `PN()` | the true bearing of the top of the plan, `C.face + 180` | assumes the main glass is at the bottom (S side) of the plan; otherwise use `C.face - OFF[side]` and rename "The garden glass faces" |
| `egOff`, `egNow` | local time with Egypt's summer time | replace for another country |
| `C` defaults | glass `single`, shading `curtain`, 24 °C inside | from the brief: `windows.glass`, `windows.curtains`, `windows.shutters` |

Keep as they are: `FRAC` (the hourly temperature profile), `GLS` and `SHD` (glass and shading values), the angle curve
`IAM_A`/`IAM_V`, the wall and air values (`UW`, `UC`, `ALPHA`, `HO`, `DECR`, `LAG`, `ACH`) and the unit sizes
(1.5 HP 12,000 BTU/h, 2.25 HP 18,000, 3 HP 24,000, then steps of 6,000).

## UPS load table: what to set per apartment
Search for `v1.8k: UPS load table` to find the block; its panel is the element with id `ups`.

| Name | What it holds | How to set it |
|---|---|---|
| `ROWS` | one per device on the UPS: `g` (0 = powered by the PoE switch, 1 = on a power-strip socket), `id`, `where` (port or socket), `name`, `info` (model and datasheet watts), `st` (`plan`, `opt` or `spare`), `set` (`garden` or `all`, for optional rows), and its power as `ac` (W at the wall), `dc` (W through a 12 V adapter) or `poe` (W over the network cable) | from the new rack and network design; check every figure on the maker's datasheet |
| `UPS_W`, `POE_W` | the UPS watt rating and the switch's PoE budget | from the datasheets |
| `PK`, `AD` | the switch's PoE loss factor (from its input power at full PoE) and the adapter efficiency [0.85] | from the switch datasheet; keep 0.85 unless measured |
| `RT_K`, `runtime()` | the runtime curve through two points of the UPS maker's runtime chart (now 5 min at 300 W and 1 min at 650 W) | from the new UPS's runtime chart |
| `BAT`, `SETS`, `SET_NAME`, `GH` | battery-time options, the preset sets and the group headings | match the new rack |
| Text | the panel's lead line (UPS model and where it sits), the rack items' UPS text, and the office zone's `devTxt` in the climate block | keep in step with `ROWS` |

## Electrical plan: what to set per apartment
Search for `v2.0e: electrical plan view` to find the block; its screen is the element with id `elec`, opened by the
toolbar button `btn-elec`, the home screen's design menu (Electrical plan) and a room's Design card (Electrical points),
or `__bf.elec(roomId)`. It draws the walls, windows and doors from `WALLS`, `WINDOWS`, `DOORS` and `ROOMS`, the switch
plates from the Smart home layer's plate list (`window.__bfPL`) and every other point from `EP`, so a new layout needs no
change there. Rooms are matched by id, by name, then by position.

| Name | What it holds | How to set it |
|---|---|---|
| `SUG` | the suggestions: `kind: "new"` with `cat` (`so`, `out`, `dp`), `room`, `x`, `z`, `h`, `face` (S, N, E, W or F for the floor), `name`, `circuit`, `why`; or `kind: "change"` with `match(q)` picking existing points, `name`, `why`; each with `pri` (High, Medium, Low, Optional, Confirm) | rewrite for every flat; a suggestion outside its room, or a change that matches nothing, is dropped |
| `EKEY` | the browser storage key for the decisions, filters and heights | a new key per project (`bf-elec-v1` is Bloomfields) |
| Text | the "Heights and fittings" card (plate size, socket type, RCDs, standard heights) | match the country's standards and the owner's choices |

Point types in `EP` (power rows): `so` double socket, `as` appliance socket (v2.0i: one single socket for one appliance, such as a refrigerator, oven, microwave, water dispenser, dishwasher or washing machine; drawn as a single socket in 3D, "A" on the plan, counted under Sockets and as one outlet), `ow` outdoor socket on a wall (v2.0j: IP66, drawn as a socket on the facade; `out` is one on a garden post), `dp` dedicated point (a fused or hard-wired supply such as a hob ignition, cooker hood or rack UPS), `out` outdoor socket, `sh` shutter motor feed. When the owner asks for "a socket for" an appliance, use `as`, not `dp`.

When the owner has reviewed the suggestions, move the ones kept into `EP` (or rename the existing points for a change) and leave `SUG` empty (`const SUG = [];`), as Bloomfields v2.0j did: the plan then shows only decided points. Check each new point is on a real wall: not in a shower zone, not on an opening or an open recess (for example where AC outdoor units stand).

`__bf.elecData()` returns every point and suggestion for tests. Label the plan indicative, as with every services layout.
