  // ======================================================================================================
  // Whole-home steps and their questions
  // ======================================================================================================
  const isHouse = () => HOUSE_TYPES.includes(val('project.type'));
  const multiFloor = () => S.floors.filter((f) => f.kind !== 'roof').length > 1 || isHouse();
  const outdoorSel = () => (val('outdoor.spaces') || []);
  const hasOut = (...k) => outdoorSel().some((x) => k.includes(x));
  const SECTIONS = [['start', 'Start'], ['spaces', 'Spaces'], ['design', 'Design'], ['systems', 'Systems'], ['finish', 'Finish']];
  const STEPS = [
    { id: 'welcome', sec: 'start', title: 'Welcome', sub: 'How this works' },
    { id: 'property', sec: 'start', title: 'Property', sub: 'Type, place and people', lead: 'Tell us what kind of home this is, where it is and who lives in it. Only the name is required; everything else helps.' },
    { id: 'floors', sec: 'spaces', title: 'Floors & rooms', sub: 'Plans, layout, every room', lead: 'Each floor gets its plan, a layout read from the plan that you can correct, and its rooms. Open a room to describe it.' },
    { id: 'outdoor', sec: 'spaces', title: 'Garden & outdoor', sub: 'Garden, pool, terraces, parking', lead: 'Options for the outdoor spaces you picked in the Property step.', show: () => outdoorSel().length > 0 },
    { id: 'build', sec: 'design', title: 'Structure & openings', sub: 'Heights, doors, windows, stairs', lead: 'Standard heights and widths are filled in. Change anything you know is different, or keep the defaults.' },
    { id: 'look', sec: 'design', title: 'Style & finishes', sub: 'Furniture style and materials', lead: 'Pick the starting style and materials. In the finished model you can still switch the furniture style room by room.' },
    { id: 'lighting', sec: 'design', title: 'Lighting & moods', sub: 'Scenes and light colours', lead: 'How the home is lit, and the moods each room gets. Light colours follow the mood: warm for sleeping, neutral for working.' },
    { id: 'climate', sec: 'systems', title: 'Climate & air', sub: 'AC, fans, heating, hot water', lead: 'Air conditioning, exhaust fans, fresh air, heating and hot water. Everything here is indicative: a licensed engineer designs the final installation.' },
    { id: 'power', sec: 'systems', title: 'Power, water & gas', sub: 'Boards, backup, solar, EV', lead: 'Electrical boards, backup power, solar, car charging, water and gas.' },
    { id: 'network', sec: 'systems', title: 'Internet, TV & devices', sub: 'Wi-Fi, rack, satellite, printers', lead: 'How the home is connected: internet, network rack, Wi-Fi, TV sources, sound, computers and printers.' },
    { id: 'security', sec: 'systems', title: 'Security & access', sub: 'Locks, door viewer, cameras, sensors', lead: 'The front door, the door viewer and intercom, cameras, the alarm and every sensor.' },
    { id: 'smart', sec: 'systems', title: 'Smart home', sub: 'Platform, switches, motors, robots', lead: 'The smart home platform, internet access, switches, curtain and shutter motors, robots and the automations you want.' },
    { id: 'appliances', sec: 'systems', title: 'Appliances & electronics', sub: 'Every electrical device (EEE)', lead: 'All the electrical and electronic equipment (EEE) the home will have, so the model can show it and plan sockets and circuits for it.' },
    { id: 'delivery', sec: 'finish', title: 'Delivery & contact', sub: 'Language, files, contact', lead: 'How you want the model, and how we can reach you with questions.' },
    { id: 'review', sec: 'finish', title: 'Review & send', sub: 'Check, confirm, send', lead: 'Check your answers, confirm them, then download the package or send it.' }
  ];
  const apDefault = () => { const a = Number(val('project.areaM2')) || 0; const fl = Math.max(1, S.floors.filter((f) => f.kind !== 'roof').length); return Math.max(fl, a ? Math.ceil(a / 75) : 2); };

  const FIELDS = {
    property: [
      { title: 'The home', fields: [
        { k: 'project.name', t: 'text', label: 'Name of the home or project', req: true, ph: 'e.g. Palm Hills villa, or Nour apartment', help: 'Used for the model title and the file names.' },
        { k: 'project.type', t: 'sel', label: 'Type of property', def: 'apartment', opts: PTYPES, rr: true, help: 'Villas, duplexes and other homes on several floors get one set of pages per floor.' },
        { k: 'project.location', t: 'text', label: 'Compound or street, and city', rec: true, ph: 'e.g. Fifth Settlement, New Cairo' },
        { k: 'project.country', t: 'text', label: 'Country', def: 'Egypt' },
        { k: 'project.owner', t: 'text', label: 'Owner', ph: 'Optional' },
        { k: 'project.architect', t: 'text', label: 'Developer, architect or designer of the plan', ph: 'Optional' },
        { k: 'project.areaM2', t: 'num', label: 'Built-up area', unit: 'm\u00b2', min: 15, max: 20000, step: 1, ph: 'Optional' },
        { k: 'project.plotM2', t: 'num', label: 'Plot (land) area', unit: 'm\u00b2', min: 30, max: 100000, step: 1, show: () => isHouse() },
        { k: 'project.stage', t: 'sel', label: 'Where the project is now', def: 'shell', opts: O('offplan=Off-plan, not delivered yet|shell=Delivered as core and shell|semi=Semi-finished|finished=Finished, to be furnished|renovate=Lived in, to be renovated|built=Already done, the model is for reference') },
        { k: 'project.goal', t: 'multi', label: 'What the model is for', def: ['design', 'fit', 'systems'], opts: O('design=Decide the interior design|fit=Check the layout and how furniture fits|systems=Plan electricity, network, AC and smart home|quote=Get quotes from contractors|share=Share with family|sell=Sell or rent the property') }
      ] },
      { title: 'Who lives here', fields: [
        { k: 'house.adults', t: 'num', label: 'Adults', def: 2, min: 0, max: 30, step: 1 },
        { k: 'house.children', t: 'num', label: 'Children', def: 0, min: 0, max: 15, step: 1 },
        { k: 'house.ages', t: 'text', label: "Children's ages", ph: 'e.g. 8 and 11', show: () => Number(val('house.children')) > 0 },
        { k: 'house.elderly', t: 'tog', label: 'Elderly family members or reduced mobility', def: false },
        { k: 'house.staff', t: 'sel', label: 'Live-in staff', def: 'none', opts: O('none=None|day=Day help only|live=Live-in housekeeper|driver=Live-in driver|both=Housekeeper and driver') },
        { k: 'house.pets', t: 'multi', label: 'Pets', opts: O('cat=Cat|dog=Dog|birds=Birds|fish=Fish tank|other=Other pets') },
        { k: 'house.guests', t: 'sel', label: 'How often you host guests', def: 'sometimes', opts: O('rarely=Rarely|sometimes=A few times a month|often=Every week|large=Large gatherings often') },
        { k: 'house.work', t: 'sel', label: 'Working from home', def: 'some', opts: O('none=No|some=Sometimes|daily=Every day, one person|two=Every day, two people or more') },
        { k: 'house.notes', t: 'area', label: 'What matters most in this home?', ph: 'How you live, what you want to change from the developer plan, what you love about your current home' }
      ] },
      { title: 'Outdoor spaces', fields: [
        { k: 'outdoor.spaces', t: 'multi', label: 'Outdoor spaces the home has', rr: true, opts: OUTDOOR, help: 'Each one you pick gets its own card in the Garden & outdoor step.' }
      ] },
      { title: 'Budget and timing', fields: [
        { k: 'project.budget', t: 'sel', label: 'Finishing level', def: 'upper', opts: O('economy=Economy|standard=Standard|upper=Upper-mid|premium=Premium|luxury=Luxury') },
        { k: 'project.moveIn', t: 'text', label: 'Target move-in date', ph: 'e.g. summer 2027' }
      ] }
    ],
    outdoor: [
      { title: 'Garden', show: () => hasOut('garden', 'front', 'back', 'courtyard'), fields: [
        { k: 'garden.size', t: 'text', label: 'Garden size', ph: 'e.g. 16 \u00d7 4 m, or 120 m\u00b2' },
        { k: 'garden.zones', t: 'multi', label: 'Zones', def: ['lawn', 'lounge', 'dining'], opts: O('lawn=Lawn|lounge=Seating lounge|dining=Outdoor dining|bbq=Barbecue|play=Kids play|veg=Vegetable and herb garden|pergola=Pergola|gazebo=Gazebo|firepit=Fire pit|water=Fountain or water feature|jacuzzi=Jacuzzi|shower=Outdoor shower|pets=Pet area|shed=Storage shed|drying=Clothes drying|loungers=Sun loungers'), other: true },
        { k: 'garden.ground', t: 'multi', label: 'Ground', def: ['grass', 'pavers'], opts: O('grass=Natural grass|turf=Artificial grass|pavers=Porcelain or stone pavers|deck=Wooden or composite deck|gravel=Gravel|pebbles=Pebbles|stepping=Stepping stones|interlock=Interlock') },
        { k: 'garden.planting', t: 'multi', label: 'Planting', def: ['trees', 'hedges', 'beds'], opts: O('trees=Trees (palm, olive, citrus)|hedges=Hedges|climbers=Climbing plants|beds=Flower beds|planters=Raised planters|pots=Large pots|greenwall=Green wall|xeriscape=Low-water planting') },
        { k: 'garden.irrigation', t: 'sel', label: 'Watering', def: 'smart', opts: O('none=None|hose=Hose and tap|drip=Drip irrigation|sprinklers=Pop-up sprinklers|smart=Smart controller with drip and sprinklers|smartSensors=Smart controller with rain and soil sensors') },
        { k: 'garden.shade', t: 'multi', label: 'Shade', opts: O('pergolaWood=Wooden pergola|pergolaAlu=Aluminium pergola|bioclimatic=Bioclimatic (louvred) pergola|umbrellas=Umbrellas|sails=Shade sails|awning=Retractable awning|trees=Trees') },
        { k: 'garden.lights', t: 'multi', label: 'Garden lighting', def: ['path', 'spikes', 'wall'], opts: O('path=Path lights|spikes=Spotlights on trees|wall=Wall lights|string=String lights|pergola=Pergola lights|bollards=Bollards|steps=Step lights|flood=Motion floodlights|solar=Solar lights|underwater=Water feature lights') },
        { k: 'garden.fence', t: 'multi', label: 'Boundary and privacy', opts: O('wall=Wall|railings=Railings|hedge=Hedge|screen=Wooden screen|glass=Glass|gate=Garden gate') },
        { k: 'garden.furniture', t: 'sel', label: 'Outdoor furniture', def: 'teak', opts: O('teak=Teak|alu=Aluminium|rattan=Synthetic rattan|rope=Rope weave|concrete=Concrete and wood|mix=Mixed') },
        { k: 'garden.notes', t: 'area', label: 'Garden notes', ph: 'e.g. keep the existing olive tree, shade for the afternoon sun' }
      ] },
      { title: 'Swimming pool', show: () => hasOut('pool'), fields: [
        { k: 'pool.type', t: 'sel', label: 'Pool type', def: 'skimmer', opts: O('skimmer=In-ground with skimmers|overflow=Overflow (infinity edge)|plunge=Plunge pool|lap=Lap pool|fibre=Fibreglass shell|above=Above-ground|kids=Kids pool|spa=Jacuzzi or spa only') },
        { k: 'pool.size', t: 'text', label: 'Size and depth', ph: 'e.g. 8 \u00d7 4 m, 1.2 to 1.6 m deep' },
        { k: 'pool.shape', t: 'sel', label: 'Shape', def: 'rect', opts: O('rect=Rectangle|L=L-shape|free=Freeform|round=Round|kidney=Kidney') },
        { k: 'pool.finish', t: 'sel', label: 'Finish', def: 'glass', opts: O('glass=Glass mosaic|porcelain=Porcelain tiles|pebble=Pebble or plaster|stone=Natural stone|liner=Liner') },
        { k: 'pool.features', t: 'multi', label: 'Features', def: ['steps', 'lights', 'robot'], opts: O('ledge=Sun ledge|steps=Steps|bench=Bench|kids=Kids section|jets=Jacuzzi jets|waterfall=Waterfall or sheer descent|counter=Swim jet (counter-current)|coverManual=Manual cover|coverAuto=Automatic cover|heater=Heat pump heater|chiller=Pool chiller|salt=Salt chlorinator|uv=UV or ozone|robot=Pool robot|lights=Underwater LED lights|fence=Safety fence|alarm=Pool alarm|shower=Outdoor shower|house=Pool house and changing room') },
        { k: 'pool.plant', t: 'text', label: 'Pump room location', ph: 'e.g. under the deck, near the garden wall' },
        { k: 'pool.control', t: 'sel', label: 'Pool control', def: 'smart', opts: O('none=Manual|timer=Timers|smart=Smart controller in the app (pump, lights, heating)') }
      ] },
      { title: 'Terraces, balconies and roof', show: () => hasOut('roof', 'terrace', 'balcony'), fields: [
        { k: 'terrace.use', t: 'multi', label: 'Use', def: ['seating', 'plants'], opts: O('seating=Seating|dining=Dining|bbq=Barbecue|plants=Plants|jacuzzi=Jacuzzi|cinema=Outdoor cinema|gym=Outdoor gym|laundry=Laundry drying|ac=AC outdoor units|tanks=Water tanks|solar=Solar panels|dish=Satellite dish') },
        { k: 'terrace.floor', t: 'sel', label: 'Floor', def: 'porcelain', opts: O('porcelain=Outdoor porcelain|deck=Wooden deck|composite=Composite deck|turf=Artificial grass|stone=Natural stone|pebbles=Pebbles') },
        { k: 'terrace.shade', t: 'sel', label: 'Shade', def: 'pergola', opts: O('none=None|pergola=Pergola|bioclimatic=Bioclimatic pergola|awning=Retractable awning|sail=Shade sail|glass=Glass roof') },
        { k: 'terrace.enclose', t: 'sel', label: 'Enclosure', def: 'open', opts: O('open=Open|glass=Frameless glass curtain|nets=Mosquito nets|shutters=Roller shutters') },
        { k: 'terrace.roofItems', t: 'multi', label: 'On the roof', show: () => hasOut('roof') || S.floors.some((f) => f.kind === 'roof'), def: ['tanks', 'ac', 'dish'], opts: O('tanks=Water tanks|ac=AC outdoor units|dish=Satellite dish|solar=Solar panels|heater=Solar water heater|laundry=Laundry room|room=Roof room|lounge=Roof lounge') }
      ] },
      { title: 'Garage and parking', show: () => hasOut('garage', 'carport', 'driveway'), fields: [
        { k: 'parking.cars', t: 'num', label: 'Cars', def: 2, min: 0, max: 20, step: 1 },
        { k: 'parking.type', t: 'sel', label: 'Parking', def: 'garage', opts: O('garage=Closed garage|carport=Carport|open=Open parking|basement=Basement parking|compound=Compound parking') },
        { k: 'parking.door', t: 'sel', label: 'Garage door or gate', def: 'sectional', opts: O('sectional=Motorised sectional door|roller=Motorised roller door|swingGate=Motorised swing gate|slideGate=Motorised sliding gate|manual=Manual|none=None') },
        { k: 'parking.access', t: 'multi', label: 'Opening', def: ['app', 'remote'], opts: O('app=Phone app|remote=Remote control|keypad=Keypad|lpr=Number-plate recognition|intercom=From the intercom') },
        { k: 'parking.extras', t: 'multi', label: 'Extras', def: ['ev', 'light'], opts: O('ev=EV charger|shelves=Storage shelves|bench=Workbench|tap=Car-wash tap|drain=Floor drain|epoxy=Epoxy floor|vent=Ventilation|co=CO sensor|camera=Camera|light=Motion lights') }
      ] },
      { title: 'Outdoor kitchen', show: () => hasOut('bbq'), fields: [
        { k: 'bbq.items', t: 'multi', label: 'What it has', def: ['grillGas', 'sink', 'fridge', 'counter'], opts: O('grillGas=Gas grill|grillCharcoal=Charcoal grill|kamado=Kamado|pizza=Pizza oven|sink=Sink|fridge=Outdoor fridge|ice=Ice maker|counter=Prep counter|bar=Bar seating|hood=Outdoor hood|storage=Storage') }
      ] },
      { title: 'Play area', show: () => hasOut('play'), fields: [
        { k: 'play.items', t: 'multi', label: 'What it has', def: ['swings', 'slide', 'soft'], opts: O('swings=Swings|slide=Slide|climb=Climbing frame|trampoline=Trampoline|sandpit=Sandpit|playhouse=Playhouse|soft=Soft safety floor|court=Small court|bikes=Bike path') }
      ] },
      { title: 'Annex or guest house', show: () => hasOut('annex'), fields: [
        { k: 'annex.use', t: 'text', label: 'What it is used for', ph: 'e.g. guest suite, staff, office, gym' },
        { k: 'annex.model', t: 'tog', label: 'Include it in the model', def: true, help: 'If yes, add it as a floor in Floors & rooms (type: Annex or guest house).' }
      ] },
      { title: 'Outdoor systems', show: () => outdoorSel().length > 0, fields: [
        { k: 'out.lightCtl', t: 'multi', label: 'Outdoor lighting control', def: ['astro', 'motion', 'app'], opts: O('astro=Sunset and sunrise clock|motion=Motion sensors|app=App and voice|scenes=Scenes (evening, party, security)|photo=Photocell') },
        { k: 'out.wifi', t: 'sel', label: 'Outdoor Wi-Fi', def: 'ap', opts: O('none=Not needed|ap=Outdoor access point on a wall|indoor=Reach from an indoor access point|mesh=Outdoor mesh point') },
        { k: 'out.points', t: 'multi', label: 'Outdoor points', def: ['sockets', 'tap'], opts: O('sockets=Waterproof sockets|tap=Water taps|gas=Gas point for a barbecue|speakers=Speaker points|tv=Outdoor TV point|data=Network point|ev=EV charger') },
        { k: 'out.security', t: 'multi', label: 'Outdoor security', def: ['cameras', 'motionLights'], opts: O('cameras=Cameras|motionLights=Motion lights|beams=Perimeter beams|siren=Outdoor siren|gateIntercom=Gate intercom') }
      ] }
    ],
    build: [
      { title: 'Heights', fields: [
        { k: 'heights.ceiling', t: 'num', label: 'Finished ceiling height', unit: 'm', def: 2.7, min: 2.2, max: 8, step: 0.01 },
        { k: 'heights.kitchen', t: 'num', label: 'Kitchen ceiling', unit: 'm', def: 2.4, min: 2.1, max: 8, step: 0.01, help: 'Often lowered for an AC unit. Use the main ceiling height if it is not lowered.' },
        { k: 'heights.doorHead', t: 'num', label: 'Top of the doors', unit: 'm', def: 2.2, min: 1.9, max: 3.5, step: 0.01 },
        { k: 'heights.glassHead', t: 'num', label: 'Top of the large glass', unit: 'm', def: 2.4, min: 1.9, max: 8, step: 0.01 },
        { k: 'heights.floorToFloor', t: 'num', label: 'Floor-to-floor height', unit: 'm', def: 3.2, min: 2.5, max: 8, step: 0.01, show: multiFloor },
        { k: 'heights.double', t: 'tog', label: 'Double-height space (void)', def: false, show: multiFloor },
        { k: 'heights.bulkheads', t: 'area', label: 'Lowered areas, beams or bulkheads', ph: 'e.g. a bulkhead along the corridor for the AC duct' }
      ] },
      { title: 'Front door', fields: [
        { k: 'doors.front', t: 'num', label: 'Front door width', unit: 'm', def: 1.0, min: 0.7, max: 3, step: 0.01 },
        { k: 'doors.frontType', t: 'sel', label: 'Front door', def: 'security', opts: O('security=Armoured steel security door with a wood skin|wood=Solid wood door|pivot=Pivot door|double=Double-leaf door|glass=Glass and steel door|fire=Fire-rated door') },
        { k: 'doors.viewer', t: 'sel', label: 'Door viewer (peephole)', def: 'digital', opts: O('none=None|standard=Standard peephole|wide=Wide-angle peephole (200\u00b0)|digital=Digital peephole viewer with a screen inside|smart=Smart video peephole with phone alerts (Wi-Fi)|doorbell=Video doorbell outside instead') },
        { k: 'doors.frontExtras', t: 'multi', label: 'Front door extras', opts: O('closer=Door closer|limiter=Door limiter or chain|seal=Threshold seal|kick=Kick plate|number=Lit house number|parcel=Parcel box|mat=Recessed doormat') }
      ] },
      { title: 'Inside doors', fields: [
        { k: 'doors.room', t: 'num', label: 'Room door width', unit: 'm', def: 0.8, min: 0.6, max: 2, step: 0.01 },
        { k: 'doors.wc', t: 'num', label: 'WC door width', unit: 'm', def: 0.7, min: 0.55, max: 1.5, step: 0.01 },
        { k: 'doors.style', t: 'sel', label: 'Door style', def: 'oak', opts: O('oak=Light oak flush doors|painted=Painted flush doors|hidden=Hidden doors, flush with the wall|glazed=Glazed doors|panel=Panelled classic doors|fluted=Fluted (reeded) doors|groove=Doors with grooved lines|barn=Barn-style sliding doors') },
        { k: 'doors.height', t: 'sel', label: 'Door height', def: 'std', opts: O('std=Standard, to the door head|tall=Floor to ceiling|custom=Custom (say in the notes)') },
        { k: 'doors.handles', t: 'sel', label: 'Handles', def: 'brass', opts: O('brass=Brushed brass levers|black=Matt black levers|steel=Brushed steel levers|chrome=Chrome levers|hidden=Hidden pulls|knob=Knobs') },
        { k: 'doors.hardware', t: 'multi', label: 'Hardware', def: ['magnetic', 'stoppers', 'privacy'], opts: O('magnetic=Silent magnetic locks|soft=Soft-close|hinges=Concealed hinges|stoppers=Door stoppers|closers=Door closers|privacy=Privacy locks on bathrooms|seals=Acoustic seals') },
        { k: 'doors.special', t: 'area', label: 'Sliding, pocket, double or glazed doors', ph: 'Where and which type, e.g. corridor to salon: pocket sliding door' }
      ] },
      { title: 'Windows', fields: [
        { k: 'windows.frame', t: 'sel', label: 'Frames', def: 'aluDark', opts: O('aluDark=Aluminium, dark grey (thermal break)|aluBlack=Aluminium, black|aluBronze=Aluminium, bronze|aluWhite=Aluminium, white|upvcWhite=uPVC, white|upvcGrey=uPVC, anthracite|woodAlu=Wood-aluminium|steel=Slim steel frames') },
        { k: 'windows.glass', t: 'sel', label: 'Glass', def: 'double', opts: O('single=Single glazing|double=Double glazing|lowe=Double low-E (keeps heat out)|acoustic=Acoustic laminated|security=Security laminated|tinted=Tinted|triple=Triple glazing') },
        { k: 'windows.types', t: 'multi', label: 'Window types in the home', def: ['sliding', 'high'], opts: O('sliding=Sliding|casement=Casement (side-hung)|tilt=Tilt and turn|fixed=Fixed glass|full=Floor-to-ceiling glass|french=French doors|folding=Folding glass doors|high=High bathroom windows|sky=Skylights|bay=Bay window') },
        { k: 'windows.shutters', t: 'sel', label: 'Shutters', def: 'motorised', opts: O('motorised=Motorised aluminium roller shutters|manual=Manual roller shutters|venetian=External venetian blinds|wood=Wooden shutters|screens=Fixed screens or mashrabiya|none=None') },
        { k: 'windows.shown', t: 'sel', label: 'How the shutters are shown in the model', def: 'quarter', opts: O('open=Open|quarter=A quarter closed|half=Half closed|closed=Closed'), show: () => val('windows.shutters') !== 'none' },
        { k: 'windows.nets', t: 'sel', label: 'Mosquito nets', def: 'pleated', opts: O('none=None|fixed=Fixed nets|pleated=Pleated nets|roller=Roller nets|magnetic=Magnetic nets') },
        { k: 'windows.frosted', t: 'tog', label: 'Frosted glass in bathroom windows', def: true },
        { k: 'windows.curtains', t: 'sel', label: 'Curtains (the default for each room)', def: 'layered', opts: O('layered=Sheer and blackout in bedrooms, sheer in living areas|blackout=Blackout curtains only|sheer=Sheers only|roller=Roller blinds|roman=Roman blinds|venetian=Wooden venetian blinds|none=None'), help: 'Kitchens and bathrooms never get curtains. Each room page can change this.' },
        { k: 'windows.notes', t: 'area', label: 'Anything else about the windows', ph: 'e.g. the kitchen window opens onto a light well' }
      ] },
      { title: 'Stairs and lift', show: multiFloor, fields: [
        { k: 'stairs.type', t: 'sel', label: 'Stairs', def: 'u', opts: O('straight=Straight|l=L-shaped|u=U-shaped with a landing|spiral=Spiral|floating=Floating (cantilevered) steps|curved=Curved') },
        { k: 'stairs.treads', t: 'sel', label: 'Steps', def: 'marble', opts: O('marble=Marble|wood=Wood|porcelain=Porcelain|stone=Natural stone|concrete=Polished concrete|glass=Glass') },
        { k: 'stairs.rail', t: 'sel', label: 'Railing', def: 'glass', opts: O('glass=Frameless glass|metal=Metal balusters|wood=Wood|wall=Wall handrail only|mesh=Metal mesh|cable=Steel cables') },
        { k: 'stairs.light', t: 'multi', label: 'Stair lighting', def: ['steps', 'sensor'], opts: O('steps=Step lights|rail=LED in the handrail|wash=Wall wash|pendant=Long pendant through the void|sensor=Motion-activated') },
        { k: 'stairs.under', t: 'sel', label: 'Under the stairs', def: 'storage', opts: O('storage=Storage|wc=Guest WC|bar=Coffee or bar corner|display=Display or plants|open=Left open') },
        { k: 'lift.type', t: 'sel', label: 'Lift', def: 'none', opts: O('none=No lift|provision=Space for a future lift|home=Home lift (cabin)|platform=Platform lift|hydraulic=Hydraulic lift|dumbwaiter=Small goods lift') }
      ] },
      { title: 'Planned changes', fields: [
        { k: 'plan.changes', t: 'area', label: 'Changes you plan to the walls, doors or windows', ph: 'e.g. remove the kitchen wall, move the WC door 15 cm, close the balcony' }
      ] }
    ],
    look: [
      { title: 'Starting style', fields: [
        { k: 'look.style', t: 'cards', label: 'Furniture and finishes', def: 'warm', opts: STYLES },
        { k: 'look.perRoom', t: 'tog', label: 'Let me pick a different style for some rooms', def: false, help: 'Adds a style choice to every room page. The finished model can also switch styles room by room.' }
      ] },
      { title: 'Materials and colours', fields: [
        { k: 'look.wood', t: 'sel', label: 'Wood for joinery and doors', def: 'rift', opts: O('rift=Light rift-cut oak|natural=Natural oak|white=White (bleached) oak|smoked=Smoked oak|walnut=Walnut|ash=Ash|teak=Teak|beech=Beech|cherry=Cherry|ebony=Black-stained oak|lacquerW=White lacquer (no wood)|lacquerG=Grey lacquer (no wood)') },
        { k: 'look.walls', t: 'sel', label: 'Wall colour', def: 'warmwhite', opts: O('warmwhite=Warm white|white=Pure white|ivory=Ivory|greige=Greige|taupe=Taupe|lightgrey=Light grey|beige=Beige|sage=Sage green|dustyblue=Dusty blue|terracotta=Soft terracotta|limewash=Limewash effect|colour=Another colour (say in the notes)') },
        { k: 'look.feature', t: 'multi', label: 'Feature walls', opts: O('slats=Wood slats|fluted=Fluted panels|wallpaper=Wallpaper|stone=Stone or marble cladding|micro=Microcement|limewash=Limewash|panels=Classic panelling|mirror=Mirror wall|fabric=Fabric panels|brick=Brick') },
        { k: 'look.metal', t: 'sel', label: 'Metal finish', def: 'brass', opts: O('brass=Brushed brass|polished=Polished brass|black=Matt black|chrome=Chrome|nickel=Brushed nickel or steel|bronze=Bronze|gunmetal=Gunmetal|mixed=Mixed') },
        { k: 'look.handles', t: 'sel', label: 'Cupboard handles', def: 'handleless', opts: O('handleless=Handle-less, with finger grooves|push=Push to open|bar=Slim bar handles|edge=Edge pulls|knob=Knobs|leather=Leather pulls|cup=Cup pulls') },
        { k: 'look.fabrics', t: 'multi', label: 'Fabrics', def: ['boucle', 'linen'], opts: O('boucle=Cream boucl\u00e9|linen=Linen|velvet=Velvet|leather=Leather|wool=Wool|cotton=Cotton|rattan=Rattan and cane|jute=Jute rugs|performance=Stain-resistant fabrics') },
        { k: 'look.accentColours', t: 'multi', label: 'Accent colours', opts: O('neutral=None, keep it neutral|sage=Sage green|olive=Olive|terracotta=Terracotta|navy=Navy|blue=Dusty blue|mustard=Mustard|blush=Blush pink|charcoal=Charcoal|emerald=Emerald|burgundy=Burgundy') },
        { k: 'look.accents', t: 'multi', label: 'Joinery details', def: ['fluting', 'ledShelves'], opts: O('fluting=Fine fluted joinery|ribbed=Ribbed glass|ledShelves=LED-lit shelves and niches|open=Open shelves|glass=Glass-front cabinets|stoneTop=Stone tops|arches=Arched niches|cane=Cane panels') }
      ] },
      { title: 'Floors and ceilings', fields: [
        { k: 'look.floorLiving', t: 'sel', label: 'Living areas', def: 'porcelain', opts: FLOOR_OPTS },
        { k: 'look.floorBed', t: 'sel', label: 'Bedrooms', def: 'herring', opts: FLOOR_OPTS },
        { k: 'look.floorWet', t: 'sel', label: 'Bathrooms', def: 'bathTile', opts: FLOOR_OPTS },
        { k: 'look.skirting', t: 'sel', label: 'Skirting', def: 'flush', opts: O('flush=Flush (shadow-gap) skirting|wood=Wood skirting|tile=Tile skirting|painted=Painted skirting|led=Skirting with LED') },
        { k: 'look.ceiling', t: 'sel', label: 'Ceilings', def: 'cove', opts: CEILINGS }
      ] },
      { custom: 'inspiration' },
      { title: 'Likes and dislikes', fields: [
        { k: 'look.notes', t: 'area', label: 'Things you love or dislike', ph: 'Colours, materials, furniture you already own and want to keep' }
      ] }
    ],
    lighting: [
      { title: 'Approach', fields: [
        { k: 'light.approach', t: 'sel', label: 'Lighting', def: 'layered', opts: O('layered=Layered: tracks, spots, LED profiles and lamps|downlights=Simple downlights|linear=Architectural: hidden linear LED|decorative=Decorative: chandeliers and pendants|lamps=Mostly lamps|mixed=Mixed, room by room') },
        { k: 'light.colour', t: 'sel', label: 'Light colour', def: 'auto', opts: O('auto=Follow the mood of each room (warm for sleep, neutral for work)|warm=Warm 2700 K everywhere|soft=Soft white 3000 K everywhere|neutral=Neutral 4000 K everywhere|tunable=Tunable white (2700 to 6500 K)|rgbw=Tunable white plus colour (RGBW) in living areas') },
        { k: 'light.cri', t: 'sel', label: 'Colour quality', def: '90', opts: O('80=Standard (CRI 80)|90=High (CRI 90 or more)|95=Gallery (CRI 95 or more)') },
        { k: 'light.dimming', t: 'sel', label: 'Dimming', def: 'smart', opts: O('smart=Smart dimmers|dali=DALI (professional)|zigbee=Zigbee drivers and bulbs|010=0 to 10 V drivers|phase=Standard dimmers|none=On and off only') },
        { k: 'light.control', t: 'multi', label: 'Control', def: ['keypad', 'app', 'motion', 'voice'], opts: O('keypad=Wall keypads with scenes|app=Phone app|voice=Voice assistant|motion=Motion and presence sensors|astro=Sunset and sunrise clock|circadian=Circadian (changes through the day)|remote=Remote controls') }
      ] },
      { title: 'Moods and scenes', fields: [
        { k: 'light.moods', t: 'tog', label: 'Lighting moods in every room', def: true },
        { k: 'light.scenes', t: 'multi', label: 'Whole-home scenes', def: ['welcome', 'away', 'night', 'movie', 'dinner'], opts: O('welcome=Welcome home|away=Away (all off)|night=Good night|wake=Wake-up (sunrise)|movie=Movie|dinner=Dinner|guests=Guests|party=Party|reading=Reading|cleaning=Cleaning (all bright)|holiday=Holiday (presence simulation)|prayer=Prayer times') }
      ] },
      { custom: 'moodGuide' },
      { title: 'Special lighting', fields: [
        { k: 'light.night', t: 'tog', label: 'Night path lights (low amber light in corridors and bathrooms)', def: true },
        { k: 'light.features', t: 'multi', label: 'Features', opts: O('art=Picture lights|shelves=Lit shelves and niches|kick=Plinth (kick) lights|stairs=Step lights|mirror=Backlit mirrors|starlight=Starlight ceiling|facade=Facade lighting|chandelier=Statement chandelier|emergency=Emergency lights') },
        { k: 'light.notes', t: 'area', label: 'Lighting notes', ph: 'e.g. no cold white light anywhere, a reading light on each side of the bed' }
      ] }
    ],
    climate: [
      { title: 'Air conditioning', fields: [
        { k: 'ac.type', t: 'sel', label: 'System', def: 'split', opts: O('split=A split unit in each room|mixed=Ducted for living areas, splits in bedrooms|ducted=Fully ducted (hidden units)|vrf=VRF / VRV central system|cassette=Ceiling cassettes|floor=Floor-standing units|chiller=Compound chilled water (fan coils)|portable=Portable units|none=No air conditioning|undecided=Not decided') },
        { k: 'ac.inverter', t: 'tog', label: 'Inverter units (quieter, lower bills)', def: true },
        { k: 'ac.brand', t: 'sel', label: 'Preferred brand', def: 'any', other: true, opts: O('any=No preference|carrier=Carrier|sharp=Sharp|lg=LG|samsung=Samsung|daikin=Daikin|mitsubishi=Mitsubishi Electric|gree=Gree|midea=Midea|hisense=Hisense|tornado=Tornado|fresh=Fresh|unionaire=Unionaire|toshiba=Toshiba|hitachi=Hitachi|haier=Haier') },
        { k: 'ac.rooms', t: 'text', label: 'Rooms with AC', def: 'All bedrooms, the office and the living areas', help: 'Each room page can change its own unit.' },
        { k: 'ac.outdoor', t: 'text', label: 'Where the outdoor units go', def: 'Together on one outside wall, each on its own bracket, in one column' },
        { k: 'ac.control', t: 'sel', label: 'Control', def: 'smart', opts: O('remote=Remote controls only|smart=Smart Wi-Fi control from the app|ir=Smart IR controllers|wired=Wired thermostats|central=Central touch controller|knx=Through KNX or the smart home') },
        { k: 'ac.drain', t: 'sel', label: 'Condensate drains', def: 'hidden', opts: O('hidden=Hidden in the walls|pump=Condensate pumps|visible=Visible trunking') }
      ] },
      { title: 'Ventilation and air quality', fields: [
        { k: 'vent.fans', t: 'multi', label: 'Exhaust fans (\u0634\u0641\u0627\u0637\u0627\u062a)', def: ['kitchen', 'baths'], opts: O('kitchen=Kitchen|baths=Every bathroom and WC|laundry=Laundry|storage=Storage rooms|garage=Garage') },
        { k: 'vent.fanType', t: 'sel', label: 'Fan type', def: 'wall', opts: O('wall=Wall exhaust fans|ceiling=Ceiling fans with ducts|inline=Silent inline fans|humidity=Fans with humidity sensors') },
        { k: 'vent.fresh', t: 'sel', label: 'Fresh air', def: 'none', opts: O('none=Opening windows|erv=Fresh-air system with heat recovery (ERV)|trickle=Trickle vents in the windows|supply=Supply fans with filters') },
        { k: 'vent.hood', t: 'sel', label: 'Kitchen hood', def: 'outside', opts: O('outside=Ducted outside|recirc=Recirculating with filters') },
        { k: 'air.devices', t: 'multi', label: 'Air devices', opts: O('purifier=Air purifiers|dehum=Dehumidifier|hum=Humidifier|ceilingFans=Ceiling fans|monitors=Air-quality monitors|mosquito=Mosquito traps') }
      ] },
      { title: 'Heating', fields: [
        { k: 'heat.type', t: 'multi', label: 'Heating', opts: O('ufhBath=Underfloor heating in bathrooms|ufhAll=Underfloor heating everywhere|ac=Heating from the AC|radiators=Radiators|towel=Heated towel rails|fireplace=Fireplace|none=No heating') }
      ] },
      { title: 'Hot water', fields: [
        { k: 'water.heater', t: 'sel', label: 'Water heating', def: 'tank', opts: O('tank=Electric tank heater per bathroom|central=One central electric tank|instant=Instant electric heaters at each point|gasInstant=Gas instant heaters|gasBoiler=Gas boiler (central)|solar=Solar with electric backup|heatpump=Heat-pump water heater|undecided=Not decided') },
        { k: 'water.size', t: 'sel', label: 'Tank size', def: '50', opts: O('30=30 litres|50=50 litres|80=80 litres|100=100 litres|150=150 litres|200=200 litres|300=300 litres or more'), show: () => ['tank', 'central', 'solar', 'heatpump'].includes(val('water.heater')) },
        { k: 'water.recirc', t: 'tog', label: 'Hot-water recirculation (hot water at once)', def: false }
      ] }
    ],
    power: [
      { title: 'Electrical boards', fields: [
        { k: 'electrical.board', t: 'text', label: 'Where the electrical board is (or should be)', def: 'Beside the front door' },
        { k: 'electrical.modules', t: 'sel', label: 'Board size', def: '36', opts: O('12=12 modules|18=18 modules|24=24 modules|36=36 modules (3 rows of 12)|48=48 modules|54=54 modules|72=72 modules|two=Two boards|unknown=Not sure') },
        { k: 'electrical.phase', t: 'sel', label: 'Supply', def: 'single', opts: O('single=Single-phase|three=Three-phase|unknown=Not sure') },
        { k: 'electrical.lvBox', t: 'tog', label: 'A smaller box beside it for the internet entry and a slim UPS', def: true },
        { k: 'electrical.protection', t: 'multi', label: 'Protection and metering', def: ['rcd', 'spd'], opts: O('rcd=Earth-leakage protection (RCD or RCBO)|spd=Surge protection|afdd=Arc-fault protection|smart=Smart breakers with energy monitoring|meter=Energy meter on the main line|prepaid=Space for a prepaid meter') }
      ] },
      { title: 'Backup and solar', fields: [
        { k: 'backup.type', t: 'multi', label: 'Backup power', def: ['rackUps'], opts: O('rackUps=UPS for the network rack|lightsUps=UPS for lights, internet and TV|inverter=Inverter with batteries for the whole home|solar=Solar panels|generator=Standby generator with an automatic switch|provision=Wiring ready for a generator') },
        { k: 'backup.solarKw', t: 'sel', label: 'Solar size', def: '5', opts: O('3=3 kW|5=5 kW|8=8 kW|10=10 kW|15=15 kW or more'), show: () => (val('backup.type') || []).includes('solar') },
        { k: 'backup.solarType', t: 'sel', label: 'Solar type', def: 'hybrid', opts: O('ongrid=On-grid (net metering)|hybrid=Hybrid with batteries|offgrid=Off-grid'), show: () => (val('backup.type') || []).includes('solar') }
      ] },
      { title: 'Electric car', fields: [
        { k: 'ev.charger', t: 'sel', label: 'EV charging', def: 'conduit', opts: O('none=Not needed|conduit=Empty conduit now, charger later|7=7.4 kW single-phase wall charger|11=11 kW three-phase|22=22 kW three-phase|two=Two chargers|socket=Industrial socket only') },
        { k: 'ev.location', t: 'text', label: 'Where', def: 'Parking space or garage wall', show: () => val('ev.charger') !== 'none' },
        { k: 'ev.smart', t: 'tog', label: 'Smart charger (schedules, solar charging)', def: true, show: () => !['none', 'conduit', 'socket'].includes(val('ev.charger')) }
      ] },
      { title: 'Sockets and points', fields: [
        { k: 'power.points', t: 'multi', label: 'Points the home needs', def: ['usbc', 'tvpack', 'dedicated'], opts: O('usbc=USB-C sockets by beds and desks|floor=Floor boxes (under the sofa or dining table)|popup=Pop-up sockets in the kitchen worktop|tvpack=TV wall packs (power, data, HDMI conduit)|outdoor=Outdoor waterproof sockets|shaver=Shaver sockets in bathrooms|dedicated=Dedicated circuits for big appliances|smartplugs=Smart plugs|wireless=Wireless chargers in furniture|ev=Socket in the parking') },
        { k: 'power.notes', t: 'area', label: 'Sockets or points you already know you need', ph: 'e.g. a floor socket under the dining table, a socket for a fish tank' }
      ] },
      { title: 'Water', fields: [
        { k: 'water.supply', t: 'multi', label: 'Supply', def: ['mains'], opts: O('mains=Mains water|roofTank=Roof water tank|groundTank=Ground tank|pump=Booster pump (pressure)|well=Well') },
        { k: 'water.treat', t: 'multi', label: 'Treatment', opts: O('filter=Whole-home filter|sink=Filter under the kitchen sink|ro=Reverse-osmosis drinking water|softener=Water softener|uv=UV steriliser') },
        { k: 'water.smart', t: 'multi', label: 'Smart water', opts: O('valve=Smart shut-off valve on the main line|meter=Smart water meter|leak=Leak sensors') }
      ] },
      { title: 'Gas', fields: [
        { k: 'gas.supply', t: 'sel', label: 'Gas supply', def: 'natural', opts: O('natural=Natural gas|bottled=Bottled gas (LPG)|tank=Central gas tank|none=No gas') },
        { k: 'gas.points', t: 'multi', label: 'Gas points', def: ['hob'], opts: O('hob=Hob|heater=Water heater|bbq=Barbecue|dryer=Dryer|fireplace=Fireplace|generator=Generator'), show: () => val('gas.supply') !== 'none' },
        { k: 'gas.safety', t: 'multi', label: 'Gas safety', def: ['detector', 'valve'], opts: O('detector=Gas detector|valve=Automatic shut-off valve|vent=Ventilation grille'), show: () => val('gas.supply') !== 'none' }
      ] },
      { title: 'Laundry', fields: [
        { k: 'laundry.where', t: 'sel', label: 'Where the washing machine goes', def: 'bathroom', opts: O('bathroom=In a closet in a bathroom|kitchen=In the kitchen|laundry=In a laundry room|balcony=On a balcony|roof=On the roof|other=Somewhere else (say on the room page)') }
      ] }
    ],
    network: [
      { title: 'Internet', fields: [
        { k: 'network.internet', t: 'sel', label: 'Internet', def: 'fibre', opts: O('fibre=Fibre to the home|vdsl=VDSL or DSL copper line|mobile=4G or 5G router|satellite=Satellite internet|wireless=Fixed wireless|none=Not connected yet') },
        { k: 'network.backupLine', t: 'sel', label: 'Backup internet', def: 'none', opts: O('none=No backup|mobile=4G or 5G backup with automatic switch-over|second=Second fixed line|satellite=Satellite backup') },
        { k: 'network.isp', t: 'text', label: 'Internet provider, if known', ph: 'Optional' },
        { k: 'network.router', t: 'sel', label: 'Router and Wi-Fi', def: 'prosumer', opts: O("isp=The provider's router only|mesh=Own mesh Wi-Fi system|prosumer=Gateway with ceiling access points (UniFi, Omada or similar)|firewall=Business firewall and access points|undecided=Not decided") }
      ] },
      { title: 'Network rack', fields: [
        { k: 'network.rack', t: 'sel', label: 'Network equipment', def: 'tower', rr: true, opts: O('tower=9U rack in a tall wooden cabinet|wall6=6U wall rack in a cupboard|tech=12U or larger rack in a technical room|box=Small wall box only|none=No rack, just the router') },
        { k: 'network.rackRoom', t: 'text', label: 'Room for the rack', def: 'Office', show: () => val('network.rack') !== 'none' },
        { k: 'network.rackKit', t: 'multi', label: 'In the rack', def: ['patch', 'poe', 'ups', 'nvr'], opts: O('patch=Patch panel|poe=PoE switch|ups=UPS|nvr=Camera recorder|nas=NAS (storage)|server=Small home server|hub=Smart home hub|fan=Cooling fan|pdu=Power strip|shelf=Shelf for the provider router'), show: () => val('network.rack') !== 'none' }
      ] },
      { title: 'Wi-Fi and cabling', fields: [
        { k: 'network.aps', t: 'num', label: 'Ceiling Wi-Fi access points', def: apDefault, min: 0, max: 40, step: 1, help: 'About one for every 60 to 80 m\u00b2 and at least one per floor. The model shows their coverage, and you can switch each one on or off.' },
        { k: 'network.apOutdoor', t: 'num', label: 'Outdoor access points', def: 0, min: 0, max: 12, step: 1 },
        { k: 'network.apPlaces', t: 'area', label: 'Where you want the access points, if you know', ph: 'e.g. end of the bedroom corridor, and the living room' },
        { k: 'network.cable', t: 'sel', label: 'Cabling', def: 'cat6', opts: O('cat6=Cat 6|cat6a=Cat 6A|cat7=Cat 7|fibre=Fibre backbone plus Cat 6A') },
        { k: 'network.wired', t: 'multi', label: 'Wired points', def: ['tvs', 'desks', 'aps', 'cams'], opts: O('tvs=Every TV|desks=Every desk|bedrooms=Every bedroom|aps=Access points|cams=Cameras|consoles=Game consoles|printer=Printer|hub=Smart home hub|intercom=Intercom|outdoor=Outdoor points') }
      ] },
      { title: 'TV, satellite and sound', fields: [
        { k: 'tv.sources', t: 'multi', label: 'TV sources', def: ['satellite', 'streaming'], opts: O('satellite=Satellite dish (Nilesat, Arabsat)|multiswitch=Multiswitch for several TVs|iptv=IPTV from the provider|streaming=Streaming boxes or smart TVs|antenna=Terrestrial antenna|cable=Cable TV') },
        { k: 'tv.dish', t: 'text', label: 'Where the dish goes', def: 'On the roof', show: () => (val('tv.sources') || []).includes('satellite') },
        { k: 'audio.type', t: 'multi', label: 'Sound', opts: O('smart=Smart speakers|multiroom=Multi-room audio|ceiling=In-ceiling speakers|cinema=Home cinema (5.1, 7.1 or Atmos)|outdoor=Outdoor speakers|hifi=Hi-fi or turntable|announce=Speakers for announcements') }
      ] },
      { title: 'Computers and printers', fields: [
        { k: 'devices.printer', t: 'sel', label: 'Printer', def: 'none', opts: O('none=No printer|inkjet=Colour inkjet|laserMono=Mono laser|laserColour=Colour laser|mfp=Multifunction (print, scan, copy)|photo=Photo printer|plotter=Large-format plotter|3d=3D printer') },
        { k: 'devices.printerPlace', t: 'text', label: 'Where the printer goes', def: 'Office', show: () => val('devices.printer') !== 'none' },
        { k: 'devices.list', t: 'multi', label: 'Other devices', opts: O('desktop=Desktop PCs|laptops=Laptops with docks|nas=NAS or backup drive|server=Home server|consoles=Game consoles|vr=VR play area|tablets=Wall tablets|homelab=Home lab') }
      ] }
    ],
    security: [
      { title: 'Front door and entry', fields: [
        { k: 'smart.lock', t: 'sel', label: 'Front door lock', def: 'ezviz', other: true, opts: O('ezviz=EZVIZ DL50FVS face-recognition smart lock|face=Another face-recognition lock|finger=Fingerprint and PIN smart lock|wifi=Wi-Fi smart lock with an app|keypad=Keypad lock|standard=Standard key lock') },
        { k: 'smart.lockExtras', t: 'multi', label: 'Other locks', opts: O('otherDoors=Smart locks on other outside doors|gate=Keypad or card at the gate|garage=Garage door remote and app|safe=Smart safe|cabinet=Smart cabinet locks') },
        { k: 'doors.intercom', t: 'sel', label: 'Intercom or doorbell', def: 'intercom', opts: O('intercom=Video intercom with a screen inside|ip=IP video intercom with a phone app|doorbell=Wi-Fi video doorbell|audio=Audio intercom|building=Building or compound intercom|gate=Gate station at the villa gate|none=None') }
      ] },
      { title: 'Cameras', fields: [
        { k: 'cameras.outdoor', t: 'num', label: 'Outdoor cameras', def: 2, min: 0, max: 64, step: 1 },
        { k: 'cameras.indoor', t: 'num', label: 'Indoor cameras', def: 0, min: 0, max: 64, step: 1, help: 'Cables can be laid now for cameras added later.' },
        { k: 'cameras.type', t: 'sel', label: 'Camera type', def: 'poe', opts: O('poe=Wired PoE cameras|wifi=Wi-Fi cameras|battery=Battery or solar cameras|mixed=Mixed') },
        { k: 'cameras.res', t: 'sel', label: 'Resolution', def: '4mp', opts: O('2mp=Full HD (2 MP)|4mp=2K (4 MP)|8mp=4K (8 MP)') },
        { k: 'cameras.recorder', t: 'sel', label: 'Recording', def: 'nvr', opts: O('nvr=Recorder (NVR) in the rack|cloud=Cloud only|sd=Memory card in each camera|nas=On the NAS|none=No recording') },
        { k: 'cameras.days', t: 'sel', label: 'Keep recordings for', def: '30', opts: O('7=7 days|14=14 days|30=30 days|60=60 days|90=90 days') },
        { k: 'cameras.features', t: 'multi', label: 'Camera features', def: ['colour', 'ai'], opts: O('colour=Colour night vision|audio=Two-way audio|ai=Person and vehicle detection|lpr=Number-plate recognition|siren=Siren and strobe|privacy=Privacy masking indoors|ptz=Pan, tilt and zoom') }
      ] },
      { title: 'Alarm and sensors', fields: [
        { k: 'alarm.type', t: 'sel', label: 'Alarm', def: 'smart', opts: O('none=No alarm|smart=Alarm through the smart home (sensors and siren)|wireless=Wireless alarm kit with an app|wired=Wired alarm panel with keypads|monitored=Monitored by a security company') },
        { k: 'smart.sensors', t: 'multi', label: 'Sensors in the home', def: ['door', 'window', 'leak', 'gas', 'smoke', 'heat', 'motion', 'presence', 'climate', 'siren', 'waterValve', 'gasValve'], opts: SENSORS, help: 'Each room page shows the sensors placed in that room.' },
        { k: 'safety.items', t: 'multi', label: 'Safety', def: ['extinguisher', 'blanket'], opts: O('extinguisher=Fire extinguishers|blanket=Fire blanket in the kitchen|firstaid=First-aid cabinet|gates=Child safety gates|restrictors=Window restrictors|antislip=Anti-slip floors in wet areas|safe=Safe|panic=Panic buttons|sos=SOS or fall alert for elderly people') }
      ] },
      { title: 'Perimeter', show: () => isHouse(), fields: [
        { k: 'perimeter.items', t: 'multi', label: 'Perimeter', opts: O('beams=Perimeter beams|fence=Electric fence|flood=Motion floodlights|gateMotor=Motorised car gate|barrier=Barrier|guard=Guard room|bollards=Bollards') }
      ] }
    ],
    smart: [
      { title: 'Platform', fields: [
        { k: 'smart.platform', t: 'sel', label: 'Smart home system', def: 'ha', other: true, opts: O('ha=Home Assistant (local, works without internet)|smartthings=Samsung SmartThings|google=Google Home|apple=Apple Home|alexa=Amazon Alexa|tuya=Tuya / Smart Life|aqara=Aqara|xiaomi=Xiaomi Home|ewelink=Sonoff eWeLink|shelly=Shelly|homey=Homey|hubitat=Hubitat|knx=KNX (wired, professional)|control4=Control4|crestron=Crestron|loxone=Loxone|savant=Savant|wiser=Schneider Wiser|legrand=Legrand / BTicino|none=No smart home') },
        { k: 'smart.internet', t: 'sel', label: 'Internet and remote control', def: 'local', opts: O('local=Works locally, plus secure control over the internet|cloud=Cloud-based (needs internet)|offline=Fully offline (no control from outside)') },
        { k: 'smart.remote', t: 'sel', label: 'Remote access', def: 'app', opts: O("app=The system's own app|tunnel=Home Assistant Cloud or a secure tunnel|vpn=VPN into the home|none=No remote access"), show: () => val('smart.internet') !== 'offline' },
        { k: 'smart.protocols', t: 'multi', label: 'Technologies', def: ['zigbee', 'wifi', 'matter'], opts: O('zigbee=Zigbee|zwave=Z-Wave|matter=Matter / Thread|wifi=Wi-Fi|ble=Bluetooth|knx=KNX|rf=RF 433 MHz|dali=DALI lighting|modbus=Modbus (AC, solar)') },
        { k: 'smart.voice', t: 'multi', label: 'Voice control', opts: O('alexa=Alexa|google=Google Assistant|siri=Siri|arabic=Arabic voice commands|none=No voice control') },
        { k: 'smart.hub', t: 'text', label: 'Where the hub goes', def: 'In the network rack' },
        { k: 'smart.panels', t: 'sel', label: 'Wall panels', def: 'one', opts: O('none=No wall panel|one=One wall tablet in the living area|each=A small panel on each floor|phone=Phones only') }
      ] },
      { title: 'Switches and motors', fields: [
        { k: 'smart.switches', t: 'sel', label: 'Light switches', def: 'touch', opts: O('touch=Smart touch switches and scene keypads|push=Smart push-button keypads|rotary=Smart rotary dimmers|relays=Standard switches with smart relays behind|standard=Standard switches') },
        { k: 'smart.switchFinish', t: 'sel', label: 'Switch finish', def: 'glassW', opts: O('glassW=White glass|glassB=Black glass|grey=Grey|gold=Gold|wood=Wood look|steel=Brushed steel') },
        { k: 'smart.shutterSwitches', t: 'sel', label: 'Shutter switches', def: 'smart', opts: O('smart=Smart shutter switch by each window, plus whole-home scenes|standard=Standard up and down switches|remote=Remote controls only|none=No motorised shutters') },
        { k: 'smart.shutterScenes', t: 'tog', label: 'Shutters follow scenes (sun, night, away)', def: true },
        { k: 'smart.curtainMotors', t: 'sel', label: 'Curtain and blind motors', def: 'bedrooms', opts: O('none=No curtain motors|bedrooms=Bedrooms only|living=Living areas only|all=Every room with curtains|later=Power points now, motors later') },
        { k: 'smart.curtainTech', t: 'sel', label: 'Motor type', def: 'zigbee', opts: O('zigbee=Zigbee motors|wifi=Wi-Fi motors|matter=Matter / Thread motors|knx=KNX or wired motors|rf=RF motors (Somfy RTS type)|retrofit=Battery robots on existing curtains'), show: () => !['none', 'later'].includes(val('smart.curtainMotors')) }
      ] },
      { title: 'Robots and smart appliances', fields: [
        { k: 'smart.vacuum', t: 'sel', label: 'Robot vacuum', def: 'mop', opts: O('none=None|vacuum=Robot vacuum|mop=Robot vacuum and mop|dock=Robot with a self-emptying, self-washing dock|perFloor=One robot per floor') },
        { k: 'smart.vacuumDock', t: 'text', label: 'Where the robot docks', def: 'Under the stairs, in the laundry or in a cupboard with a socket', show: () => val('smart.vacuum') !== 'none' },
        { k: 'smart.air', t: 'multi', label: 'Smart air', opts: O('purifier=Smart air purifiers|dehum=Smart dehumidifier|fans=Smart fans|diffuser=Scent diffusers') },
        { k: 'smart.appliances', t: 'multi', label: 'Smart appliances', opts: O('washer=Washing machine|dryer=Dryer|dishwasher=Dishwasher|oven=Oven|fridge=Fridge|ac=AC units (Wi-Fi)|heater=Water heater|mower=Robot lawn mower|pool=Pool controller|irrigation=Irrigation controller|kettle=Kettle|coffee=Coffee machine|petfeeder=Pet feeder') },
        { k: 'smart.energy', t: 'tog', label: 'Energy monitoring (see what uses power)', def: true }
      ] },
      { title: 'Automations you want', fields: [
        { k: 'smart.automations', t: 'multi', label: 'Automations', def: ['presence', 'night', 'leak', 'gas', 'away', 'windowAc'], opts: O("presence=Lights follow people|night=Night path lights|morning=Shutters open in the morning|away=Away mode (everything off, alarm on)|leak=A water leak closes the main valve|gas=A gas leak closes the gas valve and starts the fan|door=Alert when a door is left open|windowAc=AC stops when a window opens|energy=Energy-saving schedules|simulation=Presence simulation on holiday|welcome=Welcome home scene|bedtime=Children's bedtime routine|prayer=Prayer time announcements|doorbellTv=Doorbell picture on the TV|garage=Alert when the garage is left open|irrigation=Watering by the weather|solar=Run appliances on solar power"), other: true },
        { k: 'smart.notes', t: 'area', label: 'Smart home notes', ph: 'Devices you already have, things you want to automate' }
      ] }
    ],
    appliances: [
      { title: 'Kitchen', fields: [
        { k: 'eee.kitchenBig', t: 'multi', label: 'Large kitchen appliances', def: ['fridge', 'oven', 'micro', 'hob', 'hood', 'dishwasher'], opts: O('fridge=Fridge-freezer|freezer=Extra freezer|wine=Wine cooler|oven=Built-in oven|oven2=Second oven|steam=Steam oven|micro=Microwave|warming=Warming drawer|hob=Hob|hood=Cooker hood|dishwasher=Dishwasher|coffeeBI=Built-in coffee machine|water=Water dispenser|ice=Ice maker|disposer=Food waste disposer') },
        { k: 'eee.kitchenSmall', t: 'multi', label: 'Small kitchen appliances', def: ['kettle', 'coffee', 'airfryer'], opts: O('kettle=Kettle|toaster=Toaster|coffee=Coffee machine|blender=Blender|mixer=Stand mixer|airfryer=Air fryer|processor=Food processor|juicer=Juicer|rice=Rice cooker|grill=Grill or sandwich maker|robot=Kitchen robot|soda=Sparkling water maker') }
      ] },
      { title: 'Laundry and cleaning', fields: [
        { k: 'eee.laundry', t: 'multi', label: 'Laundry', def: ['washer'], opts: O('washer=Washing machine|dryer=Dryer|combo=Washer-dryer|iron=Steam ironing station|steamer=Garment steamer|carecab=Clothes care cabinet') },
        { k: 'eee.cleaning', t: 'multi', label: 'Cleaning', opts: O('robot=Robot vacuum|stick=Cordless stick vacuum|wetdry=Wet and dry vacuum|steammop=Steam mop|pressure=Pressure washer|window=Window-cleaning robot') }
      ] },
      { title: 'Comfort and personal care', fields: [
        { k: 'eee.comfort', t: 'multi', label: 'Comfort', opts: O('purifier=Air purifiers|dehum=Dehumidifier|fans=Standing fans|heaters=Electric heaters|massage=Massage chair') },
        { k: 'eee.care', t: 'multi', label: 'Personal care', opts: O('hairdryer=Hair dryers|shaver=Shavers|toothbrush=Electric toothbrushes|scale=Smart scales|mirror=Smart mirror') }
      ] },
      { title: 'Entertainment and office', fields: [
        { k: 'eee.ent', t: 'multi', label: 'Entertainment', opts: O('tvs=TVs (sizes on each room page)|soundbar=Soundbars|cinema=Home cinema system|projector=Projector|consoles=Game consoles|speakers=Smart speakers|hifi=Hi-fi|piano=Digital piano') },
        { k: 'eee.office', t: 'multi', label: 'Office', opts: O('printer=Printer|scanner=Scanner|desktop=Desktop PCs|monitors=Extra monitors|nas=NAS|shredder=Shredder|laminator=Laminator') }
      ] },
      { title: 'Outdoor and garage', fields: [
        { k: 'eee.outdoor', t: 'multi', label: 'Outdoor', opts: O('mower=Robot lawn mower|poolrobot=Pool robot|outdoorTv=Outdoor TV|grill=Electric grill|heaters=Patio heaters|fountain=Fountain pump|lights=Garden lights|ev=EV charger') }
      ] },
      { title: 'Notes', fields: [
        { k: 'eee.notes', t: 'area', label: 'Appliances you already own', ph: 'Brand, model and size of anything you will keep, so the model shows it at the right size' }
      ] }
    ],
    delivery: [
      { title: 'The model', fields: [
        { k: 'delivery.lang', t: 'sel', label: 'Language of the labels in the model', def: 'en', opts: O('en=English|ar=Arabic|both=English and Arabic') },
        { k: 'delivery.perFloor', t: 'sel', label: 'Homes on several floors', def: 'each', opts: O('each=One model file per floor|stack=One model with the floors stacked, if possible'), show: () => S.floors.length > 1 },
        { k: 'delivery.file', t: 'text', label: 'File name', def: () => autoFileName(), help: 'Made from the project name. Change it only if you need a specific name.' },
        { k: 'delivery.receive', t: 'sel', label: 'How you want to receive it', def: 'email', opts: O('email=By email|whatsapp=WhatsApp|onedrive=OneDrive or SharePoint link|teams=Teams|usb=USB or in person') },
        { k: 'delivery.deadline', t: 'date', label: 'Needed by', help: 'Optional.' },
        { k: 'delivery.extras', t: 'multi', label: 'Also send me', opts: O('shots=Pictures of each room|video=A walk-through video|bom=A shopping list with quantities|quotes=Questions for contractors|print=Printable plans') }
      ] },
      { title: 'Contact for questions', fields: [
        { k: 'delivery.contactName', t: 'text', label: 'Name' },
        { k: 'delivery.contactPhone', t: 'tel', label: 'Phone or WhatsApp' },
        { k: 'delivery.contactEmail', t: 'email', label: 'Email' },
        { k: 'delivery.contactPref', t: 'sel', label: 'Best way to reach you', def: 'whatsapp', opts: O('whatsapp=WhatsApp|call=Phone call|email=Email|teams=Teams') },
        { k: 'delivery.extra', t: 'area', label: 'Anything else we should know' }
      ] }
    ]
  };
  const FIELD_INDEX = {};
  for (const [step, groups] of Object.entries(FIELDS)) for (const g of groups) for (const f of (g.fields || [])) { f.step = step; f.group = g.title || ''; FIELD_INDEX[f.k] = f; }
