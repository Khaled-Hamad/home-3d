  // ======================================================================================================
  // Reference data: property types, floors, room types and every question with its options
  // ======================================================================================================
  const keyOf = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'x';
  // 'key=Label|Label two|...' -> [[key, label], ...]; a label without a key gets one made from the label
  function O(s) { return s.split('|').map((x) => { const i = x.indexOf('='); return i > 0 ? [x.slice(0, i).trim(), x.slice(i + 1).trim()] : [keyOf(x), x.trim()]; }); }

  const PTYPES = O("apartment=Apartment|duplex=Duplex apartment (two floors)|triplex=Triplex (three floors)|penthouse=Penthouse with a roof terrace|gardenapt=Ground-floor apartment with a garden|studio=Studio|serviced=Serviced or holiday apartment|villa=Standalone villa|twin=Twin house|town=Townhouse|chalet=Chalet or beach house|farm=Farm house|office=Office or workspace|clinic=Clinic or shop|other=Other");
  const HOUSE_TYPES = ['villa', 'twin', 'town', 'chalet', 'farm'];
  const FKINDS = O("main=The whole apartment (one level)|basement=Basement|lower=Lower ground|ground=Ground floor|mezz=Mezzanine|first=First floor|second=Second floor|third=Third floor|fourth=Fourth floor|upper=Upper floor|roof=Roof or roof terrace|annex=Annex or guest house|other=Other");
  const FLOOR_SETS = {
    apartment: [['main', 'Apartment']], gardenapt: [['main', 'Apartment']], studio: [['main', 'Studio']], serviced: [['main', 'Apartment']], office: [['main', 'Office']], clinic: [['main', 'Main floor']], other: [['main', 'Main floor']],
    duplex: [['main', 'Lower floor'], ['upper', 'Upper floor']], triplex: [['main', 'Lower floor'], ['upper', 'Middle floor'], ['upper', 'Upper floor']],
    penthouse: [['main', 'Penthouse'], ['roof', 'Roof terrace']], villa: [['ground', 'Ground floor'], ['first', 'First floor'], ['roof', 'Roof']],
    twin: [['ground', 'Ground floor'], ['first', 'First floor'], ['roof', 'Roof']], town: [['ground', 'Ground floor'], ['first', 'First floor'], ['roof', 'Roof']],
    chalet: [['ground', 'Ground floor'], ['first', 'First floor']], farm: [['ground', 'Ground floor'], ['first', 'First floor']]
  };
  const OUTDOOR = O("garden=Private garden|front=Front yard|back=Backyard|courtyard=Courtyard or patio|pool=Swimming pool|roof=Roof terrace|terrace=Terrace|balcony=Balcony|garage=Garage|carport=Carport or open parking|driveway=Driveway and gate|bbq=Outdoor kitchen or BBQ|play=Children's play area|annex=Annex or guest house");

  const STYLES = [
    ['warm', 'Warm modern (light oak)', 'Light rift-cut oak, handle-less fronts, fine fluting, warm white walls, cream porcelain, oak herringbone in bedrooms'],
    ['scandi', 'Scandinavian', 'Pale wood, white and soft greys, simple shapes, cosy textiles'],
    ['japandi', 'Japandi', 'Ash and oak, low furniture, calm earthy colours, linen and paper lights'],
    ['minimal', 'Minimalist', 'Flat handle-less surfaces, hidden storage, white, stone and glass'],
    ['classic', 'Modern classic', 'Wall panelling, mouldings, brass details, warm neutrals'],
    ['neoclassic', 'Neoclassic', 'Rich mouldings, marble, crystal lighting and symmetry'],
    ['luxe', 'Contemporary luxe', 'Dark wood, marble, brass and velvet'],
    ['industrial', 'Industrial', 'Black metal, smoked oak, concrete and brick tones'],
    ['midcentury', 'Mid-century modern', 'Walnut, tapered legs, mustard and teal accents'],
    ['mediterranean', 'Mediterranean', 'Lime-washed walls, terracotta, arches and rattan'],
    ['arabic', 'Arabic contemporary', 'Mashrabiya screens, arches, brass and rich textiles'],
    ['coastal', 'Coastal', 'White, sand and blue, light woods and linen'],
    ['boho', 'Boho', 'Rattan, plants, layered rugs and warm patterns'],
    ['farmhouse', 'Modern farmhouse', 'Shaker fronts, white oak and black fittings'],
    ['hotel', 'Hotel style', 'Padded headboards, layered lighting, dark wood and stone'],
    ['artdeco', 'Art Deco', 'Curves, fluting, brass, velvet and bold colour']
  ];
  const FLOOR_OPTS = O("porcelain=Warm cream porcelain, large format|porcelainGrey=Grey porcelain|porcelainWhite=White porcelain|marbleLook=Marble-look porcelain|porcelainMatt=Matt anti-slip porcelain|herring=Light oak herringbone|chevron=Oak chevron|planks=Wide oak planks|engineered=Engineered wood|laminate=Laminate|spc=Vinyl or SPC|marble=Marble|galala=Galala marble|travertine=Travertine|granite=Granite|terrazzo=Terrazzo|micro=Microcement|epoxy=Epoxy|rubber=Rubber sports floor|carpet=Wall-to-wall carpet|bathTile=Stone-look bathroom tiles|outdoor=Outdoor tiles|deck=Wooden or composite deck|grass=Grass or artificial grass|other=Other (say in the notes)");
  const CEILINGS = O("flat=Flat, painted|shadow=Flat with a shadow gap|cove=Gypsum ceiling with a cove light|tracks=Gypsum with recessed magnetic tracks|coffered=Coffered|slats=Wood slats|stretch=Stretch ceiling|beams=Exposed beams|concrete=Exposed concrete|double=Double height");
  const ROOM_WALLS = O("paint=Paint, in the home's wall colour|feature=Paint with one feature wall|panels=Wall panelling|wallpaper=Wallpaper|tiles=Tiles to the ceiling|halfTiles=Tiles to door height|stone=Stone or marble cladding|micro=Microcement|wood=Wood cladding|fluted=Fluted panels");
  const SENSORS = O("door=Door contacts|window=Window contacts|glass=Glass-break|vibration=Vibration (windows, safe)|motion=Motion (PIR)|presence=Presence (mmWave, sees people sitting still)|smoke=Smoke alarms|heat=Heat alarm in the kitchen|co=Carbon monoxide (CO)|gas=Gas detector|leak=Water-leak sensors|flood=Flood sensor (basement, pump room)|climate=Temperature and humidity|air=Air quality (CO\u2082, PM2.5)|lux=Light level|siren=Indoor siren|waterValve=Water shut-off valve|gasValve=Gas shut-off valve|mailbox=Mailbox sensor|gate=Gate and garage-door contacts|pool=Pool alarm|soil=Soil moisture|rain=Rain sensor|wind=Wind sensor (awnings)|energy=Energy monitoring|fall=Fall detection|bed=Bed occupancy|fridge=Fridge and freezer temperature");
  const FIXTURES = O("downlights=Recessed downlights|tracks=Magnetic track lights|linear=Linear LED profiles|cove=Cove (indirect) LED|pendant=Pendant|chandelier=Chandelier|wall=Wall lights|reading=Reading lights|floorLamp=Floor lamp|tableLamp=Table lamps|strip=LED strips in furniture|underCab=Under-cupboard lights|mirror=Mirror lights|picture=Picture lights|step=Step or night lights|fanLight=Ceiling fan with a light|outdoorWall=Outdoor wall lights|bollard=Bollards and garden spots");
  const CURTAINS = O("layered=Sheer and blackout|blackout=Blackout only|sheer=Sheer only|roller=Roller blind|blackoutRoller=Blackout roller blind|roman=Roman blind|venetian=Wooden venetian blind|vertical=Vertical blinds|none=None");
  const WET_CURTAINS = O("none=None (frosted or clear glass)|roller=Moisture-proof roller blind|venetian=Aluminium venetian blind|frosted=Frosted film only");
  const TVS = O("none=No TV|32=32-inch|43=43-inch|50=50-inch|55=55-inch|65=65-inch|75=75-inch|77=77-inch OLED|85=85-inch|98=98-inch or larger|projector=Projector and screen");
  const PORTS = O("dataTv=Network point at the TV|dataDesk=Network point at the desk|sat=Satellite point|hdmi=HDMI conduit|usbc=USB-C sockets|floor=Floor box|extra=Extra double sockets|wireless=Wireless charger in furniture|shaver=Shaver socket|outdoor=Waterproof socket");

  // moods: what each kind of room uses, with the light colour and level the model gives it
  const MOODS = {
    welcome: [['welcome', 'Welcome', '3000 K, bright and warm'], ['evening', 'Evening', '2700 K at half'], ['night', 'Night', '2200 K amber at 10%']],
    living: [['guests', 'Guests', '3000 K, all layers on'], ['relax', 'Relax', '2700 K at 40%'], ['movie', 'Movie', '2200 K at 5%, light behind the TV'], ['reading', 'Reading', '3000 K lamps'], ['night', 'Night', 'Amber path light']],
    dining: [['dinner', 'Dinner', '2700 K over the table'], ['bright', 'Bright', '3500 K, all on'], ['relax', 'Relax', '2400 K, candle-like']],
    kitchen: [['cooking', 'Cooking', '4000 K task light, full'], ['breakfast', 'Breakfast', '3500 K'], ['evening', 'Evening', '2700 K under the cupboards'], ['night', 'Night', 'Amber at 5%']],
    bath: [['bright', 'Bright', '4000 K at the mirror'], ['relax', 'Relax', '2700 K spa light'], ['night', 'Night', '2200 K amber at 5%']],
    passage: [['day', 'Day', '3000 K'], ['evening', 'Evening', '2700 K at half'], ['nightPath', 'Night path', '2200 K amber, low']],
    work: [['work', 'Work', '4000\u20135000 K, bright'], ['call', 'Video call', '4000 K light on the face'], ['relax', 'Relax', '2700 K'], ['gaming', 'Gaming or TV', 'Colour accent']],
    study: [['study', 'Study', '4000 K at the desks'], ['play', 'Play', '3500 K, bright'], ['story', 'Bedtime story', '2400 K reading light'], ['sleep', 'Sleep', 'Amber night light']],
    sleep: [['bright', 'Bright', '3000 K'], ['relax', 'Relax', '2700 K at 40%'], ['reading', 'Reading', '3000 K bedside'], ['sleep', 'Sleep', 'Off, amber floor light at 1%'], ['wake', 'Wake-up', 'Sunrise from 2200 K to 4000 K']],
    dressing: [['dressing', 'Dressing', '4000 K, true colours'], ['soft', 'Soft', '2700 K']],
    service: [['work', 'Work', '4000 K'], ['auto', 'Auto', 'On with motion, off when empty']],
    fitness: [['workout', 'Workout', '5000 K, bright'], ['cool', 'Cool-down', '2700 K']],
    cinema: [['movie', 'Movie', '2200 K at 5%'], ['break', 'Intermission', '2700 K at 40%'], ['clean', 'Cleaning', '4000 K, full']],
    prayer: [['prayer', 'Prayer', '2700 K, soft'], ['reading', 'Reading', '3000 K']],
    garden: [['evening', 'Evening', '2700 K'], ['party', 'Party', 'Colour and string lights'], ['security', 'Security', '4000 K, full, on motion']]
  };

  // ---------- room types ----------
  // grp: rail grouping; use: lighting use (moods); floor: default floor; sets: type-specific questions; flags drop common cards
  const RT = {
    entry: { label: 'Entry / foyer', use: 'welcome', area: 'living', sets: ['entry'], desc: 'Where you come in. The model shows shoe and coat storage, a mirror, the door screen and the lock keypad, and the light that greets you.' },
    lobby: { label: 'Lobby / hall', use: 'welcome', area: 'living', sets: ['entry'], desc: 'A small hall between spaces: storage, a long mirror, art and soft light.' },
    reception: { label: 'Reception / salon', use: 'living', area: 'living', sets: ['living'], desc: 'Formal seating for guests. The model places the sofas, tables, the TV or art wall and the lighting layers.' },
    living: { label: 'Living / family room', use: 'living', area: 'living', sets: ['living'], desc: 'Everyday family space: a large sofa, the main TV, storage and relaxed lighting.' },
    majlis: { label: 'Majlis', use: 'living', area: 'living', sets: ['living'], desc: 'Formal Arabic sitting room with seating around the walls, often with its own entrance and WC.' },
    dining: { label: 'Dining', use: 'dining', area: 'living', sets: ['dining'], desc: 'The dining table, sideboard and a pendant light centred over the table.' },
    kitchen: { label: 'Kitchen', use: 'kitchen', area: 'wet', floor: 'porcelainMatt', wet: true, sets: ['kitchen'], desc: 'Cabinets, worktop, sink, hob, oven, fridge and every appliance in its place, with task lighting and an exhaust fan. No curtains.' },
    pantry: { label: 'Pantry', use: 'service', area: 'service', sets: ['storage'], noTv: true, desc: 'Food storage shelves, a second fridge or freezer, and motion lighting.' },
    laundry: { label: 'Laundry / utility', use: 'service', area: 'wet', floor: 'porcelainMatt', wet: true, sets: ['laundry'], noTv: true, desc: 'Washer, dryer, sink, ironing and cleaning storage.' },
    master: { label: 'Master bedroom', use: 'sleep', area: 'bed', sets: ['sleep'], desc: 'The main bedroom: bed, wardrobes, dressing table, TV and calm, warm lighting with a sleep mood.' },
    bedroom: { label: 'Bedroom', use: 'sleep', area: 'bed', sets: ['sleep'], desc: 'A bedroom with bed, wardrobe, desk and warm lighting.' },
    kids: { label: "Children's bedroom", use: 'study', area: 'bed', sets: ['kids', 'sleep'], desc: 'Beds, desks, play and storage for children, with study, play and bedtime moods.' },
    nursery: { label: 'Nursery', use: 'sleep', area: 'bed', sets: ['nursery'], desc: 'Crib, changing table, nursing chair, baby monitor and a soft night light.' },
    guest: { label: 'Guest bedroom', use: 'sleep', area: 'bed', sets: ['sleep'], desc: 'A comfortable guest room with bed, wardrobe and luggage space.' },
    maid: { label: 'Staff room', use: 'sleep', area: 'bed', sets: ['sleep'], desc: 'Room for live-in staff: bed, wardrobe and often its own shower room.' },
    office: { label: 'Office / study', use: 'work', area: 'bed', sets: ['office'], desc: 'Desks, screens, shelves, printer and network equipment, with work and video-call lighting.' },
    library: { label: 'Library / reading room', use: 'work', area: 'bed', sets: ['office'], desc: 'Bookshelves, reading chairs and good reading light.' },
    studio: { label: 'Hobby room / studio', use: 'work', area: 'bed', sets: ['office'], desc: 'Space for a hobby: music, art, sewing or crafts.' },
    dressing: { label: 'Dressing / walk-in closet', use: 'dressing', area: 'bed', sets: ['dressing'], noTv: true, desc: 'Hanging, drawers, shoes and a full-length mirror, with true-colour light.' },
    bath: { label: 'Bathroom', use: 'bath', area: 'wet', floor: 'bathTile', wet: true, sets: ['bath'], noTv: true, desc: 'Shower or bath, WC, vanity and mirror, with an exhaust fan and a night light. No curtains.' },
    ensuite: { label: 'En-suite bathroom', use: 'bath', area: 'wet', floor: 'bathTile', wet: true, sets: ['bath'], noTv: true, desc: 'The bathroom inside a bedroom suite.' },
    wc: { label: 'Guest WC / powder room', use: 'bath', area: 'wet', floor: 'bathTile', wet: true, sets: ['wc'], noTv: true, desc: 'A small WC with basin, mirror and exhaust fan. No curtains.' },
    spa: { label: 'Sauna, steam or spa', use: 'bath', area: 'wet', floor: 'bathTile', wet: true, sets: ['spa'], noTv: true, desc: 'Sauna, steam room, jacuzzi or massage space.' },
    corridor: { label: 'Corridor / hallway', use: 'passage', area: 'living', sets: ['passage'], noTv: true, desc: 'Passage between rooms: cupboards, art and low night lights.' },
    stairs: { label: 'Staircase', use: 'passage', area: 'living', sets: ['stairs'], noTv: true, noWin: true, desc: 'The stairs between floors, with step lights and the handrail.' },
    lift: { label: 'Lift', use: 'passage', area: 'living', sets: ['lift'], noTv: true, noWin: true, noAc: true, desc: 'A home lift or the space kept for one.' },
    storage: { label: 'Storage room', use: 'service', area: 'service', sets: ['storage'], noTv: true, desc: 'Shelving for suitcases, seasonal things and tools, with motion lighting.' },
    technical: { label: 'Technical / plant room', use: 'service', area: 'service', sets: ['technical'], noTv: true, desc: 'Electrical boards, network rack, water heater, pumps or batteries.' },
    garage: { label: 'Garage', use: 'service', area: 'service', floor: 'epoxy', sets: ['garage'], noTv: true, desc: 'Parking, EV charger, garage door motor, storage and a workbench.' },
    gym: { label: 'Gym', use: 'fitness', area: 'bed', floor: 'rubber', sets: ['gym'], desc: 'Training equipment, mirror wall, rubber floor, fan, TV and speakers.' },
    cinema: { label: 'Home cinema / media room', use: 'cinema', area: 'bed', floor: 'carpet', sets: ['cinema'], desc: 'Screen or projector, recliners, surround sound and dark, dimmable light.' },
    games: { label: 'Games or play room', use: 'study', area: 'bed', sets: ['games'], desc: 'Play, games tables, consoles and toy storage.' },
    prayer: { label: 'Prayer room', use: 'prayer', area: 'bed', floor: 'carpet', sets: ['prayer'], noTv: true, desc: 'A calm room facing the Qibla, with soft light and storage for prayer rugs.' },
    balcony: { label: 'Balcony', use: 'garden', area: 'out', floor: 'outdoor', outdoor: true, sets: ['outdoorRoom'], desc: 'Seating, plants and lighting outside.' },
    terrace: { label: 'Terrace', use: 'garden', area: 'out', floor: 'outdoor', outdoor: true, sets: ['outdoorRoom'], desc: 'Outdoor seating or dining with shade and lighting.' },
    roof: { label: 'Roof terrace', use: 'garden', area: 'out', floor: 'outdoor', outdoor: true, sets: ['outdoorRoom'], desc: 'Roof seating, shade, plants, and space for tanks, solar panels and AC units.' },
    garden: { label: 'Garden area', use: 'garden', area: 'out', floor: 'grass', outdoor: true, sets: ['outdoorRoom'], desc: 'A garden zone drawn on the plan. The Garden & outdoor step covers the garden as a whole.' },
    pool: { label: 'Pool area', use: 'garden', area: 'out', floor: 'outdoor', outdoor: true, sets: ['outdoorRoom'], desc: 'The pool deck. The Garden & outdoor step covers the pool itself.' },
    other: { label: 'Other', use: 'living', area: 'living', sets: ['other'], desc: 'Any other room. Describe what happens in it.' }
  };
  const QUICK = ['entry', 'reception', 'living', 'dining', 'kitchen', 'wc', 'corridor', 'master', 'ensuite', 'dressing', 'bedroom', 'kids', 'bath', 'office', 'laundry', 'storage', 'maid', 'stairs', 'balcony', 'other'];
  const TYPICAL = [['entry', 'Entry'], ['reception', 'Reception'], ['dining', 'Dining'], ['kitchen', 'Kitchen'], ['wc', 'Guest WC'], ['corridor', 'Corridor'], ['master', 'Master bedroom'], ['ensuite', 'En-suite'], ['dressing', 'Dressing'], ['bedroom', 'Bedroom 2'], ['kids', 'Bedroom 3'], ['bath', 'Family bathroom']];
  const rtOf = (t) => RT[t] || RT.other;

  // ---------- room questions: cards shared by many room types, plus one set per type ----------
  const fl = (r) => { const t = rtOf(r.type); if (t.floor) return t.floor; if (t.area === 'bed') return val('look.floorBed') || 'herring'; if (t.area === 'wet') return val('look.floorWet') || 'bathTile'; return val('look.floorLiving') || 'porcelain'; };
  const moodUse = (r) => rtOf(r.type).use;
  function sensorDefaults(r) {
    const t = r.type, a = rtOf(t).area;
    if (t === 'kitchen') return ['window', 'heat', 'gas', 'leak', 'climate'];
    if (a === 'wet') return ['leak', 'motion', 'climate'];
    if (t === 'entry' || t === 'lobby') return ['door', 'motion', 'smoke'];
    if (t === 'corridor' || t === 'stairs') return ['motion', 'smoke'];
    if (t === 'garage') return ['gate', 'motion', 'co', 'smoke'];
    if (t === 'technical') return ['flood', 'smoke', 'climate'];
    if (a === 'service') return ['motion'];
    if (a === 'out') return ['motion'];
    if (a === 'bed') return ['window', 'presence', 'climate', 'smoke'];
    return ['window', 'presence', 'climate', 'smoke'];
  }
  function fixtureDefaults(r) {
    const t = r.type, a = rtOf(t).area;
    if (t === 'kitchen') return ['downlights', 'underCab', 'linear'];
    if (a === 'wet') return ['downlights', 'mirror', 'step'];
    if (t === 'dining') return ['pendant', 'tracks', 'cove'];
    if (t === 'reception' || t === 'living' || t === 'majlis') return ['tracks', 'cove', 'floorLamp', 'tableLamp', 'strip'];
    if (t === 'corridor' || t === 'stairs' || t === 'entry' || t === 'lobby') return ['downlights', 'step', 'picture'];
    if (a === 'service') return ['downlights'];
    if (a === 'out') return ['outdoorWall', 'bollard'];
    if (t === 'office' || t === 'library' || t === 'studio') return ['tracks', 'linear', 'tableLamp'];
    if (t === 'dressing') return ['linear', 'strip', 'mirror'];
    return ['cove', 'downlights', 'reading', 'step'];
  }
  const acDefault = (r) => { const t = r.type, a = rtOf(t).area; if (a === 'wet' || a === 'service' || a === 'out' || ['corridor', 'stairs', 'lift', 'entry', 'lobby', 'dressing'].includes(t)) return 'none'; return val('ac.type') === 'ducted' || val('ac.type') === 'vrf' ? 'ducted' : (val('ac.type') === 'mixed' && a === 'living' ? 'ducted' : 'split'); };
  const curtainDefault = (r) => { const t = rtOf(r.type); if (t.wet) return 'none'; if (t.area === 'service' || ['corridor', 'stairs', 'entry', 'lobby'].includes(r.type)) return 'none'; const g = val('windows.curtains'); if (g === 'layered') return t.area === 'bed' ? 'layered' : 'sheer'; return g || 'layered'; };
  const tvDefault = (r) => ({ master: '55', living: '75', reception: 'none', majlis: 'none', kids: 'none', bedroom: '50', guest: '43', office: 'none', gym: '50', cinema: 'projector', games: '65' })[r.type] || 'none';

  const RSETS = {
    basics: [{ title: 'About this room', fields: [
      { k: 'usedBy', t: 'text', label: 'Who uses it', ph: 'e.g. our two daughters, 8 and 11' },
      { k: 'size', t: 'text', label: 'Size, if you know it', ph: 'e.g. 4.20 \u00d7 3.60 m', help: (r) => roomAreaHelp(r) },
      { k: 'floor', t: 'sel', label: 'Floor finish', opts: FLOOR_OPTS, def: fl },
      { k: 'walls', t: 'sel', label: 'Walls', opts: ROOM_WALLS, def: (r) => rtOf(r.type).wet ? 'tiles' : 'paint' },
      { k: 'ceiling', t: 'sel', label: 'Ceiling', opts: CEILINGS, def: (r) => rtOf(r.type).wet || rtOf(r.type).area === 'service' ? 'flat' : (val('look.ceiling') || 'cove') },
      { k: 'style', t: 'sel', label: 'Style for this room', opts: [['same', 'Same as the whole home']].concat(STYLES.map((s) => [s[0], s[1]])), def: 'same', show: () => !!val('look.perRoom') },
      { k: 'keep', t: 'area', label: 'Furniture you already own and want to keep', ph: 'e.g. the grey corner sofa, 2.8 \u00d7 1.9 m' }
    ] }],
    basicsOut: [{ title: 'About this space', fields: [
      { k: 'usedBy', t: 'text', label: 'Who uses it and when', ph: 'e.g. family breakfast, evening guests' },
      { k: 'size', t: 'text', label: 'Size, if you know it', ph: 'e.g. 6 \u00d7 3 m', help: (r) => roomAreaHelp(r) },
      { k: 'floor', t: 'sel', label: 'Floor finish', opts: FLOOR_OPTS, def: fl }
    ] }],
    sleep: [{ title: 'Bed and storage', fields: [
      { k: 'bed.size', t: 'sel', label: 'Bed', opts: O('single90=Single 90 \u00d7 190|single100=Single 100 \u00d7 200|small=Small double 120 \u00d7 200|double=Double 140 \u00d7 200|queen=Queen 160 \u00d7 200|king=King 180 \u00d7 200|superking=Super king 200 \u00d7 200|twins=Two single beds|bunk=Bunk beds|sofabed=Sofa bed|none=No bed'), def: (r) => ({ master: 'king', guest: 'queen', maid: 'single90', kids: 'twins' })[r.type] || 'queen' },
      { k: 'bed.style', t: 'sel', label: 'Bed style', opts: O('upholstered=Upholstered headboard|panel=Full-width wall panel headboard|platform=Wooden platform bed|storage=Storage bed (lift-up)|floating=Floating bed with hidden light|poster=Four-poster|metal=Metal frame'), def: (r) => r.type === 'master' ? 'panel' : 'upholstered' },
      { k: 'bed.sides', t: 'sel', label: 'Bedside', opts: O('floating=Two floating drawers|tables=Two bedside tables|one=One side only|none=None'), def: 'floating' },
      { k: 'wardrobe', t: 'sel', label: 'Wardrobe', opts: O('hinged=Built-in, hinged doors to the ceiling|sliding=Built-in, sliding doors|walkin=Walk-in dressing room (a separate room)|open=Open hanging system|free=Freestanding wardrobe|none=None'), def: (r) => r.type === 'master' ? 'walkin' : 'hinged' },
      { k: 'wardrobeLen', t: 'sel', label: 'Wardrobe length', opts: O('1.2=1.2 m|1.8=1.8 m|2.4=2.4 m|3.0=3.0 m|3.6=3.6 m|wall=A full wall|fit=As much as fits'), def: 'fit', show: (r) => !['walkin', 'none'].includes(rv(r, 'wardrobe')) },
      { k: 'bed.vanity', t: 'tog', label: 'Dressing table with a mirror', def: (r) => r.type === 'master' },
      { k: 'bed.desk', t: 'tog', label: 'Desk', def: (r) => ['bedroom', 'kids'].includes(r.type) },
      { k: 'bed.seating', t: 'sel', label: 'Seating', opts: O('none=None|armchair=Armchair|reading=Reading chair with a lamp|sofa=Small sofa|bench=Bench at the foot of the bed|window=Window seat'), def: (r) => r.type === 'master' ? 'reading' : 'none' },
      { k: 'bed.extras', t: 'multi', label: 'Extras', opts: O("safe=Safe in the wardrobe|mirror=Full-length mirror|books=Bookshelf|makeup=Make-up station|prayer=Prayer corner|cot=Space for a baby cot|ironing=Fold-down ironing board|hamper=Hidden laundry basket|luggage=Luggage space|balcony=Door to a balcony"), other: true }
    ] }],
    kids: [{ title: 'Children', fields: [
      { k: 'kids.count', t: 'num', label: 'Children sleeping here', def: 2, min: 1, max: 6, step: 1 },
      { k: 'kids.ages', t: 'text', label: 'Their ages', ph: 'e.g. 8 and 11' },
      { k: 'kids.beds', t: 'sel', label: 'Beds', opts: O('twins=Two single beds|bunk=Bunk bed|loft=Loft bed with a desk under it|trundle=Bed with a pull-out bed|single=One single bed|crib=Crib'), def: 'twins' },
      { k: 'kids.desks', t: 'num', label: 'Desks', def: 1, min: 0, max: 4, step: 1 },
      { k: 'kids.play', t: 'multi', label: 'Play and study', opts: O('rug=Play corner with a rug|nook=Reading nook|climb=Climbing wall|tent=Play tent|gaming=Gaming setup|craft=Art and craft table|board=Chalk or whiteboard wall|toys=Toy storage cubes|display=Display shelves'), def: ['rug', 'toys'], other: true },
      { k: 'kids.safety', t: 'multi', label: 'Safety', opts: O('restrictors=Window restrictors|covers=Socket covers|corners=Corner guards|anchors=Furniture fixed to the walls|nightlight=Night light|monitor=Baby monitor camera'), def: ['restrictors', 'anchors', 'nightlight'] }
    ] }],
    nursery: [{ title: 'Nursery', fields: [
      { k: 'nur.crib', t: 'sel', label: 'Crib', opts: O('crib=Crib|cotbed=Cot bed (grows into a bed)|bassinet=Bassinet|side=Bedside crib'), def: 'cotbed' },
      { k: 'nur.items', t: 'multi', label: 'Furniture', opts: O('changing=Changing table|dresser=Chest of drawers|nursing=Nursing chair|wardrobe=Wardrobe|shelves=Shelves|toys=Toy storage|parentBed=Bed for a parent'), def: ['changing', 'nursing', 'dresser'] },
      { k: 'nur.tech', t: 'multi', label: 'Monitoring', opts: O('camera=Baby monitor camera|breathing=Breathing monitor|climate=Temperature and humidity|noise=White-noise machine|nightlight=Night light'), def: ['camera', 'climate', 'nightlight'] }
    ] }],
    living: [{ title: 'Seating and media', fields: [
      { k: 'seat.type', t: 'sel', label: 'Seating', opts: O('lshape=L-shaped sofa|ushape=U-shaped sofa|32=3 + 2 seater sofas|321=3 + 2 + 1|modular=Modular sectional|facing=Two facing sofas|majlis=Majlis seating around the walls|armchairs=Sofa with armchairs|recliners=Recliners'), def: (r) => r.type === 'majlis' ? 'majlis' : r.type === 'reception' ? 'facing' : 'lshape' },
      { k: 'seat.count', t: 'sel', label: 'Seats', opts: O('4=4|6=6|8=8|10=10|12=12|15=15 or more'), def: (r) => r.type === 'majlis' ? '12' : '6' },
      { k: 'seat.tables', t: 'sel', label: 'Coffee table', opts: O('one=One coffee table|nest=Nest of tables|ottoman=Ottoman|two=Two round tables|none=None'), def: 'one' },
      { k: 'media', t: 'sel', label: 'TV wall', opts: O('wall=TV on a media wall (fluted panel)|unit=TV on a low media unit|hidden=TV hidden behind sliding panels|projector=Projector and drop-down screen|art=No TV, an art wall instead'), def: (r) => r.type === 'living' ? 'wall' : 'art' },
      { k: 'fireplace', t: 'sel', label: 'Fireplace', opts: O('none=None|electric=Electric fireplace in the media wall|bio=Bio-ethanol|gas=Gas|deco=Decorative only'), def: 'none' },
      { k: 'live.extras', t: 'multi', label: 'Extras', opts: O('books=Bookshelves|display=Display cabinet|coffee=Coffee or tea corner|bar=Bar cabinet|piano=Piano|aquarium=Aquarium|plants=Plant corner|gameTable=Games table|readingChair=Reading chair|rug=Large rug|console=Console with art|mirror=Mirror'), def: ['rug'], other: true }
    ] }],
    dining: [{ title: 'Dining', fields: [
      { k: 'table.seats', t: 'sel', label: 'Seats at the table', opts: O('2=2|4=4|6=6|8=8|10=10|12=12|14=14 or more'), def: '6' },
      { k: 'table.shape', t: 'sel', label: 'Table shape', opts: O('rect=Rectangular|oval=Oval|round=Round|square=Square|extend=Extendable'), def: 'rect' },
      { k: 'table.mat', t: 'sel', label: 'Table top', opts: O('oak=Oak|walnut=Walnut|marble=Marble|sintered=Sintered stone|glass=Glass|lacquer=Lacquer'), def: 'oak' },
      { k: 'dining.storage', t: 'sel', label: 'Storage', opts: O('sideboard=Sideboard|display=Display cabinet|bar=Bar cabinet|built=Built-in buffet wall|none=None'), def: 'sideboard' },
      { k: 'dining.light', t: 'sel', label: 'Light over the table', opts: O('linear=Linear pendant|cluster=Cluster of pendants|single=One large pendant|chandelier=Chandelier|spots=Track spots only'), def: 'linear' },
      { k: 'dining.extras', t: 'multi', label: 'Extras', opts: O('coffee=Coffee station|mirror=Mirror wall|art=Art wall|bench=Bench seating|highchair=Space for a high chair|carpet=Rug under the table') }
    ] }],
    kitchen: [{ title: 'Kitchen layout and finishes', fields: [
      { k: 'k.layout', t: 'sel', label: 'Layout', opts: O('L=L-shape|U=U-shape|galley=Galley (two walls)|wall=One wall|Lisland=L-shape with an island|island=Island with seating|peninsula=Peninsula|twoIsland=Two walls and an island'), def: 'L' },
      { k: 'k.open', t: 'sel', label: 'Open or closed', opts: O('closed=Closed, with a door or an opening|open=Open to the living area|semi=Semi-open (glass or sliding wall)|hatch=Closed with a serving hatch'), def: 'closed' },
      { k: 'k.fronts', t: 'sel', label: 'Cabinet fronts', opts: O('oak=Light oak veneer|white=White matt lacquer|grey=Grey matt lacquer|sage=Sage green|navy=Navy|black=Black|twoTone=Two-tone (oak and white)|gloss=High gloss|shaker=Shaker panels'), def: 'oak' },
      { k: 'k.top', t: 'sel', label: 'Worktop', opts: O('quartzW=Quartz, white or cream|quartzG=Quartz, grey|sintered=Sintered stone or porcelain slab|granite=Granite|marble=Marble|corian=Solid surface (Corian)|steel=Stainless steel|wood=Wood|terrazzo=Terrazzo'), def: 'quartzW' },
      { k: 'k.splash', t: 'sel', label: 'Splashback', opts: O('same=Same as the worktop, full height|glass=Glass|tiles=Tiles (zellige or subway)|mirror=Mirror|steel=Stainless steel'), def: 'same' },
      { k: 'k.wall', t: 'sel', label: 'Wall cupboards', opts: O('ceiling=Up to the ceiling|standard=Standard height|shelves=Open shelves|glass=Glass fronts|none=None'), def: 'ceiling' },
      { k: 'k.seating', t: 'sel', label: 'Seating', opts: O('none=None|bar=Breakfast bar, 2 stools|island=Island seating, 3 to 4 stools|table=Small table'), def: 'none' }
    ] }, { title: 'Sink, cooking and cooling', fields: [
      { k: 'k.sink', t: 'sel', label: 'Sink', opts: O('single=Single bowl|drainer=Single bowl with a drainer|onehalf=1.5 bowls|double=Double bowl|granite=Granite undermount|farm=Farmhouse (apron) sink'), def: 'single' },
      { k: 'k.tap', t: 'sel', label: 'Tap', opts: O('pull=Pull-out spray tap|mixer=Standard mixer|touch=Touchless sensor tap|filter=3-way tap with filtered water|boiling=Boiling-water tap'), def: 'pull' },
      { k: 'k.hob', t: 'sel', label: 'Hob', opts: O('gas60=Gas, 4 burners, 60 cm|gas90=Gas, 5 burners, 90 cm|ind60=Induction, 60 cm|ind80=Induction, 80 to 90 cm|indHood=Induction with a built-in extractor|ceramic=Ceramic|domino=Domino (gas and induction)|range=Range cooker'), def: () => val('gas.supply') === 'none' ? 'ind60' : 'gas90' },
      { k: 'k.oven', t: 'sel', label: 'Oven', opts: O('single=Built-in oven|double=Two ovens|steam=Oven and steam oven|column=Oven and microwave in a tall column|range=In the range cooker|none=No oven'), def: 'column' },
      { k: 'k.hood', t: 'sel', label: 'Cooker hood', opts: O('slim=Slim hood under a cupboard|chimney=Chimney hood|island=Island hood|ceiling=Ceiling hood|downdraft=Downdraft|inhob=Built into the hob'), def: 'slim' },
      { k: 'k.fridge', t: 'sel', label: 'Fridge', opts: O('column=Tall built-in fridge-freezer|twoCol=Built-in fridge and freezer columns|free=Freestanding fridge|sbs=Side-by-side|french=French door|under=Under the counter'), def: 'column' },
      { k: 'k.dish', t: 'sel', label: 'Dishwasher', opts: O('dw60=60 cm next to the sink, stainless front|dw60i=60 cm hidden behind a cabinet door|dw45=45 cm slim|two=Two dishwashers|none=None'), def: 'dw60' },
      { k: 'k.micro', t: 'sel', label: 'Microwave', opts: O('column=In the tall column|counter=On the worktop|otr=Over the hob|drawer=Microwave drawer|none=None'), def: 'column' },
      { k: 'k.washer', t: 'tog', label: 'Washing machine in the kitchen', def: () => val('laundry.where') === 'kitchen' }
    ] }, { title: 'Extras and lighting', fields: [
      { k: 'k.extras', t: 'multi', label: 'Extras', opts: O('coffeeBI=Built-in coffee machine|coffeeCorner=Coffee corner|wine=Wine cooler|water=Water dispenser|filter=Water filter under the sink|hotwater=Instant hot water|ice=Ice maker|warming=Warming drawer|fridge2=Second fridge|freezer=Chest freezer|airfryer=Space for an air fryer|garage=Appliance garage (kettle, toaster)|bins=Waste sorting bins|disposer=Food waste disposer|spice=Spice pull-outs|corner=Magic corner|pantry=Tall pantry pull-out'), def: ['filter', 'bins'], other: true },
      { k: 'k.lights', t: 'multi', label: 'Kitchen lighting', opts: O('under=LED strip under the wall cupboards|spots=Spots over the worktop|pendants=Pendants over the island|plinth=Plinth (kick) lights|inside=Lights inside the cupboards'), def: ['under', 'spots'] }
    ] }],
    laundry: [{ title: 'Laundry', fields: [
      { k: 'l.machines', t: 'sel', label: 'Machines', opts: O('front=Front-loading washer|top=Top-loading washer|combo=Washer-dryer in one|stack=Washer and dryer stacked|side=Washer and dryer side by side|two=Two washers and a dryer'), def: 'stack' },
      { k: 'l.sink', t: 'tog', label: 'Utility sink', def: true },
      { k: 'l.ironing', t: 'sel', label: 'Ironing', opts: O('fold=Fold-down ironing board|station=Steam ironing station|steamer=Garment steamer|none=None'), def: 'fold' },
      { k: 'l.drying', t: 'multi', label: 'Drying', opts: O('pulley=Ceiling pulley rack|wall=Wall rack|cabinet=Heated drying cabinet|line=Outdoor line|dryer=Tumble dryer'), def: ['pulley'] },
      { k: 'l.storage', t: 'multi', label: 'Storage', opts: O('cleaning=Cleaning cupboard|broom=Broom cupboard|vacuum=Vacuum charging spot|robot=Robot vacuum dock|detergent=Detergent shelves|baskets=Laundry baskets'), def: ['cleaning', 'vacuum', 'baskets'] }
    ] }],
    office: [{ title: 'Work and storage', fields: [
      { k: 'o.desks', t: 'num', label: 'Desks', def: 1, min: 0, max: 8, step: 1 },
      { k: 'o.desk', t: 'sel', label: 'Desk type', opts: O('fixed=Fixed desk|standing=Sit-stand desk|twin=Two desks side by side|lshape=L-shaped desk|built=Built-in desk with shelves'), def: 'standing' },
      { k: 'o.screens', t: 'sel', label: 'Screens per desk', opts: O('laptop=Laptop only|one=One monitor|two=Two monitors|three=Three or more|ultra=One ultrawide'), def: 'two' },
      { k: 'o.storage', t: 'multi', label: 'Storage', opts: O('library=Bookshelves or a library wall|files=Filing drawers|cupboards=Closed cupboards|niches=Display niches|safe=Safe'), def: ['library', 'cupboards'] },
      { k: 'o.devices', t: 'multi', label: 'Equipment here', opts: O('printer=Printer|scanner=Scanner|rack=Network rack|ups=UPS|nas=NAS|shredder=Shredder|pc=Desktop PC|dock=Laptop dock'), def: () => ['rack', 'ups'] },
      { k: 'o.calls', t: 'multi', label: 'Video calls', opts: O('light=Light on the face|acoustic=Acoustic panels|backdrop=Shelf backdrop|blackout=Blackout for screens'), def: ['light', 'backdrop'] },
      { k: 'o.extras', t: 'multi', label: 'Extras', opts: O('sofa=Sofa or sofa bed|chair=Reading chair|meeting=Small meeting table|board=Whiteboard|fridge=Mini fridge|coffee=Coffee machine|music=Music instruments|easel=Easel or craft table'), other: true }
    ] }],
    dressing: [{ title: 'Dressing room', fields: [
      { k: 'd.layout', t: 'sel', label: 'Layout', opts: O('one=One wall|L=L-shape|U=U-shape|parallel=Two facing walls|island=With an island'), def: 'U' },
      { k: 'd.parts', t: 'multi', label: 'What it holds', opts: O('long=Long hanging|short=Double hanging|drawers=Drawers|shoes=Shoe wall|bags=Bag shelves|accessories=Accessory drawers|jewellery=Jewellery drawer|ties=Tie and belt pull-outs|mirror=Full-length mirror|vanity=Dressing table|seat=Seat or ottoman|safe=Safe|laundry=Laundry basket|ironing=Ironing board'), def: ['long', 'short', 'drawers', 'shoes', 'mirror'] },
      { k: 'd.doors', t: 'sel', label: 'Fronts', opts: O('open=Open shelving|glass=Glass doors|solid=Solid doors|curtain=Curtains'), def: 'open' },
      { k: 'd.lights', t: 'multi', label: 'Lighting', opts: O('shelf=LED in every shelf|motion=Lights on when you open|mirror=Mirror light'), def: ['shelf', 'motion'] }
    ] }],
    bath: [{ title: 'Bathroom', fields: [
      { k: 'b.shower', t: 'sel', label: 'Shower or bath', opts: O('walkin=Walk-in shower with a glass screen|enclosure=Shower with glass doors|tubShower=Bathtub with a shower|free=Freestanding bathtub and a separate shower|tub=Bathtub only|wetroom=Wet room'), def: 'walkin' },
      { k: 'b.showerKit', t: 'multi', label: 'Shower details', opts: O('rain=Rain shower|hand=Hand shower|thermo=Thermostatic mixer|jets=Body jets|niche=Recessed niche|bench=Bench|linear=Linear drain'), def: ['rain', 'hand', 'thermo', 'niche', 'linear'] },
      { k: 'b.wc', t: 'sel', label: 'WC', opts: O('wallhung=Wall-hung WC with a hidden cistern|floor=Floor-standing WC|smart=Smart toilet (washlet)|btw=Back-to-wall WC'), def: 'wallhung' },
      { k: 'b.shattaf', t: 'sel', label: 'Bidet', opts: O('shattaf=Shattaf (bidet spray)|bidet=Separate bidet|seat=Washlet seat|none=None'), def: 'shattaf' },
      { k: 'b.vanity', t: 'sel', label: 'Vanity', opts: O('single=Single wall-hung vanity|double=Double wall-hung vanity|shelf=Basin on a floating shelf|pedestal=Pedestal basin|free=Freestanding vanity|corner=Corner basin'), def: (r) => r.type === 'ensuite' ? 'double' : 'single' },
      { k: 'b.vanityW', t: 'sel', label: 'Vanity width', opts: O('50=50 cm|60=60 cm|80=80 cm|100=100 cm|120=120 cm|140=140 cm or more'), def: (r) => r.type === 'ensuite' ? '120' : '80' },
      { k: 'b.mirror', t: 'sel', label: 'Mirror', opts: O('led=LED mirror with anti-fog|cabinet=Mirror cabinet with lights|round=Round mirror|wide=Full-width mirror|side=Mirror and a side cabinet'), def: 'led' },
      { k: 'b.finish', t: 'sel', label: 'Wall and floor finish', opts: O('porcelain=Large-format porcelain (stone look)|marble=Marble|micro=Microcement|terrazzo=Terrazzo|mosaic=Mosaic accents|zellige=Zellige tiles|wood=Wood-look porcelain'), def: 'porcelain' },
      { k: 'b.heater', t: 'sel', label: 'Hot water', opts: O('global=As for the whole home|tank=Electric tank in the ceiling|instant=Instant electric heater|central=From the central heater|gas=Gas instant heater|solar=Solar'), def: 'global' },
      { k: 'b.laundry', t: 'sel', label: 'Laundry here', opts: O('none=None|washer=Washing machine in a closet|stack=Washer and dryer stacked in a closet'), def: () => val('laundry.where') === 'bathroom' ? 'washer' : 'none' },
      { k: 'b.extras', t: 'multi', label: 'Extras', opts: O('towel=Heated towel rail|ufh=Underfloor heating|hamper=Laundry basket|tower=Storage tower|grab=Grab bars|makeup=Make-up mirror|dryer=Hair-dryer holder|shaver=Shaver socket|speaker=Ceiling speaker|scale=Space for scales'), def: ['towel'], other: true }
    ] }],
    wc: [{ title: 'WC', fields: [
      { k: 'b.wc', t: 'sel', label: 'WC', opts: O('wallhung=Wall-hung WC with a hidden cistern|floor=Floor-standing WC|smart=Smart toilet (washlet)|btw=Back-to-wall WC'), def: 'wallhung' },
      { k: 'b.shattaf', t: 'sel', label: 'Bidet', opts: O('shattaf=Shattaf (bidet spray)|seat=Washlet seat|none=None'), def: 'shattaf' },
      { k: 'wc.basin', t: 'sel', label: 'Basin', opts: O('wall=Small wall-hung basin|vessel=Basin on a stone shelf|vanity=Small vanity cabinet|corner=Corner basin|pedestal=Pedestal basin'), def: 'vessel' },
      { k: 'b.mirror', t: 'sel', label: 'Mirror', opts: O('led=LED mirror|round=Round mirror|framed=Framed mirror|wide=Full-width mirror'), def: 'round' },
      { k: 'b.finish', t: 'sel', label: 'Wall finish', opts: O('porcelain=Large-format porcelain|marble=Marble|micro=Microcement|wallpaper=Wallpaper (washable)|zellige=Zellige tiles|panel=Fluted panels'), def: 'porcelain' },
      { k: 'wc.extras', t: 'multi', label: 'Extras', opts: O('towel=Hand towel ring|niche=Storage niche|diffuser=Scent diffuser|grab=Grab bar|sensor=Touchless tap'), def: ['towel', 'niche'] }
    ] }],
    spa: [{ title: 'Spa', fields: [
      { k: 'spa.items', t: 'multi', label: 'What it has', opts: O('sauna=Sauna|steam=Steam room|jacuzzi=Jacuzzi|massage=Massage table|plunge=Cold plunge|shower=Experience shower|loungers=Loungers'), def: ['steam'] }
    ] }],
    entry: [{ title: 'Entry', fields: [
      { k: 'e.storage', t: 'multi', label: 'Storage', opts: O('shoes=Shoe cabinet|coats=Coat closet|bench=Bench with storage|console=Console table|keys=Key hooks and a tray|umbrella=Umbrella stand|mirror=Full-length mirror|mirrorTower=Tall mirror storage column|pram=Space for a pram'), def: (r) => r.type === 'lobby' ? ['mirrorTower'] : ['shoes', 'coats', 'mirror', 'keys'] },
      { k: 'e.panels', t: 'multi', label: 'Screens and panels', opts: O('intercom=Video intercom screen|lock=Smart lock keypad or face reader|alarm=Alarm keypad|smart=Smart home wall panel|parcel=Parcel box'), def: (r) => r.type === 'entry' ? ['intercom'] : [] },
      { k: 'e.feature', t: 'sel', label: 'Feature', opts: O('art=Art with a picture light|mirror=Statement mirror|fluted=Fluted wall panel|plants=Plants|none=None'), def: 'art' }
    ] }],
    passage: [{ title: 'Corridor', fields: [
      { k: 'c.storage', t: 'multi', label: 'Along the walls', opts: O('cupboards=Built-in cupboards|linen=Linen closet|books=Bookshelves|art=Art wall|niches=Lit niches|none=Nothing'), def: ['art'] },
      { k: 'c.lights', t: 'multi', label: 'Lighting', opts: O('night=Night lights at floor level|motion=Lights on with motion|wash=Wall washers|spots=Spots'), def: ['night', 'motion', 'spots'] }
    ] }],
    stairs: [{ title: 'Staircase', fields: [
      { k: 'st.note', t: 'text', label: 'Different from the stairs set in Structure & openings?', ph: 'e.g. this flight is spiral' }
    ] }],
    lift: [{ title: 'Lift', fields: [
      { k: 'lift.size', t: 'text', label: 'Lift size, if known', ph: 'e.g. cabin 1.0 \u00d7 1.2 m' }
    ] }],
    storage: [{ title: 'Storage', fields: [
      { k: 's.shelves', t: 'sel', label: 'Shelving', opts: O('metal=Metal shelving|wood=Wooden shelving|cupboards=Floor-to-ceiling cupboards|hooks=Hooks and racks'), def: 'wood' },
      { k: 's.holds', t: 'multi', label: 'What it holds', opts: O('suitcases=Suitcases|seasonal=Seasonal clothes|tools=Tools|cleaning=Cleaning things|food=Pantry food|water=Water bottles|bikes=Bicycles|garden=Garden tools|archive=Archive boxes|freezer=Extra freezer'), def: ['suitcases', 'seasonal', 'cleaning'], other: true },
      { k: 's.dehum', t: 'tog', label: 'Dehumidifier', def: false }
    ] }],
    technical: [{ title: 'Technical room', fields: [
      { k: 't.holds', t: 'multi', label: 'Equipment here', opts: O('board=Electrical board|rack=Network rack|ups=UPS and batteries|heater=Water heater|pump=Water pump and tank|inverter=Solar inverter|hub=Smart home hub|ac=AC indoor units|pool=Pool equipment|generator=Generator switch'), def: ['board', 'pump'] },
      { k: 't.vent', t: 'tog', label: 'Ventilation fan', def: true }
    ] }],
    garage: [{ title: 'Garage', fields: [
      { k: 'g.cars', t: 'num', label: 'Cars', def: 2, min: 1, max: 10, step: 1 },
      { k: 'g.door', t: 'sel', label: 'Garage door', opts: O('sectional=Motorised sectional door|roller=Motorised roller door|swing=Motorised swing doors|manual=Manual door|open=Open (carport)'), def: 'sectional' },
      { k: 'g.extras', t: 'multi', label: 'Extras', opts: O('ev=EV charger|shelves=Storage shelves|bench=Workbench|tools=Tool wall|bikes=Bike rack|tap=Car-wash tap|drain=Floor drain|vent=Ventilation fan|co=CO sensor|camera=Camera'), def: ['ev', 'shelves', 'vent'] }
    ] }],
    gym: [{ title: 'Gym', fields: [
      { k: 'gym.items', t: 'multi', label: 'Equipment', opts: O('treadmill=Treadmill|bike=Exercise bike|rower=Rowing machine|elliptical=Cross trainer|rack=Power rack|dumbbells=Dumbbells|bench=Bench|cable=Cable machine|yoga=Yoga mats|bag=Punching bag|mirror=Mirror wall|tv=TV|speakers=Speakers|water=Water dispenser|fan=Fan'), def: ['treadmill', 'dumbbells', 'bench', 'mirror', 'speakers', 'fan'], other: true }
    ] }],
    cinema: [{ title: 'Home cinema', fields: [
      { k: 'cin.screen', t: 'sel', label: 'Screen', opts: O('proj120=Projector and a 120-inch fixed screen|projMotor=Projector and a motorised screen|tv85=85-inch TV|tv98=98-inch TV or larger'), def: 'proj120' },
      { k: 'cin.seats', t: 'sel', label: 'Seating', opts: O('r3=3 recliners|r6=4 to 6 recliners|rows=Two rows of recliners|sofa=Sofa and bean bags'), def: 'r6' },
      { k: 'cin.sound', t: 'sel', label: 'Sound', opts: O('51=5.1|71=7.1|714=7.1.4 Dolby Atmos|bar=Soundbar'), def: '714' },
      { k: 'cin.extras', t: 'multi', label: 'Extras', opts: O('panels=Acoustic wall panels|stars=Starlight ceiling|blackout=Blackout|snack=Snack bar|consoles=Game consoles|steps=Step lights|curtains=Motorised curtains'), def: ['panels', 'blackout', 'steps'] }
    ] }],
    games: [{ title: 'Games and play', fields: [
      { k: 'gm.items', t: 'multi', label: 'What it has', opts: O('pool=Pool table|pingpong=Table tennis|foosball=Football table|cards=Card table|consoles=Game consoles|vr=VR area|arcade=Arcade machine|toys=Toy storage|craft=Craft table|slide=Indoor slide or climbing'), def: ['consoles', 'toys'], other: true }
    ] }],
    prayer: [{ title: 'Prayer room', fields: [
      { k: 'p.qibla', t: 'text', label: 'Qibla direction, if known', ph: 'e.g. south-east' },
      { k: 'p.items', t: 'multi', label: 'What it needs', opts: O('rugs=Prayer rug storage|quran=Quran shelf|soft=Soft lighting|speaker=Speaker for the call to prayer|wudu=Place for wudu nearby'), def: ['rugs', 'quran', 'soft'] }
    ] }],
    outdoorRoom: [{ title: 'Use and comfort', fields: [
      { k: 'out.use', t: 'multi', label: 'Use', opts: O('seating=Seating|dining=Dining|bbq=Barbecue|plants=Plants|pergola=Pergola|jacuzzi=Jacuzzi|play=Kids play|laundry=Laundry drying|ac=AC outdoor units|storage=Storage|tanks=Water tanks|solar=Solar panels|dish=Satellite dish'), def: ['seating', 'plants'], other: true },
      { k: 'out.shade', t: 'sel', label: 'Shade', opts: O('none=None|pergola=Pergola|bioclimatic=Bioclimatic (louvred) pergola|awning=Retractable awning|umbrella=Umbrella|sail=Shade sail|glass=Glass roof'), def: 'none' },
      { k: 'out.privacy', t: 'sel', label: 'Privacy', opts: O('none=None|screen=Wooden screen|planters=Tall planters|glass=Frosted glass|curtains=Outdoor curtains|green=Green wall'), def: 'none' },
      { k: 'out.enclose', t: 'sel', label: 'Enclosure', opts: O('open=Open|glass=Frameless glass curtain|nets=Mosquito nets|shutters=Roller shutters'), def: 'open' }
    ] }],
    other: [{ title: 'What this room is for', fields: [
      { k: 'desc', t: 'area', label: 'What happens in this room', rec: true, ph: 'e.g. sewing room with a big table, or a room for my mother with a bathroom next to it' }
    ] }],
    light: [{ title: 'Lighting and moods', fields: [
      { k: 'moods', t: 'multi', label: 'Moods for this room', opts: (r) => (MOODS[moodUse(r)] || MOODS.living).map((m) => [m[0], m[1]]), def: (r) => (MOODS[moodUse(r)] || MOODS.living).map((m) => m[0]), help: 'Each mood sets its own brightness and light colour (see the guide below).' },
      { k: 'fixtures', t: 'multi', label: 'Light fittings', opts: FIXTURES, def: fixtureDefaults },
      { k: 'lightColour', t: 'sel', label: 'Light colour', opts: O('auto=Follow the moods (recommended)|2700=Warm 2700 K|3000=Soft white 3000 K|4000=Neutral 4000 K|tunable=Tunable white|rgbw=Tunable white plus colour'), def: 'auto' },
      { k: 'lightCtl', t: 'multi', label: 'Light control', opts: O('keypad=Scene keypad by the door|bed=Switches by the bed|dimmer=Dimmer|motion=Motion or presence|app=App and voice|night=Automatic night light'), def: (r) => { const a = rtOf(r.type).area; if (a === 'wet' || a === 'service' || ['corridor', 'stairs'].includes(r.type)) return ['motion', 'night']; if (a === 'bed') return ['keypad', 'bed', 'dimmer', 'app']; return ['keypad', 'dimmer', 'app']; } }
    ] }, { custom: 'roomMoods' }],
    lightOut: [{ title: 'Lighting', fields: [
      { k: 'fixtures', t: 'multi', label: 'Light fittings', opts: FIXTURES, def: fixtureDefaults },
      { k: 'moods', t: 'multi', label: 'Moods', opts: MOODS.garden.map((m) => [m[0], m[1]]), def: ['evening', 'security'] }
    ] }],
    climate: [{ title: 'Air conditioning and fans', fields: [
      { k: 'ac', t: 'sel', label: 'Air conditioning', opts: O('none=Not needed|split=Wall split unit|ducted=Ducted (hidden in the ceiling)|cassette=Ceiling cassette|floor=Floor-standing unit|vrf=VRF indoor unit|central=From the central system|fan=Ceiling fan only'), def: acDefault },
      { k: 'acSize', t: 'sel', label: 'AC size', opts: O('auto=Let the engineer size it|1.5=1.5 HP|2.25=2.25 HP|3=3 HP|4=4 HP|5=5 HP'), def: 'auto', show: (r) => !['none', 'fan', 'central'].includes(rv(r, 'ac')) },
      { k: 'fan', t: 'sel', label: 'Exhaust fan (\u0634\u0641\u0627\u0637 \u0647\u0648\u0627\u0621)', opts: O('none=None|wall=Wall exhaust fan|ceiling=Ceiling fan with a duct|window=Window fan|humidity=Fan with a humidity sensor'), def: (r) => rtOf(r.type).wet ? 'wall' : (['storage', 'technical', 'garage', 'pantry'].includes(r.type) ? 'wall' : 'none') },
      { k: 'air', t: 'multi', label: 'Air and comfort', opts: O('purifier=Air purifier|dehum=Dehumidifier|hum=Humidifier|ceilingFan=Ceiling fan|ufh=Underfloor heating|towel=Heated towel rail|radiator=Radiator|fresh=Fresh-air vent') }
    ] }],
    windows: [{ title: 'Windows, curtains and shutters', fields: [
      { k: 'curtains', t: 'sel', label: 'Curtains or blinds', opts: (r) => rtOf(r.type).wet ? WET_CURTAINS : CURTAINS, def: curtainDefault, help: (r) => rtOf(r.type).wet ? 'Kitchens and bathrooms never get fabric curtains.' : '' },
      { k: 'curtainMotor', t: 'sel', label: 'Curtain motor', opts: O('manual=Manual|zigbee=Motorised (Zigbee)|wifi=Motorised (Wi-Fi)|matter=Motorised (Matter / Thread)|wired=Motorised (KNX or wired)|retrofit=Battery robot on the curtain rod'), def: (r) => { const m = val('smart.curtainMotors'); const a = rtOf(r.type).area; const on = m === 'all' || (m === 'bedrooms' && a === 'bed') || (m === 'living' && a === 'living'); return on ? (val('smart.curtainTech') || 'zigbee') : 'manual'; }, show: (r) => !['none', 'frosted'].includes(rv(r, 'curtains')) },
      { k: 'shutter', t: 'sel', label: 'Roller shutter', opts: O('global=As for the whole home|motorised=Motorised|manual=Manual|none=None'), def: 'global' },
      { k: 'winNotes', t: 'text', label: 'Window notes', ph: 'e.g. it faces the neighbours, needs privacy' }
    ] }],
    tech: [{ title: 'TV, sound and sockets', fields: [
      { k: 'tv', t: 'sel', label: 'TV', opts: TVS, def: tvDefault },
      { k: 'tvMount', t: 'sel', label: 'TV placement', opts: O('wall=On the wall|unit=On a media unit|niche=In a recessed niche|panel=On a fluted media panel|lift=Motorised lift in furniture|ceiling=Drops from the ceiling|arm=On a swivel arm'), def: 'wall', show: (r) => rv(r, 'tv') !== 'none' },
      { k: 'sound', t: 'sel', label: 'Sound', opts: O('none=None|smart=Smart speaker|soundbar=Soundbar|ceiling=In-ceiling speakers|multiroom=Multi-room speaker|51=5.1 surround|714=7.1.4 Dolby Atmos'), def: (r) => r.type === 'living' ? 'soundbar' : 'none' },
      { k: 'ports', t: 'multi', label: 'Sockets and data points', opts: PORTS, def: (r) => { const o = ['usbc']; if (rv(r, 'tv') !== 'none') o.push('dataTv', 'hdmi', 'sat'); if (['office', 'library', 'studio', 'kids', 'bedroom'].includes(r.type)) o.push('dataDesk'); return o; } },
      { k: 'ap', t: 'sel', label: 'Wi-Fi access point in this room', opts: O('maybe=Let the planner decide|ceiling=Ceiling access point here|wall=Wall-plate access point here|no=No'), def: 'maybe' }
    ] }],
    smart: [{ title: 'Switches, sensors and cameras', fields: [
      { k: 'switches', t: 'sel', label: 'Light switches', opts: O('global=As for the whole home|touch=Smart touch keypad|push=Smart push-button keypad|standard=Standard switches'), def: 'global' },
      { k: 'switchAt', t: 'multi', label: 'Switch positions', opts: O('door=By the door|bed=Both sides of the bed|desk=By the desk|twoWay=At both ends (two-way)|outside=Outside the room'), def: (r) => { const a = rtOf(r.type).area; if (a === 'bed' && !['office', 'dressing', 'gym', 'cinema', 'prayer', 'library', 'studio', 'games'].includes(r.type)) return ['door', 'bed']; if (r.type === 'corridor' || r.type === 'stairs') return ['twoWay']; if (r.type === 'wc' || r.type === 'storage') return ['outside']; return ['door']; } },
      { k: 'sensors', t: 'multi', label: 'Sensors in this room', opts: SENSORS, def: sensorDefaults },
      { k: 'camera', t: 'sel', label: 'Camera', opts: O('none=No camera|indoor=Indoor camera|baby=Baby monitor camera|door=Door camera|outdoor=Outdoor camera'), def: (r) => r.type === 'nursery' ? 'baby' : rtOf(r.type).outdoor ? 'outdoor' : 'none' }
    ] }],
    notes: [{ title: 'Must-haves and notes', fields: [
      { k: 'must', t: 'area', label: 'Must-haves', ph: 'Things this room must have, in your words' },
      { k: 'notes', t: 'area', label: 'Anything else about this room', ph: 'What you like or dislike, what to avoid' }
    ] }, { custom: 'roomPhotos' }]
  };
  function roomSetsOf(r) {
    const t = rtOf(r.type);
    if (t.outdoor) return ['basicsOut'].concat(t.sets, ['lightOut', 'smart', 'notes']);
    const s = ['basics'].concat(t.sets, ['light']);
    if (!t.noAc) s.push('climate');
    if (!t.noWin) s.push('windows');
    if (!t.noTv) s.push('tech');
    s.push('smart', 'notes');
    return s;
  }
  function roomFields(r) { const out = []; for (const s of roomSetsOf(r)) for (const g of RSETS[s]) for (const f of (g.fields || [])) out.push(f); return out; }
