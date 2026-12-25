// Offensive / abuse testing for Puffkin. Tries hard to break things.
// Usage: python serve.py --port 8765 ; node tests/attack.mjs [baseUrl] [chromium|firefox|webkit]
import { createRequire } from 'module';
import http from 'http';
const require = createRequire(import.meta.url);
const pw = require('playwright');

const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
const ENGINE = process.argv[3] || 'chromium';
const KEY = 'puffkin.v1';
const browser = await pw[ENGINE].launch();
const results = [];
const PAYLOAD = '"><img src=x onerror="window.__pwned=1"><svg onload="window.__pwned=1">{{7*7}}${7*7}<script>window.__pwned=1</script>';

async function scenario(name, fn, { viewport = { width: 390, height: 844 }, seed = { settings: { onboarded: true } }, ctxOpts = {}, splash = false } = {}) {
  const ctx = await browser.newContext({ viewport, ...ctxOpts });
  if (!splash) await ctx.addInitScript(() => { try { sessionStorage.setItem('puffkin.splash', '1'); } catch (e) {} });
  if (seed !== null) await ctx.addInitScript(([k, v]) => { if (!sessionStorage.getItem('__seeded')) { localStorage.setItem(k, JSON.stringify(v)); sessionStorage.setItem('__seeded', '1'); } }, [KEY, seed]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|net::ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(m.text())) errors.push(`console: ${m.text()}`); });
  page.on('dialog', async (d) => { errors.push(`DIALOG: ${d.message()}`); await d.dismiss(); });
  const notes = [];
  let ok = true;
  try {
    const r = await fn(page, ctx, notes);
    if (r === false) ok = false;
  } catch (e) { ok = false; notes.push(`THREW: ${e.message.split('\n')[0]}`); }
  const pwned = await page.evaluate(() => window.__pwned || document.querySelector('img[src="x"], [onerror], [onload]:not(body)') ? 'INJECTED' : '').catch(() => '');
  if (pwned) { ok = false; notes.push('XSS: injected markup found in DOM'); }
  if (errors.length) { ok = false; notes.push(...errors.slice(0, 4).map((e) => `ERR ${e}`)); }
  results.push([ok, name, notes]);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${notes.length ? `\n        ${notes.join('\n        ')}` : ''}`);
  await ctx.close();
}
const data = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const visibleText = (page) => page.evaluate(() => document.body.innerText);

/* =========================== 1. injection =========================== */
await scenario('XSS: name, note, feedback, expected-date fields', async (page, ctx, notes) => {
  await page.goto(BASE + '#/settings');
  await page.fill('#name', PAYLOAD.slice(0, 30)); await page.press('#name', 'Tab');
  await page.goto(BASE + '#/today');
  await page.click('[data-log]'); await page.waitForSelector('dialog[open]');
  await page.click('label.choice:has-text("Light")');
  await page.fill('#note', PAYLOAD); await page.click('dialog button[type=submit]');
  await page.waitForTimeout(500);
  await page.goto(BASE + '#/feedback');
  await page.fill('#fb-msg', PAYLOAD); await page.fill('#fb-contact', PAYLOAD);
  await page.evaluate(() => { HTMLAnchorElement.prototype.click = function () {}; });
  await page.click('[data-fb] button[type=submit]');
  await page.goto(BASE + '#/feedback'); await page.waitForTimeout(200);
  for (const r of ['#/today', '#/tracker', '#/tracker/insights', '#/settings']) { await page.goto(BASE + r); await page.waitForTimeout(250); }
  const txt = await visibleText(page);
  if (!txt.includes('Make it yours')) { notes.push('settings did not render'); return false; }
});

await scenario('Tampered backup import (hostile JSON)', async (page, ctx, notes) => {
  await page.goto(BASE + '#/settings');
  const evil = {
    days: { '2026-10-01': { flow: 'heavy', symptoms: [PAYLOAD, 'cramps'], mood: PAYLOAD, note: PAYLOAD }, 'not-a-date': { flow: 'heavy' }, '2026-02-30': { flow: 'medium' }, '9999-99-99': { flow: 'light' }, '2026-10-02': null, '2026-10-03': 'x' },
    settings: { theme: PAYLOAD, themeMode: 'pinned', vibe: PAYLOAD, motion: 42, name: PAYLOAD.repeat(10), weekStart: 'abc', country: PAYLOAD, outfit: { hat: '__proto__', glasses: PAYLOAD, neck: null, glam: 7 }, buddy: 'yes' },
    play: { stickers: [PAYLOAD, 'a:b:c', 12, 'catch:__proto__'], garden: 'many', plots: [{ stage: 4, kind: PAYLOAD }, { stage: 99, kind: null }, null, 'x', {}, { stage: 2 }], best: { catch: PAYLOAD }, read: [PAYLOAD], academy: { basics: PAYLOAD }, xp: 'lots', days: 5, daily: { date: PAYLOAD, id: 'nope' }, album: { [PAYLOAD]: 'x' } },
    expected: { date: PAYLOAD, setOn: 5 }, expectHistory: [{ expected: PAYLOAD, actual: 'x', diff: 'y' }, 5],
    feedback: [{ message: PAYLOAD, kinds: PAYLOAD, rating: PAYLOAD }],
  };
  await page.setInputFiles('[data-import]', { name: 'evil.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(evil)) });
  await page.waitForTimeout(500);
  for (const r of ['#/today', '#/tracker', '#/tracker/insights', '#/play', '#/play/games', '#/play/sprout', '#/play/dressup', '#/play/snack', '#/guide', '#/guide/partners', '#/products', '#/settings', '#/feedback', '#/about']) {
    await page.goto(BASE + r); await page.waitForTimeout(250);
    const h1 = await page.$('main h1');
    if (!h1) notes.push(`blank page at ${r}`);
  }
  return notes.length === 0;
});

await scenario('Garbage/non-JSON/huge import files are rejected gracefully', async (page, ctx, notes) => {
  await page.goto(BASE + '#/settings');
  for (const [n, buf] of [['a.json', 'not json'], ['b.json', 'null'], ['c.json', '[]'], ['d.json', '{"days": 5}'], ['e.json', JSON.stringify({ days: Object.fromEntries(Array.from({ length: 30000 }, (_, i) => [iso(new Date(2000, 0, 1 + i)), { flow: 'medium' }])) })]]) {
    await page.setInputFiles('[data-import]', { name: n, mimeType: 'application/json', buffer: Buffer.from(buf) });
    await page.waitForTimeout(600);
    if (!(await page.isVisible('main h1'))) { notes.push(`page broke after ${n}`); return false; }
  }
  const t0 = Date.now();
  await page.goto(BASE + '#/tracker/insights'); await page.waitForSelector('main h1');
  await page.goto(BASE + '#/today'); await page.waitForSelector('main h1');
  notes.push(`render with big import: ${Date.now() - t0}ms`);
  if (Date.now() - t0 > 4000) return false;
});

await scenario('Corrupted localStorage on boot', async (page, ctx, notes) => {
  await page.goto(BASE);
  await page.evaluate((k) => { localStorage.setItem(k, '{"days": {"2026-10-01": {"flow": "heavy"'); localStorage.setItem('puffkin.paint', '{{{'); }, KEY);
  await page.reload(); await page.waitForTimeout(600);
  return !!(await page.$('main h1, dialog[open]'));
}, { seed: null });

/* =========================== 2. URL / routing =========================== */
await scenario('Crafted hashes (prototype keys, selectors, junk)', async (page, ctx, notes) => {
  const hashes = ['#/__proto__', '#/constructor', '#/toString', '#/play/__proto__', '#/play/constructor', '#/play/hasOwnProperty', '#/tracker/__proto__', '#/guide/a"]b', '#/guide/x)y', '#/guide/<img src=x>', '#/guide/' + encodeURIComponent(PAYLOAD), '#/products/../../etc', '#//', '#/today/extra/parts/here', '#%E0%A4%A', '#/settings?x=<b>', '#/' + 'a'.repeat(5000)];
  await page.goto(BASE);
  for (const h of hashes) {
    await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(150);
    const h1 = await page.$('main h1');
    if (!h1) notes.push(`no page for ${h.slice(0, 40)}`);
  }
  return notes.length === 0;
});

/* =========================== 3. abuse / races =========================== */
await scenario('Spam-click Save, Log, theme switch, demo/clear', async (page, ctx, notes) => {
  await page.goto(BASE + '#/today');
  await page.click('[data-log]'); await page.waitForSelector('dialog[open]');
  await page.click('label.choice:has-text("Medium")');
  const btn = page.locator('dialog button[type=submit]');
  await Promise.all([btn.click({ force: true }).catch(() => {}), btn.click({ force: true }).catch(() => {}), btn.click({ force: true }).catch(() => {})]);
  await page.waitForTimeout(400);
  const dialogs = await page.locator('dialog').count();
  if (dialogs > 1) notes.push(`${dialogs} dialogs left open`);
  for (let i = 0; i < 6; i++) await page.click('[data-log]', { force: true, timeout: 1000 }).catch(() => {});
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  const open = await page.locator('dialog[open]').count();
  if (open > 1) notes.push(`${open} stacked dialogs`);
  await page.keyboard.press('Escape');
  await page.goto(BASE + '#/settings');
  for (const id of ['mochi', 'pudding', 'bingsu', 'macaron', 'dango', 'mallow', 'yuzu', 'mochi']) await page.click(`.tcard[data-theme="${id}"]`, { timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(1500);
  for (let i = 0; i < 4; i++) {
    await page.goto(BASE + '#/settings'); await page.click('[data-demo], [data-clear-demo]', { timeout: 1500 }).catch(() => {});
    await page.locator('dialog [data-act="yes"]').click({ timeout: 800 }).catch(() => {});
  }
  await page.waitForTimeout(500);
  return notes.length === 0 && !!(await page.$('main h1'));
}, { viewport: { width: 1280, height: 860 } });

await scenario('Leave games mid-play, rapid tab switching, come back', async (page, ctx, notes) => {
  const games = ['catch', 'bubbles', 'simon', 'stack', 'hop', 'breathe', 'petals', 'cozy', 'snack', 'sprout'];
  for (const g of games) {
    await page.goto(BASE + `#/play/${g}`);
    await page.click('[data-start], [data-care="blanket"], .mcard, [data-food="cookie"], [data-plot="0"]', { timeout: 1500 }).catch(() => {});
    await page.waitForTimeout(300);
    for (const r of ['#/today', '#/guide', `#/play/${g}`, '#/tracker']) { await page.evaluate((x) => { location.hash = x; }, r); await page.waitForTimeout(60); }
  }
  await page.waitForTimeout(3000); // let stray timers fire
  const strays = await page.evaluate(() => document.querySelectorAll('.treat, .soap, .hop-item, .flyer').length);
  if (strays) notes.push(`${strays} stray game elements left in DOM`);
  return strays === 0;
});

await scenario('Games: hostile input (multi-touch spam, keys before start)', async (page, ctx, notes) => {
  await page.goto(BASE + '#/play/stack');
  await page.focus('.stack-area'); for (let i = 0; i < 10; i++) await page.keyboard.press('Space');
  await page.click('.stack-area', { force: true });
  await page.click('[data-start]');
  for (let i = 0; i < 30; i++) { await page.click('.stack-area', { force: true }); }
  await page.waitForTimeout(500);
  await page.goto(BASE + '#/play/hop');
  await page.focus('.hop-area'); for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowLeft');
  await page.click('[data-start]'); for (let i = 0; i < 40; i++) await page.keyboard.press(i % 2 ? 'ArrowLeft' : 'ArrowRight');
  await page.waitForTimeout(800);
  await page.goto(BASE + '#/play/simon');
  await page.click('[data-start]'); for (let i = 0; i < 20; i++) await page.click('[data-pad="0"]', { force: true, timeout: 300 }).catch(() => {});
  await page.goto(BASE + '#/play/catch');
  await page.click('[data-start]'); for (let i = 0; i < 20; i++) await page.click('[data-move="1"]');
  await page.click('[data-start], [data-stop]', { timeout: 500 }).catch(() => {});
  await page.goto(BASE + '#/play/petals');
  const cards = page.locator('.mcard');
  for (let i = 0; i < 12; i++) await cards.nth(i).click({ force: true, timeout: 300 }).catch(() => {});
  await page.waitForTimeout(1200);
  const flipped = await page.locator('.mcard.flip:not(.matched)').count();
  if (flipped > 2) notes.push(`${flipped} unmatched cards stuck face-up`);
  return flipped <= 2;
});

/* =========================== 4. dates & time =========================== */
for (const tz of ['Pacific/Kiritimati', 'America/Los_Angeles', 'Asia/Dhaka', 'Australia/Sydney']) {
  await scenario(`Time zone ${tz}: log, estimate, calendar`, async (page, ctx, notes) => {
    await page.goto(BASE + '#/settings'); await page.click('[data-demo]'); await page.waitForTimeout(300);
    await page.goto(BASE + '#/tracker'); await page.waitForTimeout(300);
    const todayCell = await page.$('.day.today');
    if (!todayCell) { notes.push('no today cell'); return false; }
    const d = await page.evaluate(() => document.querySelector('.day.today').dataset.day);
    const local = await page.evaluate(() => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`; });
    if (d !== local) notes.push(`today cell ${d} != local ${local}`);
    const theme = await page.evaluate(() => document.documentElement.dataset.theme);
    notes.push(`theme ${theme}`);
    return d === local;
  }, { ctxOpts: { timezoneId: tz } });
}

await scenario('Clock: midnight rollover switches mate; leap day; New Year', async (page, ctx, notes) => {
  await page.clock.install({ time: new Date('2028-02-28T23:59:00') });
  await page.goto(BASE + '#/today'); await page.waitForTimeout(300);
  const before = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.clock.fastForward('02:05');
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => document.documentElement.dataset.theme);
  if (before === after) notes.push(`mate did not change at midnight (${before})`);
  await page.click('[data-log]'); await page.waitForSelector('dialog[open]');
  const title = await page.textContent('#sheet-title');
  if (!/29/.test(title)) notes.push(`leap day sheet title: ${title}`);
  await page.click('label.choice:has-text("Heavy")'); await page.click('dialog button[type=submit]'); await page.waitForTimeout(400);
  const dd = await data(page);
  if (!dd.days['2028-02-29']) notes.push('leap day not saved');
  await page.goto(BASE + '#/tracker'); await page.waitForTimeout(300);
  for (let i = 0; i < 14; i++) await page.click('[data-month="1"]');
  const head = await page.textContent('.cal-head h2');
  if (!/2029/.test(head)) notes.push(`month nav across years: ${head}`);
  return notes.length === 0;
});

await scenario('Range logging edge cases (future, reversed, >15 days, 1990, DST)', async (page, ctx, notes) => {
  await page.goto(BASE + '#/tracker'); // 1.0.6: past dates live on Tracker
  const tryRange = async (s, e) => { await page.click('[data-range]'); await page.waitForSelector('dialog[open]'); await page.fill('#r-start', s); await page.fill('#r-end', e); await page.click('dialog button[type=submit]'); await page.waitForTimeout(300); const msg = await page.textContent('[data-range-msg]').catch(() => null); if (await page.isVisible('dialog[open]')) await page.click('dialog [data-cancel]'); return msg; };
  const fut = iso(new Date(Date.now() + 5 * 864e5));
  if (!(await tryRange(fut, fut))) notes.push('future range accepted');
  if (!(await tryRange('2026-10-10', '2026-10-01'))) notes.push('reversed range accepted');
  if (!(await tryRange('2026-08-01', '2026-08-30'))) notes.push('30-day range accepted');
  await tryRange('1990-01-01', '1990-01-05');
  await tryRange('2026-10-02', '2026-10-06'); // Sydney DST start 4 Oct
  const dd = await data(page);
  const n = Object.keys(dd.days).length;
  if (n !== 10) notes.push(`expected 10 saved days, got ${n}`);
  await page.goto(BASE + '#/tracker/insights'); await page.waitForTimeout(300);
  return notes.length === 0 && !!(await page.$('main h1'));
}, { ctxOpts: { timezoneId: 'Australia/Sydney' } });

/* =========================== 5. hostile environment =========================== */
await scenario('Storage full: saving must not lie to the user', async (page, ctx, notes) => {
  await page.goto(BASE + '#/today');
  await page.evaluate(() => { Storage.prototype.setItem = function () { throw new DOMException('Quota exceeded', 'QuotaExceededError'); }; });
  await page.click('[data-log]'); await page.waitForSelector('dialog[open]');
  await page.click('label.choice:has-text("Light")'); await page.click('dialog button[type=submit]');
  await page.waitForTimeout(600);
  const txt = await visibleText(page);
  if (!/couldn.t save|not saved|storage/i.test(txt)) { notes.push('no warning shown when save failed'); return false; }
});

await scenario('Storage blocked entirely (private mode / disabled)', async (page, ctx, notes) => {
  await ctx.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } }); });
  await page.goto(BASE + '#/today'); await page.waitForTimeout(800);
  if (!(await page.$('main h1, dialog[open]'))) { notes.push('app did not boot'); return false; }
}, { seed: null });

await scenario('Two tabs editing at once (no lost entries)', async (page, ctx, notes) => {
  await page.goto(BASE + '#/today'); await page.waitForTimeout(300);
  const p2 = await ctx.newPage(); await p2.goto(BASE + '#/today'); await p2.waitForTimeout(300);
  const d1 = iso(new Date(Date.now() - 3 * 864e5)), d2 = iso(new Date(Date.now() - 2 * 864e5));
  await page.goto(BASE + '#/tracker'); await page.click(`[data-day="${d1}"]`); await page.click('label.choice:has-text("Heavy")'); await page.click('dialog button[type=submit]'); await page.waitForTimeout(400);
  await p2.goto(BASE + '#/tracker'); await p2.waitForTimeout(200); await p2.click(`[data-day="${d2}"]`); await p2.click('label.choice:has-text("Light")'); await p2.click('dialog button[type=submit]'); await p2.waitForTimeout(400);
  const dd = await data(page);
  if (!dd.days[d1] || !dd.days[d2]) { notes.push(`lost an entry: ${JSON.stringify(Object.keys(dd.days))}`); return false; }
});

await scenario('Offline after first visit (service worker)', async (page, ctx, notes) => {
  await page.goto(BASE + '#/today'); await page.waitForTimeout(1500);
  if (await page.evaluate(() => document.documentElement.dataset.platform) === 'app') {
    // The Android app has every file built in and no service worker by design.
    const regs = await page.evaluate(async () => ('serviceWorker' in navigator ? (await navigator.serviceWorker.getRegistrations()).length : 0));
    if (regs) notes.push('app registered a service worker');
    return regs === 0;
  }
  await page.reload(); await page.waitForTimeout(1200);
  await ctx.setOffline(true);
  await page.reload(); await page.waitForTimeout(1200);
  const ok = !!(await page.$('main h1'));
  for (const r of ['#/play/hop', '#/guide', '#/products']) { await page.goto(BASE + r).catch(() => {}); await page.waitForTimeout(300); if (!(await page.$('main h1'))) notes.push(`offline broken at ${r}`); }
  await ctx.setOffline(false);
  return ok && notes.length === 0;
});

/* =========================== 6. layout under stress =========================== */
await scenario('Tiny 280px screen + longest content', async (page, ctx, notes) => {
  await page.goto(BASE + '#/settings');
  await page.fill('#name', 'W'.repeat(30)); await page.press('#name', 'Tab');
  await page.goto(BASE + '#/today');
  await page.click('[data-log]'); await page.waitForSelector('dialog[open]');
  await page.click('label.choice:has-text("Heavy")');
  for (const s of ['Cramps', 'Back ache', 'Headache', 'Bloating', 'Tender breasts', 'Tired', 'Skin changes', 'Nausea', 'Cravings']) await page.click(`label.tog:has-text("${s}")`);
  await page.fill('#note', 'Supercalifragilisticexpialidocious'.repeat(14));
  await page.click('dialog button[type=submit]'); await page.waitForTimeout(800);
  for (const r of ['#/today', '#/tracker', '#/tracker/insights', '#/play', '#/play/games', '#/play/catch', '#/play/hop', '#/play/stack', '#/guide', '#/guide/partners', '#/products', '#/settings', '#/feedback', '#/about', '#/terms']) {
    await page.goto(BASE + r); await page.waitForTimeout(300);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (over > 1) notes.push(`${r} overflows by ${over}px`);
  }
  return notes.length === 0;
}, { viewport: { width: 280, height: 640 } });

await scenario('Keyboard-only: tab to Log, open/close sheet with Esc, focus visible', async (page, ctx, notes) => {
  await page.goto(BASE + '#/today'); await page.waitForTimeout(400);
  let found = false;
  for (let i = 0; i < 40 && !found; i++) { await page.keyboard.press('Tab'); found = await page.evaluate(() => document.activeElement?.matches('[data-log]')); }
  if (!found) { notes.push('could not reach Log today by keyboard'); return false; }
  await page.keyboard.press('Enter'); await page.waitForSelector('dialog[open]');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  if (await page.$('dialog[open]')) notes.push('Esc did not close the sheet');
  return notes.length === 0;
}, { viewport: { width: 1280, height: 860 } });

await scenario('Feedback: very long message still opens a usable email', async (page, ctx, notes) => {
  await page.goto(BASE + '#/feedback');
  await page.evaluate(() => { window.__mail = null; HTMLAnchorElement.prototype.click = function () { if (this.href.startsWith('mailto:')) window.__mail = this.href; }; });
  await page.fill('#fb-msg', 'This is long feedback. '.repeat(90));
  await page.click('[data-fb] button[type=submit]'); await page.waitForTimeout(300);
  const len = await page.evaluate(() => (window.__mail || '').length);
  notes.push(`mailto length ${len}`);
  if (!len) return false;
  if (len > 1900) { notes.push('mailto URL too long for some email apps'); return false; }
});

/* =========================== 7. loading screen =========================== */
await scenario('Loading screen: shows ~5s with studio credit, then leaves', async (page, ctx, notes) => {
  const t0 = Date.now();
  await page.goto(BASE + '#/today');
  await page.waitForSelector('#splash.go');
  const credit = await page.textContent('#splash .sp-credit');
  if (!/Simply Made Studio/.test(credit)) notes.push('no studio credit');
  if ((await page.locator('#splash .sp-mate').count()) !== 7) notes.push('family parade missing');
  await page.screenshot({ path: 'tests/screens/splash-mid.png' });
  // 1.9.0: every piece starts on the same frame (hero pop, logo drop, progress bar), and the page under it holds still
  await page.waitForSelector('#splash.lively');
  const sync = await page.evaluate(async () => {
    await Promise.all(document.getAnimations().map((a) => a.ready.catch(() => {})));
    const t = (sel) => document.getAnimations().filter((a) => a.effect?.target?.matches?.(sel)).map((a) => a.startTime ?? -1);
    const all = [...t('#splash .sp-hero'), ...t('#splash .sp-logo span'), ...t('#splash .sp-bar i')].filter((x) => x >= 0);
    const held = document.getAnimations().filter((a) => a.effect?.target?.closest?.('#main')).every((a) => getComputedStyle(a.effect.target).animationPlayState.includes('paused'));
    return { spread: all.length ? Math.max(...all) - Math.min(...all) : 999, n: all.length, held, splashing: document.documentElement.classList.contains('splashing') };
  });
  if (!(sync.n >= 9 && sync.spread < 34)) notes.push(`splash pieces not started together: ${JSON.stringify(sync)}`);
  if (!sync.splashing || !sync.held) notes.push(`page under the splash still animating: ${JSON.stringify(sync)}`);
  await page.waitForSelector('#splash', { state: 'detached', timeout: 8000 });
  if (await page.evaluate(() => document.documentElement.classList.contains('splashing'))) notes.push('page animations still paused after the splash');
  const took = Date.now() - t0;
  notes.push(`gone after ${took}ms`);
  if (took < 4300 || took > 6500) notes.push('duration not ~5s');
  await page.waitForTimeout(400);
  if (!(await page.isVisible('main h1'))) notes.push('app not visible after splash');
  await page.reload(); await page.waitForTimeout(300);
  if (await page.isVisible('#splash')) notes.push('splash shown again in the same visit');
  return notes.length === 1;
}, { splash: true });

await scenario('Loading screen: tap to skip, then onboarding appears', async (page, ctx, notes) => {
  await page.goto(BASE);
  await page.waitForSelector('#splash.go');
  await page.waitForTimeout(600);
  await page.click('#splash');
  await page.waitForSelector('#splash', { state: 'detached', timeout: 2000 });
  await page.waitForSelector('dialog[open]'); if (!(await page.$('dialog.onboard'))) await page.click('dialog[open] [data-act="no"]'); // the app's reminders card comes first (1.0.9)
  await page.waitForSelector('dialog.onboard[open]', { timeout: 3000 });
}, { splash: true, seed: null });

await scenario('Loading screen: reduced motion is calm and short', async (page, ctx, notes) => {
  const t0 = Date.now();
  await page.goto(BASE + '#/today');
  await page.waitForSelector('#splash.calm');
  await page.waitForSelector('#splash', { state: 'detached', timeout: 5000 });
  notes.push(`gone after ${Date.now() - t0}ms`);
}, { splash: true, ctxOpts: { reducedMotion: 'reduce' } });

await scenario('Studio email address is never printed on any page', async (page, ctx, notes) => {
  for (const r of ['#/today', '#/tracker', '#/tracker/insights', '#/play', '#/play/games', '#/guide', '#/guide/partners', '#/products', '#/more', '#/settings', '#/feedback', '#/about', '#/terms', '#/privacy']) {
    await page.goto(BASE + r); await page.waitForTimeout(250);
    const html = await page.evaluate(() => document.body.innerText + document.body.innerHTML.replace(/mailto:[^"']*/g, ''));
    if (/samiiiur|@yahoo\.com/i.test(html)) notes.push(`address visible on ${r}`);
  }
  return notes.length === 0;
});

await scenario('Products: every one of the 70 countries renders, links are safe', async (page, ctx, notes) => {
  await page.goto(BASE + '#/products'); await page.waitForSelector('[data-country]');
  const ids = await page.$$eval('[data-country] option', (os) => os.map((o) => o.value));
  notes.push(`${ids.length - 1} countries`);
  for (const id of ids) {
    await page.selectOption('[data-country]', id); await page.waitForTimeout(60);
    const n = await page.locator('.brandcard').count();
    if (id !== 'other' && n === 0) notes.push(`no brands for ${id}`);
    const bad = await page.$$eval('.brandcard a', (as) => as.filter((a) => !a.href.startsWith('https://') || a.target !== '_blank' || !a.rel.includes('noopener')).map((a) => a.href));
    if (bad.length) notes.push(`unsafe link in ${id}: ${bad[0]}`);
  }
  return ids.length >= 51 && notes.length === 1;
}, { viewport: { width: 1280, height: 860 } });

/* =========================== 8. server =========================== */
const get = (p) => new Promise((res) => { const u = new URL(BASE); http.get({ host: u.hostname, port: u.port, path: p }, (r) => { let b = ''; r.on('data', (c) => (b += c)); r.on('end', () => res({ s: r.statusCode, b, h: r.headers })); }).on('error', (e) => res({ s: 0, b: e.message })); });
{
  const notes = [];
  for (const p of ['/../../../../etc/passwd', '/%2e%2e/%2e%2e/etc/passwd', '/..%2f..%2fetc/passwd', '/js/../../../etc/passwd']) { const r = await get(p); if (r.b.includes('root:')) notes.push(`TRAVERSAL via ${p}`); }
  for (const p of ['/js/', '/tests/', '/assets/']) { const r = await get(p); if (r.s === 200 && /Directory listing/i.test(r.b)) notes.push(`directory listing exposed at ${p}`); }
  for (const p of ['/.gitignore', '/serve.py', '/tests/smoke.mjs', '/package.json', '/README.md']) { const r = await get(p); if (r.s === 200) notes.push(`internal file served: ${p}`); }
  const r = await get('/');
  for (const h of ['content-security-policy', 'x-content-type-options', 'referrer-policy', 'permissions-policy']) if (!r.h[h]) notes.push(`missing header ${h}`);
  const ok = notes.length === 0;
  results.push([ok, 'Server: traversal, listings, internal files, headers', notes]);
  console.log(`${ok ? 'PASS' : 'FAIL'}  Server: traversal, listings, internal files, headers${notes.length ? `\n        ${notes.join('\n        ')}` : ''}`);
}

await browser.close();
const failed = results.filter((r) => !r[0]).length;
console.log(`\n${results.length - failed}/${results.length} attack scenarios survived`);
process.exit(failed ? 1 : 0);
