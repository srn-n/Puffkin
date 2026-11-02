// Is Puffkin running inside the Android app (Capacitor) or a normal browser?
// The app wraps the same web code; a few things behave differently there.
// The app build marks its index.html with <meta name="puffkin-platform" content="app">,
// so this works even if Capacitor's bridge script hasn't loaded.
export const IS_APP = (() => {
  try {
    if (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) return true;
    return document.querySelector('meta[name="puffkin-platform"]')?.content === 'app';
  } catch { return false; }
})();
export const PLATFORM = IS_APP ? 'app' : 'web';
document.documentElement.dataset.platform = PLATFORM;
