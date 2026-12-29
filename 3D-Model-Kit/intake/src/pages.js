  // ======================================================================================================
  // Floors overview, floor pages and room pages
  // ======================================================================================================
  function floorSummary(f) {
    const plan = fileById(f.planFile), rooms = roomsOf(f.id);
    const bits = [plural(rooms.length, 'room')];
    bits.push(plan ? (isImg(plan) ? 'plan attached' : 'PDF plan attached') : 'no plan yet');
    if (f.layout) bits.push('layout: ' + plural(f.layout.walls.length, 'wall') + ', ' + plural(f.layout.regions.length, 'area'));
    if (f.scale && f.scale.m) bits.push('scale set'); else if (f.layout && f.layout.ppmEst) bits.push('size estimated');
    return bits.join(' \u00b7 ');
  }
  function moveFloor(f, d) { const i = S.floors.indexOf(f), j = i + d; if (j < 0 || j >= S.floors.length) return; S.floors.splice(i, 1); S.floors.splice(j, 0, f); S.autoFloors = false; markDraft(); save(); renderPage({ keepScroll: true }); }
  function deleteFloor(f) {
    const n = roomsOf(f.id).length;
    if (S.floors.length === 1) { toast('A home needs at least one floor.'); return; }
    if (!confirm('Delete ' + (f.name || 'this floor') + '?' + (n ? ' Its ' + plural(n, 'room') + ' and its plan are removed too.' : ''))) return;
    for (const r of roomsOf(f.id)) removeRoom(r.id);
    for (const x of S.files.filter((x) => x.floorId === f.id)) removeFileNow(x.id);
    S.floors = S.floors.filter((x) => x !== f); S.autoFloors = false; markDraft(); save();
    if (S.page === 'floor:' + f.id) S.page = 'floors';
    renderPage({ keepScroll: true });
  }
  STEP_RENDER.floors = (host) => {
    if (!S.floors.length) seedFloors(true);
    const card = h('div', { class: 'card' }, h('div', { class: 'cardhead' }, h('h2', null, 'Floors'), h('span', { class: 'grow' }), h('span', { class: 'help' }, 'Set from the property type: ' + (PTYPES.find((p) => p[0] === val('project.type')) || ['', 'Apartment'])[1])));
    const ul = h('ul', { class: 'floorlist' });
    S.floors.forEach((f, i) => {
      const st = statusOf({ id: 'floor:' + f.id, kind: 'floor', floor: f });
      ul.append(h('li', { class: 'floorrow s-' + st.st },
        h('span', { class: 'fnum' }, String(i + 1)),
        h('div', { class: 'fname' }, h('b', null, f.name || kindLabel(f.kind)), h('span', null, kindLabel(f.kind) + ' \u00b7 ' + floorSummary(f))),
        h('button', { class: 'btn small primary', type: 'button', onclick: () => go('floor:' + f.id) }, 'Open'),
        h('button', { class: 'btn ghost small', type: 'button', disabled: i === 0 ? true : null, onclick: () => moveFloor(f, -1), 'aria-label': 'Move ' + f.name + ' up' }, '\u2191'),
        h('button', { class: 'btn ghost small', type: 'button', disabled: i === S.floors.length - 1 ? true : null, onclick: () => moveFloor(f, 1), 'aria-label': 'Move ' + f.name + ' down' }, '\u2193'),
        h('button', { class: 'btn ghost small danger', type: 'button', onclick: () => deleteFloor(f) }, 'Delete')));
    });
    card.append(ul);
    const kind = h('select', { 'aria-label': 'Kind of floor' }, FKINDS.map(([k, l]) => h('option', { value: k }, l)));
    kind.value = S.floors.some((f) => f.kind === 'ground') ? 'first' : 'ground';
    const name = h('input', { type: 'text', placeholder: 'Name (optional), e.g. Ground floor', 'aria-label': 'Name of the new floor' });
    card.append(h('div', { class: 'addrow' }, kind, name, h('button', { class: 'btn', type: 'button', onclick: () => { const f = newFloor(kind.value, name.value.trim() || kindLabel(kind.value)); S.floors.push(f); S.autoFloors = false; markDraft(); save(); toast(f.name + ' added.'); renderPage({ keepScroll: true }); } }, 'Add a floor')));
    host.append(card);
    host.append(h('div', { class: 'card tips' }, h('h2', null, 'How each floor works'),
      h('ol', null,
        h('li', null, 'Attach the plan of the floor. An image (PNG or JPG) or a screenshot works best; paste one with Ctrl+V.'),
        h('li', null, 'Mark one length you know on the plan, so the model gets the right size.'),
        h('li', null, 'Press "Read the layout from the plan". Walls, doors, windows and room areas appear on top of your plan.'),
        h('li', null, 'Correct anything it got wrong, and pick the room for each area. Then open each room and describe it.'))));
  };

  // ---------- one floor ----------
  function renderFloorPage(host, f, pg) {
    host.append(h('h1', null, f.name || kindLabel(f.kind)));
    host.append(h('p', { class: 'lead' }, 'Attach the plan of this floor, read the layout from it, correct it, then add and describe the rooms.'));
    const lb = leftBox(pg); if (lb) host.append(lb);
    // floor details
    const nm = h('input', { type: 'text', id: 'fl_name', value: f.name || '' });
    nm.addEventListener('input', () => { f.name = nm.value; S.autoFloors = false; markDraft(); save(); clearTimeout(nm._t); nm._t = setTimeout(buildRail, 300); });
    const kd = h('select', { id: 'fl_kind' }, FKINDS.map(([k, l]) => h('option', { value: k }, l))); kd.value = f.kind;
    kd.addEventListener('change', () => { f.kind = kd.value; S.autoFloors = false; markDraft(); save(); renderPage({ keepScroll: true }); });
    const ch = h('input', { type: 'number', id: 'fl_ceil', step: '0.01', min: '2', max: '8', placeholder: String(val('heights.ceiling')) }); ch.value = f.ceiling || '';
    ch.addEventListener('input', () => { f.ceiling = ch.value === '' ? '' : Number(ch.value); markDraft(); save(); });
    const nt = h('textarea', { id: 'fl_notes', rows: 2, placeholder: 'e.g. the stairs arrive in the hall; the roof has the water tanks' }); nt.value = f.notes || '';
    nt.addEventListener('input', () => { f.notes = nt.value; markDraft(); save(); });
    host.append(h('div', { class: 'card' }, h('div', { class: 'cardhead' }, h('h2', null, 'This floor'), h('span', { class: 'grow' }), h('button', { class: 'btn ghost small danger', type: 'button', onclick: () => deleteFloor(f) }, 'Delete this floor')),
      h('div', { class: 'grid2' },
        h('div', { class: 'field' }, h('label', { for: 'fl_name' }, 'Name'), h('div', { class: 'ctl' }, nm)),
        h('div', { class: 'field' }, h('label', { for: 'fl_kind' }, 'Kind of floor'), h('div', { class: 'ctl' }, kd)),
        h('div', { class: 'field' }, h('label', { for: 'fl_ceil' }, 'Ceiling height on this floor, if different'), h('div', { class: 'ctl' }, ch, h('span', { class: 'unit' }, 'm'))),
        h('div', { class: 'field full' }, h('label', { for: 'fl_notes' }, 'Notes about this floor'), h('div', { class: 'ctl' }, nt)))));
    host.append(planCard(f));
    host.append(layoutCard(f));
    host.append(roomsCard(f));
  }
  function planCard(f) {
    const card = h('div', { class: 'card', 'data-act': 'plan' }, h('h2', null, 'Plan of this floor'));
    card.append(h('p', { class: 'help' }, 'An image of the plan (PNG or JPG) lets the app read the layout. A PDF from the architect is welcome too; add a screenshot of it as well. You can paste a screenshot with Ctrl+V anywhere on this page.'));
    card.append(dropZone('Attach the plan', 'Drop the file here, or click to choose (image or PDF)', 'image/*,.pdf,application/pdf,.dwg,.dxf', async (fl) => { await addFiles(fl, 'plan', { floorId: f.id }); renderPage({ keepScroll: true }); }, true));
    const list = S.files.filter((x) => x.kind === 'plan' && x.floorId === f.id);
    if (list.length) card.append(h('ul', { class: 'files' }, list.map((x) => fileRow(x, { active: f.planFile === x.id, note: f.planFile === x.id ? 'used for the layout' : '', btn: f.planFile !== x.id && isImg(x) ? h('button', { class: 'btn small', type: 'button', onclick: () => { if (f.layout && !confirm('Use this file instead? The layout read from the other file is removed.')) return; f.planFile = x.id; f.layout = null; f.scale = null; markDraft(); save(); renderPage({ keepScroll: true }); } }, 'Use this one') : null }))));
    const paste = async (e) => {
      const items = Array.from((e.clipboardData && e.clipboardData.items) || []).filter((it) => it.kind === 'file' && /^image\//.test(it.type));
      if (!items.length) return;
      if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      e.preventDefault();
      await addFiles(items.map((it) => it.getAsFile()), 'plan', { floorId: f.id });
      renderPage({ keepScroll: true });
    };
    document.addEventListener('paste', paste);
    PAGE_CLEANUP.push(() => document.removeEventListener('paste', paste));
    return card;
  }
  function roomsCard(f) {
    const card = h('div', { class: 'card', 'data-act': 'rooms' }, h('div', { class: 'cardhead' }, h('h2', null, 'Rooms on this floor')));
    const rooms = roomsOf(f.id);
    const quick = h('div', { class: 'quick' }, h('span', { class: 'help' }, 'Add:'), QUICK.map((t) => h('button', { class: 'chip add', type: 'button', onclick: () => { const r = addRoom(f.id, t); toast(r.name + ' added.'); renderPage({ keepScroll: true }); } }, '+ ' + typeLabel(t).split(' / ')[0])));
    const more = h('select', { 'aria-label': 'Add another type of room' }, h('option', { value: '' }, 'More room types\u2026'), Object.keys(RT).filter((t) => !QUICK.includes(t)).map((t) => h('option', { value: t }, typeLabel(t))));
    more.addEventListener('change', () => { if (!more.value) return; const r = addRoom(f.id, more.value); toast(r.name + ' added.'); renderPage({ keepScroll: true }); });
    quick.append(more);
    card.append(quick);
    if (!rooms.length && ['main', 'ground'].includes(f.kind) && !isHouse()) card.append(h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', onclick: () => { for (const [t, n] of TYPICAL) addRoom(f.id, t, n); toast('A typical set of rooms added. Rename or delete any of them.'); renderPage({ keepScroll: true }); } }, 'Add a typical 3-bedroom set')));
    if (!rooms.length) { card.append(h('div', { class: 'empty' }, f.layout ? 'No rooms yet. Use "Create rooms from the areas" above, or add rooms here.' : 'No rooms yet. Add them here, or read the layout from the plan first and create them from its areas.')); return card; }
    const t = h('table', { class: 'sum rooms' }, h('thead', null, h('tr', null, h('th', null, 'Room'), h('th', null, 'Type'), h('th', null, 'On the plan'), h('th', null, ''))));
    const tb = h('tbody');
    for (const r of rooms) {
      const g = f.layout && f.layout.regions.find((x) => x.roomId === r.id);
      const a = g ? regionAreaM2(f, g) : null;
      const st = statusOf({ id: 'room:' + r.id, kind: 'room', room: r });
      tb.append(h('tr', { class: 's-' + st.st },
        h('td', null, h('button', { class: 'linkbtn strong', type: 'button', onclick: () => go('room:' + r.id) }, r.name.trim() || 'Unnamed room'), r.guessed ? h('span', { class: 'badge warn' }, 'check') : null),
        h('td', null, typeLabel(r.type)),
        h('td', null, g ? 'Area ' + (f.layout.regions.indexOf(g) + 1) + (a ? ' \u00b7 ' + a.toFixed(1) + ' m\u00b2' : '') : (f.layout ? h('span', { class: 'muted' }, 'not placed') : '\u2014')),
        h('td', { class: 'right' }, h('button', { class: 'btn small', type: 'button', onclick: () => go('room:' + r.id) }, 'Describe'), ' ', h('button', { class: 'btn ghost small danger', type: 'button', onclick: () => { if (confirm('Delete ' + (r.name || 'this room') + '?')) { removeRoom(r.id); renderPage({ keepScroll: true }); } } }, 'Delete'))));
    }
    t.append(tb);
    card.append(h('div', { class: 'scroll' }, t));
    return card;
  }

  // ---------- one room ----------
  function renderRoomPage(host, r, pg) {
    const f = floorById(r.floorId) || S.floors[0];
    const wasGuessed = r.guessed;
    r.guessed = false;
    const t = rtOf(r.type);
    host.append(h('h1', null, r.name.trim() || 'Unnamed room'));
    host.append(h('p', { class: 'lead' }, typeLabel(r.type) + ' on ' + (f ? f.name : 'this floor') + '. ' + t.desc));
    if (wasGuessed) host.append(h('div', { class: 'left warn' }, h('div', { class: 'lefthead' }, 'Made from the plan'), h('p', null, 'The app guessed this room from its size and shape. Check its name and type below.')));
    const lb = leftBox(pg); if (lb) host.append(lb);
    const nm = h('input', { type: 'text', id: 'rm_name', value: r.name, 'aria-required': 'true' });
    nm.addEventListener('input', () => { r.name = nm.value; markDraft(); save(); clearTimeout(nm._t); nm._t = setTimeout(() => { buildRail(); const h1 = $('#stepHost h1'); if (h1) h1.textContent = r.name.trim() || 'Unnamed room'; }, 250); });
    const ty = h('select', { id: 'rm_type' });
    const groups = [['living', 'Living'], ['bed', 'Bedrooms and work'], ['wet', 'Kitchen, bathrooms, laundry'], ['service', 'Service'], ['out', 'Outdoor']];
    for (const [a, l] of groups) ty.append(h('optgroup', { label: l }, Object.keys(RT).filter((k) => RT[k].area === a && k !== 'other').map((k) => h('option', { value: k }, typeLabel(k)))));
    ty.append(h('option', { value: 'other' }, 'Other'));
    ty.value = r.type;
    ty.addEventListener('change', () => { r.type = ty.value; r.guessed = false; markDraft(); save(); renderPage({ keepScroll: true }); });
    const fs = h('select', { id: 'rm_floor' }, S.floors.map((x) => h('option', { value: x.id }, x.name || kindLabel(x.kind)))); fs.value = r.floorId;
    fs.addEventListener('change', () => { for (const x of S.floors) if (x.layout) for (const g of x.layout.regions) if (g.roomId === r.id) g.roomId = null; r.floorId = fs.value; markDraft(); save(); renderPage({ keepScroll: true }); });
    const ar = h('select', { id: 'rm_area' }, h('option', { value: '' }, f && f.layout ? 'Not placed on the plan' : 'No layout read yet'));
    if (f && f.layout) f.layout.regions.forEach((g, i) => { const owner = g.roomId && roomById(g.roomId); const a = regionAreaM2(f, g); ar.append(h('option', { value: g.id }, 'Area ' + (i + 1) + (a ? ' (' + a.toFixed(1) + ' m\u00b2)' : '') + (owner && owner !== r ? ' \u00b7 now ' + owner.name : ''))); });
    const cur = f && f.layout && f.layout.regions.find((g) => g.roomId === r.id); ar.value = cur ? cur.id : '';
    ar.disabled = !(f && f.layout);
    ar.addEventListener('change', () => { linkRegion(f, ar.value || null, r.id); renderPage({ keepScroll: true }); });
    const ps = pages().filter((p) => p.kind === 'room'), i = ps.findIndex((p) => p.id === pg.id);
    host.append(h('div', { class: 'card', 'data-k': '_name' }, h('div', { class: 'cardhead' }, h('h2', null, 'Room'), h('span', { class: 'grow' }),
      i > 0 ? h('button', { class: 'btn ghost small', type: 'button', onclick: () => go(ps[i - 1].id) }, '\u2190 ' + ps[i - 1].title) : null,
      i < ps.length - 1 ? h('button', { class: 'btn ghost small', type: 'button', onclick: () => go(ps[i + 1].id) }, ps[i + 1].title + ' \u2192') : null),
      h('div', { class: 'grid2' },
        h('div', { class: 'field' }, h('label', { for: 'rm_name' }, 'Name', h('span', { class: 'req' }, 'required')), h('div', { class: 'ctl' }, nm)),
        h('div', { class: 'field' }, h('label', { for: 'rm_type' }, 'Type of room'), h('div', { class: 'ctl' }, ty), h('div', { class: 'help' }, 'The type decides the questions below and the furniture in the model.')),
        h('div', { class: 'field' }, h('label', { for: 'rm_floor' }, 'Floor'), h('div', { class: 'ctl' }, fs)),
        h('div', { class: 'field' }, h('label', { for: 'rm_area' }, 'Area on the plan'), h('div', { class: 'ctl' }, ar), h('div', { class: 'help' }, f && f.layout ? 'Or click the area on the small plan.' : 'Read the layout on the floor page to place rooms.'))),
      h('div', { class: 'acts' }, h('button', { class: 'btn ghost small danger', type: 'button', onclick: () => { if (!confirm('Delete ' + (r.name || 'this room') + '?')) return; removeRoom(r.id); S.page = 'floor:' + r.floorId; renderPage(); } }, 'Delete this room'))));
    if (f && f.layout && fileById(f.layout.fileId) && BLOBS.has(f.layout.fileId)) host.append(miniPlanCard(f, r));
    const ctx = roomCtx(r);
    for (const s of roomSetsOf(r)) for (const g of RSETS[s]) host.append(g.custom ? CUSTOM[g.custom]() : renderGroup(g, ctx));
  }
  function roomAreaHelp(r) {
    const f = floorById(r.floorId), g = f && f.layout && f.layout.regions.find((x) => x.roomId === r.id);
    if (!g) return '';
    const a = regionAreaM2(f, g), d = regionDimsM(f, g);
    return a ? 'From the plan: about ' + a.toFixed(1) + ' m\u00b2' + (d ? ' (' + d + ')' : '') + '.' : '';
  }
