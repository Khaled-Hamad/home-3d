# The owner brief (`brief.json`, format `apartment-brief/2`)

`intake/index.html` (the owner brief app) writes one package per home. Unzipped at the repository root it gives:

```
projects/<slug>/
  brief.json                         the answers, read by the build (this file describes it)
  BRIEF.md                           the same answers for people
  HANDOFF.md                         the build request for the coding agent
  PROMPT.md                          a ready prompt for any AI chat assistant given the same files
  floors/<floor>/plan/               the plan files of that floor, as attached
  floors/<floor>/plan-annotated.png  the plan with the layout, room names, doors, windows and scale line drawn on it
  floors/<floor>/layout.json         the layout read from the plan and corrected by the owner (see below)
  rooms/<room>/                      optional photos for one room
  inspiration/                       optional photos the owner likes
```

Run `python3 scripts/brief_check.py projects/<slug>` first: it lists blockers (stop and ask) and checks (state them
as assumptions). Packages made with app version 1 (`apartment-brief/1`) are described at the end.

## Top level

| Key | Meaning |
|---|---|
| `schema` | `apartment-brief/2` |
| `status` | `final` when the owner confirmed the answers, otherwise `draft` |
| `createdAt`, `updatedAt`, `finalizedAt` | ISO times (UTC) |
| `project` | `name`, `slug` (folder name), `fileName` (model file), `type` and `typeLabel` (apartment, duplex, triplex, penthouse, gardenapt, studio, serviced, villa, twin, town, chalet, farm, office, clinic, other), `location`, `country`, `owner`, `architect`, `areaM2`, `plotM2` (houses), `stage`, `goals[]`, `budget`, `moveIn`, `floors` (count), `modelPerFloor` (`each` or `stack`), `language` (`en`, `ar`, `both`) |
| `outdoor` | `spaces[]` (garden, front, back, courtyard, pool, roof, terrace, balcony, garage, carport, driveway, bbq, play, annex) and their `labels` |
| `floors[]` | see below |
| `rooms[]` | see below |
| `answers` | every whole-home answer, grouped by the first part of its key: `project`, `house`, `outdoor`, `garden`, `pool`, `terrace`, `parking`, `bbq`, `play`, `annex`, `out`, `heights`, `doors`, `windows`, `stairs`, `lift`, `plan`, `look`, `light`, `ac`, `vent`, `air`, `heat`, `water`, `electrical`, `backup`, `ev`, `power`, `gas`, `laundry`, `network`, `tv`, `audio`, `devices`, `smart`, `cameras`, `alarm`, `safety`, `perimeter`, `eee`, `delivery`. A free-text "other" answer is stored next to its question as `<key>Other` |
| `questions[]` | the same answers as a flat list: `{key, step, group, question, value, answer, source}`; `source` is `answered` (the owner chose it), `default` (an accepted default) or `blank` |
| `assumptions[]` | readable list of the whole-home defaults the owner kept |
| `roomAssumptions[]` | `{room, defaults}`: how many room answers are kept defaults |
| `openPoints[]` | `{level: missing or check, page, text}` left open in the app |
| `inspiration[]` | `{name, path, type, size}` |
| `appState` | the app's own copy of the answers, used only to reopen the package in the app: ignore it |

## `floors[]`

| Key | Meaning |
|---|---|
| `id`, `slug`, `name`, `kind`, `kindLabel`, `order` | `kind`: main (the whole apartment), basement, lower, ground, mezz, first, second, third, fourth, upper, roof, annex, other |
| `ceilingM`, `notes` | ceiling height of this floor, notes |
| `plan.files[]`, `plan.primary` | plan files (`{name, path, type, size}`), and the one the layout was read from |
| `plan.scale` | `{file, p1: [x, y], p2: [x, y], lengthM, pxPerM}`: a line the owner drew on the plan image and its real length, or `null` |
| `plan.estimatedPxPerM` | when there is no scale line: pixels per metre estimated from the wall thickness (check it) |
| `plan.knownDimension`, `plan.north`, `plan.northDeg` | a length the owner knows; north `up`, `right`, `down`, `left`, `angle` (see `northDeg`, clockwise from up) or `unknown` |
| `plan.annotated` | path of `plan-annotated.png` |
| `layout` | `{file, sizeM: [w, d], scale, walls, doors, windows, roomAreas}`, or `null` when no layout was read |
| `rooms[]` | ids of the rooms on this floor |

## `rooms[]`

| Key | Use it for |
|---|---|
| `id`, `slug` | `slug` is the `ROOMS[].id` to use in the model (unique, URL-safe) |
| `name`, `type`, `typeLabel` | `ROOMS[].name` and every item's room name; the type decides the furniture set (39 types, e.g. entry, lobby, reception, living, majlis, dining, kitchen, pantry, laundry, master, bedroom, kids, nursery, guest, maid, office, library, studio, dressing, bath, ensuite, wc, spa, corridor, stairs, lift, storage, technical, garage, gym, cinema, games, prayer, balcony, terrace, roof, garden, pool, other) |
| `floorId`, `floor` | the floor it is on |
| `lightingUse`, `moods[]` | `ROOM_USE[id][0]` (welcome, living, dining, kitchen, bath, passage, work, study, sleep, dressing, service, fitness, cinema, prayer, garden) and the moods picked, each `{id, name, light}` with its colour temperature and level |
| `onPlan` | `{area, areaM2, dims}`: the room's area number in `layout.json`, or `null` |
| `options[]` | every question on the room page: `{key, group, question, value, answer, source}`, e.g. `bed.size`, `wardrobe`, `k.layout`, `k.dish`, `b.shower`, `tv`, `ac`, `fan` (exhaust fan), `curtains`, `curtainMotor`, `sensors`, `camera`, `floor` (finish), `must`, `notes` |
| `photos[]` | paths of the room's photos |

Floor finishes (`floor`): `porcelain` is the template's default floor (no FLOORS row); `herring`, `porcelainMatt` and
`bathTile` exist in the template; map any other key (marble, planks, micro, carpet, deck, grass ...) to the nearest
material you can build and state it as an assumption.

## `floors/<floor>/layout.json` (format `apartment-layout/1`)

| Key | Meaning |
|---|---|
| `plan`, `readAt`, `editedByOwner` | the plan image it was read from, when, and whether the owner corrected it |
| `metres.units`, `metres.axes` | metres; x east, z south, origin at the outer north-west corner (rotated when north is not up) |
| `metres.scale` | `{pxPerM, source}`: from the owner's scale line, or estimated from the wall thickness |
| `metres.sizeM` | overall width and depth of the walls |
| `metres.rooms[]` | `{area, roomId, name, type, areaM2, rect, parts[], lab}` per room area |
| `metres.openings[]` | `{n, kind, rect, run, widthM, outside, room}`; kinds: door, slide, double, garage, window, full (floor-to-ceiling glass), opening (no door) |
| `metres.tables` | `WALLS`, `WINDOWS`, `DOORS`, `ROOMS`, `FLOORS`, `CEILINGS` in the template's format (`references/layout-tables.md`). Walls are cut at every opening. Windows: `type` `slide` for floor-to-ceiling glass, `high` otherwise, with `sill` 0.9 m (1.6 m in wet rooms) and `kind`; doors have `leaf: null` (set the hinge side and swing) and `kind` |
| `pixels` | the same layout in plan-image pixels: `image` size, `walls`, `openings`, `areas` |

The tables are a strong starting point, not the truth: check them against `plan-annotated.png` and the plan, and
round to what the plan's dimensions say. When there is no `metres` (no scale), scale the `pixels` yourself.

## Site, climate and UPS (inputs for the sun panel and the UPS table)

| Model setting | From the brief | How |
|---|---|---|
| `SITE.lat`, `SITE.lon`, `SITE.src` | `project.location`, `project.country` | find the compound or street on a map and use its centre with `src: "compound"`; ask Khaled for the home's pin (then `src: "pin"`) |
| `SITE.face0` | `floors[].plan.north` and `plan.northDeg`, and the plan side the main glass is on | the top of the plan faces `(360 - northDeg) % 360` (north `up` 0, `right` 270, `down` 180, `left` 90); main glass on plan side N, E, S or W faces that + 0, 90, 180 or 270. North `unknown`: keep the placeholder and say so |
| `C.glass` | `answers.windows.glass` | `single`, `double` and `lowe` map directly; map any other glass to the nearest of the three and state it |
| `C.shade` | `answers.windows.curtains`, `answers.windows.shutters`, each room's `curtains` | curtains → `curtain`; shutters → `half`; nothing → `none` |
| `WINDOWS[].shutter` | each room's `shutter` (Roller shutter) | `none` → `shutter: false` on that room's windows and no shutter switch in `SWITCHES`; `global`, `motorised` or `manual` → leave it out (skill 2.2) |
| `ZONES` | `answers.ac.type`, `answers.ac.rooms`, each room's `ac` option | one zone per split unit or ducted zone |
| UPS `ROWS`, `UPS_W` | `answers.backup.type` (`rackUps`, `lightsUps`, `inverter` ...), and the rack, Wi-Fi, camera and intercom answers | `rackUps` is the template's rack UPS; other choices need their own rows and rating |
| `SITE.floors0` | not in the brief | ask; default 3 |

## Version 1 packages (`apartment-brief/1`)

One floor only: `plan` (files, `scale`, `knownDimension`, `north`) at the top level, `rooms[]` with `pin {file, x, y,
xM, yM}` (a point the owner clicked inside the room, in plan-image pixels) instead of areas, and the answers grouped
under `answers` with the older keys. Files live in `plan/` and `inspiration/`. `brief_check.py` reads both versions;
the app opens both and saves them as version 2.
