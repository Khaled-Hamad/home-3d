  // ======================================================================================================
  // Layout: read it from the plan image, correct it on top of the plan, convert it to metres
  // ======================================================================================================
  const RA = (r) => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]);
  const ROV = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const norm = (r) => [Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3])];
  function bboxOf(rs) { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (const r of rs) { b[0] = Math.min(b[0], r[0]); b[1] = Math.min(b[1], r[1]); b[2] = Math.max(b[2], r[2]); b[3] = Math.max(b[3], r[3]); } return b; }
  const PAL = ['#e6194b', '#3cb44b', '#d4a017', '#4363d8', '#f58231', '#911eb4', '#2bb5b5', '#f032e6', '#7fa31a', '#c97f9a', '#008080', '#9a6fd6', '#9a6324', '#800000', '#4c9a6b', '#808000', '#000075', '#6b7280'];
  function ppmOf(f) {
    if (f.scale && f.scale.m > 0 && f.scale.p1 && f.scale.p2) { const d = Math.hypot(f.scale.p2[0] - f.scale.p1[0], f.scale.p2[1] - f.scale.p1[1]); if (d > 2) return { ppm: d / f.scale.m, src: 'line' }; }
    if (f.layout && f.layout.ppmEst) return { ppm: f.layout.ppmEst, src: 'estimated' };
    return { ppm: 0, src: null };
  }
  const regionAreaPx = (g) => g.parts.reduce((a, p) => a + RA(p), 0);
  function regionAreaM2(f, g) { const P = ppmOf(f); return P.ppm ? regionAreaPx(g) / (P.ppm * P.ppm) : null; }
  function regionDimsM(f, g) { const P = ppmOf(f); if (!P.ppm) return ''; const b = bboxOf(g.parts); return ((b[2] - b[0]) / P.ppm).toFixed(2) + ' \u00d7 ' + ((b[3] - b[1]) / P.ppm).toFixed(2) + ' m' + (g.parts.length > 1 ? ' overall' : ''); }
  function linkRegion(f, regionId, roomId) {
    if (!f || !f.layout) return;
    for (const g of f.layout.regions) if (g.roomId === roomId) g.roomId = null;
    if (regionId) { const g = f.layout.regions.find((x) => x.id === regionId); if (g) g.roomId = roomId; }
    const r = roomById(roomId); if (r) r.guessed = false;
    markDraft(); save();
  }
  const HIST = {};
  function snap(f) { const H = HIST[f.id] || (HIST[f.id] = { u: [], r: [] }); H.u.push(JSON.stringify(f.layout)); if (H.u.length > 80) H.u.shift(); H.r = []; }
  function undo(f) { const H = HIST[f.id]; if (!H || !H.u.length) return false; H.r.push(JSON.stringify(f.layout)); f.layout = JSON.parse(H.u.pop()); markDraft(); save(); return true; }
  function redo(f) { const H = HIST[f.id]; if (!H || !H.r.length) return false; H.u.push(JSON.stringify(f.layout)); f.layout = JSON.parse(H.r.pop()); markDraft(); save(); return true; }

  // ---------- reading the plan ----------
  async function runDetection(f, opt) {
    const im = await loadImg(f.planFile);
    if (!im) throw new Error('the plan image could not be opened');
    const W0 = im.naturalWidth, H0 = im.naturalHeight, s = Math.min(1, 1600 / Math.max(W0, H0));
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(W0 * s)); cv.height = Math.max(1, Math.round(H0 * s));
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(im, 0, 0, cv.width, cv.height);
    const data = c.getImageData(0, 0, cv.width, cv.height);
    const line = f.scale && f.scale.m > 0 && f.scale.file === f.planFile ? ppmOf(Object.assign({}, f, { layout: null })).ppm : 0;
    const res = DETECT.run(data, { pxPerM: line ? line * s : 0, photo: opt.photo, sensitivity: opt.sens, style: opt.style });
    const k = 1 / s, sc = (r) => r.map((v) => round(v * k, 1));
    const old = f.layout;
    if (old) snap(f);
    const L = {
      fileId: f.planFile, imgW: W0, imgH: H0, at: nowIso(), info: res.info,
      walls: res.walls.map((r) => ({ id: uid(), r: sc(r) })),
      openings: res.openings.map((o) => ({ id: uid(), kind: o.kind, r: sc(o.r), ext: !!o.ext })),
      regions: res.regions.map((g) => ({ id: uid(), parts: g.parts.map(sc), label: g.label.map((v) => round(v * k, 1)), roomId: null })),
      footprint: res.footprint ? sc(res.footprint) : null,
      ppmEst: !line && res.info.ppmEstimated ? res.info.ppm * k : null,
      wallT: round((res.info.thick || 8) * k, 1)
    };
    // keep the rooms that were placed before: give each the new area it overlaps most
    const prev = old ? old.regions.filter((g) => g.roomId) : [];
    for (const pg of prev) {
      let best = null, bo = 0;
      for (const g of L.regions) { if (g.roomId) continue; let o = 0; for (const a of g.parts) for (const b of pg.parts) o += ROV(a, b); if (o > bo) { bo = o; best = g; } }
      if (best && bo > regionAreaPx(best) * 0.3) best.roomId = pg.roomId;
    }
    for (const r of roomsOf(f.id)) if (r.pin && !L.regions.some((g) => g.roomId === r.id)) {
      const g = L.regions.find((x) => !x.roomId && x.parts.some((p) => r.pin.x >= p[0] && r.pin.x <= p[2] && r.pin.y >= p[1] && r.pin.y <= p[3]));
      if (g) g.roomId = r.id;
    }
    f.layout = L; markDraft(); save();
    return L;
  }
  // the owner corrected walls and doors: recompute the room areas from them and keep the rooms already placed
  function rebuildAreas(f) {
    const L = f.layout; if (!L || !L.walls.length) return 0;
    const W0 = L.imgW, H0 = L.imgH, s = Math.min(1, 1200 / Math.max(W0, H0)), W = Math.max(1, Math.round(W0 * s)), H = Math.max(1, Math.round(H0 * s));
    const sc = (r) => r.map((v) => v * s), P = ppmOf(f);
    const res = DETECT.areas(L.walls.map((w) => sc(w.r)), L.openings.filter((o) => o.kind !== 'opening').map((o) => sc(o.r)), W, H, { pxPerM: P.ppm ? P.ppm * s : 0 });
    if (!res.length) return 0;
    snap(f);
    const k = 1 / s, old = L.regions;
    L.regions = res.map((g) => ({ id: uid(), parts: g.parts.map((r) => r.map((v) => round(v * k, 1))), label: g.label.map((v) => round(v * k, 1)), roomId: null }));
    for (const pg of old.filter((x) => x.roomId)) {
      let best = null, bo = 0;
      for (const g of L.regions) { if (g.roomId) continue; let o = 0; for (const a of g.parts) for (const b of pg.parts) o += ROV(a, b); if (o > bo) { bo = o; best = g; } }
      if (best && bo > regionAreaPx(best) * 0.3) best.roomId = pg.roomId;
    }
    L.edited = true; markDraft(); save();
    return L.regions.length;
  }
  function guessRoomType(f, g) {
    const P = ppmOf(f), b = bboxOf(g.parts);
    let a, w, l;
    if (P.ppm) { a = regionAreaPx(g) / (P.ppm * P.ppm); w = Math.min(b[2] - b[0], b[3] - b[1]) / P.ppm; l = Math.max(b[2] - b[0], b[3] - b[1]) / P.ppm; }
    else { const tot = f.layout.regions.reduce((s, x) => s + regionAreaPx(x), 0) || 1; a = regionAreaPx(g) / tot * 120; w = 3; l = 3; }
    if (a < 2.6) return 'wc';
    if (w < 1.6 && l / Math.max(0.1, w) > 2.4) return 'corridor';
    if (a < 6) return 'bath';
    if (a > 35) return 'living';
    if (a > 22) return 'reception';
    if (a >= 9) return 'bedroom';
    return 'storage';
  }
  function createRoomsFromAreas(f) {
    const free = f.layout.regions.filter((g) => !g.roomId || !roomById(g.roomId));
    for (const g of free) { const t = guessRoomType(f, g); const r = addRoom(f.id, t, null, { guessed: true }); g.roomId = r.id; }
    markDraft(); save();
    return free.length;
  }

  // ---------- drawing ----------
  function drawLayout(c, f, o) {
    const L = f.layout, u = o.u || 1;
    if (o.img && o.showPlan !== false) { c.globalAlpha = o.planAlpha == null ? 1 : o.planAlpha; c.drawImage(o.img, 0, 0); c.globalAlpha = 1; }
    if (L && o.showLayout !== false) {
      L.regions.forEach((g, i) => {
        const col = PAL[i % PAL.length], hi = (o.sel && o.sel.t === 'region' && o.sel.id === g.id) || (o.room && g.roomId === o.room);
        c.fillStyle = col; c.globalAlpha = hi ? 0.42 : (o.room ? 0.12 : 0.22);
        for (const p of g.parts) c.fillRect(p[0], p[1], p[2] - p[0], p[3] - p[1]);
        c.globalAlpha = hi ? 1 : 0.7; c.strokeStyle = col; c.lineWidth = (hi ? 3 : 1.5) * u;
        for (const p of g.parts) c.strokeRect(p[0], p[1], p[2] - p[0], p[3] - p[1]);
        c.globalAlpha = 1;
      });
      c.fillStyle = 'rgba(38,34,30,0.86)';
      for (const w of L.walls) c.fillRect(w.r[0], w.r[1], w.r[2] - w.r[0], w.r[3] - w.r[1]);
      for (const op of L.openings) {
        const r = op.r, col = op.kind === 'window' || op.kind === 'full' ? '#1f6feb' : op.kind === 'opening' ? '#6b7280' : '#e8790c';
        c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
        c.strokeStyle = col; c.lineWidth = 2.5 * u;
        if (op.kind === 'opening') c.setLineDash([5 * u, 4 * u]);
        c.strokeRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); c.setLineDash([]);
        if (op.kind === 'window' || op.kind === 'full') { const hz = r[2] - r[0] >= r[3] - r[1]; c.beginPath(); if (hz) { const y = (r[1] + r[3]) / 2; c.moveTo(r[0], y); c.lineTo(r[2], y); } else { const x = (r[0] + r[2]) / 2; c.moveTo(x, r[1]); c.lineTo(x, r[3]); } c.lineWidth = 1.5 * u; c.stroke(); }
      }
      if (o.showLabels !== false) {
        c.textAlign = 'center'; c.textBaseline = 'middle';
        L.regions.forEach((g, i) => {
          const room = g.roomId && roomById(g.roomId), a = regionAreaM2(f, g);
          const t1 = room ? (room.name.trim() || 'Unnamed room') : 'Area ' + (i + 1), t2 = (room ? 'Area ' + (i + 1) + ' \u00b7 ' : 'no room yet \u00b7 ') + (a ? a.toFixed(1) + ' m\u00b2' : plural(g.parts.length, 'part'));
          const x = g.label ? g.label[0] : (g.parts[0][0] + g.parts[0][2]) / 2, y = g.label ? g.label[1] : (g.parts[0][1] + g.parts[0][3]) / 2;
          c.font = '600 ' + Math.round(13 * u) + 'px "Segoe UI", system-ui, sans-serif';
          c.lineWidth = 4 * u; c.strokeStyle = 'rgba(255,255,255,0.92)'; c.strokeText(t1, x, y - 7 * u);
          c.fillStyle = room ? '#1b1815' : PAL[i % PAL.length]; c.fillText(t1, x, y - 7 * u);
          c.font = Math.round(11 * u) + 'px "Segoe UI", system-ui, sans-serif';
          c.strokeText(t2, x, y + 8 * u); c.fillStyle = '#4b4038'; c.fillText(t2, x, y + 8 * u);
        });
      }
    }
    if (f.scale && f.scale.p1 && f.scale.p2 && f.scale.file === f.planFile && o.showScale !== false) {
      const [a, b] = [f.scale.p1, f.scale.p2];
      c.strokeStyle = '#d6336c'; c.lineWidth = 3 * u; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      for (const p of [a, b]) { c.beginPath(); c.arc(p[0], p[1], 5 * u, 0, Math.PI * 2); c.fillStyle = '#d6336c'; c.fill(); }
      if (f.scale.m) { c.font = '700 ' + Math.round(13 * u) + 'px "Segoe UI", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.lineWidth = 4 * u; c.strokeStyle = '#fff'; const t = f.scale.m.toFixed(2) + ' m'; c.strokeText(t, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 6 * u); c.fillStyle = '#d6336c'; c.fillText(t, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 6 * u); }
    }
  }

  // ---------- the layout card with its editor ----------
  const TOOLS = [['select', 'Select', 'Click to select; drag to move; drag a handle to resize'], ['wall', 'Wall', 'Drag along a wall to draw it'], ['door', 'Door', 'Drag along a wall where the door is'], ['window', 'Window', 'Drag along a wall where the window is'], ['opening', 'Opening', 'An opening without a door'], ['room', 'Room area', 'Drag a rectangle for a room area; with an area selected it adds a part to it'], ['split', 'Split area', 'Drag a line across an area to cut it in two'], ['scale', 'Scale line', 'Click both ends of a length you know']];
  const OP_KINDS = [['door', 'Door'], ['slide', 'Sliding door'], ['double', 'Double door'], ['window', 'Window'], ['full', 'Floor-to-ceiling glass'], ['opening', 'Opening (no door)'], ['garage', 'Garage door']];
  const ED = {};
  function layoutCard(f) {
    const card = h('div', { class: 'card', 'data-act': 'layout' });
    card.append(h('div', { class: 'cardhead' }, h('h2', null, 'Layout read from the plan'), h('span', { class: 'grow' }), h('span', { class: 'badge' }, 'Beta')));
    const plan = fileById(f.planFile);
    if (!plan || !isImg(plan) || plan.missing || !BLOBS.has(plan.id)) {
      card.append(h('div', { class: 'empty' }, !plan ? 'Attach an image of the plan above to read the walls, doors, windows and rooms from it.' : 'The layout can only be read from an image. Add a PNG or JPG of the plan, or paste a screenshot of the PDF with Ctrl+V.'));
      card.append(scaleNorthGrid(f, null));
      return card;
    }
    card.append(h('p', { class: 'help' }, 'One click reads the walls, doors, windows and room areas from the plan. It works best on a clean architect plan; always check the result and correct it with the tools.'));
    const st = h('span', { class: 'help', role: 'status' });
    const sens = h('input', { type: 'range', min: '-30', max: '30', step: '5', value: String((ED[f.id] && ED[f.id].sens) || 0), 'aria-label': 'Sensitivity' });
    const photo = h('select', { 'aria-label': 'Kind of picture' }, h('option', { value: 'auto' }, 'Detect automatically'), h('option', { value: 'off' }, 'A clean plan (PDF export or screenshot)'), h('option', { value: 'on' }, 'A photo of a paper plan'));
    const style = h('select', { 'aria-label': 'How walls are drawn' }, h('option', { value: 'solid' }, 'Walls drawn filled'), h('option', { value: 'outline' }, 'Walls drawn as two lines'));
    const runBtn = h('button', { class: 'btn primary', type: 'button' }, f.layout ? 'Read the plan again' : 'Read the layout from the plan');
    runBtn.addEventListener('click', async () => {
      if (f.layout && f.layout.edited && !confirm('Read the plan again? Your corrections are replaced (Undo brings them back).')) return;
      runBtn.disabled = true; st.textContent = 'Reading the plan\u2026';
      await new Promise((r) => setTimeout(r, 30));
      try {
        ED[f.id] = Object.assign(ED[f.id] || {}, { sens: Number(sens.value) });
        const L = await runDetection(f, { photo: photo.value === 'auto' ? undefined : photo.value, sens: Number(sens.value), style: style.value });
        toast('Found ' + plural(L.walls.length, 'wall') + ', ' + plural(L.openings.filter((o) => o.kind === 'door').length, 'door') + ', ' + plural(L.openings.filter((o) => o.kind === 'window').length, 'window') + ' and ' + plural(L.regions.length, 'room area') + '.', 4000);
        renderPage({ keepScroll: true });
      } catch (e) { st.textContent = 'Could not read the plan: ' + e.message + '.'; runBtn.disabled = false; }
    });
    card.append(h('div', { class: 'detrow' }, runBtn, h('details', { class: 'more' }, h('summary', null, 'Reading settings'), h('div', { class: 'detset' }, h('label', null, 'Picture ', photo), h('label', null, 'Walls ', style), h('label', null, 'Sensitivity ', sens, h('span', { class: 'help' }, ' (move right to pick up thinner walls)')))), st));
    card.append(scaleNorthGrid(f, null));
    const host = h('div', { class: 'edhost' });
    card.append(host);
    loadImg(plan.id).then((im) => { if (im && host.isConnected) mountEditor(host, f, im); });
    return card;
  }
  function scaleNorthGrid(f) {
    const P = ppmOf(f);
    const sc = h('div', { class: 'field', 'data-act': 'scale' }, h('div', { class: 'lab' }, 'Scale'),
      h('div', { class: 'ctl' }, h('span', null, f.scale && f.scale.m ? 'Scale line: ' + f.scale.m.toFixed(2) + ' m' : P.src === 'estimated' ? 'Estimated from the wall thickness (about ' + Math.round(P.ppm) + ' pixels per metre)' : 'Not set'),
        f.scale ? h('button', { class: 'linkbtn', type: 'button', onclick: () => { f.scale = null; markDraft(); save(); renderPage({ keepScroll: true }); } }, 'Remove the line') : null),
      h('div', { class: 'help' }, 'Use the Scale line tool on the plan: click both ends of a length you know, then type it.'));
    const kd = h('input', { type: 'text', id: 'fl_known', placeholder: 'e.g. living room wall 5.20 m, or front door 1.00 m' }); kd.value = f.knownDim || '';
    kd.addEventListener('input', () => { f.knownDim = kd.value; markDraft(); save(); refreshChrome(); });
    const no = h('select', { id: 'fl_north' }, O('up=Up|right=Right|down=Down|left=Left|angle=At an angle|unknown=Not shown / not sure').map(([k, l]) => h('option', { value: k }, l))); no.value = f.north || 'up';
    no.addEventListener('change', () => { f.north = no.value; markDraft(); save(); renderPage({ keepScroll: true }); });
    const nd = h('input', { type: 'number', min: '0', max: '359', step: '1', id: 'fl_ndeg', 'aria-label': 'North angle, clockwise from up' }); nd.value = f.northDeg || 0;
    nd.addEventListener('input', () => { f.northDeg = Number(nd.value) || 0; markDraft(); save(); });
    return h('div', { class: 'grid3' }, sc,
      h('div', { class: 'field' }, h('label', { for: 'fl_known' }, 'Or one length you know'), h('div', { class: 'ctl' }, kd)),
      h('div', { class: 'field', 'data-act': 'north' }, h('label', { for: 'fl_north' }, 'Where is north on the plan?'), h('div', { class: 'ctl' }, no, f.north === 'angle' ? nd : null, f.north === 'angle' ? h('span', { class: 'unit' }, '\u00b0 clockwise from up') : null)));
  }
  function mountEditor(host, f, im) {
    const E = ED[f.id] = Object.assign({ tool: 'select', zoom: 0, plan: true, layout: true, labels: true, alpha: 0.55 }, ED[f.id] || {});
    E.sel = null; E.drag = null; E.pend = null;
    const L = () => f.layout;
    const W = im.naturalWidth, H = im.naturalHeight;
    const cv = h('canvas', { class: 'edcv', tabindex: '0', 'aria-label': 'Plan with the layout. Use the tools above to edit it.' });
    const wrap = h('div', { class: 'edwrap' }, cv);
    const msg = h('div', { class: 'vmsg', hidden: true });
    const side = h('div', { class: 'edside' });
    const tools = h('div', { class: 'tools', role: 'toolbar', 'aria-label': 'Layout tools' });
    for (const [k, l, tip] of TOOLS) {
      const b = h('button', { type: 'button', class: 'tool', 'aria-pressed': String(E.tool === k), title: tip, 'data-tool': k }, l);
      b.addEventListener('click', () => setTool(k));
      tools.append(b);
    }
    const bUndo = h('button', { type: 'button', class: 'tool', title: 'Undo (Ctrl+Z)' }, 'Undo'), bRedo = h('button', { type: 'button', class: 'tool', title: 'Redo (Ctrl+Y)' }, 'Redo');
    bUndo.addEventListener('click', () => { if (undo(f)) after(true); }); bRedo.addEventListener('click', () => { if (redo(f)) after(true); });
    const zoomOut = h('button', { type: 'button', class: 'tool', 'aria-label': 'Zoom out' }, '\u2212'), zoomFit = h('button', { type: 'button', class: 'tool' }, 'Fit'), zoomIn = h('button', { type: 'button', class: 'tool', 'aria-label': 'Zoom in' }, '+');
    zoomOut.addEventListener('click', () => setZoom(E.zoom / 1.25)); zoomIn.addEventListener('click', () => setZoom(E.zoom * 1.25)); zoomFit.addEventListener('click', () => { E.zoom = 0; fit(); });
    const cb = (key, label) => { const i = h('input', { type: 'checkbox' }); i.checked = !!E[key]; i.addEventListener('change', () => { E[key] = i.checked; draw(); }); return h('label', { class: 'cbx' }, i, label); };
    const alpha = h('input', { type: 'range', min: '0.1', max: '1', step: '0.05', value: String(E.alpha), 'aria-label': 'Plan strength' });
    alpha.addEventListener('input', () => { E.alpha = Number(alpha.value); draw(); });
    const bar = h('div', { class: 'edbar' }, tools, h('span', { class: 'sep' }), bUndo, bRedo, h('span', { class: 'sep' }), zoomOut, zoomFit, zoomIn, h('span', { class: 'sep' }), cb('plan', 'Plan'), cb('layout', 'Layout'), cb('labels', 'Names'), h('label', { class: 'cbx' }, 'Plan strength ', alpha));
    const regList = h('div', { class: 'reglist' });
    host.append(bar, msg, h('div', { class: 'edgrid' }, wrap, side), regList);
    const ctx = cv.getContext('2d');
    function fit() { const avail = Math.max(280, wrap.clientWidth - 2); E.zoom = Math.min(2, avail / W); size(); }
    function setZoom(z) { E.zoom = Math.max(0.1, Math.min(6, z)); size(); }
    function size() { const dpr = window.devicePixelRatio || 1; cv.style.width = Math.round(W * E.zoom) + 'px'; cv.style.height = Math.round(H * E.zoom) + 'px'; cv.width = Math.round(W * E.zoom * dpr); cv.height = Math.round(H * E.zoom * dpr); draw(); }
    const unit = () => 1 / E.zoom;
    const snapU = () => { const P = ppmOf(f); return P.ppm ? P.ppm * 0.05 : 1; };
    const sn = (v) => { const s = snapU(); return round(Math.round(v / s) * s, 1); };
    const wallT = () => { const P = ppmOf(f); return (L() && L().wallT) || (P.ppm ? P.ppm * 0.12 : 8); };
    function draw() {
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.setTransform(E.zoom * dpr, 0, 0, E.zoom * dpr, 0, 0);
      drawLayout(ctx, f, { img: im, showPlan: E.plan, planAlpha: L() && E.layout ? E.alpha : 1, showLayout: E.layout, showLabels: E.labels, sel: E.sel, u: unit() });
      const u = unit(), s = selRect();
      if (s && E.layout) {
        ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 2 * u; ctx.setLineDash([6 * u, 4 * u]); ctx.strokeRect(s[0], s[1], s[2] - s[0], s[3] - s[1]); ctx.setLineDash([]);
        for (const [hx, hy] of handles(s)) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 1.5 * u; ctx.fillRect(hx - 4 * u, hy - 4 * u, 8 * u, 8 * u); ctx.strokeRect(hx - 4 * u, hy - 4 * u, 8 * u, 8 * u); }
      }
      if (E.drag && E.drag.mode === 'new' && E.drag.cur) {
        const r = E.drag.cur;
        ctx.fillStyle = 'rgba(37,99,235,0.18)'; ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 2 * u;
        if (E.tool === 'split' || E.tool === 'scale') { ctx.beginPath(); ctx.moveTo(E.drag.x0, E.drag.y0); ctx.lineTo(E.drag.x1, E.drag.y1); ctx.stroke(); }
        else { ctx.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); ctx.strokeRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); }
      }
      if (E.pend) { ctx.fillStyle = '#d6336c'; ctx.beginPath(); ctx.arc(E.pend[0], E.pend[1], 5 * u, 0, Math.PI * 2); ctx.fill(); }
    }
    function selObj() {
      if (!E.sel || !L()) return null;
      if (E.sel.t === 'wall') return L().walls.find((w) => w.id === E.sel.id);
      if (E.sel.t === 'opening') return L().openings.find((w) => w.id === E.sel.id);
      if (E.sel.t === 'region') return L().regions.find((w) => w.id === E.sel.id);
      return null;
    }
    function selRect() { const o = selObj(); if (!o) return null; if (E.sel.t === 'region') return o.parts[E.sel.part || 0] || null; return o.r; }
    function handles(r) { const mx = (r[0] + r[2]) / 2, my = (r[1] + r[3]) / 2; return [[r[0], r[1]], [mx, r[1]], [r[2], r[1]], [r[2], my], [r[2], r[3]], [mx, r[3]], [r[0], r[3]], [r[0], my]]; }
    const inR = (r, x, y, t) => x >= r[0] - t && x <= r[2] + t && y >= r[1] - t && y <= r[3] + t;
    function hit(x, y) {
      const Lx = L(); if (!Lx) return null; const t = 4 * unit();
      for (let i = Lx.openings.length - 1; i >= 0; i--) if (inR(Lx.openings[i].r, x, y, t)) return { t: 'opening', id: Lx.openings[i].id };
      for (let i = Lx.walls.length - 1; i >= 0; i--) if (inR(Lx.walls[i].r, x, y, t)) return { t: 'wall', id: Lx.walls[i].id };
      let best = null, ba = Infinity;
      for (const g of Lx.regions) g.parts.forEach((p, pi) => { if (inR(p, x, y, 0) && RA(p) < ba) { ba = RA(p); best = { t: 'region', id: g.id, part: pi }; } });
      return best;
    }
    function hitHandle(x, y) { const r = selRect(); if (!r) return -1; const t = 7 * unit(); const hs = handles(r); for (let i = 0; i < hs.length; i++) if (Math.abs(hs[i][0] - x) <= t && Math.abs(hs[i][1] - y) <= t) return i; return -1; }
    function pos(e) { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / E.zoom, (e.clientY - b.top) / E.zoom]; }
    function setTool(k) {
      E.tool = k; E.pend = null;
      for (const b of $$('.tool[data-tool]', tools)) b.setAttribute('aria-pressed', String(b.dataset.tool === k));
      cv.classList.toggle('picking', k !== 'select');
      const t = TOOLS.find((x) => x[0] === k);
      showMsg(k === 'select' ? '' : t[2] + (k === 'room' && E.sel && E.sel.t === 'region' ? ' (adds a part to the selected area)' : '') + '. Esc to stop.');
      draw();
    }
    function showMsg(text, extra) { msg.textContent = ''; if (!text) { msg.hidden = true; return; } msg.append(h('span', null, text)); if (extra) msg.append(extra); msg.hidden = false; }
    function ensureLayout() { if (!f.layout) f.layout = { fileId: f.planFile, imgW: W, imgH: H, at: nowIso(), info: { manual: true }, walls: [], openings: [], regions: [], footprint: null, ppmEst: null, wallT: wallT() }; }
    function after(changed) { if (changed) { if (f.layout) f.layout.edited = true; markDraft(); save(); } if (E.sel && !selObj()) E.sel = null; draw(); renderSide(); renderRegions(); refreshChrome(); }
    // thin rectangle along the drag line; doors and windows take the band of the wall under them
    function bandRect(x0, y0, x1, y1, useWall) {
      const hz = Math.abs(x1 - x0) >= Math.abs(y1 - y0), T = wallT();
      let r = hz ? [Math.min(x0, x1), y0 - T / 2, Math.max(x0, x1), y0 + T / 2] : [x0 - T / 2, Math.min(y0, y1), x0 + T / 2, Math.max(y0, y1)];
      if (useWall && L()) {
        const w = L().walls.find((w) => inR(w.r, x0, y0, 3 * unit()) && ((w.r[2] - w.r[0] >= w.r[3] - w.r[1]) === hz));
        if (w) r = hz ? [r[0], w.r[1], r[2], w.r[3]] : [w.r[0], r[1], w.r[2], r[3]];
      }
      return r.map(sn);
    }
    function splitRegion(g, x0, y0, x1, y1) {
      const hz = Math.abs(x1 - x0) >= Math.abs(y1 - y0), cut = sn(hz ? (y0 + y1) / 2 : (x0 + x1) / 2);
      const A = [], B = [];
      for (const p of g.parts) {
        const lo = hz ? p[1] : p[0], hi = hz ? p[3] : p[2];
        if (hi <= cut) A.push(p); else if (lo >= cut) B.push(p);
        else if (hz) { A.push([p[0], p[1], p[2], cut]); B.push([p[0], cut, p[2], p[3]]); }
        else { A.push([p[0], p[1], cut, p[3]]); B.push([cut, p[1], p[2], p[3]]); }
      }
      if (!A.length || !B.length) return false;
      snap(f);
      const aA = A.reduce((s, p) => s + RA(p), 0), aB = B.reduce((s, p) => s + RA(p), 0);
      const keep = aA >= aB ? A : B, give = aA >= aB ? B : A;
      g.parts = keep; g.label = labelPoint(keep);
      const ng = { id: uid(), parts: give, label: labelPoint(give), roomId: null };
      f.layout.regions.splice(f.layout.regions.indexOf(g) + 1, 0, ng);
      E.sel = { t: 'region', id: ng.id, part: 0 };
      return true;
    }
    function labelPoint(parts) { let b = parts[0]; for (const p of parts) if (RA(p) > RA(b)) b = p; return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }
    cv.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      cv.focus({ preventScroll: true });
      const [x, y] = pos(e);
      if (E.tool === 'scale') {
        if (!E.pend) { E.pend = [x, y]; showMsg('Now click the other end of the length you know.'); draw(); return; }
        const p1 = E.pend, p2 = [x, y]; E.pend = null;
        const inp = h('input', { type: 'number', step: '0.01', min: '0.1', placeholder: 'metres', 'aria-label': 'Real length in metres' });
        const ok = h('button', { class: 'btn small primary', type: 'button' }, 'Save');
        const save1 = () => { const m = Number(inp.value); if (!(m > 0)) { inp.focus(); return; } f.scale = { file: f.planFile, p1: p1.map((v) => round(v, 1)), p2: p2.map((v) => round(v, 1)), m }; markDraft(); save(); setTool('select'); toast('Scale saved: ' + m.toFixed(2) + ' m.'); renderPage({ keepScroll: true }); };
        ok.addEventListener('click', save1); inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') save1(); });
        showMsg('How long is this line in reality? ', h('span', { class: 'ctl' }, inp, h('span', { class: 'unit' }, 'm'), ok));
        draw(); ctx.save(); const dpr = window.devicePixelRatio || 1; ctx.setTransform(E.zoom * dpr, 0, 0, E.zoom * dpr, 0, 0); ctx.strokeStyle = '#d6336c'; ctx.lineWidth = 3 * unit(); ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke(); ctx.restore();
        setTimeout(() => inp.focus(), 30);
        return;
      }
      if (E.tool === 'select') {
        const hh = hitHandle(x, y);
        if (hh >= 0) { snap(f); E.drag = { mode: 'resize', hidx: hh, x0: x, y0: y, orig: selRect().slice() }; cv.setPointerCapture(e.pointerId); return; }
        const t = hit(x, y);
        E.sel = t;
        if (t) { snap(f); E.drag = { mode: 'move', x0: x, y0: y, orig: selRect().slice(), moved: false }; cv.setPointerCapture(e.pointerId); }
        draw(); renderSide(); renderRegions();
        return;
      }
      E.drag = { mode: 'new', x0: x, y0: y, x1: x, y1: y, cur: null };
      cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', (e) => {
      const [x, y] = pos(e);
      if (!E.drag) {
        if (E.tool === 'select') { const hh = hitHandle(x, y); cv.style.cursor = hh >= 0 ? ([0, 4].includes(hh) ? 'nwse-resize' : [2, 6].includes(hh) ? 'nesw-resize' : [1, 5].includes(hh) ? 'ns-resize' : 'ew-resize') : hit(x, y) ? 'move' : 'default'; }
        return;
      }
      const d = E.drag;
      if (d.mode === 'move' || d.mode === 'resize') {
        const dx = sn(x - d.x0), dy = sn(y - d.y0), o = d.orig, r = selRect(); if (!r) return;
        let n;
        if (d.mode === 'move') n = [o[0] + dx, o[1] + dy, o[2] + dx, o[3] + dy];
        else { n = o.slice(); const i = d.hidx; if ([0, 6, 7].includes(i)) n[0] = o[0] + dx; if ([2, 3, 4].includes(i)) n[2] = o[2] + dx; if ([0, 1, 2].includes(i)) n[1] = o[1] + dy; if ([4, 5, 6].includes(i)) n[3] = o[3] + dy; n = norm(n); }
        for (let i = 0; i < 4; i++) r[i] = round(n[i], 1);
        d.moved = true; draw();
        return;
      }
      d.x1 = x; d.y1 = y;
      if (E.tool === 'room') d.cur = norm([sn(d.x0), sn(d.y0), sn(x), sn(y)]);
      else if (E.tool === 'split') d.cur = [d.x0, d.y0, x, y];
      else d.cur = bandRect(d.x0, d.y0, x, y, E.tool !== 'wall');
      draw();
    });
    const end = (e) => {
      const d = E.drag; if (!d) return; E.drag = null;
      try { cv.releasePointerCapture(e.pointerId); } catch (er) { /* ignore */ }
      if (d.mode === 'move' || d.mode === 'resize') {
        const H2 = HIST[f.id];
        if (!d.moved && H2 && H2.u.length) H2.u.pop();
        else { const o = selObj(); if (E.sel && E.sel.t === 'region' && o) o.label = labelPoint(o.parts); after(true); }
        return;
      }
      const len = Math.hypot(d.x1 - d.x0, d.y1 - d.y0);
      if (len < 6 * unit()) { draw(); return; }
      if (E.tool === 'split') {
        const mx = (d.x0 + d.x1) / 2, my = (d.y0 + d.y1) / 2;
        const g = L() && L().regions.find((r) => r.parts.some((p) => inR(p, mx, my, 0)));
        if (!g || !splitRegion(g, d.x0, d.y0, d.x1, d.y1)) { toast('Draw the line across one room area to split it.'); draw(); return; }
        toast('Area split in two. Pick a room for the new area.'); after(true); return;
      }
      ensureLayout(); snap(f);
      const r = d.cur; if (!r || RA(r) < 4) { draw(); return; }
      if (E.tool === 'room') {
        const g = E.sel && E.sel.t === 'region' && L().regions.find((x) => x.id === E.sel.id);
        if (g) { g.parts.push(r); g.label = labelPoint(g.parts); E.sel = { t: 'region', id: g.id, part: g.parts.length - 1 }; }
        else { const ng = { id: uid(), parts: [r], label: [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], roomId: null }; L().regions.push(ng); E.sel = { t: 'region', id: ng.id, part: 0 }; }
      } else if (E.tool === 'wall') { const w = { id: uid(), r }; L().walls.push(w); E.sel = { t: 'wall', id: w.id }; }
      else { const o = { id: uid(), kind: E.tool, r, ext: false }; L().openings.push(o); E.sel = { t: 'opening', id: o.id }; }
      after(true);
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); setZoom(E.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); }, { passive: false });
    cv.addEventListener('keydown', (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); if (e.shiftKey ? redo(f) : undo(f)) after(true); return; }
      if (mod && (e.key === 'y' || e.key === 'Y')) { e.preventDefault(); if (redo(f)) after(true); return; }
      if (e.key === 'Escape') { E.pend = null; E.drag = null; if (E.tool !== 'select') setTool('select'); else { E.sel = null; renderSide(); } draw(); return; }
      if ((e.key === 'Delete' || e.key === 'Backspace') && E.sel) { e.preventDefault(); delSel(); return; }
      const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (arrows[e.key] && E.sel) { e.preventDefault(); const r = selRect(); if (!r) return; snap(f); const s = snapU() * (e.shiftKey ? 10 : 1), [dx, dy] = arrows[e.key]; r[0] += dx * s; r[2] += dx * s; r[1] += dy * s; r[3] += dy * s; after(true); }
    });
    function delSel() {
      const Lx = L(); if (!Lx || !E.sel) return; snap(f);
      if (E.sel.t === 'wall') Lx.walls = Lx.walls.filter((w) => w.id !== E.sel.id);
      else if (E.sel.t === 'opening') Lx.openings = Lx.openings.filter((w) => w.id !== E.sel.id);
      else if (E.sel.t === 'region') { const g = selObj(); if (g && g.parts.length > 1 && confirm('Delete only the selected part of this area? (Cancel deletes the whole area.)')) g.parts.splice(E.sel.part || 0, 1); else Lx.regions = Lx.regions.filter((w) => w.id !== E.sel.id); }
      E.sel = null; after(true);
    }
    function lenM(r) { const P = ppmOf(f); const l = Math.max(r[2] - r[0], r[3] - r[1]), t = Math.min(r[2] - r[0], r[3] - r[1]); return P.ppm ? (l / P.ppm).toFixed(2) + ' m long, ' + (t / P.ppm * 100).toFixed(0) + ' cm thick' : Math.round(l) + ' \u00d7 ' + Math.round(t) + ' px'; }
    function renderSide() {
      side.textContent = '';
      const o = selObj();
      if (!o) {
        side.append(h('h3', null, 'Edit the layout'), h('ul', { class: 'tipsl' },
          h('li', null, 'Click a wall, door, window or area to select it. Drag to move it; drag a square handle to resize.'),
          h('li', null, 'Draw missing walls, doors or windows with the tools. Doors and windows take the thickness of the wall you draw them on.'),
          h('li', null, 'Open-plan spaces come out as one area: use Split area to cut it into rooms.'),
          h('li', null, 'Delete removes the selection. Ctrl+Z undoes. Arrow keys nudge by 5 cm.')),
          h('div', { class: 'legend' }, h('span', { class: 'lg wall' }, 'Wall'), h('span', { class: 'lg door' }, 'Door'), h('span', { class: 'lg win' }, 'Window'), h('span', { class: 'lg open' }, 'Opening')));
        return;
      }
      const del = h('button', { class: 'btn small danger', type: 'button', onclick: delSel }, 'Delete');
      if (E.sel.t === 'wall') { side.append(h('h3', null, 'Wall'), h('p', null, lenM(o.r)), h('div', { class: 'acts' }, del)); return; }
      if (E.sel.t === 'opening') {
        const k = h('select', { 'aria-label': 'Kind of opening' }, OP_KINDS.map(([v, l]) => h('option', { value: v }, l))); k.value = o.kind;
        k.addEventListener('change', () => { snap(f); o.kind = k.value; after(true); });
        const P = ppmOf(f), wpx = Math.max(o.r[2] - o.r[0], o.r[3] - o.r[1]);
        side.append(h('h3', null, (OP_KINDS.find((x) => x[0] === o.kind) || ['', 'Opening'])[1]), h('label', { class: 'lab' }, 'Kind ', k), h('p', null, P.ppm ? (wpx / P.ppm).toFixed(2) + ' m wide' : Math.round(wpx) + ' px wide', o.ext ? ' \u00b7 outside wall' : ''), h('div', { class: 'acts' }, del));
        return;
      }
      const g = o, i = L().regions.indexOf(g), a = regionAreaM2(f, g);
      side.append(h('h3', null, 'Area ' + (i + 1)), h('p', null, (a ? a.toFixed(1) + ' m\u00b2 \u00b7 ' : '') + plural(g.parts.length, 'part') + (regionDimsM(f, g) ? ' \u00b7 ' + regionDimsM(f, g) : '')));
      side.append(h('label', { class: 'lab' }, 'Room ', roomSelect(g)));
      const others = L().regions.filter((x) => x !== g);
      const mg = h('select', { 'aria-label': 'Merge with another area' }, h('option', { value: '' }, 'Merge with\u2026'), others.map((x) => h('option', { value: x.id }, 'Area ' + (L().regions.indexOf(x) + 1) + (x.roomId && roomById(x.roomId) ? ' \u00b7 ' + roomById(x.roomId).name : ''))));
      mg.addEventListener('change', () => { const x = others.find((y) => y.id === mg.value); if (!x) return; snap(f); g.parts = g.parts.concat(x.parts); if (!g.roomId) g.roomId = x.roomId; L().regions = L().regions.filter((y) => y !== x); g.label = labelPoint(g.parts); toast('Areas merged.'); after(true); });
      side.append(h('div', { class: 'acts' }, h('button', { class: 'btn small', type: 'button', onclick: () => setTool('split') }, 'Split'), h('button', { class: 'btn small', type: 'button', onclick: () => setTool('room') }, 'Add a part'), mg, del));
      const room = g.roomId && roomById(g.roomId);
      if (room) side.append(h('button', { class: 'btn small primary', type: 'button', onclick: () => go('room:' + room.id) }, 'Describe ' + (room.name || 'this room') + ' \u2192'));
    }
    function roomSelect(g) {
      const s = h('select', { 'aria-label': 'Room for this area' }, h('option', { value: '' }, '\u2014 no room yet \u2014'));
      const og = h('optgroup', { label: 'Rooms on this floor' }, roomsOf(f.id).map((r) => { const other = L().regions.find((x) => x !== g && x.roomId === r.id); return h('option', { value: r.id }, (r.name.trim() || 'Unnamed room') + (other ? ' (now area ' + (L().regions.indexOf(other) + 1) + ')' : '')); }));
      const nw = h('optgroup', { label: 'New room' }, Object.keys(RT).map((t) => h('option', { value: 'new:' + t }, '+ ' + typeLabel(t))));
      s.append(og, nw);
      s.value = g.roomId && roomById(g.roomId) ? g.roomId : '';
      s.addEventListener('change', () => {
        let rid = s.value || null;
        if (rid && rid.startsWith('new:')) { const r = addRoom(f.id, rid.slice(4)); rid = r.id; toast(r.name + ' added.'); }
        if (rid) for (const x of L().regions) if (x !== g && x.roomId === rid) x.roomId = null;
        g.roomId = rid; const r = rid && roomById(rid); if (r) r.guessed = false;
        markDraft(); save(); draw(); renderSide(); renderRegions(); buildRail();
      });
      return s;
    }
    function renderRegions() {
      regList.textContent = '';
      const Lx = L(); if (!Lx) { regList.append(h('div', { class: 'empty' }, 'No layout yet. Press "Read the layout from the plan", or draw it with the tools.')); return; }
      const P = ppmOf(f);
      const fp = Lx.footprint || bboxOf(Lx.walls.map((w) => w.r));
      const info = h('p', { class: 'help' }, plural(Lx.walls.length, 'wall') + ' \u00b7 ' + plural(Lx.openings.filter((o) => ['door', 'slide', 'double', 'garage'].includes(o.kind)).length, 'door') + ' \u00b7 ' + plural(Lx.openings.filter((o) => o.kind === 'window' || o.kind === 'full').length, 'window') + ' \u00b7 ' + plural(Lx.openings.filter((o) => o.kind === 'opening').length, 'opening') + ' \u00b7 ' + plural(Lx.regions.length, 'room area') + (P.ppm && isFinite(fp[0]) ? ' \u00b7 overall about ' + ((fp[2] - fp[0]) / P.ppm).toFixed(2) + ' \u00d7 ' + ((fp[3] - fp[1]) / P.ppm).toFixed(2) + ' m' + (P.src === 'estimated' ? ' (estimated: check it against a length you know)' : '') : ''));
      regList.append(info);
      if (!Lx.regions.length) return;
      const t = h('table', { class: 'sum regs' }, h('thead', null, h('tr', null, h('th', null, 'Area'), h('th', null, 'Size'), h('th', null, 'Room'))));
      const tb = h('tbody');
      Lx.regions.forEach((g, i) => {
        const a = regionAreaM2(f, g);
        const sel = roomSelect(g);
        tb.append(h('tr', { class: E.sel && E.sel.id === g.id ? 'on' : '' }, h('td', null, h('span', { class: 'sw', style: 'background:' + PAL[i % PAL.length] }), h('button', { class: 'linkbtn', type: 'button', onclick: () => { E.sel = { t: 'region', id: g.id, part: 0 }; setTool('select'); renderSide(); renderRegions(); const p = g.parts[0]; wrap.scrollTo({ left: Math.max(0, (p[0] + p[2]) / 2 * E.zoom - wrap.clientWidth / 2), top: Math.max(0, (p[1] + p[3]) / 2 * E.zoom - wrap.clientHeight / 2), behavior: 'smooth' }); } }, 'Area ' + (i + 1))), h('td', null, a ? a.toFixed(1) + ' m\u00b2' : plural(g.parts.length, 'part')), h('td', null, sel)));
      });
      t.append(tb);
      const free = Lx.regions.filter((g) => !g.roomId || !roomById(g.roomId)).length;
      regList.append(h('div', { class: 'scroll' }, t), h('div', { class: 'actions' },
        free ? h('button', { class: 'btn primary', type: 'button', onclick: () => { const n = createRoomsFromAreas(f); toast(plural(n, 'room') + ' created from the plan. Check their names and types.', 4500); renderPage({ keepScroll: true }); } }, 'Create rooms from the ' + plural(free, 'area') + ' without a room') : null,
        h('button', { class: 'btn', type: 'button', title: 'After you draw or delete walls and doors, rebuild the room areas from them', onclick: () => { const n = rebuildAreas(f); toast(n ? 'Room areas rebuilt from the walls: ' + plural(n, 'area') + '.' : 'No closed rooms found. Check that the outside walls are closed.', 4000); renderPage({ keepScroll: true }); } }, 'Rebuild areas from the walls'),
        h('button', { class: 'btn ghost danger', type: 'button', onclick: () => { if (!confirm('Clear the whole layout of this floor? Undo brings it back.')) return; snap(f); f.layout = null; markDraft(); save(); renderPage({ keepScroll: true }); } }, 'Clear the layout')));
    }
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { if (!E.zoom || E.autoFit) { E.autoFit = true; fit(); } }) : null;
    if (!E.zoom) { E.autoFit = true; requestAnimationFrame(fit); } else size();
    if (ro) { ro.observe(wrap); PAGE_CLEANUP.push(() => ro.disconnect()); }
    zoomIn.addEventListener('click', () => { E.autoFit = false; }); zoomOut.addEventListener('click', () => { E.autoFit = false; });
    setTool(E.tool || 'select'); renderSide(); renderRegions();
    window.__editor = { f, E, draw, setTool, hit, selObj, cv, toImage: (x, y) => { const b = cv.getBoundingClientRect(); return [b.left + x * E.zoom, b.top + y * E.zoom]; } };
  }
  function miniPlanCard(f, r) {
    const card = h('div', { class: 'card' }, h('div', { class: 'cardhead' }, h('h2', null, 'Where it is'), h('span', { class: 'grow' }), h('button', { class: 'linkbtn', type: 'button', onclick: () => go('floor:' + f.id) }, 'Edit the layout')));
    const cv = h('canvas', { class: 'minicv', 'aria-label': 'Plan of ' + f.name + ' with this room highlighted' });
    card.append(h('div', { class: 'miniwrap' }, cv), h('p', { class: 'help' }, 'Click another area to open its room, or an area without a room to place this room there.'));
    loadImg(f.layout.fileId).then((im) => {
      if (!im || !cv.isConnected) return;
      const W = im.naturalWidth, H = im.naturalHeight, z = Math.min(1, 760 / W), dpr = window.devicePixelRatio || 1;
      cv.style.width = Math.round(W * z) + 'px'; cv.style.height = Math.round(H * z) + 'px'; cv.width = Math.round(W * z * dpr); cv.height = Math.round(H * z * dpr);
      const c = cv.getContext('2d'); c.setTransform(z * dpr, 0, 0, z * dpr, 0, 0);
      drawLayout(c, f, { img: im, planAlpha: 0.45, room: r.id, u: 1 / z, showScale: false });
      cv.addEventListener('click', (e) => {
        const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / z, y = (e.clientY - b.top) / z;
        const g = f.layout.regions.find((x2) => x2.parts.some((p) => x >= p[0] && x <= p[2] && y >= p[1] && y <= p[3]));
        if (!g) return;
        if (g.roomId && roomById(g.roomId)) { if (g.roomId !== r.id) go('room:' + g.roomId); return; }
        linkRegion(f, g.id, r.id); toast(r.name + ' placed on area ' + (f.layout.regions.indexOf(g) + 1) + '.'); renderPage({ keepScroll: true });
      });
    });
    return card;
  }

  // ---------- metres: x east, z south, origin at the outer north-west corner ----------
  function cutRect(r, holes) {
    let pieces = [r];
    for (const o of holes) {
      const next = [];
      for (const p of pieces) {
        if (ROV(p, o) <= 0) { next.push(p); continue; }
        if (o[1] > p[1]) next.push([p[0], p[1], p[2], o[1]]);
        if (o[3] < p[3]) next.push([p[0], o[3], p[2], p[3]]);
        const y0 = Math.max(p[1], o[1]), y1 = Math.min(p[3], o[3]);
        if (o[0] > p[0]) next.push([p[0], y0, o[0], y1]);
        if (o[2] < p[2]) next.push([o[2], y0, p[2], y1]);
      }
      pieces = next.filter((q) => q[2] - q[0] > 0.5 && q[3] - q[1] > 0.5);
    }
    return pieces;
  }
  function layoutMetres(f) {
    const L = f.layout, P = ppmOf(f);
    if (!L || !P.ppm) return null;
    const rot = { up: 0, right: 1, down: 2, left: 3 }[f.north] != null ? { up: 0, right: 1, down: 2, left: 3 }[f.north] : (f.north === 'angle' ? Math.round(((Number(f.northDeg) || 0) % 360) / 90) % 4 : 0);
    const tp = (x, y) => rot === 0 ? [x, y] : rot === 1 ? [y, -x] : rot === 2 ? [-x, -y] : [-y, x];
    const tr = (r) => { const a = tp(r[0], r[1]), b = tp(r[2], r[3]); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; };
    const all = L.walls.map((w) => tr(w.r)).concat(L.regions.flatMap((g) => g.parts.map(tr)));
    if (!all.length) return null;
    const ox = Math.min(...all.map((r) => r[0])), oz = Math.min(...all.map((r) => r[1]));
    const m = (v) => round(v / P.ppm, 3);
    const M = (r) => { const q = tr(r); return [m(q[0] - ox), m(q[1] - oz), m(q[2] - ox), m(q[3] - oz)]; };
    const Mp = (p) => { const q = tp(p[0], p[1]); return [m(q[0] - ox), m(q[1] - oz)]; };
    const holes = L.openings.map((o) => o.r);
    const walls = []; for (const w of L.walls) for (const piece of cutRect(w.r, holes)) walls.push(M(piece));
    const ids = new Set(), idOf = (s) => { let b = slugify(s) || 'room', i = b, n = 2; while (ids.has(i)) i = b + '-' + (n++); ids.add(i); return i; };
    const roomOfOpening = (o) => { let best = null, bd = Infinity; const cx = (o.r[0] + o.r[2]) / 2, cy = (o.r[1] + o.r[3]) / 2; for (const g of L.regions) for (const p of g.parts) { const dx = Math.max(p[0] - cx, 0, cx - p[2]), dy = Math.max(p[1] - cy, 0, cy - p[3]), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = g; } } return best && best.roomId ? roomById(best.roomId) : null; };
    const rooms = L.regions.map((g, i) => {
      const r = g.roomId && roomById(g.roomId), parts = g.parts.map(M), bb = bboxOf(parts);
      const area = round(g.parts.reduce((s, p) => s + RA(p), 0) / (P.ppm * P.ppm), 2);
      return { area: i + 1, roomId: r ? r.id : null, name: r ? r.name : null, type: r ? r.type : null, areaM2: area, rect: bb.map((v) => round(v, 3)), parts, lab: Mp(g.label || [(g.parts[0][0] + g.parts[0][2]) / 2, (g.parts[0][1] + g.parts[0][3]) / 2]) };
    });
    const openings = L.openings.map((o, i) => { const q = M(o.r), run = q[2] - q[0] >= q[3] - q[1] ? 'x' : 'z', room = roomOfOpening(o); return { n: i + 1, kind: o.kind, rect: q, run, widthM: round(Math.max(q[2] - q[0], q[3] - q[1]), 2), outside: !!o.ext, room: room ? room.name : null }; });
    const dh = Number(val('heights.doorHead')) || 2.2, gh = Number(val('heights.glassHead')) || 2.4, ceil = Number(f.ceiling) || Number(val('heights.ceiling')) || 2.7, kceil = Number(val('heights.kitchen')) || ceil;
    const T = { WALLS: walls, WINDOWS: [], DOORS: [], ROOMS: [], FLOORS: [], CEILINGS: [] };
    const used = new Set(), oid = (s) => { let b = slugify(s) || 'item', i = b, n = 2; while (used.has(i)) i = b + '-' + (n++); used.add(i); return i; };
    for (const o of openings) {
      const [x0, z0, x1, z1] = o.rect;
      if (o.kind === 'window' || o.kind === 'full') {
        const wet = (() => { const r = S.rooms.find((x) => x.name === o.room); return r && rtOf(r.type).wet; })();
        T.WINDOWS.push({ id: oid(o.room || 'window'), run: o.run, x0, x1, z0, z1, sill: o.kind === 'full' ? 0 : wet ? 1.6 : 0.9, head: o.kind === 'full' ? gh : dh, type: o.kind === 'full' ? 'slide' : 'high', kind: o.kind, room: o.room, note: 'Read from the plan; check the sill height' });
      } else {
        const nm = o.kind === 'opening' ? (o.room ? o.room + ' opening (no door)' : 'Opening (no door)') : (o.room ? o.room + ' door' : 'Door');
        T.DOORS.push({ id: oid(o.room || o.kind), name: nm, gap: o.rect, leaf: null, kind: o.kind, note: (o.widthM.toFixed(2)) + ' m, read from the plan; set the hinge side and swing' });
      }
    }
    for (const rm of rooms) {
      if (!rm.roomId) continue;
      const r = roomById(rm.roomId), id = idOf(r.name);
      const d = rm.parts.length === 1 ? (rm.rect[2] - rm.rect[0]).toFixed(2) + ' \u00d7 ' + (rm.rect[3] - rm.rect[1]).toFixed(2) + ' m' : rm.areaM2.toFixed(1) + ' m\u00b2';
      const row = { id, name: r.name, dims: d, area: f.name, rect: rm.rect, lab: rm.lab };
      if (rm.parts.length > 1) row.parts = rm.parts;
      T.ROOMS.push(row);
      const mat = rv(r, 'floor');
      for (const p of rm.parts) {
        if (mat && mat !== 'porcelain') T.FLOORS.push(p.concat([mat]));
        T.CEILINGS.push(p.concat([r.type === 'kitchen' ? kceil : ceil]));
      }
    }
    const fp = bboxOf(walls.length ? walls : rooms.flatMap((r) => r.parts));
    return { units: 'm', axes: 'x east, z south, origin at the outer north-west corner', scale: { pxPerM: round(P.ppm, 3), source: P.src === 'line' ? 'scale line drawn by the owner' : 'estimated from the wall thickness (check it)' }, north: f.north, sizeM: [round(fp[2] - fp[0], 2), round(fp[3] - fp[1], 2)], rooms, openings, tables: T };
  }
  async function annotatedPng(f) {
    if (!f.layout && !f.scale) return null;
    const im = await loadImg(f.planFile); if (!im) return null;
    const s = Math.min(1, 3000 / Math.max(im.naturalWidth, im.naturalHeight));
    const cv = document.createElement('canvas'); cv.width = Math.round(im.naturalWidth * s); cv.height = Math.round(im.naturalHeight * s);
    const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.setTransform(s, 0, 0, s, 0, 0);
    drawLayout(c, f, { img: im, planAlpha: 0.5, u: Math.max(1, Math.max(im.naturalWidth, im.naturalHeight) / 1100) });
    try { const blob = await new Promise((r) => cv.toBlob(r, 'image/png')); return blob ? new Uint8Array(await blob.arrayBuffer()) : null; } catch (e) { return null; }
  }
