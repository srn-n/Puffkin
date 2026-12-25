// Renders the website's install icons from assets/icon.svg. Run: node scripts/make-web-icons.mjs (needs Playwright).
//  - icon-192 / icon-512: rounded tile, see-through corners ("any")
//  - icon-maskable-192 / -512: full colour to the edges, the panda inside the 80 % safe circle ("maskable")
//  - icon-180: full colour to the edges for iPhone/iPad, which round the corners themselves
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const assets = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');
const svg = readFileSync(join(assets, 'icon.svg'), 'utf8');
const TILE = /<rect width="200" height="200" rx="48" fill="(#[0-9A-F]{6})"\/>/i;
const BG = svg.match(TILE)[1];
const uri = (s) => `data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}`;
const full = (k) => svg.replace(TILE, `<rect width="200" height="200" fill="${BG}"/><g transform="translate(${100 - 100 * k} ${100 - 100 * k}) scale(${k})">`).replace('</svg>', '</g></svg>');

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, px, src] of [['icon-180', 180, full(1)], ['icon-192', 192, svg], ['icon-512', 512, svg], ['icon-maskable-192', 192, full(0.9)], ['icon-maskable-512', 512, full(0.9)]]) {
  await page.setViewportSize({ width: px, height: px });
  await page.setContent(`<body style="margin:0;background:transparent"><img src="${uri(src)}" style="width:${px}px;height:${px}px;display:block"></body>`);
  await page.screenshot({ path: join(assets, `${name}.png`), omitBackground: true });
}
await browser.close();
