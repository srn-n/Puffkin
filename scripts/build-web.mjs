// Builds dist/ — the folder the Android app (Capacitor) packages.
// Only the website's own files go in; tests, scripts and docs never do.
// The app copy of index.html is marked as the app and gets an app-specific
// Content-Security-Policy (Capacitor injects a small inline bridge script).
import { cpSync, rmSync, mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist');
const PUBLIC = ['index.html', 'css', 'js', 'assets'];
// Installing from the browser is for the website; the app is already installed. index.html marks its tags website-only.
// (The service worker and manifest stay out too: the app has all its files built in.)
const WEB_ONLY = ['js/install.js', 'css/install.css', 'assets/icon-maskable-192.png', 'assets/icon-maskable-512.png'];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const p of PUBLIC) {
  const from = join(root, p);
  if (!existsSync(from)) throw new Error(`Missing ${p}`);
  cpSync(from, join(out, p), { recursive: true });
}

const APP_CSP = "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; font-src 'self'; manifest-src 'self'; worker-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'";
const idx = join(out, 'index.html');
let html = readFileSync(idx, 'utf8');
const before = html;
html = html.replace(/<meta http-equiv="Content-Security-Policy" content="[^"]*">/, `<meta http-equiv="Content-Security-Policy" content="${APP_CSP}">\n  <meta name="puffkin-platform" content="app">`);
if (html === before) throw new Error('index.html has no Content-Security-Policy meta to replace');
html = html.replace(/[ \t]*<!-- website-only:start -->[\s\S]*?<!-- website-only:end -->\n/g, '');
if (/install|manifest\.webmanifest|website-only/.test(html)) throw new Error('Website-only tags are still in the app’s index.html');
writeFileSync(idx, html);
for (const f of WEB_ONLY) rmSync(join(out, f)); // throws if one is missing, so this list can’t go stale
console.log(`Built dist/ (app bundle) with: ${PUBLIC.join(', ')}`);
