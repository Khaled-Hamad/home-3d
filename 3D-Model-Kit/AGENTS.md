# Apartment 3D model kit: instructions for coding agents

You build ONE self-contained, interactive 3D HTML model per apartment from the owner's brief, by changing the layout
data and the room furnishing of a proven template (`assets/template.html`, the Bloomfields model v2.3h of 29 Dec 2026, which opens on its home screen)
instead of starting from scratch. The repository belongs to Khaled Hamad (Cairo). The models are for design evaluation
by him and the apartment owners.

## Repository map

| Path | What it is | Change it? |
|---|---|---|
| `AGENTS.md` | these instructions | only when asked to update the kit |
| `SKILL.md` | the same workflow as a Cowork skill | only when asked to update the kit |
| `assets/template.html` | the template model (about 2 MB, Three.js bundled, works offline) | never in a project build |
| `assets/bloomfields-layout.json` | worked example of every layout table | never |
| `references/` | `architecture.md`, `layout-tables.md`, `brief-format.md`, `intake-questionnaire.md`, `build-and-test.md`, `house-rules.md` | only when updating the kit |
| `scripts/` | `brief_check.py`, `layout_io.js`, `check_gaps.py`, `syntax_check.py`, `render_test.js`, `shots-example.json` | only when updating the kit |
| `intake/index.html` | the owner brief app that makes the packages (built from `intake/src/` by `intake/build.py`) | only when updating the kit |
| `docs/` | `publishing.md` (how to publish the app safely), `api-contract.md` (the future build service) | only when updating the kit |
| `tools/mock-build-service.js` | a stand-in build service for testing the app's "Send the package" button | only when updating the kit |
| `.github/workflows/publish-intake.yml` | manual workflow that publishes only the app to GitHub Pages | only when updating the kit |
| `projects/<slug>/` | one folder per apartment: the owner's package and your work | yes, only the project you were asked to build |

Prerequisites: Node 18 or later, Python 3.10 or later with `pip install -r requirements.txt` (numpy, scipy), and for
the browser test `npm install` then `npx playwright install chromium` (or set `CHROME_PATH`).

## Workflow (owner brief → model)

0. **Read the brief.** Read `projects/<slug>/HANDOFF.md`, `brief.json` (format `apartment-brief/2`, or the older `/1`:
   `references/brief-format.md`; `BRIEF.md` is the readable copy, `PROMPT.md` is for chat assistants) and look at every
   plan file and every `floors/<floor>/plan-annotated.png` (or `plan/*-annotated.png` in an older package). Run
   `python3 scripts/brief_check.py projects/<slug>`. A BLOCKER means stop and ask Khaled; a CHECK becomes a stated
   assumption. Answers with `"source": "default"` are accepted defaults: use them as answers.
1. **Intake gaps.** Only the plan is a blocker. Anything else missing is answered with the defaults in
   `references/intake-questionnaire.md` and listed as an assumption. Never ask the owner's questions again.
2. **Layout sheet.** If the package has `floors/<floor>/layout.json`, start from its `metres.tables` (WALLS, WINDOWS,
   DOORS, ROOMS, FLOORS, CEILINGS): they were read from the plan and corrected by the owner, with the door and window
   openings already cut out of the walls. Check them against the annotated plan, copy `assets/bloomfields-layout.json`,
   replace those six tables, then redo the rest for the new plan. Homes on several floors get one layout and one model
   per floor (file names in `HANDOFF.md`). Otherwise read `references/layout-tables.md`, then write `projects/<slug>/layout.json` with the same keys
   as `assets/bloomfields-layout.json`, measured from the plan (metres, x east, z south, origin at the outer
   north-west corner; convert pins and the scale line as described in `references/brief-format.md`). Use the room ids,
   names and lighting uses from the brief. Run `python3 scripts/check_gaps.py projects/<slug>/layout.json` until clean.
3. **Apply.** `node scripts/layout_io.js apply assets/template.html projects/<slug>/layout.json projects/<slug>/build/base.tmp.html`.
4. **Rooms and services.** Write `projects/<slug>/patch.py`: it runs step 3 itself, then makes exact, counted text
   replacements (`rep(old, new, count)`, `rep_between(start, end, new)`, each asserting its match count) and writes
   `projects/<slug>/build/<fileName from the brief>`. Following `references/architecture.md`: replace each Bloomfields
   room's furniture and joinery with the brief's rooms using the builder library; move the board, low-voltage box,
   rack and tower, pocket door, storage, kitchen and washer; align `ROOM_USE`, `GLOBAL_MOODS`, `LROOM`, `COMP_ROOM`,
   `EP_ROOM` with the new room ids; rewrite the title, lead text, About text, notes panel and Help. Re-run
   `python3 projects/<slug>/patch.py` from the template after every change.
   The template opens on the home screen, and for a new apartment it makes its own settings from the layout tables
   (rooms, a light per keypad key, sensors, cameras, TVs, AC units, fans, the lock, the peephole camera and the roller
   shutters: `references/architecture.md` → "Home screen"). Add a `DEVICES` row for each TV, monitor, AC indoor unit
   and built-in appliance so a click opens it, and rewrite the Bloomfields-only home-screen notes listed there.
5. **Site, sun and UPS.** In the same `patch.py`, set the climate block (`references/architecture.md` → "Sun, wind &
   temperature"): `SITE` (latitude and longitude of the home, `face0` = the true bearing the main glass faces, `floors0`),
   the project's own storage `KEY`, the nearest weather station's `AS` and `WIND`, the openings `OPEN` and AC zones
   `ZONES` of the new plan, and the clock rules outside Egypt; then the UPS rows `ROWS` and ratings for the new rack.
   Take the inputs from the brief (`references/brief-format.md` → "Site, climate and UPS"). Without a confirmed
   direction, keep `face0` as a stated placeholder (the model shows "Not set yet").
6. **Check.** `python3 scripts/syntax_check.py projects/<slug>/build/<file>` (syntax and offline), `check_gaps.py`,
   then the browser test in the background: `node scripts/render_test.js projects/<slug>/build/<file>
   scripts/shots-example.json projects/<slug>/renders` (edit the shots for this plan). No page errors; every room
   clickable with a sensible Components list; check `__bf.climLoads()` (one AC card per zone)
   and `__bf.upsTotals()`; look at the plan, room, evening, Wi-Fi, Rack 3D and sun panel images yourself. On the home screen,
   `__hxApi.isAutoConfig()` is true, each room's sheet lists its lights and devices, and a click opens a door and a
   device's sheet (`references/build-and-test.md` → "Home screen hooks").
7. **Deliver.** Commit `layout.json`, `patch.py` and the model on a new branch `model/<slug>-v1.0` (never the
   `renders/` or `*.tmp.html` files) and finish with a short table of what is in the model, every assumption (the
   brief's defaults and yours), the open questions and the file path.
8. **Revisions.** Change `layout.json` or `patch.py`, rebuild, re-check, and commit on the same branch. Bump the
   version letter shown in the model (v1.0a, v1.0b ...) and keep the file name stable.

## When NOT to use

- Changing the Bloomfields model itself: that is Khaled's own file, edited in its own project.
- Photo-style room images or mood pictures, slide decks, written reports or bill-of-quantities spreadsheets. The
  model's Components CSV export can feed a spreadsheet.
- Structural, electrical, gas or HVAC engineering sign-off, or permit drawings. The model is for design evaluation, and
  every services layout in it is indicative.
- A whole building as one model. The template models one floor: for a villa or duplex build one model per floor.

## Guardrails

- Never edit `assets/template.html`, `scripts/`, `references/` or `intake/` during a project build. Work only inside
  `projects/<slug>/`.
- Never hand-edit the 2 MB HTML. Every change goes through `patch.py` with exact, counted replacements, re-run from a
  fresh copy of the template every time.
- Never invent dimensions silently. Every value not readable from the plan is a stated assumption: in the model's
  notes panel and in your final message.
- Always label electrical, gas, AC and network layouts, the AC sizes and the UPS runtimes "indicative, to be designed
  and certified by a licensed engineer".
- Never name a real product without checking its specifications on the manufacturer's site. Flag discontinued ones
  (for example Google Coral USB, APC BX1200MI-GR).
- Always keep the model self-contained and offline: no CDN scripts, web fonts or remote images
  (`syntax_check.py` prints OFFLINE OK).
- Keep plans, owners' details and models inside this private repository. Never push them anywhere else, never publish
  the repository or `projects/`, and never commit secrets. A home's exact map pin stays inside its project. Publishing the owner app is a separate, manual step that
  deploys only the built app (`docs/publishing.md`).
- Do not strip out the built-in tools: room list and highlight, Components with CSV, Doors / Windows / Shutters,
  moods, styles, Wi-Fi tick boxes, Rack 3D, UPS load table, Sun, wind & temperature, Help.
- Never assume the top of the plan is north. Set `face0` from the north arrow or the map pin, or leave the "Not set
  yet" warning on and say that the sun and AC figures use a placeholder.
- Always follow `references/house-rules.md`: plain language, Segoe UI, shadow-free, the approved light oak look, real products.
- If a project needs a generic improvement to the template, finish the project first, then propose the template change
  as a separate branch (`kit/<topic>`) for Khaled to review.

## Troubleshooting

If a check fails or something is missing from the plan, find the symptom here.

| Symptom | Fix |
|---|---|
| `brief_check.py` prints `BLOCKER: missing file` | The package was not unzipped at the repository root, or a file was removed. Ask for the package again. |
| `brief_check.py` prints `CHECK: no scale line and no known length` | Scale from the dimensions printed on the plan; failing that, from the front door (1.00 m) or a room door (0.80 m), and state it. |
| Plan is a vector PDF | Read line coordinates with pdfplumber or pdftotext instead of pixels. |
| Plan is a DWG | Ask for a DXF or PDF export. |
| `check_gaps.py` prints `NOT IN ANY AREA: … m2 at x …, z …` | Give the patch to the room on its door side (passages belong to the room beyond the door; small lobbies to the room they open into) by adding a `parts` rectangle. |
| `check_gaps.py` prints `OVERLAP: a and b share …` | Trim one rectangle. |
| `check_gaps.py` cannot import its libraries | `pip install -r requirements.txt` (numpy, scipy). |
| `layout_io.js extract` reports a table as `(not found)` | The name must be declared exactly once as `const NAME = [` or `{`. Rename duplicates in `patch.py`. |
| `layout_io.js apply` exits with `table not found in template: X` | The key is misspelled, or the template was altered. Check the key list in `references/layout-tables.md`. |
| `syntax_check.py` prints a syntax error | Re-run `patch.py` on a fresh template copy and inspect the last replacement. |
| `syntax_check.py` prints `NOT OFFLINE` | Remove the external reference; inline the asset or draw it in code. |
| `render_test.js` says Playwright is not installed | `npm install` then `npx playwright install chromium`, or set `CHROME_PATH`. |
| The page shows a start-up error panel, or the test log has a `pageerror` | Commonly `ROOM_USE` or a `GLOBAL_MOODS` map is missing a room id, a name map (`LROOM`, `COMP_ROOM`, `EP_ROOM`) is out of step with `ROOMS`, or a builder got wrong arguments. |
| An item lands in the wrong room's Components list | Its room name must match a `ROOMS[].name`. |
| A plan-view render comes out blank or tiny | Frame it with `planExact(x, z, zoom)`, as in `scripts/shots-example.json`, not `setView("plan")` with a highlight. |
| Renders take very long or the session ends | One launch with 3-4 shots takes 5-8 minutes in software rendering. Run it in the background with fewer shots per launch. |
| Door or shutter animations do not move in tests | `step(n)` runs frames back to back. Set the state with `doors("open")`, then step 4-6 times. |
| The Wi-Fi tick-box count does not match the access points | Update `AP_LABEL`, `AP_ON` and the `ap-tog` HTML. |
| Line endings break the exact replacements on Windows | `.gitattributes` keeps every text file LF; re-clone or run `git add --renormalize .`. |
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
"Build the interactive 3D model for "Palm Hills 3-bed" from the owner's brief in projects/palm-hills-3-bed/."
  → brief_check OK → layout.json (check_gaps OK) → patch.py → build/Palm-Hills-3-bed-3D-Model-v1.0.html
  → checks and renders → branch model/palm-hills-3-bed-v1.0 → summary with assumptions and open questions

"The owner says the master bedroom wardrobe should be 3 m and wants a second Wi-Fi point in the garden."
  → edit patch.py and layout.json (APS_OUT), rebuild, re-check, commit on the same branch, version letter v1.0a

"Package has no scale line, but the plan PDF shows dimensions."
  → read the dimension strings from the PDF, scale from them, state the method in the notes panel

"The owner sent the map pin: the garden glass faces south-west."
  → patch.py: SITE (lat, lon, src "pin", face0 225) and a new KEY → rebuild, re-check, commit, version letter v1.0a
```

## Done when (review before delivery)

- One self-contained HTML file in `projects/<slug>/build/` that opens offline.
- `brief_check.py` has no blockers; `check_gaps.py` OK; `syntax_check.py` prints SYNTAX OK and OFFLINE OK.
- No page errors in the browser test.
- Every room of the brief is in the model, clickable, with a sensible Components list.
- The home screen shows the brief's rooms with their lights and devices; a click opens a door and a device's sheet.
- Plan, room, evening, Wi-Fi and Rack 3D renders have been viewed.
- The sun panel's direction comes from the pin or the plan's north arrow, or the final message says it is a placeholder.
- The AC cards match the new rooms and the UPS table matches the new rack.
- Assumptions are listed in the model's notes panel and in the final message.
- Committed on `model/<slug>-v1.0` without renders.

## Updating the kit itself

Only when Khaled asks. Work on a `kit/<topic>` branch. Change the template with a patch script (never by hand), then
re-run `node scripts/layout_io.js extract assets/template.html assets/bloomfields-layout.json`, update the
references, `SKILL.md` and these instructions together, add a line to the changelog in `README.md`, and tag the
merge (`kit-v1.1`, ...).
