# Apartment 3D model kit

Turn an owner's answers and floor plans into an interactive, self-contained 3D model of the home, built from the
proven Bloomfields template (home screen with room and device controls, furniture, joinery, lighting moods, furniture styles, electricity, AC and exhaust fans,
rack with real devices and its UPS load table, Wi-Fi and camera coverage, smart home, true-north sun, wind and
temperature with AC sizing, and a component list per room with CSV export).
Apartments, duplexes and villas: one model per floor.

```
Owner                                This repository                               Coding agent
intake/index.html  ──package.zip──▶  projects/<slug>/ (brief, plans, layout)  ──▶  layout.json + patch.py ──▶ build/<Model>.html
   (later: "Send the package" ──▶ build service ──▶ model link, docs/api-contract.md)
```

## 1. Set up the private repository (once)

**Option A, in the browser only**

1. Unzip `3D-Model-Kit.zip`. You get a folder called `apartment-3d-model`.
2. On github.com choose **New repository**: name `apartment-3d-model`, **Private**, no README, no .gitignore. Create it.
3. On the empty repository page choose **uploading an existing file**. Drag everything inside the
   `apartment-3d-model` folder into the page, including the hidden items `.github`, `.gitattributes` and `.gitignore`
   (turn on "show hidden files" in File Explorer or Finder to see them). Write "Kit v2.19" and **Commit changes**.

**Option B, with Git**

```bash
cd apartment-3d-model
git init -b main
git add .
git commit -m "Apartment 3D model kit v2.19"
git remote add origin https://github.com/<your-account>/apartment-3d-model.git
git push -u origin main
# or, with the GitHub CLI:  gh repo create apartment-3d-model --private --source . --push
```

**Updating from an earlier kit:** unzip the new kit and upload its files over the repository (as in Option A, or copy
them into your clone), then commit "Kit v2.19". Your `projects/` folder is not touched.

Keep the repository **private**. Never publish `projects/`: it holds owners' plans. To put the owner app online, follow
`docs/publishing.md` (it publishes the app alone).

## 2. Collect a brief from an owner

Make your copy of the app once, with your name and email so owners know where to send the package:

```bash
cp intake/config.example.json intake/config.json      # edit it
python3 intake/build.py dist/Home-Model-Brief.html --config intake/config.json
```

Send that file by email or WhatsApp, or share its link (`docs/publishing.md`). It opens in any current browser, needs
no installation or internet, and saves the answers on the owner's device as they go. The owner goes step by step:

1. **Property**: type, place, people, outdoor spaces.
2. **Floors & rooms**: for each floor, the plan, a scale line, **Read the layout from the plan** (walls, doors,
   windows and room areas appear on the plan), corrections with the editing tools, then one page per room.
3. **Garden & outdoor** (when picked), then **Structure, Style, Lighting & moods, Climate, Power, Internet & TV,
   Security, Smart home, Appliances**, each question with a default.
4. **Review & send**: what is left (red items are required, amber ones are worth checking), a summary, confirm,
   download `<slug>-brief-final.zip` and send it back.

Anyone can reopen the zip in the same app ("Open a saved brief") to review or change it, including packages made with
app version 1.

## 3. Build the model

1. Unzip the owner's package at the **root of this repository**. It creates `projects/<slug>/` with `brief.json`,
   `BRIEF.md`, `HANDOFF.md`, `PROMPT.md` and `floors/<floor>/` (plan, annotated plan, layout).
2. Commit it: `git add projects/<slug> && git commit -m "Brief: <home name>" && git push`.
3. Open a terminal at the repository root, start your coding agent, and ask it to build the model from
   `projects/<slug>/HANDOFF.md`. The agent reads `AGENTS.md` (pointer files make common agents load it automatically),
   checks the brief, builds `projects/<slug>/build/<Model>.html` (one per floor) and commits it on a branch
   `model/<slug>-v1.0`.
4. Open the model in a browser, review it, and ask for changes in the same session. Merge the branch when you are happy.

`PROMPT.md` is a ready prompt for an AI chat assistant if you give it the package files without this kit.

Tools the agent needs on the machine: Node 18 or later, Python 3.10 or later (`pip install -r requirements.txt`), and
for the browser test `npm install` then `npx playwright install chromium`.

## What is in the repository

| Path | What it is |
|---|---|
| `AGENTS.md` | The full instructions for the coding agent: workflow, guardrails, troubleshooting, examples, done checklist |
| `CLAUDE.md`, `.github/copilot-instructions.md` | One-line pointers so common coding agents load `AGENTS.md` automatically |
| `SKILL.md` | The same workflow as the Cowork skill `apartment-3d-model` (with `assets/`, `references/`, `scripts/`) |
| `intake/` | The owner brief app (`index.html`), its source (`src/`), `build.py`, settings example, Azure headers |
| `docs/` | `publishing.md` (sharing and publishing the app), `api-contract.md` (the future build service) |
| `tools/mock-build-service.js` | A stand-in build service for testing "Send the package" |
| `.github/workflows/publish-intake.yml` | Manual workflow that publishes only the app to GitHub Pages |
| `assets/template.html` | The template model: Bloomfields v2.3i (29 Dec 2026), about 2.5 MB, works offline. It opens on the home screen (room sheets, scenes, security, doors and windows that open with a click, a close-up view and settings for every device) and keeps the design tools, the UPS load table and the Sun, wind & temperature panel |
| `assets/bloomfields-layout.json` | The template's layout tables, the worked example |
| `references/` | How the model is built, every layout table, the brief format, the questionnaire, build and test notes, house rules |
| `scripts/` | `brief_check.py`, `layout_io.js`, `check_gaps.py`, `syntax_check.py`, `render_test.js`, `shots-example.json` |
| `projects/bloomfields/` | Worked example: a version 2 brief with the layout read from the plan, and the real layout sheet |

## Updating the kit

Ask the agent to "update the kit" and say what should change. It works on a `kit/<topic>` branch, changes the template
only through a patch script, refreshes `assets/bloomfields-layout.json`, keeps `AGENTS.md`, `SKILL.md` and the
references in step, adds a changelog line below and tags the merge (`kit-v2.1`, ...). The app's questions live in
`intake/src/steps.js` and `intake/src/data.js`; rebuild it with `python3 intake/build.py`. To update the Cowork skill
afterwards, copy `SKILL.md`, `assets/`, `references/` and `scripts/` into `Documents/Cowork/skills/apartment-3d-model`.
Outside GitHub, the current zip keeps the name `3D-Model-Kit.zip` and the previous one is kept as
`3D-Model-Kit_<YYYY-MM-DD>.zip`, named with the date it was created. The finished Bloomfields model is also shared on its own,
beside the zip, as `3D-Model-Kit-Bloomfields-3D-Model.html` (the same file as `projects/bloomfields/build/` holds).

## Changelog

- **kit-v2.19 (29 Dec 2026)**: template Bloomfields model v2.3i. Model v2.3i (29 Dec 2026): the distribution board is now 48 modules in 4 rows, so the dedicated circuits P17 to P21 have their own ways behind a third RCD with 5 spares; the oven breaker P5 is C32 and its 32 A double-pole isolator has a fixed place on the upstand just south of the hob. Kit v2.18 kept as `3D-Model-Kit_2026-12-29_2.zip`.
- **kit-v2.18 (29 Dec 2026)**: template Bloomfields model v2.3h. Model v2.3h (29 Dec 2026): new kitchen with a 90 cm gas hob over a 90 cm built-in oven, no oven tower and no pantry (continuous counter and wall units), microwave in an open oak box; garden glass from floor to ceiling; both girls' glass panels slide; no shared switch ports (home control screen on port 23, mini PC on SFP 25); the model opens in its photoreal look (soft sun shadows and depth in the corners). Kit v2.17 kept as `3D-Model-Kit_2026-12-29.zip`.
- **kit-v2.17 (29 Dec 2026)**: template Bloomfields model v2.3f. Model v2.3a to v2.3f (28 Dec 2026): reception AC is a wall split unit over the entry mirror and the kitchen AC box is gone, so the kitchen units run to the 2.70 m ceiling; the slatted entry partition is 30% of its length; the family shower has a wall-hung seat under the rain head, a linear drain across under it, a lit 12 V niche raised to 1.40-1.70 m and a hand shower below it; 2 kW electric wall heaters in the family bathroom and en-suite; no master drop wall; the girls' wardrobes are 0.85 m with mirror doors and their AC is centred on the door; the six chosen Hikvision 6 MP cameras with their real view angles and a DS-7616NXI-K2 recorder with a 6 TB disk in the rack; the ceiling shadow-gap LED shows lit with a soft wall wash and a floor shadow gap with no light runs at the foot of every wall in every room. Kit v2.16 kept as `3D-Model-Kit_2026-12-27.zip`.
- **kit-v2.16 (27 Dec 2026)**: template Bloomfields model v2.2z. v2.2y adds a Photo view: a level camera at eye level (1.45 m) with real lenses (16 to 35 mm full-frame), ready photo spots in each room, Day or Evening light, a Depth option and Take photo for a sharp 3:2 picture; the entry mirror now draws in every browser. v2.2z makes the home screen's status chips fit narrow screens: they keep the icon and number, then the date line makes way, then they take a row of their own. Kit v2.15 kept as `3D-Model-Kit_2026-12-24.zip`.
- **kit-v2.15 (24 Dec 2026)**: template Bloomfields model v2.2x. Model v2.2x: new ceiling lighting plan (no chandeliers, side and bedside pendants, wall sconces, an LED gap key in most rooms), plain relay switches in the WC and bathrooms, a pantry corner and black-steel appliances in the kitchen, two water heaters, four indoor cameras and a home control screen, sensors kept only as a plan for portable ones, openable wardrobes and joinery, and many socket moves. Kit v2.14 kept as `3D-Model-Kit_2026-12-20_2.zip`.
- **kit-v2.15 (20 Dec 2026)**: template Bloomfields model v2.0m. Model v2.0m: the tiled cistern box behind the family bathroom WC is now 1.00 m wide (was 1.18 m and ran on to the vanity), starting beside the shower glass; the WC has not moved. Kit v2.14 kept as `3D-Model-Kit_2026-12-20.zip`.
- **kit-v2.14 (20 Dec 2026)**: template Bloomfields model v2.0l. Model v2.0l: the kitchen deep freezer now has its own dedicated circuit, P19 · Deep freezer (a new way, like the water heater circuits P17 and P18); the fridge keeps P4 · Fridge on its own, so one trip never switches off both. Kit v2.13 kept as `3D-Model-Kit_2026-12-19.zip`.
- **kit-v2.13 (19 Dec 2026)**: template Bloomfields model v2.0k. v2.0k: a deep freezer in the kitchen: a 60 cm built-under freezer under the east worktop next to the oven tower, a 0.47 m corner cupboard beside it with the freezer's appliance socket (circuit P4, now Fridge and freezer), and a Deep freezer device on the home screen with its own settings Kit v2.12 kept as `3D-Model-Kit_2026-12-18_4.zip`.
- **kit-v2.12 (18 Dec 2026)**: template Bloomfields model v2.0j. Model v2.0j folds Khaled's review of the 12 electrical suggestions into the plan: USB bedside and counter sockets, Away closes the garden shutters, a dressing socket, two water heater points, two outdoor wall sockets (new point type ow); the rest dropped and SUG left empty. Kit v2.11 kept as `3D-Model-Kit_2026-12-18_3.zip`.
- **kit-v2.11 (18 Dec 2026)**: template Bloomfields model v2.0i. Model v2.0i adds the sockets Khaled chose: a second double socket at the master vanity, TV console and desk; an appliance socket (new point type as) for the refrigerator, oven, microwave, water dispenser, dishwasher and washing machine; a socket beside the guest WC mirror and one in the lobby in front of the guest WC door. Kit v2.10 kept as `3D-Model-Kit_2026-12-18_2.zip`.
- **kit-v2.10 (18 Dec 2026)**: template Bloomfields model v2.0h. The Walls & openings layer shows the garden as an empty space (no furniture, paving or plants) and hides it while the Garden layer is on; the ceiling shadow gap runs round every room, the kitchen, bathrooms and garden walls included, and along the faces of the kitchen box, curtain pocket, drop walls and joinery bulkheads. Kit v2.9 kept as `3D-Model-Kit_2026-12-18.zip`.
- **kit-v2.9 (18 Dec 2026)**: template Bloomfields model v2.0g. The home screen's side menu is tidier: the whole-home menu has tabs (Home, Rooms, Doors and Design) so each is short, the arrow at the top right of the menu hides it and a Menu tab on the right edge brings it back (the old edge arrow did not react to clicks). The screen starts in the night look with the dark menu; the sun and moon button still switches night, automatic and day. Kit v2.8 kept as `3D-Model-Kit_2026-12-17.zip`.
- **kit-v2.8 (17 Dec 2026)**: template Bloomfields model v2.0f. Switches moved inside the rooms they serve: the guest WC keypad (with a splash-proof double socket under it), the kitchen keypad left of the opening and the family bathroom keypad on the lock side of the door; the girls' shutter button beside the garden glass; the office garden door starts closed. Kit v2.7 kept as `3D-Model-Kit_2026-12-16_3.zip`.
- **kit-v2.7 (16 Dec 2026)**: template Bloomfields model v2.0e. A separate Electrical plan view: every switch, keypad, shutter button, socket, dedicated point, data outlet, AC isolator and detector on a drawing of the home or one room, with heights and circuits, filters, a CSV export and printing, plus suggested additions and changes to accept or skip (the SUG list, rewritten per flat). Kit v2.6 kept as `3D-Model-Kit_2026-12-16_2.zip`.
- **kit-v2.6 (16 Dec 2026)**: template Bloomfields model v2.0d. No change to the model: the files now carry clear names. The kit is 3D-Model-Kit.zip, the skill copy 3D-Model-Kit-SKILL.md, the dated skill zips 3D-Model-Kit-Skill_<date>.zip, and the finished model is also shared on its own as 3D-Model-Kit-Bloomfields-3D-Model.html; Home Assistant files start with Home-Assistant. Kit v2.5 kept as `3D-Model-Kit_2026-12-16.zip`.
- **kit-v2.5 (16 Dec 2026)**: template Bloomfields model v2.0d. Menus open and close on the home screen: a click on a section title in the side menu hides or shows it (remembered by title), the side menu folds to an edge tab on a computer and comes back when a room or device is picked, and the 3D tools and the scenes bar fold to one button each (kept in the browser; window.__hxFold for tests). Kit v2.4 kept as `3D-Model-Kit_2026-12-15.zip`.
- **kit-v2.4 (15 Dec 2026)**: template Bloomfields model v2.0c: the en-suite re-planned (corner cupboard facing the
  WC, WC clear of the door with a 1.00 m tiled box and the flush plate at 1.00 m, shower on the vanity wall with lit
  niches, a wall-hung tiled seat and a linear drain, a switch and socket beside the door and the mirror, a 0.45 m
  window); the reception AC feeds only the salon grille; the simulation starts with nobody moving and movement clears
  by itself. The finished Bloomfields model is now in the kit: `projects/bloomfields/build/Bloomfields-3D-Model-v2.0.html`.
  Kit v2.3 kept as `3D-Model-Kit_2026-12-14_2.zip`.
- **kit-v2.3 (14 Dec 2026)**: template Bloomfields model v2.0a: it opens on the home screen (the Home Assistant
  style panel over the 3D model) with room sheets, scenes, security, doors, windows and shutters that open with a
  click, and a close-up view with live state and settings for every device; for a new apartment the home screen makes
  its own settings from the layout tables. New `DEVICES` layout table, so `layout_io.js` reads 27 tables; the
  Bloomfields layout sheets follow the model (garden lights in three areas, more switches, the 3.00 m living glass, two
  garden corner cameras). Kit v2.2 kept as `3D-Model-Kit_2026-12-14.zip`.
- **kit-v2.2 (14 Dec 2026)**: no roller shutters on the Bloomfields kitchen, guest WC, family bathroom and en-suite
  windows, as in the Bloomfields model v2.0: the template skips a window marked `shutter: false` (no shutter, box,
  guides or switch), and the layout sheets, the brief (Roller shutter: None in those four rooms) and the references
  say so. Kit v2.1 kept as `3D-Model-Kit_2026-12-12.zip`.
- **kit-v2.1 (12 Dec 2026)**: template Bloomfields v1.8l with the UPS load table for the rack (devices, PoE budget,
  load, runtime, battery options, CSV) and the Sun, wind & temperature panel (true-north compass, sun path, real sun
  and shadows, wind by month, monthly temperatures, AC sizing per room); a site, sun and UPS step in `AGENTS.md` and
  `SKILL.md`, with questions, brief mapping, test hooks, troubleshooting and checks for both; a version history and
  dated copies of earlier versions.
- **kit-v2.0 (11 Dec 2026)**: owner brief app v2.0: floors, a page per room with options for its type (39 room
  types), garden, pool, terraces and parking, much wider options everywhere (door viewer, sensors, smart home with
  internet or local control, curtain motors, robot vacuum, satellite, TVs, printers, EV, solar, appliances), the
  layout read from the plan image with an editor (walls, doors, windows, room areas, split, merge, scale line,
  undo), clear "required" and "worth checking" markers with explanations, brief format 2 with `layout.json` per
  floor and `PROMPT.md`, publisher settings and an optional build service; brief checker for both formats; publishing
  guide, service contract and mock service; Bloomfields example in format 2.
- **kit-v1.0 (11 Dec 2026)**: Bloomfields model v1.8j as the template; owner brief app v1.0 (12 steps, plan upload with
  scale line and room pins, defaults listed as assumptions, review, zip package with the agent prompt); brief checker;
  portable render test; offline check; Bloomfields worked example.
