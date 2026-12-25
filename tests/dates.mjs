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

/* ---------------- 1.0.6: "Period ended", daily questions, mate names ---------------- */
store.clearData(); store.addPastPeriod(d(-4), 5);
store.endPeriodOn(d(-2));
check('"Period ended" on Day 3 makes it the last day', getPeriods()[0].end === d(-2) && !store.get().days[d(-1)] && store.get().notify.ended === d(-4), P());
store.clearData(); store.addPastPeriod(d(-8), 4); const ok2 = store.endPeriodOn(d(-3));
check('"Period ended" the day after a period marks that period ended', ok2 === d(-8) && getPeriods()[0].end === d(-5));
store.clearData(); check('"Period ended" with no period nearby does nothing', store.endPeriodOn(d(-3)) === null);

const { dailyAsk, DAILY_ASKS } = await import('../js/lines.js');
const at = (h, plusMin = 0) => { const x = new Date(); x.setHours(h, plusMin, 0, 0); return x.getTime(); };
const night = dailyAsk({ now: at(23) });
check('at 11 pm the mate asks a night question', DAILY_ASKS.night.some((a) => a.q === night.q), night.q);
const morning = dailyAsk({ next: true, now: at(8) });
check('at 8 am a morning question', DAILY_ASKS.morning.some((a) => a.q === morning.q), morning.q);
const seenQ = new Set([morning.q]);
for (let k = 0; k < 5; k++) seenQ.add(dailyAsk({ next: true, now: at(8, k + 1) }).q);
check('six refreshes in a morning ask six different questions', seenQ.size === 6, String(seenQ.size));
const total = Object.values(DAILY_ASKS).reduce((n, l) => n + l.length, 0);
check(`at least 20 daily questions (${total}), each with three answers`, total >= 20 && Object.values(DAILY_ASKS).flat().every((a) => a.replies.length === 3));
mem['puffkin.ask'] = JSON.stringify({ t: at(8) - 49 * 3600e3, seen: { morning: [0, 1, 2, 3, 4] } });
const again = dailyAsk({ next: true, now: at(8) });
check('after 48 hours the list starts over', again.q === DAILY_ASKS.morning[0].q, again.q);
const { THEMES } = await import('../js/themes.js');
const letters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
check('each mate’s name starts with its weekday’s letter', THEMES.every((t) => t.mate[0] === letters[t.day]), THEMES.map((t) => `${t.day}:${t.mate}`).join(' '));

/* ---------------- 1.0.7: scenario review ---------------- */
store.clearData(); store.setExpected(d(-60)); store.get().expected.setOn = d(-90); store.saveDay(T, { ...blank });
const late = store.resolveExpectation();
check('a period that comes 60 days after the expected date still answers it', late && late.diff === 60 && store.get().expected === null, JSON.stringify(late));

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
  await page.goto(BASE + '#/tracker'); await page.waitForTimeout(700); // 1.0.6: dates live on Tracker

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

  await page.goto(BASE + '#/tracker'); await page.waitForTimeout(300);
  await page.click('.cal-quick [data-range]'); await page.waitForSelector('#r-start');
  const rs = await page.inputValue('#r-start'), re = await page.inputValue('#r-end');
  check(`(${g}) "Log past dates" no longer defaults the last day to today`, re < T && rs < re, `${rs} → ${re}`);
  await page.fill('#r-start', d(-120)); await page.dispatchEvent('#r-start', 'change');
  check(`(${g}) the last day follows the first day`, (await page.inputValue('#r-end')) === d(-116));
  await page.click('dialog[open] [data-cancel]');

  await page.evaluate(() => { const x = JSON.parse(localStorage.getItem('puffkin.v1')); x.days = {}; x.expected = null; localStorage.setItem('puffkin.v1', JSON.stringify(x)); });
  await page.reload(); await page.waitForTimeout(500);
  await page.goto(BASE + '#/tracker'); await page.waitForTimeout(400);
  await page.click('.cal-quick [data-log]'); await page.waitForSelector('dialog[open]');
  await page.click('dialog[open] label.choice:has-text("Medium")');
  await page.fill('#sp-other', d(-6)); await page.dispatchEvent('#sp-other', 'change');
  await page.click('dialog[open] button[type=submit]'); await page.waitForTimeout(500);
  s = await data();
  check(`(${g}) a start more than 3 days back can be picked (today = Day 7)`, s.days[d(-6)]?.start === true && /Day 7/.test(await page.textContent('main')));
  check(`(${g}) during a first period it asks only for the one before`, await page.isVisible('[data-nx="setup"] #su-prev') && !(await page.isVisible('#su-last')));

  // 1.0.6: Today is the mate's page
  await page.evaluate(() => { const x = JSON.parse(localStorage.getItem('puffkin.v1')); x.days = {}; x.expected = null; localStorage.setItem('puffkin.v1', JSON.stringify(x)); });
  await page.goto(BASE + '#/today'); await page.reload(); await page.waitForTimeout(600);
  check(`(${g}) Today has no date form, only a way to Tracker`, !(await page.isVisible('#su-last')) && !(await page.isVisible('#expect-date')) && await page.isVisible('[data-to-tracker]'));
  check(`(${g}) Today's mate asks a question with three answers`, await page.isVisible('[data-bubble][data-ask]') && (await page.$$('[data-ask-reply]')).length === 3);
  const q1 = await page.textContent('[data-bubble]');
  await page.click('[data-ask-reply="0"]'); await page.waitForTimeout(250);
  check(`(${g}) the mate answers back`, (await page.textContent('[data-bubble]')) !== q1 && await page.isVisible('[data-ask-next]'));
  await page.reload(); await page.waitForTimeout(600);
  check(`(${g}) a refresh asks a different question`, (await page.textContent('[data-bubble]')) !== q1);
  await page.click('[data-to-tracker]'); await page.waitForSelector('dialog[open]');
  check(`(${g}) "Period here or on its way? Log it" opens the log on Tracker`, (await page.evaluate(() => location.hash)) === '#/tracker');
  check(`(${g}) the flow choices have no "None"`, !(await page.isVisible('dialog[open] input[name=flow][value=none]')));
  await page.click('dialog[open] [data-cancel]');
  await page.evaluate((x) => { const s = JSON.parse(localStorage.getItem('puffkin.v1')); s.days = x; localStorage.setItem('puffkin.v1', JSON.stringify(s)); }, mk(-2, 3));
  await page.goto(BASE + '#/tracker'); await page.reload(); await page.waitForTimeout(500);
  await page.click(`[data-day="${d(-1)}"]`); await page.waitForSelector('dialog[open] input[value=ended]');
  await page.click('dialog[open] .ended-choice'); await page.click('dialog[open] button[type=submit]'); await page.waitForTimeout(400);
  s = await data();
  check(`(${g}) "Period ended" on Day 2 removes Day 3 and marks it ended`, !s.days[T] && s.days[d(-1)] && s.notify?.ended === d(-2));
  await page.evaluate((x) => { const s = JSON.parse(localStorage.getItem('puffkin.v1')); s.days = x.days; s.expected = { date: x.ex, setOn: x.on }; localStorage.setItem('puffkin.v1', JSON.stringify(s)); }, { days: { ...mk(-40), ...mk(-12) }, ex: d(3), on: T });
  await page.reload(); await page.waitForTimeout(500);
  if (!(await page.isVisible(`[data-day="${d(3)}"]`))) { await page.click('[data-month="1"]'); await page.waitForTimeout(200); }
  // 1.0.7: calendar marks are all red (from the mate's period colour), told apart by a filled vs outlined drop
  check(`(${g}) the expected date shows a filled drop`, await page.isVisible(`[data-day="${d(3)}"] .dmark.full`));
  const marks = await page.evaluate(() => {
    const cs = getComputedStyle(document.documentElement);
    const prim = cs.getPropertyValue('--primary').trim().toLowerCase();
    const ex = document.querySelector('.day.expected');
    const rgb = (h) => { const n = parseInt(h.replace('#', ''), 16); return `rgb(${n >> 16 & 255}, ${n >> 8 & 255}, ${n & 255})`; };
    return { prim: rgb(prim), shadow: ex ? getComputedStyle(ex).boxShadow : '', drop: ex ? getComputedStyle(ex.querySelector('.dmark path')).fill : '', period: rgb(cs.getPropertyValue('--period').trim()) };
  });
  check(`(${g}) calendar marks use the period red, not the theme colour`, marks.drop === marks.period && !marks.shadow.includes(marks.prim), JSON.stringify(marks));
  check(`(${g}) no "due"/"guess" tags or stars left on the calendar`, !(await page.$('.cal-grid .dtag')) && !/[★☆]/.test(await page.textContent('.cal-grid')));
  // 1.0.7 scenarios in the setup form: swapped order, same date twice, one long period, far-future expected date
  await page.evaluate(() => { const x = JSON.parse(localStorage.getItem('puffkin.v1')); x.days = {}; x.expected = null; localStorage.setItem('puffkin.v1', JSON.stringify(x)); });
  await page.goto(BASE + '#/tracker'); await page.reload(); await page.waitForTimeout(500);
  await page.fill('#su-last', d(-40)); await page.fill('#su-prev', d(-12)); await page.click('[data-setup-form] button[type=submit]'); await page.waitForTimeout(400);
  s = await data();
  check(`(${g}) dates typed the other way round are swapped, not refused`, s.days[d(-40)]?.start === true && s.days[d(-12)]?.start === true);
  await page.evaluate(() => { const x = JSON.parse(localStorage.getItem('puffkin.v1')); x.days = {}; localStorage.setItem('puffkin.v1', JSON.stringify(x)); });
  await page.reload(); await page.waitForTimeout(500);
  await page.fill('#su-last', d(-12)); await page.fill('#su-prev', d(-12)); await page.click('[data-setup-form] button[type=submit]'); await page.waitForTimeout(400);
  s = await data();
  check(`(${g}) the same date twice is saved as one period`, s.days[d(-12)]?.start === true && Object.values(s.days).filter((x) => x.start).length === 1);
  await page.evaluate(() => { const x = JSON.parse(localStorage.getItem('puffkin.v1')); x.days = {}; localStorage.setItem('puffkin.v1', JSON.stringify(x)); });
  await page.reload(); await page.waitForTimeout(500);
  await page.fill('#su-last', d(-10)); await page.fill('#su-prev', d(-24)); await page.click('[data-setup-form] button[type=submit]'); await page.waitForTimeout(300);
  check(`(${g}) two starts 2 weeks apart explain the "one long period" case`, /one long period/.test(await page.textContent('[data-setup-msg]')));
  await page.fill('#expect-date', d(200)); await page.click('[data-expect-form] button[type=submit]').catch(() => {}); await page.waitForTimeout(300);
  check(`(${g}) an expected date more than 4 months away is not saved`, !(await data()).expected);
  const ov = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check(`(${g}) no sideways overflow at 360 px`, ov <= 0, String(ov));
  check(`(${g}) no page errors`, !errors.length, errors.slice(0, 2).join(' | '));
  await ctx.close();
}
for (const pick of ['two', 'skip', 'notsure']) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.addInitScript(() => { sessionStorage.setItem('puffkin.splash', '1'); });
  await page.goto(BASE + '#/today'); await page.waitForTimeout(800);
  // the app asks about reminders first, before the welcome
  await page.waitForSelector('dialog[open] button:has-text("Not now"), dialog.onboard[open]', { timeout: 6000 }).catch(() => {});
  if (await page.isVisible('dialog[open] button:has-text("Not now")')) { await page.click('dialog[open] button:has-text("Not now")'); await page.waitForTimeout(500); }
  for (let i = 0; i < 10; i++) {
    if (await page.isVisible('[data-done]')) { await page.click('[data-done]'); break; }
    if (await page.isVisible('[data-gender="female"]')) await page.click('[data-gender="female"]'); else if (await page.isVisible('[data-next]')) await page.click('[data-next]');
    await page.waitForTimeout(450);
  }
  await page.waitForSelector('[data-past-form]', { timeout: 6000 }).catch(() => {});
  const asked = await page.isVisible('#pp-last') && await page.isVisible('#pp-prev');
  if (pick === 'two') {
    await page.fill('#pp-last', d(-9)); await page.fill('#pp-prev', d(-37)); await page.click('[data-past-form] button[type=submit]'); await page.waitForTimeout(500);
    const st = await page.evaluate(() => JSON.parse(localStorage.getItem('puffkin.v1')));
    check('first run: after the welcome it asks for the last two periods and saves both', asked && st.days[d(-9)]?.start === true && st.days[d(-37)]?.start === true);
  } else {
    await page.click('[data-pp-skip]'); await page.waitForTimeout(500);
    const latestOnly = await page.isVisible('#pp-last') && !(await page.isVisible('#pp-prev'));
    if (pick === 'skip') {
      await page.fill('#pp-last', d(-5)); await page.click('[data-past-form] button[type=submit]'); await page.waitForTimeout(500);
      const st = await page.evaluate(() => JSON.parse(localStorage.getItem('puffkin.v1')));
      check('first run: Skip asks only for the latest period and saves it', latestOnly && st.days[d(-5)]?.start === true);
    } else {
      await page.click('[data-pp-skip]'); await page.waitForTimeout(400);
      const st = await page.evaluate(() => JSON.parse(localStorage.getItem('puffkin.v1')));
      check('first run: "Not sure" closes it and saves nothing', !(await page.isVisible('dialog[open]')) && !Object.keys(st.days || {}).length);
    }
  }
  await ctx.close();
}
await browser.close();
console.log(`\n${ok}/${n} date checks passed`);
process.exit(ok === n ? 0 : 1);
