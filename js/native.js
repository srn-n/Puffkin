// Android app only (Capacitor). On the website this file does nothing.
//
// Back button / back gesture, in this order:
//   1. an open sheet or dialog closes (onboarding steps back instead, and can't be dismissed)
//   2. the corner buddy's menu closes
//   3. a page that isn't a main tab goes back to the page she came from (1.8.0: Settings → About → Back →
//      Settings; More → Partners → Back → More). With no history (opened straight there) it falls back to:
//      a page inside a section → that section, Guide / Partners / Products / Settings / About & co → More
//   4. a main tab (Tracker, Play, More) goes to Today
//   5. on Today the app goes to the background (Android keeps it, like the Home button), never quits
//
// Native calls go through Capacitor's bridge directly, so no bundler is needed.
import { IS_APP } from './platform.js';

const nat = (plugin, method, opts) => {
  try { return IS_APP ? window.Capacitor.nativePromise(plugin, method, opts || {}) : Promise.reject(new Error('web')); }
  catch (e) { return Promise.reject(e); }
};
const natQ = (plugin, method, opts) => { nat(plugin, method, opts).catch(() => {}); };

/** Where Back goes from a hash route. null = we're on Today: leave the app. */
const TABS = ['today', 'tracker', 'play', 'more'];
const norm = (h) => '#/' + (String(h || '').replace(/^#\/?/, '') || 'today');
// the pages she visited this session, oldest first (only used for Back)
const trail = [];
let goingBack = false;
function remember() {
  const h = norm(location.hash);
  if (goingBack) { goingBack = false; return; }
  if (trail[trail.length - 1] !== h) trail.push(h);
  if (trail.length > 40) trail.shift();
}

export function backTarget(hash, from = []) {
  const h = norm(hash);
  const [v = 'today', sub] = h.slice(2).split('/');
  const isTab = TABS.includes(v) && !sub;
  if (!isTab) {                                                 // go back to where she came from
    for (let i = from.length - 1; i >= 0; i--) if (from[i] !== h) return from[i];
  }
  if (v === 'guide' && ['partners', 'products'].includes(sub)) return '#/more'; // they have their own rows in More
  if (sub) return `#/${v}`;                                   // #/play/cozy, #/guide/cramps, #/tracker/insights
  if (['guide', 'products', 'settings', 'howto', 'about', 'terms', 'privacy', 'feedback'].includes(v)) return '#/more'; // these live under More
  if (v && v !== 'today') return '#/today';
  return null;
}

function onBack() {
  const open = [...document.querySelectorAll('dialog[open]')].pop();
  if (open) {
    if (open.classList.contains('onboard')) {
      const back = open.querySelector('[data-back]');
      if (back) back.click(); else natQ('App', 'minimizeApp');
      return;
    }
    open.dispatchEvent(new Event('cancel', { cancelable: true })); // confirm dialogs answer "no"
    if (open.open) open.close('cancel');
    return;
  }
  const panel = document.querySelector('#buddy .buddy-panel:not([hidden])');
  if (panel) { document.querySelector('#buddy .buddy-btn')?.click(); return; }
  const here = norm(location.hash);
  while (trail.length && trail[trail.length - 1] === here) trail.pop(); // drop the current page
  const to = backTarget(here, trail);
  if (to) {
    while (trail.length && trail[trail.length - 1] !== to) trail.pop(); // forget pages after the one we return to
    if (trail[trail.length - 1] !== to) trail.push(to);
    goingBack = true;
    document.dispatchEvent(new Event('puffkin:back')); // the page opens where she left it (app.js)
    location.replace(to);
    return;
  }
  natQ('App', 'minimizeApp');
}

export function initNative() {
  if (!IS_APP) return;
  document.documentElement.classList.add('native');
  remember();
  window.addEventListener('hashchange', remember);
  try { window.Capacitor.addListener('App', 'backButton', onBack); } catch { /* old shell: Android's default Back */ }
}
