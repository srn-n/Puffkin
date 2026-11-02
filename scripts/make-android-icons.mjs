// Renders Puffkin's launcher icons and splash screens for Android from
// assets/icon.svg. Run: node scripts/make-android-icons.mjs (needs Playwright).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const res = join(root, 'android/app/src/main/res');
const svg = readFileSync(join(root, 'assets/icon.svg'), 'utf8');
const bare = svg.replace(/<rect width="200" height="200" rx="48" fill="#EEF6EC"\/>/, ''); // no tile, for adaptive foreground
const BG = '#EEF6EC';
const uri = (s) => `data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}`;

const browser = await chromium.launch();
const page = await browser.newPage();
async function shot(file, w, h, body) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<html><body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;background:transparent">${body}</body></html>`);
  await page.waitForTimeout(30);
  await page.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
}
const DENS = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [d, k] of Object.entries(DENS)) {
  const n = Math.round(48 * k), f = Math.round(108 * k);
  await shot(join(res, `mipmap-${d}/ic_launcher.png`), n, n, `<img src="${uri(svg)}" style="width:${n}px;height:${n}px;display:block">`);
  await shot(join(res, `mipmap-${d}/ic_launcher_round.png`), n, n,
    `<div style="width:${n}px;height:${n}px;border-radius:50%;overflow:hidden;background:${BG}"><img src="${uri(bare)}" style="width:${n * 0.9}px;height:${n * 0.9}px;margin:${n * 0.06}px ${n * 0.05}px;display:block"></div>`);
  const fi = Math.round(f * 0.62); // keep inside the adaptive-icon safe zone
  await shot(join(res, `mipmap-${d}/ic_launcher_foreground.png`), f, f,
    `<img src="${uri(bare)}" style="width:${fi}px;height:${fi}px;display:block;margin:${(f - fi) / 2}px">`);
}
const splash = (w, h) => {
  const s = Math.round(Math.min(w, h) * 0.38);
  return `<div style="width:${w}px;height:${h}px;background:${BG};display:grid;place-items:center"><img src="${uri(svg)}" style="width:${s}px;height:${s}px"></div>`;
};
const SPL = { mdpi: [320, 480], hdpi: [480, 800], xhdpi: [720, 1280], xxhdpi: [960, 1600], xxxhdpi: [1280, 1920] };
for (const [d, [w, h]] of Object.entries(SPL)) {
  await shot(join(res, `drawable-port-${d}/splash.png`), w, h, splash(w, h));
  await shot(join(res, `drawable-land-${d}/splash.png`), h, w, splash(h, w));
}
await shot(join(res, 'drawable/splash.png'), 480, 320, splash(480, 320));
await browser.close();
console.log('Android icons and splash screens updated.');
