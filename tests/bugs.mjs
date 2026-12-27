// Bugs found in the full test before production (Dec 2026). One check per bug, so none of them comes back.
// Part 1 runs the store and the notification plan in plain Node; part 2 drives the screens in a browser.
// Usage: node tests/bugs.mjs [baseUrl]   (website on :8765 or app bundle on :8766)
import { createRequire } from 'module';

let ok = 0, n = 0;
const check = (name, cond, extra = '') => { n++; if (cond) ok++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${!cond && extra ? ' — ' + extra : ''}`); };
const attempt = async (name, fn) => { try { await fn(); } catch (e) { check(name, false, String(e.message).split('\n')[0]); } };

/* ---------------- part 1: store and notification plan ---------------- */
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
globalThis.window = { addEventListener() {} };
globalThis.document ??= { documentElement: { dataset: {} }, querySelector: () => null, addEventListener() {} };
globalThis.location ??= { hash: '' };
const S = await import('../js/store.js');
const R = await import('../js/reminders.js');
const { store, getPeriods, addDays, parse, fmt } = S;
const T = S.todayIso();
const d = (k) => fmt(addDays(parse(T), k));
const flow = { flow: 'medium', symptoms: [], mood: null, note: '' };
const kinds = (list, k) => list.filter((x) => x.kind === k);

store.clearData({ keepSettings: false }); store.setSetting('onboarded', true);
store.addPastPeriod(d(-40), 5); store.addPastPeriod(d(-12), 5); store.setExpected(d(26));
const own = kinds(R.plan(), 'expect');
check('heads-ups follow the date she set, not the estimate', own.length === 7 && fmt(own[6].at) === d(25), own.map((x) => fmt(x.at)).join());

store.clearData(); store.logRange(d(-3), d(-2), 'medium'); store.saveDay(d(-1), flow);
const noon = parse(T); store.get().notify.log.at = noon.getTime(); // logged today at noon, for yesterday
const late = kinds(R.plan(noon), 'period');
check('"is today Day N?" names the real day when yesterday is logged late', late.length > 0 && late.every((x) => S.diffDays(parse(d(-3)), x.at) + 1 === x.day), late.map((x) => `${fmt(x.at)}=Day ${x.day}`).join());
store.clearData(); store.logRange(d(-20), d(-18), 'medium'); store.saveDay(d(-17), { ...flow, flow: 'heavy' });
check('filling in a day of an old period sends no "is today Day N?" or care tip', !R.plan().some((x) => x.kind === 'period' || x.kind === 'care'), R.plan().filter((x) => x.kind !== 'miss').map((x) => x.kind + fmt(x.at)).join());

store.clearData(); store.saveDay(d(-3), { ...flow, note: 'mine' });
store.loadDemo();
check('sample data never replaces her own entries', store.get().days[d(-3)]?.note === 'mine' && !store.get().demo);
store.clearData(); store.addSticker('cozy:mochi'); store.get().play.xp = 90; store.addFeedback({ message: 'hi', kinds: [], rating: 5 });
store.loadDemo(); store.saveDay(T, { ...flow, note: 'real one' });
(store.clearDemo || store.clearData).call(store);
check('clearing sample data keeps stickers, hearts and feedback', store.get().play.stickers.length === 1 && store.get().play.xp === 90 && store.get().feedback.length === 1);
check('…and what she logged herself meanwhile, and nothing else', Object.keys(store.get().days).join() === T && store.get().days[T].note === 'real one' && !store.get().demo, Object.keys(store.get().days).join());

/* ---------------- part 2: screens ---------------- */
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
const APP = BASE.includes('8766');
const browser = await chromium.launch();
const errors = [];
const base = { settings: { onboarded: true, name: 'Mia', gender: 'female', theme: 'pudding', themeMode: 'pinned', sound: { on: false }, buddy: true }, notify: { seen: Date.now() } };
const days = (from, len, f = 'medium') => Object.fromEntries(Array.from({ length: len }, (_, i) => [d(from + i), { flow: f, symptoms: [], mood: null, note: '' }]));
async function open(state = {}, { w = 390, h = 844, clock, hash = '#/today', stub = false, tz } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', ...(tz && { timezoneId: tz }) });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  if (clock) await page.clock.install({ time: clock });
  await page.addInitScript(({ s, stub: st }) => {
    sessionStorage.setItem('puffkin.splash', '1');
    if (!localStorage.getItem('puffkin.v1')) localStorage.setItem('puffkin.v1', JSON.stringify(s));
    window.__setHidden = (v) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); };
    if (st) {
      window.__calls = [];
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', addListener: () => ({}), nativePromise: async (p, m, o) => { window.__calls.push([m, o]); return m.includes('ermissions') ? { display: 'granted' } : {}; } };
    }
  }, { s: { ...base, ...state, settings: { ...base.settings, ...(state.settings || {}) } }, stub: stub || APP });
  await page.goto(BASE + hash);
  if (clock) await page.clock.runFor(800); else await page.waitForTimeout(500);
  return { ctx, page, st: () => page.evaluate(() => JSON.parse(localStorage.getItem('puffkin.v1'))) };
}

await attempt('expected date card', async () => {
  const { ctx, page, st } = await open({ days: { ...days(-56, 5), ...days(-28, 5) }, expected: { date: T, setOn: d(-20) } }, { hash: '#/tracker' });
  await page.click('.cal-quick [data-log]'); await page.click('dialog label.choice:has(input[value=medium])'); await page.click('dialog .primary-save');
  await page.waitForTimeout(600);
  check('logging the period clears the answered date from the Tracker straight away', (await st()).expected === null && !(await page.$('[data-nx="own"]')) && !(await page.$('.day.expected')));
  await ctx.close();
});

await attempt('mood tap', async () => {
  const { ctx, page } = await open();
  const cta = () => page.$eval('.period-cta [data-log]', (e) => e.textContent.trim());
  const before = await cta(); await page.click('[data-qmood="happy"]'); await page.waitForTimeout(200);
  check('a mood tap leaves the "Period here?" button as it is', (await cta()) === before, await cta());
  await ctx.close();
});

await attempt('long gap', async () => {
  for (const [label, state] of [['one period', { days: days(-150, 5) }], ['two periods', { days: { ...days(-180, 5), ...days(-150, 5) } }]]) {
    const { ctx, page } = await open(state);
    const r = await page.evaluate(() => { const a = document.querySelector('.j-hopper').getBoundingClientRect(), b = document.querySelector('.j-track').getBoundingClientRect(); return { in: a.left + a.width / 2 <= b.right + 1, today: !!document.querySelector('.j-seg.t') }; });
    check(`150 days without a log: the mate stays on the bar and "today" is marked (${label})`, r.in && r.today, JSON.stringify(r));
    await ctx.close();
  }
});

await attempt('cozy corner', async () => {
  const { ctx, page, st } = await open({}, { hash: '#/play/cozy' });
  await page.evaluate(() => ['blanket', 'cup', 'warm', 'music'].forEach((k) => document.querySelector(`[data-care="${k}"]`).click()));
  await page.waitForTimeout(1500);
  check('Cozy Corner finishes when four comforts are tapped quickly', await page.isVisible('[data-end]'));
  await ctx.close();
  const b = await open({}, { hash: '#/play/cozy' });
  for (const k of ['blanket', 'cup', 'warm', 'warm', 'warm']) { await b.page.click(`[data-care="${k}"]`); await b.page.waitForTimeout(500); }
  await b.page.waitForTimeout(800);
  check('…and gives its hearts once', (await b.st()).play.xp === 8, String((await b.st()).play.xp));
  await b.ctx.close();
});

await attempt('games after switching apps', async () => {
  const a = await open({}, { hash: '#/play/stack' });
  await a.page.click('[data-start]'); await a.page.waitForTimeout(200);
  await a.page.evaluate(() => { __setHidden(true); __setHidden(false); }); await a.page.waitForTimeout(300);
  const x = () => a.page.evaluate(() => document.querySelector('.sblock.moving')?.style.left);
  const x1 = await x(); await a.page.waitForTimeout(250);
  check('Snack Stack still plays after leaving the app and coming back', x1 !== undefined && x1 !== (await x()));
  await a.ctx.close();
  const s = await open({}, { hash: '#/play/simon' });
  await s.page.click('[data-start]'); await s.page.waitForTimeout(100);
  await s.page.evaluate(() => { __setHidden(true); }); await s.page.waitForTimeout(700); await s.page.evaluate(() => { __setHidden(false); });
  await s.page.waitForTimeout(2200);
  check('Mate Says still plays after leaving the app and coming back', await s.page.isEnabled('[data-pad="0"]'));
  await s.ctx.close();
});

await attempt('bubbles by keyboard', async () => {
  const { ctx, page } = await open({}, { hash: '#/play/bubbles' });
  await page.click('[data-start]'); await page.waitForSelector('.soap', { state: 'attached' });
  await page.evaluate(() => document.querySelector('.soap').focus()); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
  check('Bubble Pop works from the keyboard', !(await page.$eval('[data-pop]', (e) => e.textContent)).startsWith('0 '));
  await ctx.close();
});

await attempt('quiz', async () => {
  const { ctx, page } = await open({}, { hash: '#/guide' });
  const num = () => page.$eval('.quiz-num', (e) => e.textContent);
  const q1 = await num(); await page.click('[data-quiz="fact"]');
  await page.evaluate(() => { location.hash = '#/today'; }); await page.waitForTimeout(300); await page.evaluate(() => { location.hash = '#/guide'; }); await page.waitForTimeout(300);
  check('an answered quiz question can’t be answered again by leaving the page', (await num()) !== q1, await num());
  await ctx.close();
});

await attempt('dialog', async () => {
  const { ctx, page } = await open();
  const r = await page.evaluate(async () => { const { confirmDialog } = await import('./js/ui.js'); const p = confirmDialog({ title: 'x', body: 'y' }); const el = document.querySelector('dialog[open]'); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); return Promise.race([p, new Promise((z) => setTimeout(() => z('never answered'), 800))]); });
  check('tapping outside a question answers "no"', r === false, String(r));
  await ctx.close();
});

await attempt('new day', async () => {
  const { ctx, page } = await open({}, { clock: new Date(2026, 11, 31, 23, 50), hash: '#/tracker' });
  await page.evaluate(() => __setHidden(true));
  await page.clock.setSystemTime(new Date(2027, 0, 1, 8, 0));
  await page.evaluate(() => __setHidden(false)); await page.clock.runFor(300);
  check('opened again the next morning, "Log today" is the new day at once', (await page.getAttribute('.cal-quick [data-log]', 'data-log')) === '2027-01-01', await page.getAttribute('.cal-quick [data-log]', 'data-log'));
  check('…and the calendar shows the new month', (await page.textContent('.cal-head h2')).includes('January'), await page.textContent('.cal-head h2'));
  await ctx.close();
});

await attempt('month buttons', async () => {
  const { ctx, page } = await open({}, { hash: '#/tracker' });
  await page.focus('[data-month="1"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
  check('keyboard focus stays on the month arrow', await page.evaluate(() => document.activeElement?.dataset?.month === '1'));
  await ctx.close();
});

await attempt('period ended on Tracker', async () => {
  const { ctx, page } = await open({ days: days(-3, 4) }, { hash: '#/tracker' });
  await page.click('.cal-quick [data-ended]'); await page.waitForTimeout(300);
  check('"My period has ended" on the Tracker goes once it is tapped', !(await page.$('.cal-quick [data-ended]')));
  await ctx.close();
});

await attempt('import', async () => {
  const { ctx, page, st } = await open({ days: days(-3, 2) }, { hash: '#/settings' });
  const file = { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ settings: { onboarded: true }, days: days(-60, 1) })) };
  await page.setInputFiles('[data-import]', file); await page.waitForTimeout(400);
  check('importing a backup asks before replacing her entries', !!(await page.$('dialog[open]')) && !!(await st()).days[d(-3)]);
  await page.click('dialog [data-act="yes"]').catch(() => {}); await page.waitForTimeout(300);
  check('…and imports after "yes"', Object.keys((await st()).days).join() === d(-60));
  await ctx.close();
});

await attempt('sample data button', async () => {
  const { ctx, page, st } = await open({ days: days(-3, 2) }, { hash: '#/settings' });
  if (await page.$('[data-demo]')) await page.click('[data-demo]'); await page.waitForTimeout(300);
  check('Settings → Load sample data keeps her own entries', !!(await st()).days[d(-3)] && !(await st()).demo);
  await ctx.close();
});

await attempt('future sheet', async () => {
  const { ctx, page } = await open({ days: { ...days(-56, 5), ...days(-28, 5) }, expected: { date: d(2), setOn: d(-20) } }, { hash: '#/tracker' });
  if (!(await page.$('.day.expected:not(.out)'))) await page.click('[data-month="1"]');
  await page.click('.day.expected');
  check('the expected day no longer mentions the old "due" tag', !/“due”|“guess”/.test(await page.textContent('dialog[open]')));
  await ctx.close();
});

await attempt('half-typed start', async () => {
  const { ctx, page, st } = await open({}, { hash: '#/tracker' });
  await page.click('.cal-quick [data-log]'); await page.click('dialog label.choice:has(input[value=medium])');
  await page.fill('#sp-other', d(-60)); await page.click('dialog label.choice:has(input[value=spotting])');
  await page.click('dialog .primary-save'); await page.waitForTimeout(300);
  check('Save still works after an out-of-range "started earlier" date and then Spotting', (await st()).days?.[T]?.flow === 'spotting');
  await ctx.close();
});

await attempt('one sheet', async () => {
  const { ctx, page } = await open();
  await page.evaluate(() => { const b = document.querySelector('[data-to-tracker]'); b.click(); b.click(); }); await page.waitForTimeout(500);
  check('a double tap on "Period here?" opens one sheet', (await page.$$('dialog[open]')).length === 1);
  await ctx.close();
});

if (APP) {
  const lastPlan = (page) => page.evaluate(() => { const c = window.__calls.filter(([m]) => m === 'schedule' || m === 'cancel'); const [m, o] = c[c.length - 1] || []; return m === 'cancel' ? [] : (o?.notifications || []).map((x) => x.extra.kind); });
  const now = Date.now(), going = { days: days(-1, 2), notify: { seen: now, log: { iso: T, at: now } } };
  await attempt('notifications after deleting', async () => {
    const a = await open(going, { hash: '#/tracker' });
    const had = (await lastPlan(a.page)).includes('period');
    await a.page.click('[data-delp]'); await a.page.click('dialog [data-act="yes"]'); await a.page.waitForTimeout(400);
    check('deleting a period cancels its notifications', had && !(await lastPlan(a.page)).includes('period'), (await lastPlan(a.page)).join());
    await a.ctx.close();
    const b = await open(going, { hash: '#/settings' });
    await b.page.click('[data-wipe]'); await b.page.click('dialog [data-act="yes"]'); await b.page.waitForTimeout(400);
    check('"Delete all my data" cancels every notification', (await lastPlan(b.page)).length === 0, (await lastPlan(b.page)).join());
    await b.ctx.close();
  });
}

// A phone 360 px wide or less (small, or with a larger Display size) stacked the Today scene: no window, mate under the words.
await attempt('Today scene on narrow phones', async () => {
  const bad = [];
  for (const w of [280, 308, 320, 343, 359, 360, 361, 400]) for (const vibe of ['engaging', 'hybrid', 'simple']) for (const theme of w === 360 && vibe === 'engaging' ? ['mochi', 'pudding', 'bingsu', 'macaron', 'dango', 'mallow', 'yuzu'] : ['mallow']) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 760 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((st) => { sessionStorage.setItem('puffkin.splash', '1'); localStorage.setItem('puffkin.v1', st); }, JSON.stringify({ settings: { onboarded: true, name: 'Mia', theme, vibe, themeMode: 'pinned' }, days: {} }));
    await page.goto(BASE); await page.waitForSelector('.scene-art .mate');
    const m = await page.evaluate(() => {
      const r = (q) => document.querySelector(q).getBoundingClientRect();
      const mate = r('.scene-art .mate'), copy = r('.scene-copy'), room = r('.room'), win = document.querySelector('.scene-art .window');
      return { beside: mate.left >= copy.right - 2 && mate.right <= room.right + 1, level: mate.top < copy.bottom, win: getComputedStyle(win).display !== 'none', over: document.documentElement.scrollWidth - innerWidth };
    });
    if (!m.beside || !m.level || m.over > 0 || (vibe !== 'simple' && !m.win)) bad.push(`${w}/${vibe}/${theme} ${JSON.stringify(m)}`);
    await ctx.close();
  }
  check('Today: the mate stays beside the words, under the window, on phones 280–400 px wide', !bad.length, bad.join(' | '));
});

/* ---------------- 1.0.9: no flash on a tap, no stock phone pop-ups ---------------- */
await attempt('no stock look', async () => {
  const { ctx, page } = await open({ settings: { sound: { on: false } } });
  const blue = [];
  for (const h of ['#/today', '#/tracker', '#/tracker/insights', '#/play', '#/play/games', '#/more', '#/guide', '#/products', '#/settings', '#/feedback', '#/about', '#/howto']) {
    await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(120);
    blue.push(...await page.evaluate((x) => [...document.querySelectorAll('body *')].filter((e) => !/, 0\)$|transparent/.test(getComputedStyle(e).webkitTapHighlightColor)).map((e) => `${x} ${e.tagName}.${e.className}`), h));
  }
  check('nothing on any page keeps Android’s blue tap box', !blue.length, blue.slice(0, 4).join(' | '));

  await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.reload(); await page.waitForTimeout(600); // animations on
  // the first frame of a new section must already show it: an empty first frame is the "screen flash"
  const faint = await page.evaluate(async () => {
    const out = [];
    for (const h of ['#/today', '#/tracker', '#/play', '#/more', '#/today']) {
      location.hash = h; await new Promise((r) => addEventListener('hashchange', r, { once: true }));
      const pg = document.querySelector('#main > .page');
      const see = (e) => { let o = 1; for (let x = e; x && x !== document.body; x = x.parentElement) o *= Number(getComputedStyle(x).opacity); return o; };
      const el = pg.querySelector('h1, .scene, .card');
      if (see(el) < .4) out.push(`${h} ${see(el).toFixed(2)}`);
      await new Promise((r) => setTimeout(r, 60));
    }
    return out;
  });
  check('a new section is on screen from its first frame', !faint.length, faint.join(' | '));
  check('a phone in dark mode can’t recolour Puffkin', await page.evaluate(() => /only/.test(document.documentElement.style.colorScheme) && document.querySelector('meta[name="color-scheme"]').content === 'only light'));
  await ctx.close();

  const a = await open({ settings: { sound: { on: false } } }, { hash: '#/tracker' });
  const p = a.page;
  await p.click('[data-range]'); await p.waitForTimeout(500);
  await p.click('label[for="r-start-pk"]'); await p.waitForTimeout(300);
  const cal = await p.isVisible('dialog.pk-sheet[open] .pk-grid') && await p.evaluate(() => [...document.querySelectorAll('[data-pk-day]')].every((b) => b.disabled === (b.dataset.pkDay > new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10))));
  await p.click('[data-pk-go="-1"]'); await p.click('.pk-day:nth-child(3)'); await p.waitForTimeout(300);
  const got = await p.evaluate(() => { const i = document.querySelector('#r-start'), e = document.querySelector('#r-end'); return { v: i.value, text: document.querySelector('#r-start-pk').textContent, end: e.value, form: new FormData(i.form).get('start') }; });
  check('dates open Puffkin’s calendar: future days off, a tap fills the form and moves the last day', cal && /-03$/.test(got.v) && got.form === got.v && got.text.includes('3') && got.end === fmt(addDays(parse(got.v), 4)), JSON.stringify(got));
  await p.focus('#r-start-pk'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  check('…and works from the keyboard', /-04$/.test(await p.inputValue('#r-start')), await p.inputValue('#r-start'));
  await p.click('#r-flow-pk'); await p.waitForTimeout(300); await p.click('.pk-opt:has-text("Heavy")'); await p.waitForTimeout(300);
  check('lists open Puffkin’s sheet, and the form behind stays open', await p.inputValue('#r-flow') === 'heavy' && await p.isVisible('[data-range-form]'));
  await a.ctx.close();

  const f = await open({ settings: { sound: { on: false } } }, { hash: '#/feedback' });
  await f.page.click('[data-fb] button[type=submit]'); await f.page.waitForTimeout(200);
  check('an empty form gets Puffkin’s note, not the browser’s bubble', /few words/.test(await f.page.textContent('.pk-note').catch(() => '')));
  await f.page.fill('#fb-msg', 'hi'); check('…which goes away when she types', !(await f.page.$('.pk-note')));
  const bare = [];
  for (const h of ['#/today', '#/tracker/insights', '#/products', '#/settings', '#/feedback']) { await f.page.evaluate((x) => { location.hash = x; }, h); await f.page.waitForTimeout(150); if (await f.page.$('input[type=date]:not(.pk-native), select:not(.pk-native)')) bare.push(h); }
  check('no page shows a stock date field or list', !bare.length, bare.join());
  await f.ctx.close();
});

/* ---------------- 1.0.10: overlaps, emergency numbers, her place, the mate's options ---------------- */
await attempt('1.0.10', async () => {
  const cyc = { days: { ...days(-75, 5), ...days(-47, 5), ...days(-19, 5) } };
  // the day bar: today next to a weekly number ("20" + "21" ran together as "2021")
  const hit = [];
  for (const ago of [6, 7, 8, 12, 13, 14, 19, 20, 21, 27]) {
    const { ctx, page } = await open({ days: { ...days(-ago - 56, 5), ...days(-ago - 28, 5), ...days(-ago, 5) } }, { w: 320 });
    const o = await page.evaluate(() => { const r = [...document.querySelectorAll('.j-seg small')].map((e) => e.getBoundingClientRect()); return r.some((a, i) => r.slice(i + 1).some((b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0)); });
    if (o) hit.push(ago + 1);
    await ctx.close();
  }
  check('day bar: no two numbers touch, wherever today is', !hit.length, `cycle day ${hit.join()}`);

  const { ctx, page } = await open(cyc, { w: 360 });
  const boxes = await page.evaluate(() => { const c = document.querySelector('.critters').getBoundingClientRect(); return [...document.querySelectorAll('.scene .bubble, .scene .ask-chip')].filter((e) => e.getBoundingClientRect().bottom > c.bottom - 40).map((e) => e.textContent.trim()); });
  check('Today: the bubble and chips don’t cover the little ones', !boxes.length, boxes.join(' | '));
  await page.evaluate(() => { location.hash = '#/play/sprout'; }); await page.waitForTimeout(300);
  const al = await page.evaluate(() => Math.min(...[...document.querySelectorAll('.album .al')].map((e) => e.getBoundingClientRect().width)));
  check('Sprout Garden: the flower album has real cards, not slivers', al > 60, `${al}px`);
  await page.evaluate(() => { location.hash = '#/play/dressup'; }); await page.waitForTimeout(300);
  const cut = await page.evaluate(() => [...document.querySelectorAll('.ward small')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent));
  check('Dress Up: no name is cut off', !cut.length, cut.join());

  await ctx.close();

  // emergency numbers (her country comes from the clock's time zone, so the check sets one)
  const g = await open({}, { hash: '#/guide', w: 360, tz: 'Asia/Dhaka' });
  const sos = await g.page.evaluate(async () => {
    const { EMERGENCY } = await import('./js/emergency.js'); const { COUNTRIES } = await import('./js/products.js');
    const need = COUNTRIES.filter((c) => c.region >= 0).map((c) => c.id);
    const links = [...document.querySelectorAll('.sos-call')];
    return { missing: need.filter((id) => !EMERGENCY[id]?.length), extra: Object.keys(EMERGENCY).filter((id) => !need.includes(id)), bad: links.filter((a) => a.getAttribute('href') !== `tel:${a.querySelector('b').textContent.replace(/\D/g, '')}` || !/^tel:\d{2,12}$/.test(a.getAttribute('href'))).length,
      bd: EMERGENCY.bd.map((x) => x[1]).join(), dead: JSON.stringify(EMERGENCY).includes('16263'), here: document.querySelector('.sos-here h4')?.textContent || '', folded: !document.querySelector('.sos-all[open], .sos-region[open]') && !document.querySelector('.sos-region li')?.checkVisibility() };
  });
  check('every Products country has emergency numbers, each one a tap to call', !sos.missing.length && !sos.extra.length && !sos.bad, JSON.stringify(sos));
  check('Bangladesh: 999, 109, 1098 and Kaan Pete Roi, without the closed 16263 line', sos.bd === '999,109,1098,09612-119911' && !sos.dead, sos.bd);
  check('her own country comes first; the others stay folded until she opens them', /Bangladesh/.test(sos.here) && sos.folded, sos.here);
  await g.ctx.close();
  const nowhere = await open({}, { hash: '#/guide', w: 360, tz: 'UTC' });
  check('…and when the country is unknown, the list to pick from is already open', await nowhere.page.evaluate(() => !document.querySelector('.sos-here') && !!document.querySelector('.sos-all[open]')));
  await nowhere.ctx.close();

  // her place on the page
  const a = await open(cyc, { hash: '#/more', h: 480 }); const p = a.page; const y = () => p.evaluate(() => Math.round(scrollY));
  await p.evaluate(() => scrollTo(0, 260)); await p.waitForTimeout(100); const at = await y();
  const tap = (sel) => p.evaluate((q) => document.querySelector(q).click(), sel); // page.click() would scroll first
  await tap('a.more-row[href="#/about"]'); await p.waitForTimeout(300); const about = await y();
  if (APP) { await p.evaluate(() => { document.dispatchEvent(new Event('puffkin:back')); location.replace('#/more'); }); } else await p.goBack();
  await p.waitForTimeout(400);
  check('Back to More lands where she was; the page she opened starts at the top', at > 100 && about === 0 && Math.abs(await y() - at) < 3, `${at} → ${about} → ${await y()}`);
  const from = await y(); await tap('a.more-row[href="#/feedback"]'); await p.waitForTimeout(300);
  await tap('[data-nav="more"]'); await p.waitForTimeout(400);
  check('…also when she taps More in the bar', Math.abs(await y() - from) < 3, `${from} → ${await y()}`);
  await p.evaluate(() => { location.hash = '#/today'; }); await p.waitForTimeout(300); await p.evaluate(() => { location.hash = '#/more'; }); await p.waitForTimeout(300);
  check('…but opening More fresh starts at the top', await y() === 0, String(await y()));
  await a.ctx.close();

  // the mate's options
  const m = await open({ ...cyc, settings: { themeMode: 'daily' } }); const q = m.page; await q.emulateMedia({ reducedMotion: 'no-preference' }); await q.reload(); await q.waitForTimeout(700);
  const shut = () => q.evaluate(() => document.querySelector('.buddy-panel').hidden);
  await q.click('.buddy-btn'); await q.waitForTimeout(800); const opened = !(await shut());
  // listen first, then tap: on a slow machine the tap can land before the listener is there
  await q.evaluate(() => { window.__end = new Promise((res) => { const o = Element.prototype.animate; const stop = setTimeout(() => { Element.prototype.animate = o; res(null); }, 5000); Element.prototype.animate = function (k, t) { const an = o.call(this, k, t); if (this.matches('.buddy-panel')) { clearTimeout(stop); an.pause(); an.currentTime = 559; const c = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }; const [x, z] = [c(this), c(document.querySelector('.buddy-btn'))]; Element.prototype.animate = o; an.currentTime = 0; an.play(); res(Math.hypot(x[0] - z[0], x[1] - z[1])); } return an; }; }); });
  await q.mouse.click(8, 300); const off = await q.evaluate(() => window.__end); await q.waitForFunction(() => document.querySelector('.buddy-panel').hidden, null, { timeout: 5000 }).catch(() => {});
  check('a tap anywhere else closes the mate’s options', opened && await shut());
  check('…into the middle of the mate, not the edge below', off !== null && off < 2, off === null ? 'it never moved' : `${off.toFixed(1)}px off`);
  await q.click('.buddy-btn'); await q.waitForTimeout(700); await q.click('.buddy-btn'); await q.waitForTimeout(900);
  check('…and the mate itself still opens and closes them', await shut());
  const jig = await q.evaluate(() => { const out = []; for (const s of ['#topbar .mq-face:nth-child(3)', '#topbar .brand']) { const e = document.querySelector(s); e.click(); out.push(getComputedStyle(e.querySelector('.m-head')).animationName); } return out.join(); });
  check('top bar characters jiggle their heads when tapped', jig === 'head-jiggle,head-jiggle', jig);
  await m.ctx.close();
});

check('no script errors along the way', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
console.log(`${ok}/${n} bug checks passed`);
process.exit(ok === n ? 0 : 1);
