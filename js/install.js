// Website only: "Install" button (top bar, side rail) and the install card at the end of Today.
// The Android build leaves this file, css/install.css, the manifest and the service worker out (scripts/build-web.mjs).
//  - Chrome, Edge and friends: keep the browser's beforeinstallprompt event and open its own install window on a tap.
//  - iPhone/iPad, Safari on Mac, Firefox (Windows, Android): no window can be opened there, so show the steps.
//  - Any other browser, or already installed / running as the installed app: show nothing.
// It loads before app.js so the event is never missed. No tracking: the only thing kept is "already installed".

const KEY = 'puffkin.installed';
let deferred = null; // the browser's own install prompt, when it offers one

const read = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
const remember = (on) => { try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* storage blocked */ } };

const runningAsApp = () => navigator.standalone === true
  || ['standalone', 'minimal-ui', 'window-controls-overlay'].some((m) => window.matchMedia(`(display-mode: ${m})`).matches);

/** Which steps fit this browser: 'ios' | 'ios-inapp' | 'mac' | 'ff-win' | 'ff-android' | null */
export function stepsFor(ua = navigator.userAgent, touch = navigator.maxTouchPoints || 0) {
  const mac = /Macintosh/.test(ua);
  if (/iPhone|iPad|iPod/.test(ua) || (mac && touch > 1)) { // iPads say they're a Mac
    const inApp = /FBAN|FBAV|FB_IAB|Instagram|Line\/|Twitter|TikTok|musical_ly|Bytedance|Snapchat|LinkedInApp|Pinterest|WhatsApp|MicroMessenger|GSA\//i.test(ua) || !/Safari\//.test(ua);
    return inApp ? 'ios-inapp' : 'ios';
  }
  const ff = Number(/Firefox\/(\d+)/.exec(ua)?.[1] || 0);
  if (ff && /Android/.test(ua)) return 'ff-android';
  if (ff >= 143 && /Windows/.test(ua)) return 'ff-win'; // web apps arrived in Firefox 143, Windows only
  const safari = Number(/Version\/(\d+)[\d.]* Safari\//.exec(ua)?.[1] || 0);
  if (mac && safari >= 17 && !/Chrom|Edg|OPR/.test(ua)) return 'mac'; // Add to Dock: Safari 17 on macOS Sonoma or later
  return null;
}

const mode = () => (runningAsApp() ? null : deferred ? 'prompt' : read() ? null : stepsFor());

/* ---------- the steps ---------- */
const SHARE = '<svg class="ins-ico" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Share icon"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>';
const GET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14"/></svg>';
const IOS = [
  `Tap <strong>Share</strong>&nbsp;${SHARE}. Can’t see it? Tap the <strong>•••</strong> button first.`,
  'Scroll down and tap <strong>Add to Home Screen</strong>.',
  'Tap <strong>Add</strong>. If you see <strong>Open as Web App</strong>, leave it on.',
];
const STEPS = {
  ios: { title: 'Put Puffkin on your Home Screen', steps: IOS },
  'ios-inapp': { title: 'Open Puffkin in Safari first', copy: true, steps: ['You’re inside another app, and it can’t install websites. Open its menu (often <strong>•••</strong>) and choose <strong>Open in Safari</strong> or <strong>Open in browser</strong>. No such option? Copy the link and paste it in Safari.', ...IOS] },
  mac: { title: 'Add Puffkin to your Dock', steps: ['In the menu bar at the top of the screen, click <strong>File</strong>.', 'Click <strong>Add to Dock…</strong>', 'Click <strong>Add</strong>. Puffkin then opens from your Dock in its own window.'], note: 'Needs macOS Sonoma or later.' },
  'ff-win': { title: 'Add Puffkin to your taskbar', steps: ['Look at the right end of Firefox’s address bar and click the <strong>web apps</strong> button (a window with a plus).', 'If Firefox asks, choose <strong>Add to taskbar</strong> or <strong>Yes</strong>.', 'Puffkin opens in its own window, and it’s in your Start menu too.'], note: 'No button there? Update Firefox. It also isn’t shown in private windows.' },
  'ff-android': { title: 'Put Puffkin on your Home screen', steps: ['Tap Firefox’s menu, the <strong>three dots</strong>.', 'Tap <strong>Add app to Home screen</strong>. Some versions say <strong>Install</strong> or <strong>Add to Home screen</strong>.', 'Tap <strong>Add</strong>.'] },
};

/** Has she logged anything here? On Apple devices the installed app keeps its own, separate entries. */
function hasEntries() {
  try { const s = JSON.parse(localStorage.getItem('puffkin.v1')); return !!s && !s.demo && Object.keys(s.days || {}).length > 0; } catch { return false; }
}

async function showSteps(kind) {
  const { openSheet, mate, toast } = await import('./ui.js');
  if (document.querySelector('dialog[open]')) return;
  const s = STEPS[kind];
  const apple = kind.startsWith('ios') || kind === 'mac';
  const dlg = openSheet(`
    <div class="sheet-head"><div class="mate-mini">${mate({ expr: 'cheer', label: '' })}</div><h2 id="sheet-title">${s.title}</h2></div>
    <ol class="ins-steps">${s.steps.map((t) => `<li><span>${t}</span></li>`).join('')}</ol>
    ${s.note ? `<p class="small muted">${s.note}</p>` : ''}
    ${s.copy ? '<p><button type="button" class="btn ghost small" data-ins-copy>Copy the link</button></p>' : ''}
    ${apple && hasEntries() ? '<p class="notice small" data-ins-warn><span><strong>Your entries stay in this browser.</strong> On Apple devices the installed app starts empty. To bring them along: <a href="#/settings">Settings</a> → Export backup here, then Settings → Import backup in the app.</span></p>' : ''}
    <div class="sheet-actions">
      <button type="button" class="btn ghost small" data-ins-done>It’s installed, hide this</button>
      <button type="button" class="btn" data-ins-ok>Got it</button>
    </div>`);
  dlg.dataset.install = kind;
  dlg.addEventListener('click', async (ev) => {
    if (ev.target.closest('[data-ins-done]')) { remember(true); dlg.close(); refresh(); return; }
    if (ev.target.closest('[data-ins-ok], a[href^="#/"]')) { dlg.close(); return; }
    if (ev.target.closest('[data-ins-copy]')) {
      const link = location.origin + location.pathname;
      try { await navigator.clipboard.writeText(link); toast('Link copied. Paste it in Safari.'); } catch { ev.target.closest('p').textContent = link; }
    }
  });
}

async function install() {
  const m = mode();
  if (m !== 'prompt') { if (m) showSteps(m); return; }
  const ev = deferred;
  deferred = null; // the browser lets each event open its window once
  try { await ev.prompt(); await ev.userChoice; } catch { /* closed by the browser */ }
  refresh(); // "not now": the button returns when the browser offers it again
}

/* ---------- the button and the card ---------- */
const button = (cls) => `<button type="button" class="btn small ${cls}" data-install-btn>${GET}<span>Install</span></button>`;

function refresh() {
  const on = !!mode();
  const put = (host, sel, html, where) => {
    const old = host?.querySelector(sel);
    if (!on) old?.remove();
    else if (host && !old) where(host, html);
  };
  put(document.querySelector('#topbar'), '.ins-top', button('ghost ins-top'), (h, x) => h.insertAdjacentHTML('beforeend', x));
  put(document.querySelector('#rail'), '.ins-rail', button('ghost ins-rail'), (h, x) => h.querySelector('.brand')?.insertAdjacentHTML('afterend', x));
  const today = document.documentElement.dataset.section === 'today' ? document.querySelector('#main > .page') : null;
  put(today, '.ins-card', `<section class="card ins-card" aria-labelledby="ins-title">
      <img src="assets/icon-192.png" alt="" width="64" height="64">
      <div class="ins-copy"><h2 id="ins-title">Keep Puffkin close</h2><p>Install it like an app: its own icon, its own window, and it opens without internet.</p></div>
      ${button('ins-go')}
    </section>`, (h, x) => h.insertAdjacentHTML('beforeend', x));
}

window.addEventListener('beforeinstallprompt', (ev) => {
  ev.preventDefault(); // no surprise banner: our own button opens it
  deferred = ev;
  remember(false); // the browser only offers this when Puffkin isn't installed
  refresh();
});
window.addEventListener('appinstalled', () => { deferred = null; remember(true); refresh(); });
window.matchMedia('(display-mode: standalone)').addEventListener?.('change', refresh);
document.addEventListener('puffkin:render', refresh); // app.js redrew the bars or the page
document.addEventListener('click', (ev) => { if (ev.target.closest('[data-install-btn]')) install(); });
