// Real-usage simulation: one person uses Puffkin daily for ~4 months.
// The clock moves forward day by day; every screen is checked along the way.
// Usage: python serve.py --port 8765 ; node tests/journey.mjs [baseUrl] [engine]
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pw = require('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
const ENGINE = process.argv[3] || 'chromium';
const KEY = 'puffkin.v1';
const DAYS = ['yuzu', 'mochi', 'pudding', 'bingsu', 'macaron', 'dango', 'mallow'];

const browser = await pw[ENGINE].launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Dhaka' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const fails = [];
let checks = 0;
const expect = (cond, msg) => { checks++; if (!cond) { fails.push(msg); console.log('FAIL ', msg); } };
const data = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const start = new Date('2026-07-01T09:30:00');
await page.clock.install({ time: start });
await page.goto(BASE);

// --- first visit: splash, onboarding ---
await page.waitForSelector('#splash.go');
expect((await page.textContent('#splash')).includes('Simply Made Studio'), 'splash credits the studio');
await page.clock.runFor(5600);
await page.waitForSelector('dialog[open]'); if (!(await page.$('dialog.onboard'))) await page.click('dialog[open] [data-act="no"]'); // the app's reminders card comes first (1.0.9)
await page.waitForSelector('dialog.onboard[open]');
await page.click('[data-next]');
await page.click('label.vibe-card:has-text("Bubbly")');
await page.click('[data-next]');
await page.click('[data-gender="female"]');
await page.clock.runFor(500); // picking girl/guy moves on to the name step after a short beat
await page.waitForSelector('#ob-name');
await page.fill('#ob-name', 'Ayesha');
await page.click('[data-done]');
await page.waitForTimeout(300);
expect(await page.isVisible('text=Let’s find your next period'), 'fresh user sees empty state');
// 1.0.6: first run asks for the last two periods — this journey logs them as they come, so: Skip, then Not sure
await page.waitForSelector('[data-pp-skip]', { timeout: 6000 }).catch(() => {});
if (await page.isVisible('[data-pp-skip]')) { await page.click('[data-pp-skip]'); await page.waitForTimeout(400); await page.click('[data-pp-skip]'); await page.waitForTimeout(300); }

// Period plan: starts on these day offsets, lengths, a late 4th period.
const periods = [{ at: 2, len: 5 }, { at: 30, len: 6 }, { at: 59, len: 5 }];
const flowFor = (i) => ['Medium', 'Heavy', 'Medium', 'Light', 'Light', 'Light'][i] || 'Light';
let expectedSetFor = null;

async function goDay(n) {
  await page.clock.setSystemTime(new Date(start.getTime() + n * 864e5));
  await page.goto(BASE + '#/today');
  await page.reload();
  await page.waitForSelector('main h1');
}
async function logToday({ flow, mood, sym = [] }) {
  await page.click('[data-log]');
  await page.waitForSelector('dialog.sheet[open]');
  if (flow) await page.click(`label.choice:has-text("${flow}")`);
  if (mood) await page.click(`dialog label.tog:has-text("${mood}")`);
  for (const s of sym) await page.click(`dialog label.tog:has-text("${s}")`);
  await page.click('dialog button[type=submit]');
  await page.waitForTimeout(250);
  await page.locator('.moment-close').click({ timeout: 500 }).catch(() => {});
  await page.goto(BASE + '#/today'); await page.waitForSelector('main h1'); // 1.0.6: logging happens on Tracker
}

for (let n = 0; n <= 120; n++) {
  await goDay(n);
  const today = new Date(start.getTime() + n * 864e5);
  const theme = await page.evaluate(() => document.documentElement.dataset.theme);
  expect(theme === DAYS[today.getDay()], `day ${n}: mate ${theme} should be ${DAYS[today.getDay()]}`);

  const p = periods.find((x) => n >= x.at && n < x.at + x.len);
  const fourth = n >= 90 && n < 95; // 4th period comes on day 90 (2 days after the expected day 88)
  if (p || fourth) {
    const i = p ? n - p.at : n - 90;
    await logToday({ flow: flowFor(i), mood: i === 0 ? 'Grumpy' : i === 1 ? 'Tired' : null, sym: i < 2 ? ['Cramps'] : [] });
    await page.goto(BASE + '#/today'); await page.waitForSelector('main h1');
    expect(await page.isVisible(`.j-head:has-text("Period day ${i + 1}")`), `day ${n}: shows Period day ${i + 1}`);
  } else if (n % 4 === 0) {
    await logToday({ mood: ['Happy', 'Calm', 'On edge', 'Low'][n % 3] });
    expect(await page.isVisible('.today-log .chip'), `day ${n}: mood-only log visible on Today`);
  }

  if (n === 20) expect(!(await page.isVisible('.j-head:has-text("might start")')), 'no estimate with only one period');
  if (n === 40) { expect(await page.isVisible('.j-head:has-text("might start")'), 'estimate appears after 2 periods'); }
  if (n === 70) {
    await page.goto(BASE + '#/tracker/insights'); await page.waitForSelector('main h1');
    expect(await page.isVisible('text=Full insights unlocked'), 'insights unlock at 3 periods');
    expect((await page.locator('.patterns li').count()) >= 2, 'patterns found from real logs');
    // the user sets an expected date for the next period: day 88
    if (await page.isVisible('.expect-other summary')) await page.click('.expect-other summary'); // 1.0.5: tucked under "Pick another date" once there's a guess
    await page.fill('#expect-date', iso(new Date(start.getTime() + 88 * 864e5)));
    await page.click('[data-expect-form] button[type=submit]');
    await page.waitForTimeout(200);
    expectedSetFor = iso(new Date(start.getTime() + 88 * 864e5));
    expect((await data()).expected?.date === expectedSetFor, 'expected date saved');
  }
  if (n === 85) {
    await page.goto(BASE + '#/tracker/insights'); await page.waitForSelector('main h1');
    expect(await page.isVisible('.phase.now:has-text("Get ready")'), 'plan marks "Get ready" 3 days before');
  }
  if (n === 89) { await page.goto(BASE + '#/tracker'); await page.waitForSelector('main h1'); expect(await page.isVisible('text=day ago') || await page.isVisible('text=past'), 'late period acknowledged kindly'); }
  if (n === 91) {
    const d = await data();
    const h = d.expectHistory.at(-1);
    expect(h && h.diff === 2, `late period recorded as 2 days later (got ${JSON.stringify(h)})`);
  }
  // play something most days
  if (n % 3 === 0) {
    // a quick Heart check-in (awards hearts at once; Snack Stack only awards when a round ends, which the
    // fake clock never reaches) plus a few Snack Stack drops to keep that game exercised
    await page.goto(BASE + '#/play/mood'); await page.click('[data-mood="happy"]').catch(() => {}); await page.clock.runFor(800);
    await page.goto(BASE + '#/play/stack'); await page.click('[data-start]');
    for (let k = 0; k < 3; k++) { await page.clock.runFor(400); await page.click('.stack-area').catch(() => {}); }
  }
  if (n % 10 === 0) {
    const d = await data();
    console.log(`day ${String(n).padStart(3)} ${iso(today)} ${theme.padEnd(8)} days=${Object.keys(d.days).length} xp=${d.play.xp} challenge=${d.play.daily?.id}`);
  }
}

const d = await data();
expect(d.play.xp > 50, `hearts earned over months (xp=${d.play.xp})`);
expect(d.play.days.length > 0, 'days played tracked');
await page.goto(BASE + '#/tracker'); await page.waitForSelector('.history');
expect((await page.locator('.history li').count()) === 4, '4 periods in history');
expect(errors.length === 0, `no JS errors (${errors.slice(0, 3).join(' | ')})`);
await page.screenshot({ path: 'tests/screens/journey-end.png', fullPage: true });
await browser.close();
console.log(`\n${checks - fails.length}/${checks} journey checks passed`);
process.exit(fails.length ? 1 : 0);
