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
async function open(state = {}, { w = 390, h = 844, clock, hash = '#/today', stub = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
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

check('no script errors along the way', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
console.log(`${ok}/${n} bug checks passed`);
process.exit(ok === n ? 0 : 1);
