// usage: node scripts/render_test.js <model.html> <shots.json> <outdir>
//   Renders the model in headless Chromium, takes the shots in shots.json and reports page errors.
//   Needs Playwright: run `npm install` and `npx playwright install chromium` once (or set CHROME_PATH to a Chrome or
//   Chromium binary). Software rendering is slow: one launch with 3-4 shots takes 5-8 minutes, so run it in the background.
let pw = null;
for (const m of ['playwright', 'playwright-core', '/usr/local/lib/node_modules/docgen-utils/node_modules/playwright-core']) { try { pw = require(m); break; } catch (e) { /* try the next one */ } }
if (!pw) { console.error('Playwright is not installed. Run: npm install && npx playwright install chromium'); process.exit(2); }
const { chromium } = pw;
const fs = require('fs'), path = require('path');
(async () => {
  const [html, shotsFile, outDir] = process.argv.slice(2);
  if (!html || !shotsFile || !outDir) { console.error('usage: node scripts/render_test.js <model.html> <shots.json> <outdir>'); process.exit(1); }
  fs.mkdirSync(outDir, { recursive: true });
  const shots = JSON.parse(fs.readFileSync(shotsFile, 'utf8'));
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || (fs.existsSync('/opt/docgen-browsers/chromium-1208/chrome-linux64/chrome') ? '/opt/docgen-browsers/chromium-1208/chrome-linux64/chrome' : undefined),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--no-sandbox'],
  });
  const vp = shots.viewport || { width: 1500, height: 950 };
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, colorScheme: shots.colorScheme || 'light' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  const t0 = Date.now();
  await page.goto('file://' + path.resolve(html), { waitUntil: 'commit', timeout: 120000 });
  await page.waitForFunction(() => window.__bfBuildMs && window.__bf, null, { timeout: 240000 });
  console.log('ready', await page.evaluate(() => window.__bfBuildMs), 'ms build;', Date.now() - t0, 'ms total');
  await page.evaluate(() => window.__bf.pause());
  for (const s of shots.list) {
    if (s.ui === false) await page.evaluate(() => window.__bf.ui(false)); else await page.evaluate(() => window.__bf.ui(true));
    await page.evaluate((s) => {
      const B = window.__bf;
      if (s.light) B.setLight(s.light);
      if (s.walls) B.setWalls(s.walls);
      if (s.layer !== undefined) B.layerOnly(s.layer);
      if (s.view === 'plan') { B.planExact(...s.plan); }
      else if (s.view === 'walk') { B.setView('walk'); if (s.walkAt) B.walkAt(...s.walkAt); }
      else { B.setView('orbit'); if (s.cam) B.cam(s.cam[0], s.cam[1]); else if (s.room) B.roomCam(s.room); else B.home(); }
      if (s.shutters) B.shutters(s.shutters);
      if (s.highlight !== undefined) B.highlight(s.highlight);
      if (s.js) eval(s.js);
    }, s);
    await page.evaluate((n) => window.__bf.step(n), s.steps || 3);
    await page.waitForTimeout(s.wait || 300);
    const file = path.join(outDir, s.name + '.png');
    if (s.page) await page.screenshot({ path: file, timeout: 240000 });
    else {
      const data = await page.evaluate(() => window.__bf.snap());
      fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
    }
    console.log('shot', s.name);
  }
  console.log('errors:', errors.length ? errors.slice(0, 20).join('\n') : 'none');
  await browser.close();
})().catch(e => { console.error('FAILED', e); process.exit(1); });
