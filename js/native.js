// Android app only (Capacitor). On the website this file does nothing.
//
// Back button / back gesture, in this order:
//   1. an open sheet or dialog closes (onboarding steps back instead, and can't be dismissed)
//   2. the corner buddy's menu closes
//   3. a page inside a section goes to that section (a game or activity → Play,
//      a guide topic / Partners / Products → Guide, Insights → Tracker, About & co → Settings)
//   4. any other section goes to Today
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
export function backTarget(hash) {
  const [v = 'today', sub] = String(hash || '').replace(/^#\/?/, '').split('/');
  if (sub) return `#/${v}`;                                   // #/play/cozy, #/guide/partners, #/tracker/insights
  if (v === 'products') return '#/guide';                      // Products lives under Guide
  if (['about', 'terms', 'privacy', 'feedback'].includes(v)) return '#/settings';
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
  const to = backTarget(location.hash);
  if (to) { location.replace(to); return; }
  natQ('App', 'minimizeApp');
}

export function initNative() {
  if (!IS_APP) return;
  document.documentElement.classList.add('native');
  try { window.Capacitor.addListener('App', 'backButton', onBack); } catch { /* old shell: Android's default Back */ }
}
