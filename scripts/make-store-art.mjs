// Makes the Google Play graphics in release/store/: icon-512.png, feature-graphic-1024x500.png and
// screenshots of the real app bundle with sample entries:
//   screenshots/          phone, 1080×1920 (360×640 at 3×), 8 shots
//   screenshots-tablet-7/ 7-inch tablet, 1224×2176 (612×1088 at 2×), 6 shots
//   screenshots-tablet-10/ 10-inch tablet (Play's slot for 10–11-inch), 1620×2880 (810×1440 at 2×), 6 shots
// Play (Nov 2026) accepts only 16:9 or 9:16 in all three slots, so every set is exactly 9:16 portrait.
// Sides: phone and 7-inch 320–3840 px; 10-inch 1080–7680 px.
// Run: npm run start:app   (in another terminal, serves dist/ on :8766)
//      node scripts/make-store-art.mjs [baseUrl]
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mateSVG } from '../js/characters.js';
import { WEEK } from '../js/themes.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(root, 'release/store');
const BASE = process.argv[2] || 'http://127.0.0.1:8766/';
const BG = '#EEF6EC';
const uri = (s) => `data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}`;
const font = (f) => `data:font/woff2;base64,${readFileSync(join(root, 'assets/fonts', f)).toString('base64')}`;

const browser = await chromium.launch();

/* ---------- icon 512 (full square: Play rounds the corners itself) ---------- */
{
  const svg = readFileSync(join(root, 'assets/icon.svg'), 'utf8').replace(/rx="48"/, 'rx="0"');
  const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
  await page.setContent(`<body style="margin:0"><img src="${uri(svg)}" style="width:512px;height:512px;display:block">`);
  await page.waitForTimeout(50);
  await page.screenshot({ path: join(OUT, 'icon-512.png') });
  await page.close();
}

/* ---------- feature graphic 1024×500: name + the seven mates ---------- */
{
  const mates = WEEK.map((t, i) => `<div class="m" style="--i:${i};--c:${t.tokens.bg2}">${mateSVG({ species: t.species, colors: t.char, expr: ['happy', 'wink', 'love', 'happy', 'yum', 'happy', 'wink'][i], tid: t.id, label: '' })}</div>`).join('');
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 } });
  await page.setContent(`<html><head><style>
    @font-face{font-family:Fredoka;src:url(${font('fredoka-latin.woff2')}) format('woff2');font-weight:300 700}
    @font-face{font-family:Nunito;src:url(${font('nunito-latin.woff2')}) format('woff2');font-weight:200 1000}
    body{margin:0;width:1024px;height:500px;overflow:hidden;background:${BG};font-family:Nunito;position:relative}
    .dots{position:absolute;inset:0;background:radial-gradient(circle,#DCECD6 3px,transparent 3.5px) 0 0/34px 34px;opacity:.9}
    .card{position:absolute;left:60px;top:50%;transform:translateY(-50%);width:430px}
    h1{font-family:Fredoka;font-weight:600;font-size:92px;line-height:1;margin:0;color:#B5530F;letter-spacing:-1px}
    p{font-size:30px;font-weight:800;color:#1E2A23;margin:18px 0 0;line-height:1.25}
    small{display:block;margin-top:22px;font-size:21px;font-weight:700;color:#46574C}
    .mates{position:absolute;right:24px;top:50%;transform:translateY(-50%);width:520px;display:grid;grid-template-columns:repeat(4,1fr);gap:6px 0}
    .m{width:130px;height:143px}
    .m:nth-child(n+5){transform:translateX(65px)}
    .m svg{width:130px;height:143px;display:block}
  </style></head><body><div class="dots"></div>
    <div class="card"><h1>Puffkin</h1><p>A kind period tracker with seven cute mates</p><small>No accounts · No ads · Stays on your phone</small></div>
    <div class="mates">${mates}</div></body></html>`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(OUT, 'feature-graphic-1024x500.png') });
  await page.close();
}

/* ---------- screenshots: phone, 7-inch and 10-inch tablet ---------- */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
function sampleDays(periodToday) {
  // four periods 27–29 days apart. With periodToday the newest one is in progress on Day 3: it started two days
  // ago on a day that wasn't logged (striped "flow not logged" day), so the Day bar and calendar show that feature.
  const t = new Date(); t.setHours(12, 0, 0, 0);
  const starts = periodToday ? [-86, -58, -30, -2] : [-104, -76, -48, -20];
  const days = {};
  const flows = ['medium', 'heavy', 'medium', 'light', 'light'];
  starts.forEach((o, i) => {
    const n = periodToday && i === 3 ? 3 : 5;
    for (let j = 0; j < n; j++) days[iso(add(t, o + j))] = { flow: flows[j], symptoms: j < 2 ? ['cramps'] : [], mood: j === 0 ? 'tired' : null, note: '' };
  });
  if (periodToday) {
    days[iso(add(t, -2))] = { flow: 'unlogged', start: true, symptoms: [], mood: null, note: '' };
    days[iso(add(t, -1))] = { flow: 'heavy', symptoms: ['cramps'], mood: 'tired', note: 'Hot water bottle + early night.' };
    days[iso(t)] = { flow: 'medium', symptoms: ['cramps'], mood: null, note: '' };
  }
  days[iso(add(t, starts[2] - 2))] = { flow: null, symptoms: ['bloating'], mood: 'tense', note: '' };
  if (!periodToday) days[iso(add(t, -3))] = { flow: null, symptoms: [], mood: 'happy', note: '' };
  return days;
}
// [file, hash, theme, period in progress, action]
const PHONE = [
  ['01-today', '#/today', 'mochi', true],
  ['02-log-start', '#/today', 'pudding', true, 'log'],
  ['03-tracker', '#/tracker', 'bingsu', true, 'calendar'],
  ['04-today-cycle', '#/today', 'macaron', false],
  ['05-play', '#/play', 'dango', false],
  ['06-dressup', '#/play/dressup', 'mallow', false],
  ['07-guide', '#/guide/cramps', 'yuzu', false],
  ['08-partners', '#/guide/partners', 'pudding', false],
];
const TABLET = [PHONE[0], PHONE[1], PHONE[2], PHONE[4], PHONE[6], PHONE[7]];
const DEVICES = [
  ['screenshots', { width: 360, height: 640 }, 3, PHONE],
  ['screenshots-tablet-7', { width: 612, height: 1088 }, 2, TABLET],
  ['screenshots-tablet-10', { width: 810, height: 1440 }, 2, TABLET],
];
for (const [dir, viewport, scale, list] of DEVICES) {
  const folder = join(OUT, dir);
  rmSync(folder, { recursive: true, force: true }); // no stale shots from an older list
  mkdirSync(folder, { recursive: true });
  for (const [file, hash, theme, periodToday, action] of list) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale, isMobile: true, hasTouch: true });
    const state = {
      version: 1, days: sampleDays(periodToday), demo: false,
      settings: { onboarded: true, vibe: 'engaging', theme, themeMode: 'pinned', name: 'Ava', gender: 'female', buddy: true, nudge: false, reminders: false, sound: { on: false } },
      play: { stickers: [], days: [] },
    };
    await ctx.addInitScript((s) => {
      try { sessionStorage.setItem('puffkin.splash', '1'); localStorage.setItem('puffkin.v1', s); } catch (e) {}
    }, JSON.stringify(state));
    const page = await ctx.newPage();
    const morning = new Date(); morning.setHours(10, 0, 0, 0);
    await page.clock.setFixedTime(morning); // daytime greeting and sky, whenever the script runs
    await page.goto(BASE + hash);
    await page.waitForTimeout(1600); // let the entrance animation settle
    if (action === 'log') { // the log sheet with the "When did this period start?" dates
      await page.click(`[data-log="${iso(morning)}"]`);
      await page.waitForTimeout(900);
    } else if (action === 'calendar') { // the month grid, with the striped "flow not logged" day
      await page.evaluate(() => { const h = document.querySelector('.cal-head'); window.scrollTo(0, h ? h.getBoundingClientRect().top + scrollY - 96 : 0); });
    } else {
      await page.evaluate(() => window.scrollTo(0, 0));
    }
    await page.evaluate(() => document.querySelectorAll('.moment').forEach((m) => m.remove())); // no chat card over the shot
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(folder, `${file}.png`) });
    await ctx.close();
    console.log('saved', dir, file);
  }
}
await browser.close();
console.log('Store art in release/store/');
