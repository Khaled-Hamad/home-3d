# The layout sheet (every table `layout_io.js` reads and writes)

`node scripts/layout_io.js extract <model.html> layout.json` gives one JSON object with these keys; edit it and
`node scripts/layout_io.js apply <template.html> layout.json <new.html>` writes it back. `assets/bloomfields-layout.json`
is the full worked example. Rectangles are `[x0, z0, x1, z1]` in metres (x east, z south, origin = outer north-west corner).

| Key | Shape | Fields and codes |
|---|---|---|
| `_constants` | object | `CEIL` ceiling height, `DOOR_H` door head, `GLASS_H` glass head, `KCEIL` lowered kitchen ceiling |
| `WALLS` | `[[x0,z0,x1,z1], ...]` | every wall and column as a full-height block; openings are cut by WINDOWS and DOORS. Outer walls included |
| `WINDOWS` | objects | `id`, `run` "x" (wall runs east-west) or "z", `x0,x1,z0,z1` (the opening through the wall), `sill`, `head`, `type` "slide" (floor glass with roller shutter) or "high" (high window, frosted in wet rooms), optional `open` true, optional `shutter` false (skill 2.2: that window gets no roller shutter, box, guides or shutter switch; Bloomfields marks its kitchen and three bathroom windows so) |
| `DOORS` | objects | `id`, `name`, `gap` (opening through the wall), `leaf` (the leaf rectangle drawn OPEN: its long side shows the swing; drawn along the gap = shown closed), optional `mat` "oakDark", `note`. Hinge side is taken from which end of the gap the leaf touches |
| `FLOORS` | `[x0,z0,x1,z1,mat]` | `mat`: "herring" (light oak herringbone), "porcelainMatt", "bathTile"; anything not listed gets the default warm porcelain |
| `CEILINGS` | `[x0,z0,x1,z1,height]` | one per finished ceiling; their union is also "the floor" for the area check |
| `KBOX`, `BULKHEADS` | rect / objects | lowered boxes: `r` rect, `y` underside height (default 2.50), `note` |
| `ROOMS` | objects | `id` (short, unique), `name`, `dims` label text, `area` group ("Reception", "Service", "Private", "Outside"), `rect` (bounding box), optional `parts` (list of rects for L-shaped areas), `lab` [x,z] label position, `walk` [x,z, lookX,lookZ] start in Walk view. **Every bit of floor must belong to exactly one room** (`check_gaps.py`) |
| `ZONE_LABELS` | `[text,x,z]` | extra labels (garden zones) |
| `HOME` | `{pos,tgt}` | start camera (`{"__v3":[x,y,z]}`) |
| `LIGHT_TRACKS` | objects | `room`, `a`,`b` ends [x,z], `mods` [[position along the track, "L" linear or "S" spot]] |
| `LIGHT_SPOTS` | `[room,x,z]` | recessed downlights |
| `EP` | `[system,type,roomId,x,z,height,face,name,circuit]` | system/type: `power so` double socket, `power dp` dedicated point, `power sh` shaver/shutter, `power out` outdoor, `light sw` switch, `light kp` keypad, `data tv` TV/data outlet, `data in` intercom, `ac iso` AC isolator, `safety smk` smoke, `safety gas` gas. Circuit text like "P3 · Kitchen worktop sockets" |
| `RUN`, `SPINE` | room → polyline | how circuits leave the board through the ceiling void to each room |
| `RACKP`, `DRUN` | point / room → polyline | rack position and the data runs from it |
| `CAMS` | objects | `name`, `x,y,z`, `wall`/`yaw` (radians), `pitch`, `h`,`v` field of view (degrees), `r` range (m), `port`, `info` |
| `APS` | objects | ceiling Wi-Fi points: `name`, `x`, `z`, `room`, `port`, `covers` |
| `APS_OUT` | objects | optional outdoor points: `name`, `x`, `z`, `y`, `side`, `next`, `key`, `port`, `covers`. The Wi-Fi tick boxes follow APS then APS_OUT (update the 4 labels in the `ap-tog` HTML and `AP_LABEL` if the count changes) |
| `FANS` | `[room,label,ix,iz,faceIn,ox,oz,faceOut,size,sizeText,how]` | wall exhaust fans, inside and outside faces |
| `SWITCHES` | `[room,x,z,y,face,kind,buttons,name,info]` | kind `g1`/`g2`/`g3` (1-3 buttons), `kp6` six-key keypad, `sh` shutter switch. The home screen makes one light per key (not All, Fan, Room or a scene key) |
| `SENSORS` | `[room,type,x,y,z,face,where]` | type: door, win, leak, gas, smoke, heat, pir, mmw, th, siren, wvalve, gvalve. A `door` or `win` sensor opens the door gap or window within 0.7 m in the home screen's simulation |
| `DEVICES` | objects | skill 2.3: devices built into joinery or the ceiling that the home screen opens with a click: `id` (unique), `kind` (`tv`, `screen`, `ac`, `fridge`, `oven`, `microwave`, `hob`, `hood`, `lock`, `peephole`), `name`, `room` (a `ROOMS` id), `box` [x0,y0,z0,x1,y1,z1] the click box in metres (y up), `face` the way its front faces (`+x` east, `-x` west, `+z` south, `-z` north, `+y` up, `-y` down), `spec` (the model line shown on hover). The lock and peephole rows have no box: theirs come from the door leaf. Devices that are items of their own (sensors, keypads, cameras, Wi-Fi points, fans, dishwasher, washer) need no row |
| `ROOM_USE` | roomId → `[use, lux, label]` | use = a mood set: welcome, living, dining, kitchen, bath, passage, work, study, sleep, dressing, garden. **Needs one entry per ROOMS id** |
| `GLOBAL_MOODS` | id → `{name, map}` or `{name, all}` | whole-home moods; each `map` needs every room id |
| `STYLES` | `[id,label]` | furniture styles: design, scandi, classic, industrial, japandi, luxe |
