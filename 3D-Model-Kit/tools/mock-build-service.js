#!/usr/bin/env node
// A stand-in for the future AI build service, for testing the "Send the package" button of the owner brief app.
// No dependencies. Usage: node tools/mock-build-service.js [port]   (TOKEN=secret to require "Authorization: Bearer secret")
// Contract: docs/api-contract.md. A real service would unzip the package into projects/<slug>/, run the coding agent
// with AGENTS.md, and serve the finished model; this one answers with a placeholder page after a few seconds.
'use strict';
const http = require('http');
const zlib = require('zlib');
const crypto = require('crypto');
const PORT = Number(process.argv[2] || process.env.PORT || 8787);
const TOKEN = process.env.TOKEN || '';
const JOBS = new Map();
const MAX = 200 * 1024 * 1024;

function readZip(buf) {
  let eo = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eo = i; break; }
  if (eo < 0) throw new Error('not a zip file');
  const n = buf.readUInt16LE(eo + 10); let p = buf.readUInt32LE(eo + 16);
  const out = [];
  for (let i = 0; i < n; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('damaged zip');
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nl);
    p += 46 + nl + xl + cl;
    const start = lo + 30 + buf.readUInt16LE(lo + 26) + buf.readUInt16LE(lo + 28), raw = buf.subarray(start, start + csize);
    out.push({ name, data: method === 0 ? raw : method === 8 ? zlib.inflateRawSync(raw) : null });
  }
  return out;
}
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function send(res, code, body, type) {
  res.writeHead(code, { 'Content-Type': type || 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Brief-Name, X-Brief-Status', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}
function status(job) {
  const t = (Date.now() - job.at) / 1000;
  if (t < 2) return { status: 'queued', message: 'Waiting for a build slot' };
  if (t < 6) return { status: 'building', message: 'Reading the brief and the layout of ' + job.floors + ' floor(s)' };
  return { status: 'done', message: 'Model ready', modelUrl: job.base + '/api/briefs/' + job.id + '/model.html' };
}
http.createServer((req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, '');
  if (TOKEN && req.url.startsWith('/api/') && !req.url.endsWith('/model.html') && req.headers.authorization !== 'Bearer ' + TOKEN) return send(res, 401, { error: 'unauthorised' });
  const base = 'http://' + (req.headers.host || ('127.0.0.1:' + PORT));
  if (req.method === 'POST' && req.url === '/api/briefs') {
    const chunks = []; let size = 0;
    req.on('data', (c) => { size += c.length; if (size > MAX) { send(res, 413, { error: 'package too large' }); req.destroy(); } else chunks.push(c); });
    req.on('end', () => {
      try {
        const zip = readZip(Buffer.concat(chunks));
        const be = zip.find((e) => /(^|\/)brief\.json$/.test(e.name));
        if (!be || !be.data) return send(res, 400, { error: 'no brief.json in the package' });
        const brief = JSON.parse(be.data.toString('utf8'));
        if (!/^apartment-brief\/[12]$/.test(brief.schema || '')) return send(res, 400, { error: 'unknown brief format' });
        const id = crypto.randomBytes(6).toString('hex');
        JOBS.set(id, { id, at: Date.now(), base, name: (brief.project && brief.project.name) || 'Home', floors: (brief.floors || [1]).length, rooms: (brief.rooms || []).length, files: zip.length, status: brief.status });
        console.log('received', id, brief.project && brief.project.name, zip.length, 'files');
        send(res, 202, { id, status: 'queued', statusUrl: base + '/api/briefs/' + id });
      } catch (e) { send(res, 400, { error: e.message }); }
    });
    return;
  }
  const m = /^\/api\/briefs\/([a-f0-9]+)(\/model\.html)?$/.exec(req.url.split('?')[0]);
  if (req.method === 'GET' && m) {
    const job = JOBS.get(m[1]);
    if (!job) return send(res, 404, { error: 'no such job' });
    if (!m[2]) return send(res, 200, Object.assign({ id: job.id }, status(job)));
    return send(res, 200, '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + esc(job.name) + ' (mock model)</title><style>body{font-family:"Segoe UI",system-ui,sans-serif;margin:40px;color:#2a2420}</style></head><body><h1>' + esc(job.name) + '</h1><p>This is the mock build service. A real service would put the interactive 3D model here.</p><p>Received ' + job.files + ' files: ' + job.floors + ' floor(s), ' + job.rooms + ' room(s), brief status ' + esc(job.status) + '.</p></body></html>', 'text/html; charset=utf-8');
  }
  send(res, 404, { error: 'not found' });
}).listen(PORT, () => console.log('Mock build service on http://127.0.0.1:' + PORT + (TOKEN ? ' (token required)' : '')));
