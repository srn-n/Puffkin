// Makes the notification pictures (largeIcon) for each mate: android/app/src/main/res/drawable-nodpi/mate_<id>.png,
// 256×256, the mate on a round badge in its theme colour. Run with the website served on :8765:
//   python3 serve.py --port 8765 & node scripts/make-notify-icons.mjs
// js/reminders.js uses them as largeIcon: `mate_${themeId}`.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'android/app/src/main/res/drawable-nodpi');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 256, height: 256 }, deviceScaleFactor: 1 });
await page.goto(BASE);
const ids = await page.evaluate(async () => (await import('/js/themes.js')).THEMES.map((t) => t.id));
for (const id of ids) {
  await page.evaluate(async (id) => {
    const { THEMES } = await import('/js/themes.js');
    const { mateSVG } = await import('/js/characters.js');
    const t = THEMES.find((x) => x.id === id);
    document.documentElement.innerHTML = `<body style="margin:0;background:transparent">
      <div id="badge" style="width:256px;height:256px;border-radius:50%;background:${t.tokens.bg2};display:grid;place-items:center;overflow:hidden">
        <div style="width:210px;margin-top:22px">${mateSVG({ species: t.species, colors: t.char, expr: 'happy', tid: t.id })}</div></div></body>`;
  }, id);
  await page.waitForTimeout(150);
  await page.locator('#badge').screenshot({ path: join(OUT, `mate_${id}.png`), omitBackground: true });
  console.log('saved mate_' + id);
}
await browser.close();
