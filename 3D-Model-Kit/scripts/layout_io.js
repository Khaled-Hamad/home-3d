#!/usr/bin/env node
// Apartment 3D model: read or write the layout tables of the model HTML as JSON.
//   node layout_io.js extract <model.html> <layout.json>
//   node layout_io.js apply   <model.html> <layout.json> <out.html>
// Each table is the JS literal after `const NAME = ` (an array or object). Constants used in the literals
// (CEIL, DOOR_H, GLASS_H, KCEIL, KBOX ...) are resolved to numbers on extract.
const fs = require('fs'), vm = require('vm');
const TABLES = ['WALLS', 'WINDOWS', 'DOORS', 'FLOORS', 'CEILINGS', 'KBOX', 'BULKHEADS', 'ROOMS', 'ZONE_LABELS', 'HOME',
  'LIGHT_TRACKS', 'LIGHT_SPOTS', 'EP', 'RUN', 'SPINE', 'RACKP', 'DRUN', 'CAMS', 'APS', 'APS_OUT', 'FANS', 'SWITCHES', 'SENSORS', 'DEVICES', 'ROOM_USE', 'GLOBAL_MOODS', 'STYLES'];
function findLiteral(src, name) {
  const re = new RegExp('\\b(const|let) ' + name + ' = [\\[{]', 'g');
  const all = [...src.matchAll(re)];
  if (all.length !== 1) return null;
  const m = all[0];
  let i = m.index + m[0].length - 1;
  let depth = 0, q = null;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === '\\') { j++; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === '/' && src[j + 1] === '/') { j = src.indexOf('\n', j); continue; }
    if (c === '[' || c === '{' || c === '(') depth++;
    else if (c === ']' || c === '}' || c === ')') { depth--; if (depth === 0) return { start: i, end: j + 1, text: src.slice(i, j + 1) }; }
  }
  return null;
}
function ctx(src) {
  const num = (n) => { const m = new RegExp('\\b' + n + ' = ([0-9.]+)').exec(src); return m ? +m[1] : undefined; };
  const c = { CEIL: num('CEIL'), DOOR_H: num('DOOR_H'), GLASS_H: num('GLASS_H'), KCEIL: num('KCEIL'), BULK_Y: num('BULK_Y'), Math };
  const kb = findLiteral(src, 'KBOX'); if (kb) c.KBOX = vm.runInNewContext('(' + kb.text + ')', c);
  c.Vector3 = function (x, y, z) { return { __v3: [x, y, z] }; };
  return c;
}
const [, , cmd, html, json, out] = process.argv;
const src = fs.readFileSync(html, 'utf8');
if (cmd === 'extract') {
  const c = ctx(src), res = { _constants: { CEIL: c.CEIL, DOOR_H: c.DOOR_H, GLASS_H: c.GLASS_H, KCEIL: c.KCEIL } }, skipped = [];
  for (const t of TABLES) {
    const L = findLiteral(src, t);
    if (!L) { skipped.push(t + ' (not found)'); continue; }
    try { res[t] = vm.runInNewContext('(' + L.text + ')', c); c[t] = res[t]; } catch (e) { skipped.push(t + ' (' + e.message + ')'); }
  }
  fs.writeFileSync(json, JSON.stringify(res, null, 1));
  console.log('extracted', Object.keys(res).length - 1, 'tables', skipped.length ? '| skipped: ' + skipped.join(', ') : '');
} else if (cmd === 'apply') {
  const data = JSON.parse(fs.readFileSync(json, 'utf8'));
  let s = src, n = 0;
  const lit = (v) => JSON.stringify(v, (k, x) => (x && x.__v3) ? undefined : x).replace(/\{"__v3":\[([^\]]*)\]\}/g, 'new Vector3($1)');
  const toJs = (v) => JSON.stringify(v, null, 1).replace(/\{\s*"__v3": \[\s*([^\]]*?)\s*\]\s*\}/g, (m, a) => 'new Vector3(' + a.replace(/\s+/g, ' ') + ')');
  for (const t of Object.keys(data)) {
    if (t.startsWith('_')) continue;
    const L = findLiteral(s, t);
    if (!L) { console.error('table not found in template:', t); process.exit(2); }
    s = s.slice(0, L.start) + toJs(data[t]) + s.slice(L.end);
    n++;
  }
  const C = data._constants || {};
  for (const k of ['CEIL', 'DOOR_H', 'GLASS_H', 'KCEIL']) if (C[k] != null) s = s.replace(new RegExp('\\b(' + k + ' = )[0-9.]+'), '$1' + C[k]);
  fs.writeFileSync(out, s);
  console.log('applied', n, 'tables ->', out);
} else { console.error('usage: extract|apply'); process.exit(1); }
