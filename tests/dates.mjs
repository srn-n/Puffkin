// Period dates: past periods, Day 1 marks, the expected date and Puffkin's guess (1.0.5).
// Part 1 runs the store in plain Node; part 2 drives the screens in a browser, girl and guy.
// Usage: node tests/dates.mjs [baseUrl]   (website on :8765 or app bundle on :8766)
import { createRequire } from 'module';

let ok = 0, n = 0;
const check = (name, cond, extra = '') => { n++; if (cond) ok++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`); };

/* ---------------- part 1: store ---------------- */
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
globalThis.window = { addEventListener() {} };
const S = await import('../js/store.js');
const { store, getPeriods, estimate, status } = S;
const T = S.todayIso();
const d = (k) => S.fmt(S.addDays(S.parse(T), k));
const P = () => JSON.stringify(getPeriods().map((p) => [p.start, p.end]));
const blank = { flow: 'medium', symptoms: [], mood: null, note: '' };

store.clearData(); store.saveDay(T, blank); store.setPeriodStart(T, d(-2)); store.logRange(d(-5), d(-3), 'medium');
check('adding the first days of the current period keeps it one period (Day 6, not Day 1)', getPeriods().length === 1 && status().periodDay === 6, P());

store.clearData(); store.setExpected(d(10)); store.get().expected.setOn = d(-12); store.logRange(d(-14), d(-10), 'medium');
check('logging an older period does not wipe the expected date', store.resolveExpectation() === null && store.get().expected?.date === d(10), P());

store.clearData(); store.setExpected(T); store.get().expected.setOn = d(-20); store.saveDay(d(-1), { ...blank, flow: 'light' });
const r = store.resolveExpectation();
check('a period arriving near the expected date still answers it', r && r.diff === -1, JSON.stringify(r));

store.clearData(); store.addPastPeriod(d(-40), 5); store.addPastPeriod(d(-12), 5);
check('two start dates give a guess one cycle on', getPeriods().length === 2 && estimate()?.center === d(16), P());
check('each start is saved as Day 1', store.get().days[d(-40)].start === true && store.get().days[d(-12)].start === true);

store.clearData(); store.saveDay(T, blank); store.addPastPeriod(d(-3), 5);
check('a start before today joins today’s period', getPeriods().length === 1 && status().periodDay === 4, P());

store.clearData(); store.addPastPeriod(d(-1), 5);
check('a period never runs past today', getPeriods()[0].end === T, P());

store.clearData(); store.addPastPeriod(d(-40), 5); store.addPastPeriod(d(-40), 5);
check('adding the same start twice changes nothing', getPeriods().length === 1, P());

store.clearData(); store.addPastPeriod(d(-30), 5); store.logRange(d(-33), d(-31), 'light');
check('earlier days join a past period and move its Day 1', getPeriods().length === 1 && getPeriods()[0].start === d(-33), P());

store.clearData(); store.addPastPeriod(d(-30), 3); store.logRange(d(-27), d(-25), 'light');
check('days right after a period continue it', getPeriods().length === 1 && !store.get().days[d(-27)].start, P());

store.clearData(); store.addPastPeriod(d(-40), 5); store.addPastPeriod(d(-12), 5); store.setExpected(d(16), { guess: true });
const saved = JSON.parse(mem['puffkin.v1']);
check('starts and a confirmed guess survive a reload', saved.days[d(-40)].start === true && saved.expected.guess === true);

/* ---------------- part 2: screens ---------------- */
const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
const pw = createRequire(import.meta.url)('playwright');
const browser = await pw.chromium.launch();
const mk = (k, len = 5) => { const o = {}; for (let i = 0; i < len; i++) o[d(k + i)] = { flow: 'unlogged', symptoms: [], mood: null, note: '', ...(i === 0 ? { start: true } : {}) }; return o; };

for (const g of ['female', 'male']) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((gg) => { sessionStorage.setItem('puffkin.splash', '1'); if (!localStorage.getItem('puffkin.v1')) localStorage.setItem('puffkin.v1', JSON.stringify({ settings: { onboarded: true, gender: gg, sound: { on: false } } })); }, g);
  const data = () => page.evaluate(() => JSON.parse(localStorage.getItem('puffkin.v1')));
  await page.goto(BASE + '#/today'); await page.waitForTimeout(700);

  check(`(${g}) first visit asks for the last two period starts`, await page.isVisible('[data-nx="setup"] #su-last') && await page.isVisible('#su-prev'));
  await page.fill('#su-last', d(-10)); await page.fill('#su-prev', d(-12));
  await page.click('[data-setup-form] button[type=submit]'); await page.waitForTimeout(200);
  check(`(${g}) starts 2 days apart are refused with a reason`, /apart/.test(await page.textContent('[data-setup-msg]')) && !Object.keys((await data()).days || {}).length);
  await page.fill('#su-prev', d(-38));
  await page.click('[data-setup-form] button[type=submit]'); await page.waitForTimeout(500);
  let s = await data();
  check(`(${g}) both starts saved as Day 1`, s.days[d(-10)]?.start === true && s.days[d(-38)]?.start === true);
  check(`(${g}) the guess shows instead of asking again`, await page.isVisible('[data-nx="guess"]') && !(await page.isVisible('[data-nx="setup"]')));
  check(`(${g}) guess text is "Puffkin’s guess"`, /Puffkin’s guess/.test(await page.textContent('[data-nx="guess"]')));
  await page.click('[data-expect-confirm]'); await page.waitForTimeout(400);
  s = await data();
  check(`(${g}) "Looks right" confirms the guess as the expected date`, s.expected?.date === d(18) && s.expected?.guess === true, JSON.stringify(s.expected));
  await page.reload(); await page.waitForTimeout(600);
  check(`(${g}) after a reload the date is still there and nothing is asked again`, await page.isVisible('[data-nx="own"]') && !(await page.isVisible('#su-last')));

  await page.goto(BASE + '#/tracker'); await page.waitForTimeout(500);
  const fut = d(3);
  if (!(await page.isVisible(`[data-day="${fut}"]`))) { await page.click('[data-month="1"]'); await page.waitForTimeout(200); }
  await page.click(`[data-day="${fut}"]`); await page.waitForSelector('dialog[open] [data-fx]');
  check(`(${g}) tapping a future day offers it as the expected date`, /expects? (my|it|her)|I expect/i.test(await page.textContent('dialog[open] [data-fx]')));
  await page.click('dialog[open] [data-fx]'); await page.waitForTimeout(300);
  check(`(${g}) …and saves it`, (await data()).expected?.date === fut);

  const past = d(-66);
  await page.goto(BASE + '#/tracker'); await page.waitForTimeout(300);
  for (let i = 0; i < 4 && !(await page.isVisible(`[data-day="${past}"]`)); i++) { await page.click('[data-month="-1"]'); await page.waitForTimeout(150); }
  await page.click(`[data-day="${past}"]`); await page.waitForSelector('dialog[open] [data-qstart]');
  check(`(${g}) tapping an empty past day offers "period started this day"`, /started this day/.test(await page.textContent('[data-qstart]')));
  await page.click('[data-qstart]'); await page.waitForTimeout(400);
  s = await data();
  check(`(${g}) …and saves it as a period with Day 1`, s.days[past]?.start === true && s.days[d(-62)]?.flow === 'unlogged');

  await page.goto(BASE + '#/today'); await page.waitForTimeout(300);
  await page.click('.today-actions [data-range]'); await page.waitForSelector('#r-start');
  const rs = await page.inputValue('#r-start'), re = await page.inputValue('#r-end');
  check(`(${g}) "Log past dates" no longer defaults the last day to today`, re < T && rs < re, `${rs} → ${re}`);
  await page.fill('#r-start', d(-120)); await page.dispatchEvent('#r-start', 'change');
  check(`(${g}) the last day follows the first day`, (await page.inputValue('#r-end')) === d(-116));
  await page.click('dialog[open] [data-cancel]');

  await page.evaluate(() => { const x = JSON.parse(localStorage.getItem('puffkin.v1')); x.days = {}; x.expected = null; localStorage.setItem('puffkin.v1', JSON.stringify(x)); });
  await page.reload(); await page.waitForTimeout(500);
  await page.click('.today-actions [data-log]'); await page.waitForSelector('dialog[open]');
  await page.click('dialog[open] label.choice:has-text("Medium")');
  await page.fill('#sp-other', d(-6)); await page.dispatchEvent('#sp-other', 'change');
  await page.click('dialog[open] button[type=submit]'); await page.waitForTimeout(500);
  s = await data();
  check(`(${g}) a start more than 3 days back can be picked (today = Day 7)`, s.days[d(-6)]?.start === true && /Day 7/.test(await page.textContent('.status-card')));
  check(`(${g}) during a first period it asks only for the one before`, await page.isVisible('[data-nx="setup"] #su-prev') && !(await page.isVisible('#su-last')));

  const ov = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check(`(${g}) no sideways overflow at 360 px`, ov <= 0, String(ov));
  check(`(${g}) no page errors`, !errors.length, errors.slice(0, 2).join(' | '));
  await ctx.close();
}
await browser.close();
console.log(`\n${ok}/${n} date checks passed`);
process.exit(ok === n ? 0 : 1);
