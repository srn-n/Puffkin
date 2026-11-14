// Makes the Google Play graphics in release/store/: icon-512.png, feature-graphic-1024x500.png and
// phone screenshots (1080×2160) of the real app bundle with sample entries.
// Run: npm run start:app   (in another terminal, serves dist/ on :8766)
//      node scripts/make-store-art.mjs [baseUrl]
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mateSVG } from '../js/characters.js';
import { WEEK } from '../js/themes.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(root, 'release/store');
const SHOTS = join(OUT, 'screenshots');
mkdirSync(SHOTS, { recursive: true });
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

/* ---------- phone screenshots: 360×720 CSS px at 3× = 1080×2160 ---------- */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
function sampleDays(periodToday) {
  // four past periods 27–29 days apart; with periodToday the newest one is in progress (day 2)
  const t = new Date(); t.setHours(12, 0, 0, 0);
  const starts = periodToday ? [-85, -57, -29, -1] : [-104, -76, -48, -20];
  const days = {};
  const flows = ['medium', 'heavy', 'medium', 'light', 'light'];
  starts.forEach((o, i) => {
    const n = periodToday && i === 3 ? 2 : 5;
    for (let j = 0; j < n; j++) days[iso(add(t, o + j))] = { flow: flows[j], symptoms: j < 2 ? ['cramps'] : [], mood: j === 0 ? 'tired' : null, note: '' };
  });
  days[iso(add(t, starts[3]))].note = 'Hot water bottle + early night.';
  days[iso(add(t, starts[2] - 2))] = { flow: null, symptoms: ['bloating'], mood: 'tense', note: '' };
  if (!periodToday) days[iso(add(t, -3))] = { flow: null, symptoms: [], mood: 'happy', note: '' };
  return days;
}
const SHOTS_LIST = [
  ['01-today', '#/today', 'mochi', true],
  ['02-tracker', '#/tracker', 'pudding', true],
  ['03-today-cycle', '#/today', 'bingsu', false],
  ['04-play', '#/play', 'macaron', false],
  ['05-dressup', '#/play/dressup', 'dango', false],
  ['06-guide', '#/guide/cramps', 'mallow', false],
  ['07-partners', '#/guide/partners', 'yuzu', false],
  ['08-snack', '#/play/snack', 'pudding', false],
];
for (const [file, hash, theme, periodToday] of SHOTS_LIST) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 720 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const state = {
    version: 1, days: sampleDays(periodToday), demo: false,
    settings: { onboarded: true, vibe: 'engaging', theme, themeMode: 'pinned', name: 'Ava', gender: 'girl', buddy: false, sound: { on: false } },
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
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(SHOTS, `${file}.png`) });
  await ctx.close();
  console.log('saved', file);
}
await browser.close();
console.log('Store art in release/store/');
