// End-user test of sounds + platform behaviour, for the website and the app bundle.
// It clicks around like a person would and checks which sounds actually played
// (via Puffkin's debug log), that Settings → Sounds controls everything, and
// that the app bundle behaves like an app (no service worker, copyable backup…).
//
// Usage:
//   python serve.py --port 8765            → node tests/endpoint.mjs http://127.0.0.1:8765/ web
//   python serve.py --dir dist --port 8766 → node tests/endpoint.mjs http://127.0.0.1:8766/ app
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pw = require('playwright');

const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
const MODE = process.argv[3] || 'web';
const KEY = 'puffkin.v1';
const APP_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36';

let checks = 0; const fails = [];
const expect = (c, m) => { checks++; if (!c) { fails.push(m); console.log('FAIL ', m); } };

const browser = await pw.chromium.launch();
async function newPage(seed = {}) {
  const ctx = await browser.newContext(MODE === 'app'
    ? { viewport: { width: 412, height: 915 }, userAgent: APP_UA, isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'allow' }
    : { viewport: { width: 1280, height: 860 } });
  await ctx.addInitScript(([k, v]) => {
    try {
      sessionStorage.setItem('puffkin.splash', '1');
      localStorage.setItem('puffkin.debug', '1');
      if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(v));
    } catch (e) { /* ignore */ }
  }, [KEY, { settings: { onboarded: true, vibe: 'engaging', ...seed } }]);
  if (MODE === 'app') {
    // what Capacitor's native bridge provides inside the Android app
    await ctx.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android' }; });
  }
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  return { ctx, page, errors, requests };
}
const sounds = (page) => page.evaluate(() => (window.__pmSounds || []).slice());
const clearSounds = (page) => page.evaluate(() => { window.__pmSounds = []; });
const tap = async (page, sel) => { await page.locator(sel).first().click(); await page.waitForTimeout(120); };
const played = (log, name) => log.some((l) => l === `${name}:played`);

/* ---------- 1. sounds while using the app normally ---------- */
{
  const { ctx, page, errors, requests } = await newPage();
  await page.goto(BASE + '#/today');
  await page.waitForSelector('main h1');

  expect(await page.evaluate(() => document.documentElement.dataset.platform) === MODE, `platform detected as ${MODE}`);

  // before any tap there must be no sound at all (browsers forbid it, and it'd be rude)
  expect((await sounds(page)).length === 0, 'no sound before the first tap');

  await tap(page, '.navlink[href="#/tracker"]:visible');
  let log = await sounds(page);
  expect(played(log, 'nav'), `navigation plays a chime (got ${log.join(', ') || 'nothing'})`);

  // log a period day → open sheet, save chime
  await page.goto(BASE + '#/today'); await page.waitForSelector('main h1');
  await clearSounds(page);
  await tap(page, '[data-log]');
  await page.waitForSelector('dialog.sheet[open]');
  log = await sounds(page);
  expect(played(log, 'tap') || played(log, 'open'), 'opening the log sheet makes a sound');
  await page.click('dialog label.choice:has-text("Medium")');
  await clearSounds(page);
  await page.click('dialog button[type=submit]');
  await page.waitForTimeout(400);
  log = await sounds(page);
  expect(played(log, 'save') || played(log, 'gentle'), `saving plays a save/gentle sound (got ${log.join(', ')})`);
  expect(log.some((l) => l.startsWith('voice:') || l.startsWith('gentle:')), 'the mate reacts with its voice');
  await page.locator('.moment-close').click({ timeout: 800 }).catch(() => {});

  // games: Bubble Pop should pop
  await page.goto(BASE + '#/play/bubbles');
  await page.waitForTimeout(500);
  await page.click('[data-start]');
  await page.waitForSelector('.soap', { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(300);
  await clearSounds(page);
  // find a bubble that has floated up into view (a person taps what they can see)
  let spot = null;
  for (let i = 0; i < 20 && !spot; i++) {
    await page.waitForTimeout(150);
    spot = await page.evaluate(() => {
      for (const b of document.querySelectorAll('.soap:not(.popped)')) {
        const r = b.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2;
        if (document.elementFromPoint(x, y)?.closest('.soap') === b) return { x, y };
      }
      return null;
    });
  }
  if (spot) {
    await page.mouse.click(spot.x, spot.y);
    await page.waitForTimeout(200);
    log = await sounds(page);
    expect(log.some((l) => /^(pop|sparkle|ding|boing):played$/.test(l)), `popping a bubble makes a game sound (got ${log.join(', ')})`);
  } else expect(false, 'bubble pop shows bubbles');

  // nothing in the app ever contacts another server
  const foreign = requests.filter((u) => !u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:'));
  expect(foreign.length === 0, `no requests to other servers (${foreign.slice(0, 3).join(', ')})`);
  expect(errors.length === 0, `no console errors: ${errors.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

/* ---------- 2. Settings → Sounds controls everything ---------- */
{
  const { ctx, page, errors } = await newPage();
  await page.goto(BASE + '#/settings');
  await page.waitForSelector('.sound-settings');
  const so = async () => (await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY)).settings.sound || {};

  // test button
  await clearSounds(page);
  await page.click('[data-sound-test]');
  await page.waitForTimeout(1500);
  let log = await sounds(page);
  expect(['tap', 'save', 'sparkle'].every((n) => played(log, n)) && log.some((l) => l === 'voice:played'), `Test sounds plays tap, save, sparkle and a voice (got ${log.join(', ')})`);

  // volume
  await page.locator('#snd-volume').fill('25');
  await page.locator('#snd-volume').dispatchEvent('change');
  await page.waitForTimeout(150);
  expect((await so()).volume === 25, 'volume is saved');
  expect((await page.textContent('[data-vol-out]')).trim() === '25%', 'volume label updates');

  // turn off game sounds only → games silent, buttons still click
  await page.click('.sound-settings .switch:has(input[name="snd-games"])');
  await page.waitForTimeout(150);
  expect((await so()).games === false, 'game sounds switch saves');
  await page.goto(BASE + '#/play/stack');
  await page.click('[data-start]');
  await page.waitForTimeout(300);
  await clearSounds(page);
  for (let i = 0; i < 3; i++) { await page.click('[data-drop]').catch(() => {}); await page.waitForTimeout(900); }
  log = await sounds(page);
  expect(!log.some((l) => /^(thud|ding|boing|pop|hop|blip):played$/.test(l)), `games stay silent when game sounds are off (got ${log.join(', ')})`);

  // master switch off → total silence everywhere
  await page.goto(BASE + '#/settings');
  await page.waitForSelector('.sound-settings');
  await page.click('.sound-settings .switch:has(input[name="snd-on"])');
  await page.waitForTimeout(200);
  expect((await so()).on === false, 'master sound switch saves');
  expect(await page.locator('#snd-volume').isDisabled(), 'volume is disabled while sound is off');
  await clearSounds(page);
  await page.click('[data-sound-test]');
  await page.goto(BASE + '#/today'); await page.waitForSelector('main h1');
  await tap(page, '[data-log]');
  await page.click('dialog label.choice:has-text("Light")');
  await page.click('dialog button[type=submit]');
  await page.waitForTimeout(400);
  log = await sounds(page);
  // vibration has its own switch, so buzz entries don't count as sound
  expect(!log.some((l) => l.endsWith(':played') && !l.startsWith('buzz-')), `no sound at all when sound is off (got ${log.join(', ')})`);

  // settings survive reload
  await page.reload(); await page.waitForSelector('main h1');
  expect((await so()).on === false && (await so()).volume === 25, 'sound settings survive a reload');

  // volume 0 with sound on = silent too
  await page.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k)); d.settings.sound = { on: true, volume: 0 }; localStorage.setItem(k, JSON.stringify(d)); }, KEY);
  await page.reload(); await page.waitForSelector('main h1');
  await clearSounds(page);
  await tap(page, '[data-log]');
  log = await sounds(page);
  expect(!log.some((l) => l.endsWith(':played')), 'volume 0 is silent');

  // hostile sound settings get cleaned up
  await page.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k)); d.settings.sound = { on: 'yes', volume: 9e9, ui: '<img src=x onerror=alert(1)>', evil: 1 }; localStorage.setItem(k, JSON.stringify(d)); }, KEY);
  await page.reload(); await page.waitForSelector('main h1');
  await page.goto(BASE + '#/settings'); await page.waitForSelector('.sound-settings');
  const vol = await page.locator('#snd-volume').inputValue();
  expect(Number(vol) >= 0 && Number(vol) <= 100, `junk volume is clamped (${vol})`);
  expect(!(await page.content()).includes('onerror=alert'), 'junk sound settings are not rendered');
  expect(errors.length === 0, `no console errors in settings: ${errors.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

/* ---------- 3. sounds respect the hidden tab and the Simple vibe ---------- */
{
  const { ctx, page } = await newPage({ vibe: 'simple' });
  await page.goto(BASE + '#/today'); await page.waitForSelector('main h1');
  await clearSounds(page);
  await tap(page, '[data-log]');
  await page.click('dialog label.choice:has-text("Medium")');
  await page.click('dialog button[type=submit]');
  await page.waitForTimeout(400);
  const log = await sounds(page);
  expect(!log.some((l) => l === 'voice:played'), 'Simple vibe: no mate voices');
  await ctx.close();
}

/* ---------- 4. platform-specific behaviour ---------- */
{
  const { ctx, page, errors } = await newPage();
  await page.goto(BASE + '#/today'); await page.waitForSelector('main h1');
  await page.waitForTimeout(1200);
  const swCount = await page.evaluate(async () => ('serviceWorker' in navigator ? (await navigator.serviceWorker.getRegistrations()).length : 0));
  if (MODE === 'app') {
    expect(swCount === 0, 'app registers no service worker');
    const csp = await page.getAttribute('meta[http-equiv="Content-Security-Policy"]', 'content');
    expect(/connect-src 'self'/.test(csp || ''), 'app has a CSP that blocks outside connections');
    // export → copyable text instead of a download
    await page.goto(BASE + '#/settings'); await page.waitForSelector('[data-export]');
    await page.click('[data-export]');
    await page.waitForSelector('dialog [data-backup-text]');
    const txt = await page.inputValue('dialog [data-backup-text]');
    let ok = false; try { ok = !!JSON.parse(txt).settings; } catch { ok = false; }
    expect(ok, 'app export shows the backup as valid JSON text');
    await page.click('dialog [data-close]');
    await page.goto(BASE + '#/feedback'); await page.waitForSelector('main h1');
    expect(await page.locator('[data-dl]').count() === 0, 'app feedback has no Download button');
    await page.goto(BASE + '#/privacy'); await page.waitForSelector('main h1');
    expect((await page.textContent('main')).includes('Android app'), 'privacy policy covers the Android app');
    const before = errors.length;
    const sw = await page.evaluate(() => fetch('sw.js').then((r) => r.status).catch(() => 0));
    await page.waitForTimeout(100);
    errors.splice(before); // that 404 was the point of the check
    expect(sw === 404, 'app bundle ships no service worker file');
  } else {
    expect(swCount === 1, 'website registers its offline service worker');
    // offline: reload works from the cache
    await page.reload(); await page.waitForSelector('main h1'); await page.waitForTimeout(500);
    await ctx.setOffline(true);
    await page.reload(); await page.waitForSelector('main h1', { timeout: 8000 }).catch(() => {});
    expect(await page.locator('main h1').count() === 1, 'website opens offline after the first visit');
    const st = await page.evaluate(() => fetch('/js/sound.js').then((r) => r.ok).catch(() => false));
    expect(st, 'sound.js is cached for offline use');
    await ctx.setOffline(false);
    const odd = await page.evaluate(async () => { await fetch('/js/app.js?junk=' + Math.random()); const c = await caches.open('puffkin-v7'); return (await c.keys()).some((r) => r.url.includes('junk')); });
    expect(!odd, 'service worker does not cache junk URLs');
  }
  expect(errors.filter((e) => !/net::ERR_INTERNET_DISCONNECTED|Failed to fetch/.test(e)).length === 0, `no console errors (${MODE}): ${errors.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

await browser.close();
console.log(`\n${MODE.toUpperCase()} endpoint test: ${checks - fails.length}/${checks} passed`);
if (fails.length) { console.log('Failures:\n - ' + fails.join('\n - ')); process.exit(1); }
