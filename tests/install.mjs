// Installing Puffkin from the browser (website only): manifest and icons, the button and card, the browser's own
// install event, the steps per browser, hiding once installed, offline, and updates after a deploy.
// Usage: node tests/install.mjs [siteUrl]   (needs dist/ too: npm run build:web)
import { createRequire } from 'node:module';
import http from 'node:http';
import { existsSync, readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
let ok = 0, n = 0;
const check = (name, cond, extra = '') => { n++; if (cond) ok++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${!cond && extra ? ' — ' + extra : ''}`); };
const today = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();

/* ---------- files ---------- */
const man = JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));
const png = (f) => { const b = readFileSync(join(root, f)); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };
check('Manifest: name, short name, start URL, standalone, colours', !!(man.name && man.short_name && man.start_url && man.id && man.theme_color && man.background_color) && man.display === 'standalone');
const has = (size, purpose) => man.icons.some((i) => i.sizes === `${size}x${size}` && i.purpose === purpose);
check('Manifest: 192 and 512 icons, plus maskable ones', has(192, 'any') && has(512, 'any') && has(192, 'maskable') && has(512, 'maskable'));
check('Every icon really has the size it says', man.icons.filter((i) => i.type === 'image/png').every((i) => { const p = png(i.src); return `${p.w}x${p.h}` === i.sizes; }) && png('assets/icon-180.png').w === 180);
const sw = readFileSync(join(root, 'sw.js'), 'utf8');
const files = [...sw.match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]).filter(Boolean);
const shipped = ['js', 'css', 'assets', 'assets/fonts'].flatMap((d) => readdirSync(join(root, d), { withFileTypes: true }).filter((f) => f.isFile() && /\.(js|css|png|svg|woff2)$/.test(f.name)).map((f) => `${d}/${f.name}`));
check('Service worker keeps exactly the site’s own files', files.every((f) => existsSync(join(root, f))) && shipped.every((f) => files.includes(f)), shipped.filter((f) => !files.includes(f)).join());

/* ---------- the Android build has none of it ---------- */
const dist = join(root, 'dist');
const appHtml = readFileSync(join(dist, 'index.html'), 'utf8');
check('Android build: no manifest, service worker or install files', !['manifest.webmanifest', 'sw.js', 'js/install.js', 'css/install.css', 'assets/icon-maskable-192.png', 'assets/icon-maskable-512.png'].some((f) => existsSync(join(dist, f))) && !/manifest\.webmanifest|install/.test(appHtml));

const UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
  iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0.0.0 Mobile/15E148 Safari/604.1',
  instagram: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22F76 Instagram 380.0.0.28.85 (iPhone15,2; iOS 18_5; en_AU)',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15',
  macOld: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Safari/605.1.15',
  macChrome: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
  ffWin: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:145.0) Gecko/20100101 Firefox/145.0',
  ffWinOld: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:128.0) Gecko/20100101 Firefox/128.0',
  ffMac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:145.0) Gecko/20100101 Firefox/145.0',
  ffLinux: 'Mozilla/5.0 (X11; Linux x86_64; rv:145.0) Gecko/20100101 Firefox/145.0',
  ffAndroid: 'Mozilla/5.0 (Android 15; Mobile; rv:145.0) Gecko/145.0 Firefox/145.0',
};
const browser = await chromium.launch();
const errors = [];
async function open(ua, { w = 390, h = 844, touch = 0, state = {}, standalone = false, url = BASE, hash = '#/today' } = {}) {
  const ctx = await browser.newContext({ userAgent: ua, viewport: { width: w, height: h }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(({ s, t, sa }) => {
    sessionStorage.setItem('puffkin.splash', '1');
    Object.defineProperty(navigator, 'maxTouchPoints', { get: () => t });
    if (sa === 'ios') Object.defineProperty(navigator, 'standalone', { get: () => true });
    if (sa === 'mode') { const mm = window.matchMedia.bind(window); window.matchMedia = (q) => (q === '(display-mode: standalone)' ? { matches: true, addEventListener() {} } : mm(q)); }
    if (!localStorage.getItem('puffkin.v1')) localStorage.setItem('puffkin.v1', JSON.stringify({ settings: { onboarded: true, name: 'Mia', theme: 'mallow', themeMode: 'pinned', sound: { on: false } }, ...s }));
    // a stand-in for the browser's own event, so headless runs are the same every time
    window.__offer = () => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.__prompted = (window.__prompted || 0) + 1; }; e.userChoice = Promise.resolve({ outcome: 'dismissed' }); window.dispatchEvent(e); return e.defaultPrevented; };
  }, { s: state, t: touch, sa: standalone });
  await page.goto(url + hash); await page.waitForTimeout(500);
  const shown = () => page.evaluate(() => [...document.querySelectorAll('[data-install-btn]')].filter((b) => b.offsetWidth).map((b) => (b.closest('.ins-card') ? 'card' : b.closest('#rail') ? 'rail' : 'top')).join());
  return { ctx, page, shown };
}
const sheetKind = (page) => page.evaluate(() => document.querySelector('dialog[open]')?.dataset.install || null);

/* ---------- which browser gets what ---------- */
for (const [name, key, touch, want] of [
  ['iPhone Safari', 'iphone', 5, 'ios'], ['iPhone Chrome', 'iphoneChrome', 5, 'ios'], ['iPad (says it’s a Mac)', 'mac', 5, 'ios'], ['Instagram on iPhone', 'instagram', 5, 'ios-inapp'],
  ['Mac Safari', 'mac', 0, 'mac'], ['Firefox on Windows', 'ffWin', 0, 'ff-win'], ['Firefox on Android', 'ffAndroid', 5, 'ff-android'],
]) {
  const { ctx, page, shown } = await open(UA[key], { touch });
  const s = await shown();
  await page.click('.ins-top'); await page.waitForTimeout(300);
  check(`${name}: button and card shown, the button opens its steps`, s === 'top,card' && (await sheetKind(page)) === want, `${s} / ${await sheetKind(page)}`);
  if (key === 'iphone') {
    const t = await page.textContent('dialog .ins-steps');
    check('iPhone steps: Share, Add to Home Screen, Add, in that order', /Share[\s\S]*Add to Home Screen[\s\S]*Tap Add/.test(t), t);
    check('No "your entries stay here" note when nothing is logged', !(await page.$('[data-ins-warn]')));
    await page.click('[data-ins-ok]'); await page.waitForTimeout(200);
    check('"Got it" closes the steps and keeps the button', !(await sheetKind(page)) && (await shown()) === 'top,card');
    await page.click('.ins-go'); await page.waitForTimeout(300); await page.click('[data-ins-done]'); await page.waitForTimeout(200);
    const after = await shown(); await page.reload(); await page.waitForTimeout(500);
    check('"It’s installed, hide this" hides button and card, also after a reload', after === '' && (await shown()) === '');
  }
  if (key === 'instagram') check('Inside Instagram: Safari comes first', /Open in Safari/.test(await page.textContent('dialog .ins-steps li')));
  if (want === 'mac') check('Mac steps: File, then Add to Dock', /File[\s\S]*Add to Dock/.test(await page.textContent('dialog .ins-steps')));
  await ctx.close();
}
for (const [name, key] of [['Firefox on Mac', 'ffMac'], ['Firefox on Linux', 'ffLinux'], ['Firefox before 143 on Windows', 'ffWinOld'], ['Safari 16 on Mac', 'macOld'], ['Chrome that offers no install', 'macChrome']]) {
  const { ctx, shown } = await open(UA[key]);
  check(`${name}: nothing shown`, (await shown()) === '', await shown());
  await ctx.close();
}
{
  const { ctx, page } = await open(UA.iphone, { touch: 5, state: { days: { [today]: { flow: 'light', symptoms: [], mood: null, note: '' } } } });
  await page.click('.ins-top'); await page.waitForTimeout(300);
  check('iPhone with entries: says they stay in this browser and how to move them', /starts empty[\s\S]*Export backup/.test((await page.textContent('[data-ins-warn]').catch(() => '')) || ''));
  await ctx.close();
}

/* ---------- Chrome / Edge ---------- */
{
  const { ctx, page, shown } = await open(UA.macChrome);
  const caught = await page.evaluate(() => __offer());
  check('Chrome: the browser’s event is kept and the button appears', caught && (await shown()) === 'top,card', await shown());
  await page.click('.ins-go'); await page.waitForTimeout(200);
  check('Chrome: a tap opens the browser’s own window', (await page.evaluate(() => window.__prompted)) === 1 && !(await sheetKind(page)));
  await page.evaluate(() => __offer());
  check('"Not now": the button returns when the browser offers it again', (await shown()) === 'top,card');
  await page.evaluate(() => { location.hash = '#/tracker'; }); await page.waitForTimeout(200);
  check('On other pages only the header button shows', (await shown()) === 'top', await shown());
  await page.evaluate(() => { location.hash = '#/today'; }); await page.waitForTimeout(200);
  check('Back on Today the card is there once', (await shown()) === 'top,card', await shown());
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  const gone = await shown(); await page.reload(); await page.waitForTimeout(500);
  check('Installed: button and card go, and stay gone', gone === '' && (await shown()) === '');
  await ctx.close();
  const wide = await open(UA.macChrome, { w: 1366, h: 768 });
  await wide.page.evaluate(() => __offer());
  const r = await wide.page.evaluate(() => { const t = document.querySelector('.rail'); scrollTo(0, 1e6); const b = document.querySelector('.ins-go').getBoundingClientRect(); return { scrolls: t.scrollHeight > t.clientHeight, top: document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)?.closest('[data-install-btn]') != null }; });
  check('Wide screen: button beside the logo, the page list still fits, nothing covers the card’s button', (await wide.shown()) === 'rail,card' && !r.scrolls && r.top, JSON.stringify(r));
  await wide.ctx.close();
}
for (const sa of ['ios', 'mode']) {
  const { ctx, page, shown } = await open(UA.iphone, { touch: 5, standalone: sa });
  if (sa === 'mode') await page.evaluate(() => __offer());
  check(`Running as the installed app (${sa === 'ios' ? 'iPhone' : 'other'}): nothing shown`, (await shown()) === '', await shown());
  await ctx.close();
}
for (const [w, h, name] of [[320, 568, '320 px phone'], [768, 1024, 'tablet']]) {
  const { ctx, page } = await open(UA.iphone, { w, h, touch: 5 });
  const wideAt = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await page.click('.ins-top'); await page.waitForTimeout(300);
  check(`${name}: nothing sticks out`, wideAt <= 0 && await page.evaluate(() => { const d = document.querySelector('dialog[open] .sheet-body'); return d.scrollWidth <= d.clientWidth + 1; }), String(wideAt));
  await ctx.close();
}

/* ---------- real browser checks: installable, offline, updates ---------- */
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const swap = {}; // path → changed text, to play a new deploy
const CSP = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8')).headers[0].headers;
const server = http.createServer((q, res) => {
  const path = new URL(q.url, 'http://x').pathname.slice(1) || 'index.html';
  if (!existsSync(join(root, path))) { res.writeHead(404); res.end(); return; }
  for (const { key, value } of CSP) res.setHeader(key, value); // the live site's own security headers
  res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'text/plain', 'Cache-Control': 'public, max-age=0, must-revalidate' });
  res.end(swap[path] ?? readFileSync(join(root, path)));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const site = `http://127.0.0.1:${server.address().port}/`;
const profile = mkdtempSync(join(tmpdir(), 'puffkin-'));
const ctx = await chromium.launchPersistentContext(profile, { channel: 'chromium', args: ['--bypass-app-banner-engagement-checks'] });
await ctx.addInitScript(() => { sessionStorage.setItem('puffkin.splash', '1'); if (!localStorage.getItem('puffkin.v1')) localStorage.setItem('puffkin.v1', JSON.stringify({ settings: { onboarded: true, name: 'SECRETNAME', sound: { on: false } } })); });
const page = await ctx.newPage();
await page.goto(site); await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 }); await page.waitForTimeout(1500);
const cdp = await ctx.newCDPSession(page);
const mErr = (await cdp.send('Page.getAppManifest')).errors, iErr = (await cdp.send('Page.getInstallabilityErrors')).installabilityErrors;
check('Browser: no manifest errors and no install errors', !mErr.length && !iErr.length, JSON.stringify([mErr, iErr]));
check('Browser: its real install event brings the button', !!(await page.waitForSelector('[data-install-btn]', { state: 'attached', timeout: 8000 }).catch(() => null)));
const stored = await page.evaluate(async () => { const o = { names: await caches.keys(), urls: [], secret: false }; for (const c of o.names) for (const q of await (await caches.open(c)).keys()) { o.urls.push(new URL(q.url).pathname.slice(1)); if ((await (await caches.match(q)).text()).includes('SECRETNAME')) o.secret = true; } return o; });
check('Cache holds only the site’s files, nothing she entered', stored.names.length === 1 && !stored.secret && stored.urls.filter(Boolean).every((u) => files.includes(u)), stored.urls.filter((u) => u && !files.includes(u)).join());

// a new deploy: a changed file and a new cache name
const oldName = stored.names[0];
swap['js/config.js'] = readFileSync(join(root, 'js/config.js'), 'utf8').replace(/version: '[^']+'/, "version: '99.0.0'");
swap['sw.js'] = sw.replace(/puffkin-v\d+/, 'puffkin-v9999');
await page.reload();
// the new worker fetches everything before it takes over: wait for it, then a moment more to see that the old cache stays away
for (let i = 0; i < 60 && (await page.evaluate(() => caches.keys())).join() !== 'puffkin-v9999'; i++) await page.waitForTimeout(300);
await page.reload(); await page.waitForTimeout(1500);
const upd = await page.evaluate(async () => ({ v: (await import('./js/config.js')).STUDIO.version, names: await caches.keys(), kept: (await (await caches.match('/js/config.js')).text()).includes('99.0.0') }));
check('After a deploy: the new version shows, the old cache is gone', upd.v === '99.0.0' && upd.kept && upd.names.join() === 'puffkin-v9999' && oldName !== 'puffkin-v9999', JSON.stringify(upd));

// the server is really gone, not just "offline" ticked
await page.close(); server.closeAllConnections?.(); await new Promise((r) => server.close(r));
const off = await ctx.newPage(); const offErr = []; off.on('pageerror', (e) => offErr.push(e.message));
await off.goto(site).catch(() => {}); await off.waitForTimeout(1500);
const title = await off.textContent('#main h1').catch(() => '');
await off.evaluate(() => { location.hash = '#/guide'; }).catch(() => {}); await off.waitForTimeout(400);
check('Offline: opens, styled, and pages work', /Today with/.test(title || '') && !!(await off.$('.quiz')) && await off.evaluate(() => getComputedStyle(document.querySelector('.card')).borderRadius !== '0px' && document.fonts.check('16px Fredoka')) && !offErr.length, `${title} ${offErr}`);
await ctx.close(); rmSync(profile, { recursive: true, force: true });

/* ---------- the app bundle, if it's being served ---------- */
if (await fetch('http://127.0.0.1:8766/').then((r) => r.ok, () => false)) {
  const a = await open(UA.iphone, { touch: 5, url: 'http://127.0.0.1:8766/' });
  await a.page.evaluate(() => __offer());
  check('App bundle: no install button or card, whatever the browser says', (await a.shown()) === '' && !(await a.page.$('.ins-card, .ins-top, .ins-rail')));
  await a.ctx.close();
}
check('No script or security-policy errors along the way', !errors.length, [...new Set(errors)].slice(0, 3).join(' | '));
await browser.close();
console.log(`${ok}/${n} install checks passed`);
process.exit(ok === n ? 0 : 1);
