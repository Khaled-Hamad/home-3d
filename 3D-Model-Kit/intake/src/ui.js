  // ======================================================================================================
  // Pages, the rail tree, what is left to do, tooltips and fields
  // ======================================================================================================
  function pages() {
    const out = [];
    for (const st of STEPS) {
      if (st.show && !st.show()) continue;
      out.push({ id: st.id, kind: 'step', st, title: st.title, sub: st.sub, sec: st.sec, level: 0 });
      if (st.id === 'floors') for (const f of S.floors) {
        out.push({ id: 'floor:' + f.id, kind: 'floor', floor: f, title: f.name || kindLabel(f.kind), sub: 'Plan, layout and rooms', sec: st.sec, level: 1 });
        for (const r of roomsOf(f.id)) out.push({ id: 'room:' + r.id, kind: 'room', room: r, floor: f, title: r.name.trim() || 'Unnamed room', sub: typeLabel(r.type), sec: st.sec, level: 2 });
      }
    }
    return out;
  }
  function curPage() { const ps = pages(); return ps.find((p) => p.id === S.page) || ps[0]; }
  function go(id) { S.page = id; save(); hideTip(); renderPage(); }
  const emptyVal = (v) => v === undefined || v === null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length);
  const visible = (f, arg) => !f.show || !!f.show(arg);

  // ---------- what is left: 'bad' = required and missing, 'warn' = recommended ----------
  function stepIssues(id) {
    const out = [], add = (level, text, k) => out.push({ level, text, k });
    for (const g of (FIELDS[id] || [])) {
      if (g.show && !g.show()) continue;
      for (const f of (g.fields || [])) {
        if (!visible(f)) continue;
        if (!emptyVal(val(f.k))) continue;
        if (f.req) add('bad', f.label + ' is required.', f.k);
        else if (f.rec) add('warn', 'Recommended: ' + f.label.charAt(0).toLowerCase() + f.label.slice(1) + '.', f.k);
      }
    }
    if (id === 'floors') {
      if (!S.floors.length) add('bad', 'Add at least one floor.');
      else if (!S.floors.some((f) => f.planFile)) add('bad', 'Attach the plan of at least one floor.');
    }
    if (id === 'delivery' && !['delivery.contactName', 'delivery.contactPhone', 'delivery.contactEmail'].some((k) => String(val(k) || '').trim())) add('warn', 'Recommended: a contact, so questions can reach you.', 'delivery.contactName');
    return out;
  }
  function floorIssues(f) {
    const out = [], add = (level, text, act) => out.push({ level, text, act });
    const idx = S.floors.indexOf(f), plan = fileById(f.planFile), rooms = roomsOf(f.id);
    const imgs = S.files.filter((x) => x.kind === 'plan' && x.floorId === f.id && isImg(x));
    if (!plan) add(idx === 0 || !S.floors.some((x) => x.planFile) ? 'bad' : 'warn', idx === 0 ? 'Attach the plan of this floor.' : 'Recommended: attach the plan of this floor.', 'plan');
    else if (plan.missing) add('bad', 'The plan file is no longer on this device. Attach it again.', 'plan');
    if (plan && !imgs.length) add('warn', 'The plan is a PDF. Add a picture of it too (PNG or JPG, or paste a screenshot) so the layout can be read from it.', 'plan');
    if (imgs.length && !f.layout) add('warn', 'Recommended: read the layout from the plan (one click), then check it.', 'layout');
    if (imgs.length && !(f.scale && f.scale.m) && !String(f.knownDim || '').trim()) add('warn', f.layout && f.layout.ppmEst ? 'The size is estimated from the wall thickness. Mark a scale line to make it exact.' : 'Recommended: mark a scale line on the plan (or type one length you know) so the model gets the right size.', 'scale');
    if (f.north === 'unknown') add('warn', 'North is not known, so sunlight and views may face the wrong way.', 'north');
    if (!rooms.length) add(f.kind === 'roof' ? 'warn' : 'bad', f.kind === 'roof' ? 'Recommended: add the spaces on the roof.' : 'Add the rooms on this floor.', 'rooms');
    if (f.layout) {
      const free = f.layout.regions.filter((g) => !g.roomId || !roomById(g.roomId)).length;
      if (free) add('warn', plural(free, 'area') + ' on the plan ' + (free === 1 ? 'has' : 'have') + ' no room yet. Pick a room for ' + (free === 1 ? 'it' : 'each') + ' or create rooms from them.', 'layout');
      const linked = new Set(f.layout.regions.map((g) => g.roomId));
      const un = rooms.filter((r) => !linked.has(r.id) && !rtOf(r.type).outdoor).map((r) => r.name.trim() || 'Unnamed room');
      if (un.length) add('warn', 'Not placed on the plan yet: ' + un.join(', ') + '.', 'rooms');
    }
    const gs = rooms.filter((r) => r.guessed).map((r) => r.name);
    if (gs.length) add('warn', 'Check the name and type of the rooms made from the plan: ' + gs.join(', ') + '.', 'rooms');
    return out;
  }
  function roomIssues(r) {
    const out = [], add = (level, text, k) => out.push({ level, text, k });
    if (!r.name.trim()) add('bad', 'Give this room a name.', '_name');
    else if (S.rooms.some((x) => x !== r && x.name.trim().toLowerCase() === r.name.trim().toLowerCase())) add('warn', 'Another room is also called "' + r.name.trim() + '". Give each room its own name.', '_name');
    if (r.type === 'other' && emptyVal(rv(r, 'desc'))) add('warn', 'Recommended: say what happens in this room.', 'desc');
    return out;
  }
  function issuesFor(pg) {
    if (pg.kind === 'floor') return floorIssues(pg.floor);
    if (pg.kind === 'room') return roomIssues(pg.room);
    return stepIssues(pg.id);
  }
  function allIssues() { const out = []; for (const pg of pages()) for (const i of issuesFor(pg)) out.push(Object.assign({ page: pg.id, pageTitle: pg.title, kind: pg.kind }, i)); return out; }
  function statusOf(pg, list) {
    let l = list || issuesFor(pg);
    if (pg.id === 'floors') for (const p2 of pages()) if (p2.kind !== 'step') l = l.concat(issuesFor(p2));
    const bad = l.filter((x) => x.level === 'bad').length, warn = l.filter((x) => x.level === 'warn').length;
    const seen = !!S.visited[pg.id] || !!S.visited.review || (pg.id === 'floors' && S.floors.some((f) => S.visited['floor:' + f.id]));
    if (pg.id === 'review') return { st: S.status === 'final' ? 'done' : seen ? 'seen' : 'todo', bad: 0, warn: 0 };
    // pages not opened yet keep their number; their tooltip still lists what they need
    if (!seen && pg.id !== 'welcome') return { st: 'todo', bad, warn };
    if (bad) return { st: 'bad', bad, warn };
    if (warn) return { st: 'warn', bad, warn };
    return { st: seen ? 'done' : 'todo', bad, warn };
  }

  // ---------- tooltip that also works in embedded previews and with the keyboard ----------
  let TIP_FOR = null;
  function showTip(anchor, content) {
    const t = $('#tip'); if (!t) return;
    t.textContent = ''; t.append(content); t.hidden = false; TIP_FOR = anchor;
    const r = anchor.getBoundingClientRect(), tw = t.offsetWidth, th = t.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
    let x = r.right + 10, y = r.top + r.height / 2 - th / 2;
    if (x + tw > vw - 8) { x = Math.max(8, Math.min(vw - tw - 8, r.left)); y = r.bottom + 8; if (y + th > vh - 8) y = r.top - th - 8; }
    t.style.left = Math.round(x) + 'px'; t.style.top = Math.round(Math.max(8, Math.min(vh - th - 8, y))) + 'px';
  }
  function hideTip() { const t = $('#tip'); if (t) t.hidden = true; TIP_FOR = null; }
  function bindTip(el, fn) {
    const on = () => showTip(el, fn());
    el.addEventListener('mouseenter', on); el.addEventListener('focus', on);
    el.addEventListener('mouseleave', hideTip); el.addEventListener('blur', hideTip);
  }
  function issueListNode(list, max) {
    const ul = h('ul', { class: 'tiplist' });
    for (const i of list.slice(0, max || 8)) ul.append(h('li', { class: i.level }, h('b', null, i.level === 'bad' ? 'Required' : 'Recommended'), ' ', i.text.replace(/^Recommended: /, '').replace(/^./, (c) => c.toUpperCase())));
    if (list.length > (max || 8)) ul.append(h('li', null, '\u2026 and ' + (list.length - (max || 8)) + ' more'));
    return ul;
  }
  function tipContent(pg) {
    let own = issuesFor(pg);
    const box = h('div', null, h('div', { class: 'tiphead' }, pg.title));
    if (pg.id === 'floors') {
      const inner = [];
      for (const p2 of pages()) if (p2.kind !== 'step') for (const i of issuesFor(p2)) inner.push(Object.assign({}, i, { text: p2.title + ': ' + i.text.replace(/^Recommended: /, '') }));
      own = own.concat(inner);
    }
    const st = statusOf(pg);
    if (own.length) box.append(issueListNode(own));
    else box.append(h('div', { class: 'tipok' }, pg.id === 'review' ? (S.status === 'final' ? 'Confirmed and ready to send.' : 'Check and confirm your answers here.') : st.st === 'todo' ? 'Not opened yet. Nothing required here.' : 'Nothing left to do here.'));
    if (own.length && st.st === 'todo') box.insertBefore(h('div', { class: 'tipfoot' }, 'Not opened yet. This page will need:'), box.childNodes[1]);
    if (own.length && pg.id !== 'floors') box.append(h('div', { class: 'tipfoot' }, 'Open the page to see each item.'));
    return box;
  }

  // ---------- the rail ----------
  function buildRail() {
    const host = $('#railTree'); host.textContent = '';
    const ps = pages();
    let n = 0;
    for (const [sec, secLabel] of SECTIONS) {
      const inSec = ps.filter((p) => p.sec === sec);
      if (!inSec.length) continue;
      host.append(h('div', { class: 'rsec' }, secLabel));
      const ol = h('ol', { class: 'tree' });
      for (const pg of inSec) {
        if (pg.kind === 'room' && S.open[pg.floor.id] === false) continue;
        const num = pg.kind === 'step' ? String(++n) : '';
        const b = h('button', { class: 'node lvl' + pg.level + ' k-' + pg.kind, type: 'button', 'data-page': pg.id, 'data-num': num, 'aria-describedby': 'sr_' + pg.id.replace(/\W/g, '_') },
          h('span', { class: 'st', 'aria-hidden': 'true' }, num),
          h('span', { class: 'txt' }, h('span', { class: 'lt' }, pg.title), pg.kind !== 'room' ? h('span', { class: 'ls' }, pg.sub) : h('span', { class: 'ls' }, pg.sub)),
          h('span', { class: 'sr', id: 'sr_' + pg.id.replace(/\W/g, '_') }));
        b.addEventListener('click', () => go(pg.id));
        bindTip(b, () => tipContent(pg));
        const li = h('li', { class: 'l' + pg.level }, b);
        if (pg.kind === 'floor') {
          const open = S.open[pg.floor.id] !== false, cnt = roomsOf(pg.floor.id).length;
          const tw = h('button', { class: 'twisty', type: 'button', 'aria-expanded': String(open), 'aria-label': (open ? 'Hide' : 'Show') + ' the rooms of ' + pg.title, title: open ? 'Hide rooms' : 'Show rooms' }, open ? '\u25be' : '\u25b8');
          tw.addEventListener('click', (e) => { e.stopPropagation(); S.open[pg.floor.id] = !open; save(); buildRail(); });
          li.prepend(tw);
          b.querySelector('.ls').textContent = cnt ? plural(cnt, 'room') : 'Plan, layout and rooms';
        }
        ol.append(li);
      }
      host.append(ol);
    }
    refreshChrome();
  }
  function refreshChrome() {
    const ps = pages(), cur = curPage();
    for (const b of $$('#railTree .node')) {
      const pg = ps.find((p) => p.id === b.dataset.page);
      if (!pg) continue;
      const s = statusOf(pg), st = b.querySelector('.st');
      b.classList.remove('s-bad', 's-warn', 's-done', 's-todo', 's-seen');
      b.classList.add('s-' + s.st);
      st.textContent = s.st === 'bad' ? '!' : s.st === 'done' ? '\u2713' : (b.dataset.num || '');
      if (pg.id === cur.id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
      const sr = b.querySelector('.sr');
      sr.textContent = s.st === 'bad' ? ', ' + plural(s.bad, 'required item') + ' missing' : s.st === 'warn' ? ', ' + plural(s.warn, 'recommendation') : s.st === 'done' ? ', done' : '';
      if (pg.kind === 'room') b.querySelector('.lt').textContent = pg.title;
    }
    const all = allIssues(), bad = all.filter((i) => i.level === 'bad').length, warn = all.length - bad;
    const chip = $('#issueChip');
    chip.className = 'ichip ' + (bad ? 'bad' : warn ? 'warn' : 'ok');
    chip.textContent = bad ? plural(bad, 'required item') + (warn ? ' \u00b7 ' + warn + ' to check' : '') : warn ? 'Required answers done \u00b7 ' + warn + ' to check' : 'All done';
    const i = Math.max(0, ps.findIndex((p) => p.id === cur.id));
    $('#progBar').style.inlineSize = Math.round(i / Math.max(1, ps.length - 1) * 100) + '%';
    $('#progTxt').textContent = 'Page ' + (i + 1) + ' of ' + ps.length;
    $('#projChip').textContent = String(val('project.name') || '');
    $('#btnBack').disabled = i === 0;
    const nx = $('#btnNext');
    nx.hidden = cur.id === 'review';
    const next = ps[i + 1];
    nx.textContent = cur.id === 'welcome' ? 'Start' : next ? 'Next: ' + next.title : 'Next';
    if (TIP_FOR && TIP_FOR.isConnected) { const pg = ps.find((p) => p.id === TIP_FOR.dataset.page); if (pg) showTip(TIP_FOR, tipContent(pg)); }
  }
  function issuePanel() {
    const p = $('#issuePanel');
    if (!p.hidden) { p.hidden = true; $('#issueChip').setAttribute('aria-expanded', 'false'); return; }
    p.textContent = '';
    const all = allIssues();
    p.append(h('div', { class: 'iphead' }, h('b', null, all.length ? 'What is left' : 'Nothing is left'), h('button', { class: 'btn ghost small', type: 'button', onclick: issuePanel }, 'Close')));
    if (!all.length) p.append(h('p', { class: 'muted' }, 'Every required answer is in. Go to Review & send to confirm and send the brief.'));
    const ul = h('ul', { class: 'issues' });
    for (const i of all) {
      ul.append(h('li', { class: i.level }, h('span', null, h('b', null, i.pageTitle + ': '), i.text), h('button', { class: 'btn small', type: 'button', onclick: () => { p.hidden = true; go(i.page); setTimeout(() => focusIssue(i), 60); } }, 'Go')));
    }
    p.append(ul); p.hidden = false; $('#issueChip').setAttribute('aria-expanded', 'true');
  }
  function focusIssue(i) {
    let el = null;
    if (i.k) el = document.querySelector('[data-k="' + i.k + '"]');
    if (!el && i.act) el = document.querySelector('[data-act="' + i.act + '"]');
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600);
    const ctl = el.querySelector('input,select,textarea,button'); if (ctl) setTimeout(() => ctl.focus({ preventScroll: true }), 300);
  }
  function leftBox(pg) {
    const list = issuesFor(pg);
    if (!list.length) return null;
    const bad = list.filter((x) => x.level === 'bad').length;
    const box = h('div', { class: 'left ' + (bad ? 'bad' : 'warn'), role: 'note' }, h('div', { class: 'lefthead' }, bad ? 'Still needed on this page' : 'Worth checking on this page'));
    const ul = h('ul', null);
    for (const i of list) {
      const li = h('li', { class: i.level }, h('span', { class: 'lvl' }, i.level === 'bad' ? 'Required' : 'Recommended'), h('span', { class: 'tx' }, i.text.replace(/^Recommended: /, '').replace(/^./, (c) => c.toUpperCase())));
      if (i.k || i.act) li.append(h('button', { class: 'linkbtn', type: 'button', onclick: () => focusIssue(i) }, 'Show me'));
      ul.append(li);
    }
    box.append(ul);
    return box;
  }

  // ---------- page rendering ----------
  const STEP_RENDER = {}, CUSTOM = {};
  let PAGE_CLEANUP = [];
  function renderPage(opt) {
    opt = opt || {};
    for (const fn of PAGE_CLEANUP) { try { fn(); } catch (e) { /* ignore */ } }
    PAGE_CLEANUP = [];
    const pg = curPage();
    S.page = pg.id;
    S.visited[pg.id] = true;
    const y = window.scrollY;
    const host = $('#stepHost'); host.textContent = '';
    if (pg.kind === 'floor') renderFloorPage(host, pg.floor, pg);
    else if (pg.kind === 'room') renderRoomPage(host, pg.room, pg);
    else {
      const st = pg.st;
      if (st.id !== 'welcome') { host.append(h('h1', null, st.title)); if (st.lead) host.append(h('p', { class: 'lead' }, st.lead)); const lb = leftBox(pg); if (lb) host.append(lb); }
      if (STEP_RENDER[st.id]) STEP_RENDER[st.id](host);
      for (const g of (FIELDS[st.id] || [])) { if (g.show && !g.show()) continue; host.append(g.custom ? CUSTOM[g.custom]() : renderGroup(g, GCTX)); }
      if (st.id === 'outdoor' && !outdoorSel().length) host.append(h('div', { class: 'empty' }, 'No outdoor spaces are picked. Choose them in the Property step.'));
    }
    buildRail(); save();
    if (opt.keepScroll) window.scrollTo(0, y); else { window.scrollTo(0, 0); $('#main').focus({ preventScroll: true }); }
    const cur = $('#railTree [aria-current="page"]'); if (cur && !opt.keepScroll) cur.scrollIntoView({ block: 'nearest' });
  }

  // ---------- fields ----------
  const GCTX = {
    get: (k) => val(k), set: (k, v) => setVal(k, v), touched: (k) => !!S.touched[k], defv: (f) => defOf(f), arg: null,
    keep: (f) => { S.a[f.k] = defOf(f); S.touched[f.k] = true; markDraft(); save(); refreshChrome(); }, rr: () => renderPage({ keepScroll: true })
  };
  function roomCtx(r) {
    const dv = (f) => typeof f.def === 'function' ? f.def(r) : f.def;
    return { get: (k) => rv(r, k), set: (k, v) => setRv(r, k, v), touched: (k) => !!(r.t && r.t[k]), defv: dv, arg: r, keep: (f) => setRv(r, f.k, dv(f)), rr: () => renderPage({ keepScroll: true }) };
  }
  function optsOf(f, ctx) {
    let o = typeof f.opts === 'function' ? f.opts(ctx.arg) : (f.opts || []);
    if (f.other && f.t === 'sel' && !o.some((x) => x[0] === 'other')) o = o.concat([['other', 'Other (type it)']]);
    return o;
  }
  function renderGroup(g, ctx) {
    const card = h('div', { class: 'card' });
    const fs = (g.fields || []).filter((f) => visible(f, ctx.arg));
    const head = h('div', { class: 'cardhead' });
    if (g.title) head.append(h('h2', null, g.title));
    const untouched = fs.filter((f) => f.def !== undefined && !ctx.touched(f.k));
    if (untouched.length > 1) {
      head.append(h('span', { class: 'grow' }), h('button', { class: 'linkbtn', type: 'button', onclick: () => { for (const f of untouched) ctx.keep(f); renderPage({ keepScroll: true }); toast('Defaults kept for ' + (g.title || 'this card') + '.'); } }, 'Keep all defaults on this card'));
    }
    if (head.childNodes.length) card.append(head);
    const grid = h('div', { class: 'grid2' });
    for (const f of fs) grid.append(renderField(f, ctx));
    card.append(grid);
    return card;
  }
  function paintDefState(f, el, ctx) {
    el.textContent = '';
    if (f.def === undefined || ctx.touched(f.k)) return;
    el.append(h('span', { class: 'badge', title: 'Leave it as it is and it is listed as an assumption' }, 'Default'));
    el.append(h('button', { class: 'linkbtn', type: 'button', onclick: () => { ctx.keep(f); paintDefState(f, el, ctx); } }, 'Keep'));
  }
  let FIELD_SEQ = 0;
  function renderField(f, ctx) {
    const id = 'f' + (++FIELD_SEQ) + '_' + f.k.replace(/\W/g, '_');
    const wide = f.full || f.t === 'area' || f.t === 'multi' || f.t === 'cards';
    const wrap = h('div', { class: 'field' + (wide ? ' full' : ''), 'data-k': f.k });
    const grouped = f.t === 'multi' || f.t === 'cards' || f.t === 'tog';
    const mark = f.req ? h('span', { class: 'req' }, 'required') : f.rec ? h('span', { class: 'rec' }, 'recommended') : null;
    wrap.append(grouped ? h('div', { class: 'lab', id: id + '_l' }, f.label, mark) : h('label', { for: id }, f.label, mark));
    const ctl = h('div', { class: 'ctl' });
    const v = ctx.get(f.k);
    const ds = f.def !== undefined ? h('span', { class: 'defst' }) : null;
    const after = () => { if (ds) paintDefState(f, ds, ctx); };
    let input = null;
    if (f.t === 'text' || f.t === 'date' || f.t === 'email' || f.t === 'tel') {
      input = h('input', { type: f.t, id, placeholder: f.ph || '', autocomplete: 'off', 'aria-required': f.req ? 'true' : null });
      input.value = v == null ? '' : String(v);
      input.addEventListener('input', () => { ctx.set(f.k, input.value); after(); });
    } else if (f.t === 'num') {
      input = h('input', { type: 'number', id, inputmode: 'decimal', step: f.step || 'any', min: f.min, max: f.max, placeholder: f.ph || '' });
      input.value = v === '' || v == null ? '' : String(v);
      const hint = h('span', { class: 'help warnhint' });
      input.addEventListener('input', () => {
        const n = input.value === '' ? '' : Number(input.value);
        ctx.set(f.k, n); after();
        hint.textContent = n !== '' && ((f.min != null && n < f.min) || (f.max != null && n > f.max)) ? 'Unusual value. Please check it.' : '';
      });
      ctl.append(input); if (f.unit) ctl.append(h('span', { class: 'unit' }, f.unit)); if (ds) ctl.append(ds); ctl.append(hint);
      input = null;
    } else if (f.t === 'sel') {
      const opts = optsOf(f, ctx);
      input = h('select', { id }, opts.map(([ov, ol]) => h('option', { value: ov }, ol)));
      if (v != null && !opts.some((o) => o[0] === String(v))) input.append(h('option', { value: String(v) }, String(v)));
      input.value = v == null ? '' : String(v);
      input.addEventListener('change', () => { ctx.set(f.k, input.value); after(); if (f.rr || f.other || (FIELD_DEPS[f.k])) ctx.rr(); });
    } else if (f.t === 'area') {
      input = h('textarea', { id, placeholder: f.ph || '', rows: 3 });
      input.value = v == null ? '' : String(v);
      input.addEventListener('input', () => { ctx.set(f.k, input.value); after(); });
    } else if (f.t === 'tog') {
      const cb = h('input', { type: 'checkbox', id, role: 'switch', 'aria-labelledby': id + '_l' });
      cb.checked = !!v;
      const tx = h('span', null, cb.checked ? 'Yes' : 'No');
      cb.addEventListener('change', () => { tx.textContent = cb.checked ? 'Yes' : 'No'; ctx.set(f.k, cb.checked); after(); if (FIELD_DEPS[f.k]) ctx.rr(); });
      input = h('label', { class: 'tog' }, cb, tx);
    } else if (f.t === 'multi') {
      const opts = optsOf(f, ctx);
      const cur = () => new Set(Array.isArray(ctx.get(f.k)) ? ctx.get(f.k) : []);
      const box = h('div', { class: 'chips', role: 'group', 'aria-labelledby': id + '_l' });
      const btns = [];
      const paint = () => { const s = cur(); for (const [b, ov] of btns) b.setAttribute('aria-pressed', String(s.has(ov))); cnt.textContent = s.size ? s.size + ' of ' + opts.length + ' picked' : 'None picked'; };
      for (const [ov, ol] of opts) {
        const b = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false' }, ol);
        b.addEventListener('click', () => { const s = cur(); if (s.has(ov)) s.delete(ov); else s.add(ov); ctx.set(f.k, opts.map((o) => o[0]).filter((x) => s.has(x))); paint(); after(); if (f.rr || FIELD_DEPS[f.k]) ctx.rr(); });
        btns.push([b, ov]); box.append(b);
      }
      const cnt = h('span', { class: 'help' });
      const all = h('button', { class: 'linkbtn', type: 'button', onclick: () => { ctx.set(f.k, opts.map((o) => o[0])); paint(); after(); if (f.rr || FIELD_DEPS[f.k]) ctx.rr(); } }, 'All');
      const none = h('button', { class: 'linkbtn', type: 'button', onclick: () => { ctx.set(f.k, []); paint(); after(); if (f.rr || FIELD_DEPS[f.k]) ctx.rr(); } }, 'None');
      input = h('div', { class: 'multi' }, box, h('div', { class: 'chipbar' }, cnt, all, none));
      paint();
    } else if (f.t === 'cards') {
      const opts = optsOf(f, ctx);
      input = h('div', { class: 'rcards', role: 'radiogroup', 'aria-labelledby': id + '_l' }, opts.map(([ov, ol, od]) => {
        const r = h('input', { type: 'radio', name: id, value: ov });
        r.checked = v === ov;
        r.addEventListener('change', () => { if (r.checked) { ctx.set(f.k, ov); after(); } });
        return h('label', { class: 'rcard' }, r, h('b', null, ol), od ? h('span', null, od) : null);
      }));
    }
    if (input) { ctl.append(input); if (f.unit) ctl.append(h('span', { class: 'unit' }, f.unit)); if (ds) ctl.append(ds); }
    after();
    wrap.append(ctl);
    if (f.other && ((f.t === 'sel' && v === 'other') || f.t === 'multi')) {
      const ok = f.k + '.other', ov = ctx.get(ok);
      const oi = h('input', { type: 'text', placeholder: f.t === 'multi' ? 'Something else? Type it here' : 'Type it here', 'aria-label': f.label + ': other' });
      oi.value = ov == null ? '' : String(ov);
      oi.addEventListener('input', () => ctx.set(ok, oi.value));
      wrap.append(h('div', { class: 'ctl other' }, oi));
    }
    const help = typeof f.help === 'function' ? f.help(ctx.arg) : f.help;
    if (help) wrap.append(h('div', { class: 'help' }, help));
    return wrap;
  }
  // fields that change which other questions are shown
  const FIELD_DEPS = {};
  for (const f of Object.values(FIELD_INDEX)) { const src = f.show ? String(f.show) : ''; const m = src.match(/val\('([^']+)'\)/g) || []; for (const x of m) FIELD_DEPS[x.slice(5, -2)] = true; }
  for (const g of Object.values(FIELDS).flat()) if (g.show) { const m = String(g.show).match(/val\('([^']+)'\)/g) || []; for (const x of m) FIELD_DEPS[x.slice(5, -2)] = true; }
  ['house.children', 'look.perRoom', 'bed.size', 'wardrobe', 'curtains', 'tv', 'ac', 'outdoor.spaces', 'project.type'].forEach((k) => { FIELD_DEPS[k] = true; });

  // ---------- custom blocks ----------
  function fileRow(f, extra) {
    const th = isImg(f) && !f.missing ? h('img', { class: 'thumb', alt: '', src: urlFor(f.id) || '' }) : h('span', { class: 'thumb' }, (extOf(f.name) || 'file').toUpperCase());
    return h('li', { class: extra && extra.active ? 'active' : '' }, th,
      h('div', { class: 'fname' }, h('b', null, f.name), h('span', null, fmtBytes(f.size) + (f.missing ? ' \u00b7 not on this device, attach it again' : '') + (extra && extra.note ? ' \u00b7 ' + extra.note : ''))),
      extra && extra.btn ? extra.btn : null,
      h('button', { class: 'btn ghost small danger', type: 'button', onclick: () => removeFile(f.id), 'aria-label': 'Remove ' + f.name }, 'Remove'));
  }
  function dropZone(label, sub, accept, onFiles, multiple) {
    const inp = h('input', { type: 'file', accept, multiple: multiple ? true : null, hidden: true });
    const z = h('div', { class: 'drop', tabindex: '0', role: 'button', 'aria-label': label }, h('b', null, label), h('span', null, sub), inp);
    z.addEventListener('click', (e) => { if (e.target !== inp) inp.click(); });
    z.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } });
    inp.addEventListener('change', () => { const fl = Array.from(inp.files); inp.value = ''; onFiles(fl); });
    z.addEventListener('dragover', (e) => { e.preventDefault(); z.classList.add('over'); });
    z.addEventListener('dragleave', () => z.classList.remove('over'));
    z.addEventListener('drop', (e) => { e.preventDefault(); z.classList.remove('over'); onFiles(Array.from(e.dataTransfer.files || [])); });
    return z;
  }
  CUSTOM.inspiration = () => {
    const card = h('div', { class: 'card' }, h('h2', null, 'Photos you like'), h('p', { class: 'help' }, 'Optional. Pictures of rooms, furniture or materials you like. They go into the package for the designer.'));
    card.append(dropZone('Add photos', 'Drop images here, or click to choose', 'image/*', async (fl) => { await addFiles(fl, 'inspiration'); renderPage({ keepScroll: true }); }, true));
    const list = S.files.filter((f) => f.kind === 'inspiration');
    if (list.length) card.append(h('ul', { class: 'files' }, list.map((f) => fileRow(f))));
    return card;
  };
  CUSTOM.roomPhotos = () => {
    const r = curPage().room;
    const card = h('div', { class: 'card' }, h('h2', null, 'Photos for this room'), h('p', { class: 'help' }, 'Optional. The room as it is now, furniture you will keep, or ideas you like.'));
    card.append(dropZone('Add photos of this room', 'Drop images here, or click to choose', 'image/*', async (fl) => { await addFiles(fl, 'room', { roomId: r.id }); renderPage({ keepScroll: true }); }, true));
    const list = S.files.filter((f) => f.kind === 'room' && f.roomId === r.id);
    if (list.length) card.append(h('ul', { class: 'files' }, list.map((f) => fileRow(f))));
    return card;
  };
  function moodTable(uses) {
    const t = h('table', { class: 'sum moods' }, h('thead', null, h('tr', null, h('th', null, 'Room use'), h('th', null, 'Moods and their light'))));
    const tb = h('tbody');
    const names = { welcome: 'Entry and lobby', living: 'Living and reception', dining: 'Dining', kitchen: 'Kitchen', bath: 'Bathrooms and WC', passage: 'Corridors and stairs', work: 'Office and study', study: "Children's rooms", sleep: 'Bedrooms', dressing: 'Dressing', service: 'Laundry, storage, garage', fitness: 'Gym', cinema: 'Cinema', prayer: 'Prayer room', garden: 'Outdoor' };
    for (const u of uses) tb.append(h('tr', null, h('th', null, names[u] || u), h('td', null, (MOODS[u] || []).map((m) => h('span', { class: 'mood' }, h('b', null, m[1]), ' ', m[2])))));
    t.append(tb);
    return t;
  }
  CUSTOM.moodGuide = () => h('div', { class: 'card' }, h('h2', null, 'How the moods look'), h('p', { class: 'help' }, 'Every room gets the moods of its use. The light colour follows the mood unless you pick a fixed colour.'), h('div', { class: 'scroll' }, moodTable(Object.keys(MOODS))));
  CUSTOM.roomMoods = () => { const r = curPage().room; const picked = new Set(rv(r, 'moods') || []); const u = moodUse(r); const t = moodTable([u]); for (const s of $$('.mood', t)) { const nm = s.querySelector('b').textContent; const m = (MOODS[u] || []).find((x) => x[1] === nm); if (m && !picked.has(m[0])) s.classList.add('off'); } return h('div', { class: 'card slim' }, h('h2', null, 'Light in each mood'), t); };

  // ---------- welcome ----------
  STEP_RENDER.welcome = (host) => {
    const resume = hasContent();
    const to = CFG.sendTo && (CFG.sendTo.name || CFG.sendTo.email) ? [CFG.sendTo.name, CFG.sendTo.email].filter(Boolean).join(', ') : '';
    host.append(h('div', { class: 'hero' },
      h('div', { class: 'card' },
        h('h1', null, 'Describe your home for its interactive 3D model'),
        h('p', { class: 'lead' }, 'Answer step by step. Attach the floor plan, let the app read the walls, doors, windows and rooms from it, correct anything it got wrong, then describe every room. At the end you download one package that a designer, or an AI coding agent, uses to build your 3D model.'),
        h('ul', null,
          h('li', null, 'Apartments, duplexes and villas on several floors, with gardens, pools and terraces.'),
          h('li', null, 'Most questions have a sensible default: keep it or change it.'),
          h('li', null, 'Your answers stay on this device until you download or send the package.'),
          to ? h('li', null, 'When you finish, send the package to ', h('b', null, to), '.') : null),
        h('div', { class: 'actions' },
          h('button', { class: 'btn primary', type: 'button', onclick: () => go(resume ? firstOpenPage() : 'property') }, resume ? 'Continue where you left off' : 'Start'),
          h('button', { class: 'btn', type: 'button', onclick: () => $('#openFile').click() }, 'Open a saved brief'))),
      h('div', { class: 'card' }, h('h2', null, 'What you need'),
        h('div', { class: 'steps4' },
          h('div', null, h('b', null, '1 \u00b7 Plan'), 'The floor plan of each floor: an image is best, a PDF works too.'),
          h('div', null, h('b', null, '2 \u00b7 Layout'), 'One click reads the plan. You correct walls, doors, windows and rooms.'),
          h('div', null, h('b', null, '3 \u00b7 Rooms'), 'What each room needs: furniture, light, AC, TV, sensors.'),
          h('div', null, h('b', null, '4 \u00b7 Send'), 'Download the package, or send it straight to the build service if offered.')),
        h('p', { class: 'help' }, 'About 20 to 40 minutes for an apartment. You can stop at any time and come back.'))));
  };
  function firstOpenPage() { const ps = pages(); const bad = ps.find((p) => p.id !== 'welcome' && statusOf(p).st === 'bad'); if (bad) return bad.id; const todo = ps.find((p) => p.id !== 'welcome' && !S.visited[p.id]); return todo ? todo.id : 'review'; }
  STEP_RENDER.property = () => { seedFloors(false); };
