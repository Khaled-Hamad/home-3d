---
name: apartment-3d-model
description: Build an interactive 3D HTML model of any apartment from its floor plan, reusing the Bloomfields model's components (home screen with room and device controls, walls, doors, windows, furniture, joinery, lighting moods, electricity, AC, rack and its UPS load table, an electrical plan of switches, sockets and shutter buttons, Wi-Fi and camera coverage, smart home, true-north sun, wind and temperature with AC sizing, component lists with CSV export). Use when Khaled asks "make a 3D model of this apartment", "build the interactive layout for this floor plan", "use the Bloomfields template for this apartment", "design evaluation of a new apartment" or "3D model of this house/office floor". Do NOT use for editing the Bloomfields model itself (edit that file directly), for still images (use image-operations) or for slide decks (use pptx).
---

# Apartment 3D model from the Bloomfields template

One self-contained HTML file per apartment, built by changing the layout data and the room furnishing of a proven
template instead of starting from scratch.

## What is in this skill
- `assets/template.html`: the Bloomfields model v2.3i (29 Dec 2026), the starting point for every new apartment. It
  opens on the home screen, the Home Assistant style panel over the 3D model: a sheet per room (lights and moods, AC,
  shutter, TV, fans, wall switches, doors and windows, its devices), scenes, security, a click on a door, window or
  shutter opens or closes it, and a click on a device opens its close-up with its live state and settings. For a new
  apartment the home screen makes its own settings from the layout tables. The design tools stay: layers, rooms and
  components, Rack 3D, the UPS load table for the rack, the Sun, wind & temperature panel (true-north compass, sun
  path, real sun and shadows, wind, monthly temperatures and AC sizing per room) and the Electrical plan (a drawing of
  every switch, keypad, shutter button, socket and outlet with heights and circuits, plus suggestions to accept or skip). A window marked `shutter: false`
  gets no roller shutter.
- `assets/bloomfields-layout.json`: its full layout sheet, the worked example of every table.
- `references/intake-questionnaire.md`: what to ask, with defaults.
- `references/layout-tables.md`: every layout table and field.
- `references/architecture.md`: how the file is organised, the furniture library, and the apartment-specific code to rewrite.
- `references/build-and-test.md`: build steps, test hooks, quirks.
- `references/house-rules.md`: Khaled's standing preferences (look, fonts, shadow-free, replies).
- `references/brief-format.md` and `scripts/brief_check.py`: the owner brief package made with `intake/index.html`, and its checker.
- `scripts/layout_io.js` (extract / apply the layout sheet), `scripts/check_gaps.py` (every floor area in exactly one room),
  `scripts/syntax_check.py`, `scripts/render_test.js` + `scripts/shots-example.json` (headless browser renders and checks).

## Workflow
1. **Intake.** If an owner brief package from the intake app comes with the request, run
   `python3 scripts/brief_check.py <folder>` and use its answers (`references/brief-format.md`) instead of asking again.
   A version 2 package (`apartment-brief/2`) has floors, a page of answers per room and `floors/<floor>/layout.json`
   with the six layout tables read from the plan: start the layout sheet from those tables, one model per floor.
   Otherwise get the dimensioned plan first (the only blocker). Ask the remaining questions from
   `references/intake-questionnaire.md` in one round with the question tool; never block on them, use the defaults and
   list every assumption.
2. **Layout sheet.** Read `references/layout-tables.md`, then write the new `layout.json` with the same keys as
   `assets/bloomfields-layout.json`, measured from the plan (x east, z south, metres, origin at the outer north-west
   corner). Run `python3 scripts/check_gaps.py layout.json` until clean.
3. **Apply.** `node scripts/layout_io.js apply assets/template.html layout.json working/model.html`.
4. **Rooms and services.** Following `references/architecture.md`, use one Python patch script with exact, counted
   replacements to: replace each Bloomfields room's furniture and joinery with the new rooms' items using the builder
   library; move the board, low-voltage box, rack/tower, pocket door, storage, kitchen and washer positions; align moods,
   name maps and the Help/About text with the new rooms. Re-run the script from the template after every change.
   The template opens on the home screen, and for a new apartment it makes its own settings from the layout tables
   (rooms, a light per keypad key, sensors, cameras, TVs, AC units, fans, the lock, the peephole camera and the roller
   shutters: `references/architecture.md` → "Home screen"). Add a `DEVICES` row for each TV, monitor, AC indoor unit
   and built-in appliance so a click opens it, and rewrite the Bloomfields-only home-screen notes listed there.
5. **Site, sun and UPS.** In the same patch script, set the climate block (`references/architecture.md` → "Sun, wind &
   temperature"): `SITE` (latitude and longitude from the home's map pin, or the compound or district centre with
   `src: "compound"`; `face0`, the true bearing the main glass faces; `floors0`, the floors above), its own storage `KEY`,
   the nearest weather station's monthly data `AS` and winds `WIND`, the outside openings `OPEN` and the AC zones
   `ZONES` of the new plan, and the clock rules when the home is outside Egypt. Then set the UPS rows `ROWS` and ratings
   to the new rack's real devices ("UPS load table" in the same file). A brief already holds the location, north on the
   plan, glass, curtains, shutters and backup power (`references/brief-format.md` → "Site, climate and UPS"). Until the
   real direction is known, keep `face0` as a stated placeholder: the model then shows "Not set yet".
   In the same script, rewrite the Electrical plan's `SUG` list for the new flat (`references/architecture.md` →
   "Electrical plan"): rooms with no socket, bedside USB, shutter keys near the bed, outdoor and wet-room points. The plan
   itself reads the switch plates and `EP` rows, so it needs nothing else; a suggestion that does not fit the rooms is dropped.
6. **Check.** Syntax check, validator, then a background browser run (`references/build-and-test.md`): no page errors,
   every room clickable with a sensible Components list, one AC card per zone with a sensible size (`__bf.climLoads()`),
   UPS totals that match the rack (`__bf.upsTotals()`), an Electrical plan whose points all sit in the right rooms
   (`__bf.elecData()`), plan + room + evening + Wi-Fi + Rack 3D + sun panel renders
   viewed by eye, and the home screen: it lists the new rooms with their lights and devices (`__hxApi.isAutoConfig()`
   is true, `__hxApi.devices()`), a click opens or closes a door, and a click on a device opens its sheet.
7. **Deliver.** Save `<Project>-3D-Model-v1.0.html` to output (and to his OneDrive folder if he names one), then reply with
   a short table of what is in the model, the assumptions and open questions, and the file name.
8. **Revisions.** Keep the layout sheet and the patch script for the project; bump the version letter on each round
   (v1.0a, v1.0b ...) and keep the file name stable so the OneDrive copy can be replaced.

## When NOT to Use
- Changing the existing Bloomfields model itself: edit its own file, Bloomfields-3D-Model-v2.0.html, in its task.
- Photo-style room images or mood pictures: use image-operations instead, matching Khaled's approved oak samples.
- A slide deck, written report or bill-of-quantities spreadsheet: use pptx, docx or xlsx. The model's Components CSV
  export can feed a spreadsheet.
- Structural, electrical, gas or HVAC engineering sign-off, or permit drawings. The model is for design evaluation, and
  every services layout in it is indicative.
- A whole building or a multi-storey house as one model. The template models one floor, so build one model per floor.

## Guardrails
- Never edit `assets/template.html` in place. Copy it to a working folder first.
- Never hand-edit the roughly 2 MB HTML. Make every change through a Python patch script; each replacement must assert
  it matched exactly once, and the script is re-run from a fresh template copy every time.
- Never invent dimensions silently. Every value not readable from the plan is a stated assumption: put it in the
  model's notes panel and in the reply.
- Always label electrical, gas, AC and network layouts, the AC sizes and the UPS runtimes "indicative, to be designed
  and certified by a licensed engineer".
- Never name a real product without checking its specs on the manufacturer's site. Flag discontinued ones
  (e.g. Google Coral USB, APC BX1200MI-GR).
- Always keep the file self-contained and offline: no CDN scripts, web fonts or remote images. The validator currently
  reports 0 external references.
- Keep the plan, the owner's details, the home's map pin and the model in Khaled's own folders. Do not share or publish
  them unless he asks, and never save a home's exact pin to memory.
- Do not strip out the built-in tools when adapting the template: the home screen (room sheets, scenes, device views), room list and highlight, Components with CSV,
  Doors / Windows / Shutters, moods, styles, Wi-Fi tick boxes, Rack 3D, UPS load table, Sun, wind & temperature,
  Electrical plan, Help.
- Never assume the top of the plan is north. Set `face0` from the north arrow or the map pin, or leave the "Not set
  yet" warning on and say that the sun and AC figures use a placeholder.
- Always follow `references/house-rules.md`: plain language, Segoe UI, shadow-free, approved oak look, real products.
- If the template itself gains a generic feature in a project, ask whether to update this skill's template too.

## Troubleshooting
If a check fails or something is missing from the plan, find the symptom here.

| Symptom | Fix |
|---|---|
| Plan is a photo or scan with no scale | Ask for one known length. If none is given, scale from the front door (1.00 m) or a room door (0.80 m) and state it. |
| Plan is a vector PDF | Read line coordinates with pdfplumber or pdftotext instead of pixels. |
| Plan is a DWG | Ask for a DXF or PDF export. |
| `check_gaps.py` prints `NOT IN ANY AREA: … m2 at x …, z …` | Give the patch to the room on its door side (passages belong to the room beyond the door; small lobbies to the room they open into) by adding a `parts` rectangle. |
| `check_gaps.py` prints `OVERLAP: a and b share …` | Trim one rectangle. |
| `check_gaps.py` cannot import its libraries | It needs numpy and scipy. |
| `layout_io.js extract` reports a table as `(not found)` | The name must be declared exactly once as `const NAME = [` or `{`. Rename duplicates in the patch script. |
| `layout_io.js apply` exits with `table not found in template: X` | The key is misspelled, or the template was altered. Re-copy the template and check the key list in `references/layout-tables.md`. |
| `syntax_check.py` fails | Re-run the patch script on a fresh template copy and inspect the last replacement. |
| The page shows a start-up error panel, or the test log has a `pageerror` | Commonly `ROOM_USE` or a `GLOBAL_MOODS` map is missing a room id, a name map (`LROOM`, `COMP_ROOM`, `EP_ROOM`) is out of step with `ROOMS`, or a builder got wrong arguments. |
| An item lands in the wrong room's Components list | Its room name must match a `ROOMS[].name`. |
| A plan-view render comes out blank or tiny | Frame it with `planExact(x, z, zoom)`, as in `scripts/shots-example.json`, not `setView("plan")` with a highlight. |
| The tool session ends during renders | One launch with 3–4 shots takes 5–8 minutes. Run it in the background and poll, with fewer shots per launch. |
| Door or shutter animations don't move in tests | `step(n)` runs frames back to back. Set the state with `doors("open")`, then step 4–6 times. |
| The Wi-Fi tick-box count doesn't match the access points | Update `AP_LABEL`, `AP_ON` and the `ap-tog` HTML. |
| The compass has an orange dot and the sun panel says "Not set yet" | `face0` is still the placeholder. Set it from the map pin or the plan's north arrow, set `src: "pin"`, and change `KEY` so settings saved in the browser do not override it. |
| A new model opens with another project's sun settings | Models opened on the same computer can share saved settings: give each project its own `KEY` (for example `"<slug>-climate-v1"`). |
| The main glass is not at the bottom of the plan | `PN()` assumes it is (`C.face + 180`). Use `C.face - OFF[side]` with the plan side of the main glass, and rename "The garden glass faces" in the panel. |
| Sunrise and sunset are an hour off | The clock follows Egypt (UTC+2, summer time from the last Friday of April to the last Thursday of October). Replace `egOff` and `egNow` for another country. |
| The model stops on start-up after the climate block changed | An `OPEN` id is not a `WINDOWS` id, or a `ZONES` room is not a `ROOMS` id. |
| An AC size looks wrong | Check the zone's `rooms`, `win` (its openings), `wallLen` (outside wall in front of it), `people` and `dev` watts, and the glass and shading chosen in the panel. |
| The UPS total or runtime looks wrong | Check each row's power type: `ac` at the wall, `dc` through a 12 V adapter (85% efficient), `poe` through the switch (loss factor `PK`); take `UPS_W`, `POE_W` and the runtime points from the datasheets. |
| A real-sun render takes minutes | Software rendering compiles the shadow shaders on the first frame (about 50 s), then takes about 20 s a frame: allow 180–240 s for the first screenshot. |
| A new model's home screen shows Bloomfields' rooms or names | It keeps its written Bloomfields settings only while every `ROOMS` id and outline matches Bloomfields'. Open the model with `?autocfg=1` to force its own settings and check `__hxApi.isAutoConfig()`. |
| A room on the home screen has no lights, or one is missing | Its lights come from the keys on that room's `SWITCHES` rows (not All, Fan, Room or a scene key). Add the key, or a keypad row for the room. |
| A device does not open when clicked | A device built into joinery or the ceiling needs a `DEVICES` row with its click box and face. Items of their own are found by name: keep words such as TV, camera, Wi-Fi point, sensor, smoke alarm, keypad, exhaust fan, dishwasher or washing machine in their names. |
| A door or window with a contact does not show open on the home screen | Its `SENSORS` row (`door` or `win`) must be within 0.7 m of that door's gap or of the window. |

## Examples
```
"Make a 3D model of this apartment" + PDF plan
  → one round of questions with defaults → layout.json (check_gaps OK)
  → <Project>-3D-Model-v1.0.html + a reply listing the assumptions

"Use the Bloomfields template for this 3-bedroom flat" + phone photo of the plan + one wall length
  → scale from that length, then the same steps

"Move the board and add a Wi-Fi point" (a project built with this skill)
  → edit that project's layout.json and patch script, rebuild, bump the version letter (v1.0a, v1.0b ...),
    keep the file name stable

"Set the sun for this flat" + a map pin, or "the garden glass faces south-west"
  → SITE (lat, lon, src "pin", face0) and a new KEY in the patch script → rebuild, bump the version letter
  → reply with the AC sizes and sun hours for the real direction
```

## Done when (review before delivery)
- One self-contained HTML file that opens offline.
- `check_gaps.py` OK and `syntax_check.py` OK; the validator passes.
- No page errors in the browser test.
- Every room is clickable and has a sensible Components list.
- The home screen opens with the new rooms; a click opens a door and a device's sheet.
- Plan, room, evening, Wi-Fi and Rack 3D renders have been viewed.
- The sun panel's direction comes from the pin or the plan's north arrow, or the reply says it is a placeholder.
- The AC cards match the new rooms and the UPS table matches the new rack.
- Assumptions are listed in the notes panel and the reply.
- The file is saved to output (and to Khaled's OneDrive folder when he names one).

## Version history
The current skill always keeps the name `apartment-3d-model`. When a new version is saved, the previous one is kept as a
zip named with the date it was created (Cairo time), `3D-Model-Kit-Skill_<YYYY-MM-DD>.zip`, in the output folder of the
task that made the change, next to the dated copies of `3D-Model-Kit-SKILL.md` and the kit. Every file this skill publishes for its kit starts with `3D-Model-Kit` (the kit `3D-Model-Kit.zip`, `3D-Model-Kit-SKILL.md`,
the dated skill zip, and the finished model on its own as `3D-Model-Kit-Bloomfields-3D-Model.html`); Home Assistant files start with `Home-Assistant`.

| Version | Date | What changed |
|---|---|---|
| 2.19 | 29 Dec 2026 | Template = the Bloomfields model v2.3i. Model v2.3i (29 Dec 2026): the distribution board is now 48 modules in 4 rows, so the dedicated circuits P17 to P21 have their own ways behind a third RCD with 5 spares; the oven breaker P5 is C32 and its 32 A double-pole isolator has a fixed place on the upstand just south of the hob. Version 2.18 kept as `3D-Model-Kit-Skill_2026-12-29_2.zip` |
| 2.18 | 29 Dec 2026 | Template = the Bloomfields model v2.3h. Model v2.3h (29 Dec 2026): new kitchen with a 90 cm gas hob over a 90 cm built-in oven, no oven tower and no pantry (continuous counter and wall units), microwave in an open oak box; garden glass from floor to ceiling; both girls' glass panels slide; no shared switch ports (home control screen on port 23, mini PC on SFP 25); the model opens in its photoreal look (soft sun shadows and depth in the corners). Version 2.17 kept as `3D-Model-Kit-Skill_2026-12-29.zip` |
| 2.17 | 29 Dec 2026 | Template = the Bloomfields model v2.3f. Model v2.3a to v2.3f (28 Dec 2026): reception AC is a wall split unit over the entry mirror and the kitchen AC box is gone, so the kitchen units run to the 2.70 m ceiling; the slatted entry partition is 30% of its length; the family shower has a wall-hung seat under the rain head, a linear drain across under it, a lit 12 V niche raised to 1.40-1.70 m and a hand shower below it; 2 kW electric wall heaters in the family bathroom and en-suite; no master drop wall; the girls' wardrobes are 0.85 m with mirror doors and their AC is centred on the door; the six chosen Hikvision 6 MP cameras with their real view angles and a DS-7616NXI-K2 recorder with a 6 TB disk in the rack; the ceiling shadow-gap LED shows lit with a soft wall wash and a floor shadow gap with no light runs at the foot of every wall in every room. Version 2.16 kept as `3D-Model-Kit-Skill_2026-12-27.zip` |
| 2.16 | 27 Dec 2026 | Template = the Bloomfields model v2.2z. v2.2y adds a Photo view: a level camera at eye level (1.45 m) with real lenses (16 to 35 mm full-frame), ready photo spots in each room, Day or Evening light, a Depth option and Take photo for a sharp 3:2 picture; the entry mirror now draws in every browser. v2.2z makes the home screen's status chips fit narrow screens: they keep the icon and number, then the date line makes way, then they take a row of their own. Version 2.15 kept as `3D-Model-Kit-Skill_2026-12-24.zip` |
| 2.15 | 20 Dec 2026 | Template = the Bloomfields model v2.0m. Model v2.0m: the tiled cistern box behind the family bathroom WC is now 1.00 m wide (was 1.18 m and ran on to the vanity), starting beside the shower glass; the WC has not moved. Version 2.14 kept as `3D-Model-Kit-Skill_2026-12-20.zip` |
| 2.15 | 24 Dec 2026 | Template = the Bloomfields model v2.2x. Model v2.2x: new ceiling lighting plan (no chandeliers, side and bedside pendants, wall sconces, an LED gap key in most rooms), plain relay switches in the WC and bathrooms, a pantry corner and black-steel appliances in the kitchen, two water heaters, four indoor cameras and a home control screen, sensors kept only as a plan for portable ones, openable wardrobes and joinery, and many socket moves. Version 2.14 kept as `3D-Model-Kit-Skill_2026-12-20_2.zip` |
| 2.14 | 20 Dec 2026 | Template = the Bloomfields model v2.0l. Model v2.0l: the kitchen deep freezer now has its own dedicated circuit, P19 · Deep freezer (a new way, like the water heater circuits P17 and P18); the fridge keeps P4 · Fridge on its own, so one trip never switches off both. Version 2.13 kept as `3D-Model-Kit-Skill_2026-12-19.zip` |
| 2.13 | 19 Dec 2026 | Template = the Bloomfields model v2.0k. v2.0k: a deep freezer in the kitchen: a 60 cm built-under freezer under the east worktop next to the oven tower, a 0.47 m corner cupboard beside it with the freezer's appliance socket (circuit P4, now Fridge and freezer), and a Deep freezer device on the home screen with its own settings Version 2.12 kept as `3D-Model-Kit-Skill_2026-12-18_4.zip` |
| 2.12 | 18 Dec 2026 | Template = the Bloomfields model v2.0j. Model v2.0j folds Khaled's review of the 12 electrical suggestions into the plan: USB bedside and counter sockets, Away closes the garden shutters, a dressing socket, two water heater points, two outdoor wall sockets (new point type ow); the rest dropped and SUG left empty. Version 2.11 kept as `3D-Model-Kit-Skill_2026-12-18_3.zip` |
| 2.11 | 18 Dec 2026 | Template = the Bloomfields model v2.0i. Model v2.0i adds the sockets Khaled chose: a second double socket at the master vanity, TV console and desk; an appliance socket (new point type as) for the refrigerator, oven, microwave, water dispenser, dishwasher and washing machine; a socket beside the guest WC mirror and one in the lobby in front of the guest WC door. Version 2.10 kept as `3D-Model-Kit-Skill_2026-12-18_2.zip` |
| 2.10 | 18 Dec 2026 | Template = the Bloomfields model v2.0h. The Walls & openings layer shows the garden as an empty space (no furniture, paving or plants) and hides it while the Garden layer is on; the ceiling shadow gap runs round every room, the kitchen, bathrooms and garden walls included, and along the faces of the kitchen box, curtain pocket, drop walls and joinery bulkheads. Version 2.9 kept as `3D-Model-Kit-Skill_2026-12-18.zip` |
| 2.9 | 18 Dec 2026 | Template = the Bloomfields model v2.0g. The home screen's side menu is tidier: the whole-home menu has tabs (Home, Rooms, Doors and Design) so each is short, the arrow at the top right of the menu hides it and a Menu tab on the right edge brings it back (the old edge arrow did not react to clicks). The screen starts in the night look with the dark menu; the sun and moon button still switches night, automatic and day. Version 2.8 kept as `3D-Model-Kit-Skill_2026-12-17.zip` |
| 2.8 | 17 Dec 2026 | Template = the Bloomfields model v2.0f. Switches moved inside the rooms they serve: the guest WC keypad (with a splash-proof double socket under it), the kitchen keypad left of the opening and the family bathroom keypad on the lock side of the door; the girls' shutter button beside the garden glass; the office garden door starts closed. Version 2.7 kept as `3D-Model-Kit-Skill_2026-12-16_3.zip` |
| 2.7 | 16 Dec 2026 | Template = the Bloomfields model v2.0e. A separate Electrical plan view: every switch, keypad, shutter button, socket, dedicated point, data outlet, AC isolator and detector on a drawing of the home or one room, with heights and circuits, filters, a CSV export and printing, plus suggested additions and changes to accept or skip (the SUG list, rewritten per flat). Version 2.6 kept as `3D-Model-Kit-Skill_2026-12-16_2.zip` |
| 2.6 | 16 Dec 2026 | Template = the Bloomfields model v2.0d. No change to the model: the files now carry clear names. The kit is 3D-Model-Kit.zip, the skill copy 3D-Model-Kit-SKILL.md, the dated skill zips 3D-Model-Kit-Skill_<date>.zip, and the finished model is also shared on its own as 3D-Model-Kit-Bloomfields-3D-Model.html; Home Assistant files start with Home-Assistant. Version 2.5 kept as `3D-Model-Kit-Skill_2026-12-16.zip` |
| 2.5 | 16 Dec 2026 | Template = the Bloomfields model v2.0d. Menus open and close on the home screen: a click on a section title in the side menu hides or shows it (remembered by title), the side menu folds to an edge tab on a computer and comes back when a room or device is picked, and the 3D tools and the scenes bar fold to one button each (kept in the browser; window.__hxFold for tests). Version 2.4 kept as `3D-Model-Kit-Skill_2026-12-15.zip` |
| 2.4 | 15 Dec 2026 | Template = the Bloomfields model v2.0c: the en-suite re-planned (a tall corner cupboard facing the WC, the WC clear of the door in front of a 1.00 m tiled box with the flush plate at 1.00 m, the shower on the vanity wall with two lit niches, a wall-hung tiled seat and a linear drain under it, a switch with a socket beside the door and beside the mirror, a 0.45 m high window next to the wall); the reception ducted AC feeds only the salon grille (no living duct, slot or bulkheads); the home screen starts with nobody moving and a pretend movement, presence or person clears by itself after the sensor's set time. Version 2.3 kept as `3D-Model-Kit-Skill_2026-12-14_2.zip` |
| 2.3 | 14 Dec 2026 | Template = the Bloomfields model v2.0a: it opens on the home screen (the Home Assistant style panel over the 3D model) with room sheets, scenes, security, doors, windows and shutters that open with a click, and a close-up view with live state and settings for every device (TVs, screens, AC, sensors, lock, cameras, peephole, fridge, oven, microwave, hob, dishwasher, washer, Wi-Fi points); for a new apartment the home screen makes its own settings from the layout tables. New `DEVICES` layout table (27 tables). It also brings the model changes since v1.8l: garden lights in three areas, at least two light switches per room, a 3.00 m living and 2.00 m bedroom and office garden glass, two garden corner cameras, day and night from the real sun at the home. Version 2.2 kept as `3D-Model-Kit-Skill_2026-12-14.zip` |
| 2.2 | 14 Dec 2026 | The model's v1.8m shutter change in the template: a window marked `shutter: false` in the layout sheet gets no roller shutter, box, guides or shutter switch, and a room whose brief says "Roller shutter: None" maps to it. The Bloomfields layout sheet, brief and examples now have no roller shutters on the kitchen, guest WC, family bathroom and en-suite windows, as in the Bloomfields model v2.0. Version 2.1 kept as `3D-Model-Kit-Skill_2026-12-12.zip` |
| 2.1 | 12 Dec 2026 | Template v1.8l: the UPS load table for the rack and the Sun, wind & temperature panel (true-north compass, sun path, real sun and shadows, wind, monthly temperatures, AC sizing); a site, sun and UPS step; questions, brief mapping, test hooks, troubleshooting and checks for them; this version history |
| 2.0 | 11 Dec 2026 | Draft, saved together with 2.1: villas and homes on several floors, the owner brief app v2.0 and its package format with a layout per floor, the brief checker, fuller guardrails, troubleshooting, examples and checks |
| 1.0 | 11 Dec 2026 | First saved version: the Bloomfields v1.8j template, the layout sheet tools and the questionnaire. Kept as `3D-Model-Kit-Skill_2026-12-11.zip` |
