  // ======================================================================================================
  // Output: the brief, its readable copy, the build request, the AI prompt, the package and opening it again
  // ======================================================================================================
  function display(f, v, arg) {
    if (emptyVal(v)) return '';
    const opts = typeof f.opts === 'function' ? f.opts(arg) : (f.opts || []);
    if (f.t === 'sel' || f.t === 'cards') { const o = opts.find((x) => x[0] === v); return o ? o[1] : String(v); }
    if (f.t === 'tog') return v ? 'Yes' : 'No';
    if (f.t === 'multi') return opts.filter((o) => v.indexOf(o[0]) >= 0).map((o) => o[1]).join(', ');
    if (f.t === 'num') { const n = Number(v); return (f.unit === 'm' ? n.toFixed(2) : String(round(n, 2))) + (f.unit ? ' ' + f.unit : ''); }
    return String(v);
  }
  function globalQuestions() {
    const out = [];
    for (const st of STEPS) {
      if (st.show && !st.show()) continue;
      for (const g of (FIELDS[st.id] || [])) {
        if (g.show && !g.show()) continue;
        for (const f of (g.fields || [])) {
          if (!visible(f)) continue;
          const v = val(f.k), source = S.touched[f.k] ? 'answered' : (f.def !== undefined ? 'default' : 'blank');
          let answer = display(f, v);
          const other = S.a[f.k + '.other'];
          if (f.other && other && String(other).trim()) answer = (answer && v !== 'other' ? answer + '; ' : '') + 'other: ' + String(other).trim();
          out.push({ key: f.k, step: st.title, group: f.group, question: f.label, value: v === undefined ? null : v, answer, source, other: other || undefined });
        }
      }
    }
    return out;
  }
  function roomQuestions(r) {
    const out = [];
    for (const s of roomSetsOf(r)) for (const g of RSETS[s]) for (const f of (g.fields || [])) {
      if (!visible(f, r)) continue;
      const v = rv(r, f.k), source = r.t && r.t[f.k] ? 'answered' : (f.def !== undefined ? 'default' : 'blank');
      let answer = display(f, v, r);
      const other = r.o && r.o[f.k + '.other'];
      if (f.other && other && String(other).trim()) answer = (answer && v !== 'other' ? answer + '; ' : '') + 'other: ' + String(other).trim();
      out.push({ key: f.k, group: g.title, question: f.label, value: v === undefined ? null : v, answer, source });
    }
    return out;
  }
  function assignPaths() {
    const map = {}, taken = new Set();
    const fslug = {}; const fs = new Set();
    for (const f of S.floors) { let b = slugify(f.name) || f.kind || 'floor', x = b, n = 2; while (fs.has(x)) x = b + '-' + (n++); fs.add(x); fslug[f.id] = x; }
    const rslug = {}; const rs = new Set();
    for (const r of S.rooms) { let b = slugify(r.name) || 'room', x = b, n = 2; while (rs.has(x)) x = b + '-' + (n++); rs.add(x); rslug[r.id] = x; }
    for (const f of S.files) {
      const e = extOf(f.name);
      let stem = String(f.name || '').replace(/\.[^.]+$/, '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
      if (!stem || /^[-_.]+$/.test(stem)) stem = f.kind === 'plan' ? 'plan' : 'photo';
      const folder = f.kind === 'plan' ? 'floors/' + (fslug[f.floorId] || 'floor') + '/plan' : f.kind === 'room' ? 'rooms/' + (rslug[f.roomId] || 'room') : 'inspiration';
      let p = folder + '/' + stem + (e ? '.' + e : ''), n = 2;
      while (taken.has(p)) p = folder + '/' + stem + '-' + (n++) + (e ? '.' + e : '');
      taken.add(p); map[f.id] = p;
    }
    return { files: map, floors: fslug, rooms: rslug };
  }
  const fileMeta = (f, P) => ({ name: f.name, path: P.files[f.id], type: f.type, size: f.size });
  function nestAnswers() {
    const out = {};
    for (const q of globalQuestions()) { const [grp, ...rest] = q.key.split('.'); (out[grp] = out[grp] || {})[rest.join('.')] = q.value; if (q.other) out[grp][rest.join('.') + 'Other'] = q.other; }
    return out;
  }
  function makeBrief() {
    const P = assignPaths();
    const qs = globalQuestions();
    const ptype = val('project.type');
    const floors = S.floors.map((f, i) => {
      const plans = S.files.filter((x) => x.kind === 'plan' && x.floorId === f.id);
      const m = layoutMetres(f), pp = ppmOf(f);
      return {
        id: f.id, slug: P.floors[f.id], name: f.name, kind: f.kind, kindLabel: kindLabel(f.kind), order: i + 1,
        ceilingM: Number(f.ceiling) || Number(val('heights.ceiling')) || 2.7, notes: f.notes || '',
        plan: {
          files: plans.map((x) => fileMeta(x, P)), primary: f.planFile ? P.files[f.planFile] : null,
          scale: f.scale && f.scale.m ? { file: P.files[f.scale.file], p1: f.scale.p1, p2: f.scale.p2, lengthM: f.scale.m, pxPerM: round(pp.src === 'line' ? pp.ppm : 0, 3) } : null,
          estimatedPxPerM: f.layout && f.layout.ppmEst ? round(f.layout.ppmEst, 3) : null,
          knownDimension: f.knownDim || '', north: f.north, northDeg: f.north === 'angle' ? Number(f.northDeg) || 0 : null,
          annotated: f.layout || f.scale ? 'floors/' + P.floors[f.id] + '/plan-annotated.png' : null
        },
        layout: m ? { file: 'floors/' + P.floors[f.id] + '/layout.json', sizeM: m.sizeM, scale: m.scale.source, walls: m.tables.WALLS.length, doors: m.tables.DOORS.length, windows: m.tables.WINDOWS.length, roomAreas: m.rooms.length } : (f.layout ? { file: 'floors/' + P.floors[f.id] + '/layout.json', note: 'Layout in plan pixels only: no scale line or estimate, so no metres yet' } : null),
        rooms: roomsOf(f.id).map((r) => r.id)
      };
    });
    const rooms = S.rooms.map((r) => {
      const f = floorById(r.floorId), g = f && f.layout && f.layout.regions.find((x) => x.roomId === r.id);
      const use = rtOf(r.type).use, picked = rv(r, 'moods') || [];
      return {
        id: r.id, slug: P.rooms[r.id], name: r.name, type: r.type, typeLabel: typeLabel(r.type), floorId: r.floorId, floor: f ? f.name : '',
        lightingUse: use, moods: (MOODS[use] || []).filter((m) => picked.includes(m[0])).map((m) => ({ id: m[0], name: m[1], light: m[2] })),
        onPlan: g ? { area: f.layout.regions.indexOf(g) + 1, areaM2: regionAreaM2(f, g) ? round(regionAreaM2(f, g), 2) : null, dims: regionDimsM(f, g) || null } : null,
        options: roomQuestions(r),
        photos: S.files.filter((x) => x.kind === 'room' && x.roomId === r.id).map((x) => P.files[x.id])
      };
    });
    const b = {
      schema: 'apartment-brief/2', app: 'Home 3D model brief ' + APP_VERSION, status: S.status === 'final' ? 'final' : 'draft', version: '2.0',
      createdAt: S.created, updatedAt: S.updated, finalizedAt: S.finalizedAt,
      project: {
        name: String(val('project.name') || ''), slug: projSlug(), fileName: modelFileName(), type: ptype, typeLabel: (PTYPES.find((x) => x[0] === ptype) || ['', ''])[1],
        location: val('project.location') || '', country: val('project.country') || '', owner: val('project.owner') || '', architect: val('project.architect') || '',
        areaM2: val('project.areaM2') || null, plotM2: isHouse() ? (val('project.plotM2') || null) : null, stage: val('project.stage'), goals: val('project.goal') || [],
        budget: val('project.budget'), moveIn: val('project.moveIn') || '', floors: S.floors.length, modelPerFloor: S.floors.length > 1 ? val('delivery.perFloor') : null,
        language: val('delivery.lang')
      },
      outdoor: { spaces: outdoorSel(), labels: OUTDOOR.filter((o) => outdoorSel().includes(o[0])).map((o) => o[1]) },
      floors, rooms, answers: nestAnswers(), questions: qs,
      assumptions: qs.filter((q) => q.source === 'default').map((q) => q.step + ' \u203a ' + q.question + ': ' + q.answer),
      roomAssumptions: S.rooms.map((r) => ({ room: r.name, defaults: roomQuestions(r).filter((q) => q.source === 'default').length })),
      openPoints: allIssues().map((i) => ({ level: i.level === 'bad' ? 'missing' : 'check', page: i.pageTitle, text: i.text })),
      inspiration: S.files.filter((x) => x.kind === 'inspiration').map((x) => fileMeta(x, P)),
      appState: { a: S.a, touched: S.touched, floors: S.floors, rooms: S.rooms, files: S.files.map((x) => Object.assign({}, x, { path: P.files[x.id] })), created: S.created, status: S.status, finalizedAt: S.finalizedAt, autoFloors: S.autoFloors }
    };
    return b;
  }
  const mdEsc = (s) => String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
  function makeBriefMd(b) {
    const L = [];
    L.push('# ' + (b.project.name || 'Home') + ': owner brief', '');
    L.push('**Status:** ' + (b.status === 'final' ? 'confirmed by the owner on ' + fmtDate(b.finalizedAt) : 'draft, not confirmed yet') + '  ', '**Made with:** ' + b.app + ', ' + fmtDate(b.updatedAt), '');
    L.push('## Property', '', '| | |', '|---|---|');
    for (const q of b.questions.filter((x) => x.key.startsWith('project.') || x.key.startsWith('house.') || x.key.startsWith('outdoor.'))) if (q.answer) L.push('| ' + mdEsc(q.question) + ' | ' + mdEsc(q.answer) + (q.source === 'default' ? ' *(default)*' : '') + ' |');
    L.push('');
    for (const f of b.floors) {
      L.push('## ' + f.name + ' (' + f.kindLabel + ')', '');
      L.push('- Plan: ' + (f.plan.primary || 'not attached') + (f.plan.annotated ? '; annotated: ' + f.plan.annotated : ''));
      L.push('- Scale: ' + (f.plan.scale ? 'line of ' + f.plan.scale.lengthM.toFixed(2) + ' m' : f.plan.estimatedPxPerM ? 'estimated from the wall thickness' : f.plan.knownDimension ? 'known length: ' + f.plan.knownDimension : 'not given') + '; north: ' + f.plan.north);
      if (f.layout) L.push('- Layout: ' + f.layout.file + (f.layout.sizeM ? ' (about ' + f.layout.sizeM[0] + ' \u00d7 ' + f.layout.sizeM[1] + ' m, ' + f.layout.walls + ' walls, ' + f.layout.doors + ' doors, ' + f.layout.windows + ' windows)' : ''));
      if (f.notes) L.push('- Notes: ' + f.notes);
      L.push('');
      for (const r of b.rooms.filter((x) => x.floorId === f.id)) {
        L.push('### ' + r.name + ' \u00b7 ' + r.typeLabel + (r.onPlan && r.onPlan.areaM2 ? ' \u00b7 about ' + r.onPlan.areaM2.toFixed(1) + ' m\u00b2' : ''), '');
        const answered = r.options.filter((q) => q.answer);
        L.push('| Question | Answer |', '|---|---|');
        for (const q of answered) L.push('| ' + mdEsc(q.question) + ' | ' + mdEsc(q.answer) + (q.source === 'default' ? ' *(default)*' : '') + ' |');
        if (r.moods.length) L.push('| Moods | ' + mdEsc(r.moods.map((m) => m.name + ' (' + m.light + ')').join('; ')) + ' |');
        L.push('');
      }
    }
    const steps = {};
    for (const q of b.questions) { if (/^(project|house|outdoor)\./.test(q.key)) continue; (steps[q.step] = steps[q.step] || []).push(q); }
    for (const [st, qs] of Object.entries(steps)) {
      const rows = qs.filter((q) => q.answer);
      if (!rows.length) continue;
      L.push('## ' + st, '', '| Question | Answer |', '|---|---|');
      for (const q of rows) L.push('| ' + mdEsc(q.question) + ' | ' + mdEsc(q.answer) + (q.source === 'default' ? ' *(default)*' : '') + ' |');
      L.push('');
    }
    if (b.openPoints.length) { L.push('## Open points', ''); for (const o of b.openPoints) L.push('- **' + (o.level === 'missing' ? 'Missing' : 'Check') + '** (' + o.page + '): ' + o.text); L.push(''); }
    return L.join('\n') + '\n';
  }
  const MODEL_FEATURES = [
    'one self-contained HTML file with an interactive 3D view (orbit, pan, zoom, top view, walk-through camera per room) built with Three.js',
    'walls, doors (with swing), windows, shutters, ceilings, floors and joinery at true size in metres',
    'furniture for every room from its answers, with a style selector that swaps the furniture style per room',
    'lighting with moods per room; the light colour follows the mood (warm for sleeping, neutral for work, amber night lights)',
    'electrical boards, switches and sockets; AC indoor and outdoor units; exhaust fans',
    'the network rack as its own zoomable 3D view with real devices, cabling, Wi-Fi access points with coverage that recalculates when you switch each access point on or off',
    'cameras with their coverage, the smart lock, door viewer or intercom, and every sensor',
    'layers that can be switched on and off, a component list with quantities and CSV export, and a Help panel listing every assumption and open question'
  ];
  function makeHandoff(b) {
    const base = 'projects/' + b.project.slug;
    const fl = b.floors.filter((f) => f.rooms.length || f.plan.primary);
    const names = b.floors.length > 1 && b.project.modelPerFloor !== 'stack' ? fl.map((f) => b.project.fileName.replace(/(-3D-Model)/i, '-' + (f.slug || 'floor') + '$1')) : [b.project.fileName];
    const L = [];
    L.push('# Build request: ' + (b.project.name || 'Home') + ' 3D model', '');
    L.push('- **Brief:** `' + base + '/brief.json` (format `apartment-brief/2`), status **' + b.status + '**' + (b.finalizedAt ? ', confirmed ' + fmtDate(b.finalizedAt) : ''));
    L.push('- **Property:** ' + b.project.typeLabel + (b.project.location ? ', ' + b.project.location : '') + ' \u00b7 ' + plural(b.floors.length, 'floor') + ' \u00b7 ' + plural(b.rooms.length, 'room'));
    L.push('- **Deliver:** ' + names.map((n) => '`' + n + '`').join(', '));
    L.push('- **Language of the labels:** ' + ({ en: 'English', ar: 'Arabic', both: 'English and Arabic' })[b.project.language || 'en'], '');
    L.push('## Steps for the coding agent', '');
    L.push('1. Read `AGENTS.md` and `SKILL.md` at the root of the apartment-3d-model kit. They hold the house rules, the template and the tests.');
    L.push('2. Run `python3 scripts/brief_check.py ' + base + '`. Stop and ask the owner about every blocker; list every check as an assumption.');
    L.push('3. For each floor, start from `floors/<floor>/layout.json`: its `tables` (WALLS, WINDOWS, DOORS, ROOMS, FLOORS, CEILINGS) are in metres, read from the plan and corrected by the owner, with the door and window openings already cut out of the walls. Compare them with `plan-annotated.png` and the plan itself before you trust them; the scale source is stated in the file.');
    L.push('4. Copy `assets/template.html` to the delivery file, apply the tables with `node scripts/layout_io.js apply`, and run `python3 scripts/check_gaps.py` until every floor area belongs to exactly one room.');
    L.push('5. Furnish and equip every room from `rooms[].options`, then the whole-home systems from `answers` (lighting and moods, climate, power, network, security, smart home, appliances). Keep the defaults the owner accepted; they are listed as assumptions.');
    L.push('6. Test with `scripts/render_test.js` (no console errors, the shots look right), then list every assumption and open question in the Help panel of the model and in your reply.', '');
    L.push('## What the model must have', '');
    for (const x of MODEL_FEATURES) L.push('- ' + x.charAt(0).toUpperCase() + x.slice(1) + '.');
    L.push('', '## Floors', '');
    for (const f of b.floors) L.push('- **' + f.name + '** (' + f.kindLabel + '): ' + plural(f.rooms.length, 'room') + (f.layout && f.layout.sizeM ? ', about ' + f.layout.sizeM[0] + ' \u00d7 ' + f.layout.sizeM[1] + ' m' : '') + (f.plan.primary ? '; plan `' + f.plan.primary + '`' : '; no plan'));
    if (b.openPoints.length) { L.push('', '## Open points from the app', ''); for (const o of b.openPoints) L.push('- ' + (o.level === 'missing' ? '**Missing:** ' : 'Check: ') + o.page + ': ' + o.text); }
    L.push('');
    return L.join('\n');
  }
  function makePrompt(b) {
    const L = [];
    L.push('Build an interactive 3D model of a home as one self-contained HTML file.', '');
    L.push('Attached: brief.json (the owner\u2019s answers, format apartment-brief/2), BRIEF.md (the same answers for people), the plan of each floor, plan-annotated.png (the layout the owner checked, drawn on the plan) and layout.json per floor (walls, doors, windows and room areas in metres, x east, z south, origin at the outer north-west corner).', '');
    L.push('Home: ' + (b.project.name || 'Home') + ', ' + b.project.typeLabel + (b.project.location ? ' in ' + b.project.location : '') + ', ' + plural(b.floors.length, 'floor') + ', ' + plural(b.rooms.length, 'room') + '.', '');
    L.push('The model must have:');
    for (const x of MODEL_FEATURES) L.push('- ' + x + ';');
    L.push('', 'Rules:');
    L.push('- Use the layout tables as the starting geometry and check them against the plan images. Every floor area belongs to exactly one room.');
    L.push('- Furnish each room from rooms[].options. Never put curtains in kitchens or bathrooms. Exhaust fans go in the kitchen and every bathroom and WC unless the brief says otherwise.');
    L.push('- Light colours follow the moods: warm for sleep, neutral for work and study, amber night lights.');
    L.push('- Electricity, gas and AC are indicative; say that a licensed engineer designs the final installation.');
    L.push('- Do not invent facts: list every assumption and open question in a Help panel inside the model.');
    L.push('- Name the file ' + b.project.fileName + (b.floors.length > 1 && b.project.modelPerFloor !== 'stack' ? ', one file per floor with the floor name added' : '') + '.');
    if (b.openPoints.length) { L.push('', 'Open points the owner left:'); for (const o of b.openPoints) L.push('- ' + o.page + ': ' + o.text); }
    return L.join('\n') + '\n';
  }

  // ---------- zip ----------
  const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let j = 0; j < 8; j++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function makeZip(entries) {
    const enc = new TextEncoder(), parts = [], central = [], d = new Date();
    const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    let off = 0;
    for (const e of entries) {
      const name = enc.encode(e.path), data = e.data, crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, time, true); lh.setUint16(12, date, true); lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true);
      lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
      ch.setUint16(12, time, true); ch.setUint16(14, date, true); ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
      ch.setUint16(28, name.length, true); ch.setUint16(30, 0, true); ch.setUint16(32, 0, true); ch.setUint16(34, 0, true); ch.setUint16(36, 0, true); ch.setUint32(38, 0, true); ch.setUint32(42, off, true);
      central.push(new Uint8Array(ch.buffer), name);
      off += 30 + name.length + data.length;
    }
    const size = central.reduce((a, b) => a + b.length, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true); end.setUint32(12, size, true); end.setUint32(16, off, true);
    return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
  }
  async function readZip(buf) {
    const u8 = new Uint8Array(buf), dv = new DataView(buf), dec = new TextDecoder();
    let eo = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65558); i--) if (dv.getUint32(i, true) === 0x06054b50) { eo = i; break; }
    if (eo < 0) throw new Error('this is not a zip file');
    const n = dv.getUint16(eo + 10, true); let p = dv.getUint32(eo + 16, true);
    const out = [];
    for (let i = 0; i < n; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('the zip file is damaged');
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      const name = dec.decode(u8.subarray(p + 46, p + 46 + nl));
      p += 46 + nl + xl + cl;
      if (name.endsWith('/')) continue;
      const start = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), raw = u8.subarray(start, start + csize);
      let data;
      if (method === 0) data = raw.slice();
      else if (method === 8) {
        if (typeof DecompressionStream === 'undefined') throw new Error('this browser cannot open compressed zip files; use the package exactly as downloaded');
        data = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      } else throw new Error('unsupported zip compression');
      out.push({ name, data });
    }
    return out;
  }
  async function buildPackage() {
    const b = makeBrief(), base = 'projects/' + b.project.slug + '/', enc = new TextEncoder(), entries = [], missing = [];
    const P = assignPaths();
    entries.push({ path: base + 'brief.json', data: enc.encode(JSON.stringify(b, null, 2) + '\n') });
    entries.push({ path: base + 'BRIEF.md', data: enc.encode(makeBriefMd(b)) });
    entries.push({ path: base + 'HANDOFF.md', data: enc.encode(makeHandoff(b)) });
    entries.push({ path: base + 'PROMPT.md', data: enc.encode(makePrompt(b)) });
    for (const f of S.floors) {
      const fdir = base + 'floors/' + P.floors[f.id] + '/';
      if (f.layout) {
        const m = layoutMetres(f);
        const doc = { schema: 'apartment-layout/1', floor: f.name, plan: P.files[f.layout.fileId] || null, readAt: f.layout.at, editedByOwner: !!f.layout.edited, metres: m, pixels: { image: [f.layout.imgW, f.layout.imgH], walls: f.layout.walls.map((w) => w.r), openings: f.layout.openings.map((o) => ({ kind: o.kind, rect: o.r, outside: o.ext })), areas: f.layout.regions.map((g, i) => ({ area: i + 1, room: g.roomId && roomById(g.roomId) ? roomById(g.roomId).name : null, parts: g.parts })) } };
        entries.push({ path: fdir + 'layout.json', data: enc.encode(JSON.stringify(doc, null, 2) + '\n') });
      }
      if ((f.layout || f.scale) && f.planFile && BLOBS.has(f.planFile) && isImg(fileById(f.planFile))) { const png = await annotatedPng(f); if (png) entries.push({ path: fdir + 'plan-annotated.png', data: png }); }
    }
    for (const f of S.files) {
      const blob = BLOBS.get(f.id);
      if (!blob) { missing.push(f.name); continue; }
      entries.push({ path: base + P.files[f.id], data: new Uint8Array(await blob.arrayBuffer()) });
    }
    return { blob: makeZip(entries), missing, brief: b, paths: entries.map((e) => e.path) };
  }
  function downloadBlob(blob, name) {
    const a = h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  async function copyText(text, done) {
    try { await navigator.clipboard.writeText(text); toast(done); return; } catch (e) { /* fall back */ }
    const ta = h('textarea', { style: 'position:fixed;opacity:0' }); ta.value = text; document.body.append(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove(); toast(ok ? done : 'Copy did not work here. Select the text and copy it by hand.');
  }

  // ---------- review ----------
  STEP_RENDER.review = (host) => {
    const all = allIssues(), bad = all.filter((i) => i.level === 'bad'), warn = all.filter((i) => i.level === 'warn');
    const ic = h('div', { class: 'card' }, h('div', { class: 'sumhead' }, h('h2', null, 'What is left'), h('span', { class: 'badge ' + (bad.length ? 'bad' : warn.length ? 'warn' : 'ok') }, bad.length ? plural(bad.length, 'required item') : warn.length ? plural(warn.length, 'item') + ' to check' : 'Ready')));
    if (!all.length) ic.append(h('p', null, 'Every required answer is in, and nothing is left to check.'));
    else {
      const ul = h('ul', { class: 'issues' });
      for (const i of bad.concat(warn)) ul.append(h('li', { class: i.level }, h('span', null, h('b', null, (i.level === 'bad' ? 'Required \u00b7 ' : 'Check \u00b7 ') + i.pageTitle + ': '), i.text.replace(/^Recommended: /, '')), h('button', { class: 'btn small', type: 'button', onclick: () => { go(i.page); setTimeout(() => focusIssue(i), 80); } }, 'Go')));
      ic.append(ul);
      if (!bad.length) ic.append(h('p', { class: 'help' }, 'Items to check do not block the brief. Whatever you leave is listed as an open point for the designer.'));
    }
    host.append(ic);
    // summary
    const sc = h('div', { class: 'card' }, h('h2', null, 'Summary'));
    const tP = h('table', { class: 'sum' }, h('tbody', null,
      [['Home', val('project.name') || '\u2014'], ['Type', (PTYPES.find((x) => x[0] === val('project.type')) || ['', ''])[1]], ['Location', [val('project.location'), val('project.country')].filter(Boolean).join(', ') || '\u2014'], ['Floors', S.floors.map((f) => f.name).join(', ')], ['Outdoor', OUTDOOR.filter((o) => outdoorSel().includes(o[0])).map((o) => o[1]).join(', ') || 'None'], ['Style', (STYLES.find((s) => s[0] === val('look.style')) || ['', ''])[1]], ['Model file', modelFileName()]].map(([k, v]) => h('tr', null, h('th', null, k), h('td', null, v)))));
    sc.append(tP);
    for (const f of S.floors) {
      const rows = roomsOf(f.id);
      sc.append(h('h3', null, f.name + ' \u00b7 ' + floorSummary(f)));
      if (!rows.length) { sc.append(h('p', { class: 'muted' }, 'No rooms.')); continue; }
      const t = h('table', { class: 'sum rooms' }, h('thead', null, h('tr', null, h('th', null, 'Room'), h('th', null, 'Type'), h('th', null, 'Size'), h('th', null, 'Key choices'))));
      const tb = h('tbody');
      for (const r of rows) {
        const g = f.layout && f.layout.regions.find((x) => x.roomId === r.id), a = g ? regionAreaM2(f, g) : null;
        const keys = ['bed.size', 'seat.type', 'table.seats', 'k.layout', 'b.shower', 'o.desks', 'tv', 'ac', 'curtains'].filter((k) => roomFieldIndex(r)[k] && visible(roomFieldIndex(r)[k], r));
        const txt = keys.map((k) => display(roomFieldIndex(r)[k], rv(r, k), r)).filter((x) => x && !/^(No TV|Not needed|None)/.test(x)).slice(0, 4).join(' \u00b7 ');
        tb.append(h('tr', null, h('td', null, h('button', { class: 'linkbtn strong', type: 'button', onclick: () => go('room:' + r.id) }, r.name || 'Unnamed room')), h('td', null, typeLabel(r.type)), h('td', null, a ? a.toFixed(1) + ' m\u00b2' : (rv(r, 'size') || '\u2014')), h('td', null, txt)));
      }
      t.append(tb); sc.append(h('div', { class: 'scroll' }, t));
    }
    const asm = globalQuestions().filter((q) => q.source === 'default');
    if (asm.length) sc.append(h('details', { class: 'more' }, h('summary', null, plural(asm.length, 'default') + ' you kept for the whole home (listed as assumptions)'), h('ul', { class: 'asm' }, asm.map((q) => h('li', null, q.step + ' \u203a ' + q.question + ': ', h('b', null, q.answer || '\u2014'))))));
    host.append(sc);
    // confirm and send
    const cc = h('div', { class: 'card' }, h('h2', null, 'Confirm and send'));
    const fin = h('input', { type: 'checkbox', id: 'finalCheck' }); fin.checked = S.status === 'final';
    fin.disabled = bad.length > 0 && S.status !== 'final';
    fin.addEventListener('change', () => { S.status = fin.checked ? 'final' : 'draft'; S.finalizedAt = fin.checked ? nowIso() : null; save(); renderPage({ keepScroll: true }); });
    cc.append(h('label', { class: 'final', for: 'finalCheck' }, fin, h('span', null, 'I checked the answers. Build the model from this brief.', bad.length ? h('span', { class: 'help' }, ' Fill in the required items first.') : null)));
    const name = projSlug() + '-brief-' + (S.status === 'final' ? 'final' : 'draft') + '.zip';
    const stat = h('p', { class: 'help', role: 'status' });
    const dl = h('button', { class: 'btn primary', type: 'button' }, 'Download the package (.zip)');
    dl.addEventListener('click', async () => { dl.disabled = true; stat.textContent = 'Preparing the package\u2026'; try { const p = await buildPackage(); downloadBlob(p.blob, name); stat.textContent = 'Downloaded ' + name + ' (' + fmtBytes(p.blob.size) + ', ' + plural(p.paths.length, 'file') + ').' + (p.missing.length ? ' Not included because they are no longer on this device: ' + p.missing.join(', ') + '.' : ''); } catch (e) { stat.textContent = 'Could not prepare the package: ' + e.message; } dl.disabled = false; });
    const acts = h('div', { class: 'actions' }, dl,
      h('button', { class: 'btn', type: 'button', onclick: () => copyText(makePrompt(makeBrief()), 'The AI prompt is copied. Paste it with the package files.') }, 'Copy the AI prompt'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => downloadBlob(new Blob([JSON.stringify(makeBrief(), null, 2)], { type: 'application/json' }), projSlug() + '-brief.json') }, 'Download the answers only (.json)'));
    cc.append(acts, stat);
    if (CFG.sendTo && CFG.sendTo.email) {
      const subj = 'Home 3D model brief: ' + (val('project.name') || 'my home');
      const body = 'Hello ' + (CFG.sendTo.name || '') + ',\n\nPlease find attached the package for my home (' + name + ').\n\n' + (val('delivery.contactName') ? 'Contact: ' + val('delivery.contactName') + ' ' + (val('delivery.contactPhone') || '') + '\n' : '');
      cc.append(h('div', { class: 'sendto' }, h('p', null, 'Send the package to ', h('b', null, [CFG.sendTo.name, CFG.sendTo.email].filter(Boolean).join(', ')), '. Download it first, then attach it to the email.', CFG.sendTo.note ? ' ' + CFG.sendTo.note : ''), h('a', { class: 'btn', href: 'mailto:' + encodeURIComponent(CFG.sendTo.email) + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body) }, 'Write the email')));
    }
    if (CFG.buildService && CFG.buildService.enabled && CFG.buildService.endpoint) cc.append(serviceBox(name));
    cc.append(h('details', { class: 'more' }, h('summary', null, 'See the build request and the AI prompt'), h('p', { class: 'help' }, 'The package holds both. The build request is for the coding agent that works with the 3D model kit; the prompt is for any AI assistant you give the files to.'), h('h3', null, 'Build request'), h('textarea', { class: 'prompt', readonly: true }, makeHandoff(makeBrief())), h('h3', null, 'AI prompt'), h('textarea', { class: 'prompt', readonly: true }, makePrompt(makeBrief()))));
    host.append(cc);
  };
  function serviceBox(name) {
    const box = h('div', { class: 'service' }, h('h3', null, CFG.buildService.label || 'Send to the 3D build service'), h('p', { class: 'help' }, 'Uploads the package to the build service of the person who shared this app with you. The 3D model link appears here when it is ready.'));
    const st = h('p', { role: 'status' }), btn = h('button', { class: 'btn primary', type: 'button' }, 'Send the package');
    btn.addEventListener('click', async () => {
      if (S.status !== 'final' && !confirm('The brief is not confirmed yet. Send it anyway?')) return;
      btn.disabled = true; st.textContent = 'Preparing the package\u2026';
      try {
        const p = await buildPackage();
        const ep = CFG.buildService.endpoint.replace(/\/+$/, '');
        const hdr = { 'Content-Type': 'application/zip', 'X-Brief-Name': name, 'X-Brief-Status': p.brief.status };
        if (CFG.buildService.token) hdr.Authorization = 'Bearer ' + CFG.buildService.token;
        st.textContent = 'Sending ' + fmtBytes(p.blob.size) + '\u2026';
        const res = await fetch(ep + '/api/briefs', { method: 'POST', headers: hdr, body: p.blob });
        if (!res.ok) throw new Error('the service answered ' + res.status);
        const j = await res.json();
        S.lastJob = { id: j.id, at: nowIso(), statusUrl: j.statusUrl || (ep + '/api/briefs/' + encodeURIComponent(j.id)) }; save();
        st.textContent = 'Sent. Job ' + j.id + ': ' + (j.status || 'queued') + '.';
        poll(S.lastJob.statusUrl, st, 0);
      } catch (e) { st.textContent = 'Could not send: ' + e.message + '. Download the package and send it by email instead.'; btn.disabled = false; }
    });
    box.append(btn, st);
    return box;
  }
  async function poll(url, st, n) {
    if (!st.isConnected || n > 360) return;
    try {
      const hdr = CFG.buildService.token ? { Authorization: 'Bearer ' + CFG.buildService.token } : {};
      const j = await (await fetch(url, { headers: hdr })).json();
      if (j.status === 'done' && j.modelUrl) { st.textContent = ''; st.append('Your 3D model is ready. ', h('a', { href: j.modelUrl, target: '_blank', rel: 'noopener' }, 'Open the model')); return; }
      if (j.status === 'failed') { st.textContent = 'The build failed: ' + (j.message || 'no reason given') + '.'; return; }
      st.textContent = 'Building: ' + (j.message || j.status || 'in progress') + '\u2026';
    } catch (e) { st.textContent = 'Waiting for the build service\u2026'; }
    setTimeout(() => poll(url, st, n + 1), 5000);
  }

  // ---------- open a saved brief or package; start over ----------
  async function resetAll() {
    for (const u of URLS.values()) URL.revokeObjectURL(u);
    URLS.clear(); BLOBS.clear(); IMGS.clear();
    await DB.clear();
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    S = blank();
    for (const k of Object.keys(ED)) delete ED[k];
    for (const k of Object.keys(HIST)) delete HIST[k];
  }
  const V1_TYPES = { entry: 'entry', reception: 'reception', living: 'living', dining: 'dining', kitchen: 'kitchen', master: 'master', bedroom: 'bedroom', kids: 'kids', guest: 'guest', office: 'office', dressing: 'dressing', bath: 'bath', ensuite: 'ensuite', wc: 'wc', laundry: 'laundry', corridor: 'corridor', storage: 'storage', maid: 'maid', outdoor: 'terrace', other: 'other' };
  const V1_KEYS = { 'project.areaM2': 'project.areaM2', 'project.owner': 'project.owner', 'project.location': 'project.location', 'project.architect': 'project.architect', 'project.notes': 'house.notes', 'doors.special': 'doors.special', 'windows.notes': 'windows.notes', 'look.notes': 'look.notes', 'electrical.board': 'electrical.board', 'ac.rooms': 'ac.rooms', 'ac.outdoor': 'ac.outdoor', 'network.rackRoom': 'network.rackRoom', 'network.apPlaces': 'network.apPlaces', 'smart.notes': 'smart.notes', 'delivery.extra': 'delivery.extra', 'plan.changes': 'plan.changes', 'heights.bulkheads': 'heights.bulkheads' };
  async function importV1(brief, entries, base) {
    S.created = brief.createdAt || S.created;
    for (const q of (brief.questions || [])) {
      if (q.source !== 'answered') continue;
      const k = V1_KEYS[q.key] || (FIELD_INDEX[q.key] ? q.key : null);
      if (!k) continue;
      const f = FIELD_INDEX[k];
      if (f.opts && (f.t === 'sel' || f.t === 'cards') && !optsOf(f, GCTX).some((o) => o[0] === q.value)) continue;
      S.a[k] = q.value; S.touched[k] = true;
    }
    if (brief.project && brief.project.name) { S.a['project.name'] = brief.project.name; S.touched['project.name'] = true; }
    if (brief.project && brief.project.type && PTYPES.some((p) => p[0] === brief.project.type)) { S.a['project.type'] = brief.project.type; S.touched['project.type'] = true; }
    const od = brief.project && brief.project.outdoor; if (od && od !== 'none') { S.a['outdoor.spaces'] = [od]; S.touched['outdoor.spaces'] = true; }
    const fl = newFloor('main', 'Apartment'); S.floors = [fl]; S.autoFloors = false;
    const idOf = {};
    let lost = 0;
    const metas = (brief.plan && brief.plan.files || []).map((f) => Object.assign({}, f, { kind: 'plan', floorId: fl.id })).concat((brief.inspiration || []).map((f) => Object.assign({}, f, { kind: 'inspiration' })));
    for (const m of metas) {
      const id = uid(); idOf[m.path] = id;
      const rec = { id, name: m.name, type: m.type || guessType(m.name), size: m.size || 0, kind: m.kind, floorId: m.floorId, added: nowIso() };
      const ent = entries && entries.find((e) => e.name === base + m.path);
      if (ent) { const blob = new Blob([ent.data], { type: rec.type }); BLOBS.set(id, blob); await DB.put({ id, blob, name: rec.name, type: rec.type }); rec.size = blob.size; } else { rec.missing = true; lost++; }
      S.files.push(rec);
    }
    fl.planFile = (brief.plan && idOf[brief.plan.primary]) || ((S.files.find((f) => f.kind === 'plan' && isImg(f)) || S.files.find((f) => f.kind === 'plan') || {}).id || null);
    const sc = brief.plan && brief.plan.scale; if (sc && idOf[sc.file]) fl.scale = { file: idOf[sc.file], p1: sc.p1, p2: sc.p2, m: sc.lengthM };
    if (brief.plan) { fl.north = ['up', 'right', 'down', 'left', 'angle', 'unknown'].includes(brief.plan.north) ? brief.plan.north : 'up'; fl.northDeg = brief.plan.northDeg || 0; fl.knownDim = brief.plan.knownDimension || ''; }
    for (const r of (brief.rooms || [])) {
      let t = V1_TYPES[r.type] || 'other';
      if (r.type === 'outdoor') { const n = String(r.name || '').toLowerCase(); t = /garden|yard/.test(n) ? 'garden' : /balcon/.test(n) ? 'balcony' : /roof/.test(n) ? 'roof' : 'terrace'; }
      const o = {}, tt = {};
      if (r.usedBy) { o.usedBy = r.usedBy; tt.usedBy = true; }
      if (r.size) { o.size = r.size; tt.size = true; }
      if (r.mustHave) { o.must = r.mustHave; tt.must = true; }
      if (r.notes) { o.notes = r.notes; tt.notes = true; }
      if (r.floor && r.floorSource === 'answered' && FLOOR_OPTS.some((x) => x[0] === r.floor)) { o.floor = r.floor; tt.floor = true; }
      S.rooms.push({ id: uid(), floorId: fl.id, name: r.name || '', type: t, o, t: tt, regionId: null, pin: r.pin && idOf[r.pin.file] ? { x: r.pin.x, y: r.pin.y } : null, guessed: false });
    }
    return lost;
  }
  async function importFile(file) {
    try {
      let brief = null, entries = null, base = '';
      if (/\.json$/i.test(file.name) || file.type === 'application/json') brief = JSON.parse(await file.text());
      else {
        entries = await readZip(await file.arrayBuffer());
        const be = entries.find((e) => /(^|\/)brief\.json$/.test(e.name));
        if (!be) throw new Error('there is no brief.json inside this zip');
        base = be.name.slice(0, be.name.length - 'brief.json'.length);
        brief = JSON.parse(new TextDecoder().decode(be.data));
      }
      if (!brief || !/^apartment-brief\/[12]$/.test(brief.schema || '')) throw new Error('this is not a brief made with this app');
      if (hasContent() && !confirm('Replace the brief on this device with the one you opened?')) return;
      await resetAll();
      let lost = 0;
      if (brief.schema === 'apartment-brief/1') lost = await importV1(brief, entries, base);
      else {
        const A = brief.appState;
        if (!A) throw new Error('this brief has no saved answers inside');
        S.a = A.a || {}; S.touched = A.touched || {}; S.floors = A.floors || []; S.rooms = A.rooms || []; S.created = A.created || S.created; S.autoFloors = !!A.autoFloors;
        for (const m of (A.files || [])) {
          const rec = Object.assign({}, m); delete rec.path; delete rec.missing;
          const ent = entries && entries.find((e) => e.name === base + m.path);
          if (ent) { const blob = new Blob([ent.data], { type: rec.type || guessType(rec.name) }); BLOBS.set(rec.id, blob); await DB.put({ id: rec.id, blob, name: rec.name, type: rec.type }); rec.size = blob.size; } else { rec.missing = true; lost++; }
          S.files.push(rec);
        }
        S.status = A.status === 'final' ? 'final' : 'draft'; S.finalizedAt = A.finalizedAt || null;
      }
      if (!S.floors.length) seedFloors(true);
      for (const p of pages()) S.visited[p.id] = true;
      S.page = 'review';
      save(); renderPage();
      toast('Brief opened.' + (lost ? ' ' + plural(lost, 'file') + ' were not inside it: attach them again.' : ''), lost ? 6000 : 2600);
    } catch (e) { toast('Could not open this file: ' + e.message + '.', 6000); }
  }
