# Questions for a new apartment

When the owner can answer themselves, give them the owner brief app (`intake/index.html`) instead; it asks
all of this and much more, reads the layout from the plan, and returns a package (`references/brief-format.md`).

Ask in ONE round with the question tool where choices exist; take everything else from the plan. Never block on a
missing answer: use the default in brackets and list the assumption in the reply and in the model's notes panel.

## 1. The plan (required, the only blocker)
- The dimensioned plan: PDF, DWG/DXF export, image or a sketch with measurements. If it is only an image, ask for one
  known length (a wall or a door) to set the scale.
- Apartment / project name and the developer or architect (for the title and the About text).
- Which way is north on the plan [up], and which way the main glass or garden faces [read from the north arrow]. If the
  plan has no north arrow: a phone-compass reading taken facing out through that glass.
- Where the home is: a map pin, or the compound or street and city [the compound's centre, stated as a placeholder]. It
  sets the sun, wind and temperatures; keep the exact pin private.
- Floors above the home [3], for the building's shadow.
- Floor level and outdoor space: garden, terrace, balcony, none.

## 2. Heights and openings
- Finished ceiling height [2.70 m], lowered areas or bulkheads (kitchen, AC ducts) [kitchen 2.40 m].
- Door head [2.20 m] and glass head [2.40 m]; door widths if not readable [0.80 m rooms, 0.70 m WC, 1.00 m front door].
- Which doors are sliding, pocket, double or glazed; which windows are floor glass or high windows; roller shutters [on
  all floor glass, motorised, shown ¼ closed].
- Glass [single clear; or double, double low-E] and what usually shades it in summer [curtains; or shutters, nothing],
  for the AC sizing.

## 3. Rooms and their use
- Name of every room and who uses it (master bedroom, kids' room with how many children, office, guest room...).
- Room use decides the lighting moods: welcome, living, dining, kitchen, bath, passage, work, study, sleep, dressing, garden.
- Areas that must be merged (open passages belong to the room on the door side; small lobbies belong to the room they open into).

## 4. Furniture and joinery, per room
- Starting style [Warm modern (light oak): light rift-cut oak, handle-less fronts, fine fluting, warm white walls, cream
  porcelain, oak herringbone in bedrooms], or another of the app's styles: Scandinavian, Japandi, Minimalist, Modern
  classic, Neoclassic, Contemporary luxe, Industrial, Mid-century modern, Mediterranean, Arabic contemporary, Coastal,
  Boho, Modern farmhouse, Hotel style, Art Deco.
- Bed sizes, wardrobe walls, desk(s), TV walls and sizes, sofa size, dining seats, kitchen layout (L, U, galley, island),
  appliances (oven tower, fridge type, dishwasher, washing machine location), storage wishes.

## 5. Services
- Electrical board location and size [36 modules], a separate low-voltage / internet box [yes].
- AC: split units per room, ducted, or VRF; where the outdoor units go; the indoor temperature to size for [24 °C].
- Exhaust fans in kitchen and wet rooms [yes, above the window].
- Future EV charger provision [conduit only].

## 6. Network, smart home and security
- Rack: where (tower in the office, a cupboard, none), size [9U wall cabinet, 600 × 450 mm, glass door] and devices
  [fibre modem (ONT), router, Wi-Fi controller, 24-port Cat6 patch panel, 24-port PoE+ switch, brush panel, 8-channel
  camera recorder (NVR), Home Assistant mini PC, Zigbee coordinator, 8-socket power strip (PDU), UPS in the tower base].
- UPS: what runs on it [the rack, and the Wi-Fi points, cameras and intercom powered from its switch], its size [1200 VA /
  650 W line-interactive] and how long it must last [about 5 minutes; or 30 min, 1 h, 2 h or 3 h with a bigger battery].
- Wi-Fi access points: how many and where [one per ~60 m² on the ceiling, plus optional outdoor ones].
- Cameras: outdoor and indoor, recorder [Hikvision NVR on the switch].
- Smart home: smart switches and keypads, sensors, smart lock brand [Zigbee + Home Assistant, EZVIZ lock].

## 7. Output
- Language of labels [English], units [metres], file name [<Project>-3D-Model-v1.0.html], where to save it.
