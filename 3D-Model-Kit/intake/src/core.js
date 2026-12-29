  // ======================================================================================================
  // Core: helpers, publisher settings, state, saving, attachments
  // ======================================================================================================
  const APP_VERSION = '2.0';
  const KEY = 'apt-intake-brief-v2', KEY_V1 = 'apt-intake-brief-v1';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  // tiny DOM helper: user text always goes in as text, never as HTML
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
    for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    return el;
  }
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const nowIso = () => new Date().toISOString();
  const round = (v, n) => { const p = Math.pow(10, n || 0); return Math.round(v * p) / p; };
  const fmtBytes = (n) => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  const fmtDate = (iso) => { try { return new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return iso; } };
  const extOf = (n) => { const m = /\.([a-z0-9]+)$/i.exec(n || ''); return m ? m[1].toLowerCase() : ''; };
  const isImg = (f) => !!f && (/^image\//.test(f.type || '') || /^(png|jpe?g|webp|gif|bmp)$/.test(extOf(f.name)));
  const isPdf = (f) => !!f && (f.type === 'application/pdf' || extOf(f.name) === 'pdf');
  function slugify(s) { return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48); }
  function guessType(name) {
    const e = extOf(name);
    return ({ pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp', svg: 'image/svg+xml', dxf: 'application/dxf', dwg: 'application/acad', json: 'application/json', heic: 'image/heic' })[e] || 'application/octet-stream';
  }
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : (many || one + 's'));

  // ---------- publisher settings (edited before publishing; see docs/publishing.md) ----------
  const CFG = (() => {
    const base = { sendTo: { name: '', email: '', note: '' }, buildService: { enabled: false, endpoint: '', token: '', label: 'Send to the 3D build service' } };
    try {
      const el = document.getElementById('app-config');
      const c = el ? JSON.parse(el.textContent || '{}') : {};
      return { sendTo: Object.assign(base.sendTo, c.sendTo || {}), buildService: Object.assign(base.buildService, c.buildService || {}) };
    } catch (e) { return base; }
  })();

  // ---------- state ----------
  function blank() { const t = nowIso(); return { v: 2, created: t, updated: t, status: 'draft', finalizedAt: null, page: 'welcome', a: {}, touched: {}, visited: {}, files: [], floors: [], rooms: [], open: {}, autoFloors: true }; }
  function load() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === 2) return Object.assign(blank(), s); } catch (e) { /* ignore */ } return null; }
  let S = load() || blank();
  let saveTimer = null, saveOk = true;
  function save() {
    S.updated = nowIso();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(S)); saveOk = true; } catch (e) { saveOk = false; }
      const el = $('#saveState');
      if (el) el.textContent = saveOk ? 'Saved on this device \u00b7 ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : 'Not saved on this device: download the package to keep it';
    }, 250);
  }
  const hasContent = () => Object.keys(S.a).length > 0 || S.files.length > 0 || S.rooms.length > 0 || S.floors.some((f) => f.layout);
  const defOf = (f) => typeof f.def === 'function' ? f.def() : f.def;
  function val(k) { const f = FIELD_INDEX[k]; if (S.a[k] !== undefined) return S.a[k]; return f ? defOf(f) : undefined; }
  function markDraft() { if (S.status === 'final') { S.status = 'draft'; S.finalizedAt = null; } }
  function setVal(k, v) { S.a[k] = v; S.touched[k] = true; markDraft(); save(); refreshChrome(); }
  function projSlug() { return slugify(val('project.name')) || ('home-' + S.created.slice(0, 10).replace(/-/g, '')); }
  function autoFileName() {
    const n = String(val('project.name') || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return (n || 'Home') + '-3D-Model-v1.0.html';
  }
  function modelFileName() { let f = String(val('delivery.file') || '').trim() || autoFileName(); if (!/\.html?$/i.test(f)) f += '.html'; return f; }

  // ---------- floors and rooms ----------
  const floorById = (id) => S.floors.find((f) => f.id === id);
  const roomById = (id) => S.rooms.find((r) => r.id === id);
  const roomsOf = (fid) => S.rooms.filter((r) => r.floorId === fid);
  const kindLabel = (k) => (FKINDS.find((x) => x[0] === k) || ['', 'Floor'])[1];
  const typeLabel = (t) => rtOf(t).label;
  function newFloor(kind, name) { return { id: uid(), name: name || kindLabel(kind), kind: kind || 'main', planFile: null, scale: null, north: 'up', northDeg: 0, knownDim: '', ceiling: '', notes: '', layout: null }; }
  function seedFloors(force) {
    const t = val('project.type') || 'apartment';
    const set = FLOOR_SETS[t] || FLOOR_SETS.apartment;
    const untouched = S.autoFloors && !S.rooms.length && !S.floors.some((f) => f.planFile || f.layout);
    if (!force && S.floors.length && !untouched) return false;
    const same = S.floors.length === set.length && S.floors.every((f, i) => f.kind === set[i][0] && f.name === set[i][1]);
    if (same) return false;
    S.floors = set.map(([k, n]) => newFloor(k, n));
    S.autoFloors = true;
    return true;
  }
  function rv(r, k) { if (r.o && r.o[k] !== undefined) return r.o[k]; const f = roomFieldIndex(r)[k]; if (!f) return undefined; return typeof f.def === 'function' ? f.def(r) : f.def; }
  const RFI_CACHE = {};
  function roomFieldIndex(r) { const key = r.type; if (!RFI_CACHE[key]) { const m = {}; for (const f of roomFields(r)) m[f.k] = f; RFI_CACHE[key] = m; } return RFI_CACHE[key]; }
  function setRv(r, k, v) { r.o = r.o || {}; r.t = r.t || {}; r.o[k] = v; r.t[k] = true; r.guessed = false; markDraft(); save(); refreshChrome(); }
  function nextRoomName(type, fid) {
    const base = typeLabel(type).split(' / ')[0].replace(/^Guest WC.*/, 'Guest WC');
    const names = new Set(S.rooms.map((r) => r.name.trim().toLowerCase()));
    if (!names.has(base.toLowerCase())) return base;
    let n = 2; while (names.has((base + ' ' + n).toLowerCase())) n++;
    return base + ' ' + n;
  }
  function addRoom(fid, type, name, extra) {
    const r = Object.assign({ id: uid(), floorId: fid, name: name || nextRoomName(type, fid), type: RT[type] ? type : 'other', o: {}, t: {}, regionId: null, pin: null, guessed: false }, extra || {});
    S.rooms.push(r); S.autoFloors = false; markDraft(); save();
    return r;
  }
  function removeRoom(id) {
    const r = roomById(id); if (!r) return;
    for (const f of S.files.filter((x) => x.roomId === id)) removeFileNow(f.id);
    S.rooms = S.rooms.filter((x) => x.id !== id);
    for (const f of S.floors) if (f.layout) for (const g of f.layout.regions) if (g.roomId === id) g.roomId = null;
    markDraft(); save();
  }

  // ---------- attachments: blobs in IndexedDB, metadata in the state ----------
  const BLOBS = new Map(), URLS = new Map(), IMGS = new Map();
  const DB = {
    db: null,
    open() { return new Promise((res) => { try { const r = indexedDB.open('apt-intake-2', 1); r.onupgradeneeded = () => r.result.createObjectStore('files', { keyPath: 'id' }); r.onsuccess = () => { DB.db = r.result; res(true); }; r.onerror = () => res(false); } catch (e) { res(false); } }); },
    tx(mode, fn) { return new Promise((res) => { if (!DB.db) return res(null); try { const t = DB.db.transaction('files', mode); const st = t.objectStore('files'); const rq = fn(st); t.oncomplete = () => res(rq ? rq.result : true); t.onerror = () => res(null); t.onabort = () => res(null); } catch (e) { res(null); } }); },
    put(rec) { return DB.tx('readwrite', (s) => s.put(rec)); },
    get(id) { return DB.tx('readonly', (s) => s.get(id)); },
    del(id) { return DB.tx('readwrite', (s) => s.delete(id)); },
    clear() { return DB.tx('readwrite', (s) => s.clear()); }
  };
  function urlFor(id) { if (!URLS.has(id)) { const b = BLOBS.get(id); if (!b) return null; URLS.set(id, URL.createObjectURL(b)); } return URLS.get(id); }
  function loadImg(id) {
    return new Promise((res) => {
      if (IMGS.has(id)) return res(IMGS.get(id));
      const u = urlFor(id); if (!u) return res(null);
      const im = new Image();
      im.onload = () => { IMGS.set(id, im); res(im); };
      im.onerror = () => res(null);
      im.src = u;
    });
  }
  const fileById = (id) => S.files.find((f) => f.id === id);
  async function addFiles(list, kind, ctx) {
    const arr = Array.from(list || []).filter(Boolean);
    if (!arr.length) return [];
    const added = [];
    let big = 0;
    for (const file of arr) {
      const id = uid();
      const name = file.name || ('pasted-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.png');
      const rec = Object.assign({ id, name, type: file.type || guessType(name), size: file.size, kind, added: nowIso() }, ctx || {});
      if (file.size > 25 * 1048576) big++;
      BLOBS.set(id, file);
      await DB.put({ id, blob: file, name, type: rec.type });
      S.files.push(rec); added.push(rec);
      if (kind === 'plan' && rec.floorId) {
        const fl = floorById(rec.floorId), cur = fl && fileById(fl.planFile);
        if (fl && (!cur || (isImg(rec) && !isImg(cur)))) fl.planFile = id;
      }
    }
    markDraft(); save();
    toast(plural(arr.length, 'file') + ' added.' + (big ? ' Files over 25 MB cannot be uploaded to GitHub through the browser.' : ''), big ? 6000 : 2500);
    return added;
  }
  function removeFileNow(id) {
    S.files = S.files.filter((x) => x.id !== id);
    for (const fl of S.floors) if (fl.planFile === id) {
      const nx = S.files.find((x) => x.kind === 'plan' && x.floorId === fl.id && isImg(x)) || S.files.find((x) => x.kind === 'plan' && x.floorId === fl.id);
      fl.planFile = nx ? nx.id : null;
      if (fl.scale && fl.scale.file === id) fl.scale = null;
      if (fl.layout && fl.layout.fileId === id) fl.layout = null;
    }
    if (URLS.has(id)) { URL.revokeObjectURL(URLS.get(id)); URLS.delete(id); }
    BLOBS.delete(id); IMGS.delete(id);
    DB.del(id);
  }
  async function removeFile(id) {
    const f = fileById(id); if (!f) return;
    const fl = f.floorId && floorById(f.floorId);
    const used = fl && fl.planFile === id && (fl.scale || fl.layout);
    if (!confirm('Remove "' + f.name + '"?' + (used ? ' Its scale line and the layout drawn on it are removed too.' : ''))) return;
    removeFileNow(id); markDraft(); save(); renderPage({ keepScroll: true });
  }

  // ---------- toast ----------
  let toastT = null;
  function toast(text, ms) { const t = $('#toast'); if (!t) return; t.textContent = text; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms || 2600); }
