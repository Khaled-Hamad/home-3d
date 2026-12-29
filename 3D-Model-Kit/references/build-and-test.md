# Building a new apartment and checking it

## Step by step
1. Copy `assets/template.html` and `assets/bloomfields-layout.json` into a working folder.
2. Read the plan. Write the new `layout.json` from scratch with the same keys (start with WALLS, WINDOWS, DOORS,
   FLOORS, CEILINGS, ROOMS; then lights, EP, network, smart tables). Measure from the plan's dimension strings; for a
   vector PDF, read the line coordinates (pdftotext/pdfplumber) rather than guessing from pixels.
3. `python3 scripts/check_gaps.py layout.json` until it says every floor area belongs to exactly one room.
4. `node scripts/layout_io.js apply template.html layout.json new.html`.
5. Rewrite the apartment-specific code (see `architecture.md` → "Apartment-specific code outside the tables"),
   working from a Python patch script that does exact text replacements and asserts each one matched exactly once
   (`rep(old, new, count)`, `rep_between(start, end, new)`). Keep each room's items in one block so they are easy to
   replace. Re-run the script from the template every time; never hand-edit the 2 MB file.
   - Remove Bloomfields rooms that do not exist; add items for each new room with the builder library.
   - Move the board (`DBX`, `DBZ`, `carveRecesses`), the rack (`RK.ox`, `RK.oz`, tower item, `RACKP`), the pocket
     door `PK` (or delete it), the lobby storage `LST`, the washer closet, kitchen runs.
   - Make `ROOM_USE`, every `GLOBAL_MOODS` map, `LROOM`, `COMP_ROOM`, `EP_ROOM` match the new room ids.
   - Update the title, lead text, About text, notes panel and Help bullets.
   - Set the climate block and the UPS rows (`architecture.md` → "Sun, wind & temperature" and "UPS load table").
   - Add a `DEVICES` row for each TV, monitor, AC indoor unit and built-in appliance (click box and face,
     `layout-tables.md`); the lock and the peephole camera come with the front door.
   - Home screen: it makes its own settings from the tables (`architecture.md` → "Home screen"); rewrite the
     Bloomfields-only parts listed there.
6. `python3 scripts/syntax_check.py new.html`, then the html skill validator if available.
7. Browser test (background run, 5-8 minutes per launch): `node scripts/render_test.js new.html shots.json outdir`
   with `scripts/shots-example.json` as a start. Check: no page errors; every room clickable with a sensible
   Components list (`__bf.comps(id)`); `__bf.roomAt(x,z)` returns the right room at sample points; plan view, two or
   three room views, evening view, Wi-Fi layer, Rack 3D, and the sun panel with real sun on (`__bf.clim(true)`, then
   `__bf.climSet({ m: 6, d: 21, min: 600, real: true })`). Check `__bf.climLoads()` (one AC card per zone with a
   sensible size) and `__bf.upsTotals()` (the new rack's load and runtime). On the home screen (shots with `"page": true`):
   `__hxApi.isAutoConfig()` is true, each room's sheet opens (`document.getElementById('hx-panel')._select(id)` in a
   shot's `js`), `__hxApi.openings()` and `__hxApi.devices()` list the new doors and devices in the right rooms, and
   `__hxApi.deviceView(id)` frames them. Look at every image before delivering.
8. Deliver the file and list every assumption.

## Test hooks (`window.__bf`)
`pause()`, `step(n)`, `snap()` (PNG data URL of the 3D view), `ui(show)`, `cam([x,y,z],[tx,ty,tz])`, `roomCam(id)`,
`setView("orbit"|"plan"|"walk")`, `planExact(x,z,zoom)`, `walkAt(...)`, `highlight(id)`, `roomAt(x,z)`, `comps(id)`,
`openComp(id)`, `layerOnly(id)`, `setLayer(id,on)`, `setWalls("full"|"cut")`, `doors(state)`, `windows(state)`,
`shutters(state)`, `movers()`, `stats()`. Wi-Fi: `window.__bfWifiCtl` (`on[]`, `paint()`); coverage % in `window.__bfWifi.wificov`.
Rack viewer: `__bf.rack(true)`, `rackView(name)`, `rackDoorSnap()`.
Sun, wind & temperature: `clim(on)` opens the panel; `climSet({face, m, d, min, glass, shade, ti, floors, real, warrow, tab})`
returns the settings and `pn` (the true bearing of the plan top); `climSun(y, m, d, min)` (sun height and bearing,
sunrise, sunset); `climLoads()` (per AC zone: peak month and hour, BTU/h, suggested size); `climOpenings()`,
`climWind()`, `climSunLight()`, `climArrow()`.
UPS: `ups(set)` opens the table (optional preset `planned`, `garden` or `all`), `upsTotals()`, `upsCSV()`, `upsToggle(id, on)`.

## Home screen hooks (`window.__hxApi`)
`isAutoConfig()`, `configFits(cfg)`, `autoConfig(base)` (the settings it would make), `roomInfo(id)`, `openings(room)`,
`openingSet(key, open)`, `openingsAll(group, state)`, `openingAt(x, y)`, `project(x, y, z)` (a 3D point on the screen),
`settle()` (every door at its target), `devices(room)`, `device(id)`, `deviceView(id, mode, part)` (mode `close`, `room`
or `pov`), `deviceNow()` (with `pick`: the chosen angle and how much of the device shows), `deviceEnd(back)`,
`deviceAt(x, y)`, `hitsAt(x, y)`, `classic(on)` (the classic design screen), `rack`. The panel is the element
`#hx-panel` (`_select(id)`, `_hxOpenDevice(id, {mode})`, `_hxCloseDevice(back)`); the simulation is
`window.__bfHome.sim` (`states`, `set(entity, state)`; a motion, presence or person state set on clears itself after
`window.__hxHold(entity, kind)` seconds). Page options: `?day=1` or `?day=0` fixes the look (otherwise
it follows the real sun at `SITE`), `?dark=1`, `?walls=cut`, `?autocfg=1` or `?autocfg=0`.

## Known quirks
- `step(n)` runs frames back to back, so animations barely move in tests; set states with `doors("open")` and step 4-6 times.
- Long renders can end the tool session: always run them in the background and poll.
- `faceQuad` must stay at the outer scope (several modules use it). `bakeGroup` merges meshes per material; give a part
  its own material if it must be shown or hidden separately.
- Box UVs are in metres, so tiled textures need `repeat`.
- With real sun on, software rendering compiles the shadow shaders on the first frame (about 50 s), then takes about
  20 s a frame: give the first screenshot 180–240 s and run long tests in the background with a progress log.
- `ui(false)` breaks the plan-view camera fit: leave the interface on for plan renders.
- The template's smart-layer tables are named `SWITCHES` and `SENSORS` (`PL` and `S` in the Bloomfields file itself).
  When the template is refreshed from a newer Bloomfields model, rename both tables and their two loops, then check
  that `layout_io.js extract` finds all 27 tables and matches `assets/bloomfields-layout.json`.
- The window title names the home and the version; the home screen shows the part before " · " as its title.
