// Runs before first paint: apply today's mate colours straight away so the
// loading screen and app never flash the wrong theme while modules load.
(function () {
  var r = document.documentElement;
  // The loading screen plays once per visit (per browser tab session).
  try { if (sessionStorage.getItem('puffkin.splash')) r.classList.add('no-splash'); } catch (e) { /* storage blocked */ }
  // Android app (build-web.mjs adds this meta): Android's own launch screen is mint (#EEF6EC, colors.xml "ground"),
  // so the loading screen starts on that exact colour and blends into today's colours when it begins to play.
  var meta = document.querySelector('meta[name="puffkin-platform"]');
  if (meta && meta.getAttribute('content') === 'app') r.classList.add('boot-ground');
  try {
    var DAYS = ['yuzu', 'mochi', 'pudding', 'bingsu', 'macaron', 'dango', 'mallow']; // Sun..Sat, same as themes.js
    var s = (JSON.parse(localStorage.getItem('puffkin.v1') || '{}') || {}).settings || {};
    var id = s.themeMode === 'pinned' && typeof s.theme === 'string' ? s.theme : DAYS[new Date().getDay()];
    var all = JSON.parse(localStorage.getItem('puffkin.paints') || '{}') || {};
    var vars = all[id];
    if (!vars) { r.classList.add('paint-pending'); r.dataset.theme = id; return; }
    // only plain colours/numbers, or the theme's own inline SVG pattern — nothing else is applied
    var SAFE = /^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s]+\)|[0-9 ]{1,12})$/;
    for (var k in vars) {
      var v = vars[k];
      if (!/^--[a-z0-9-]+$/.test(k) || typeof v !== 'string' || v.length > 4000) continue;
      if (SAFE.test(v) || (k === '--pattern' && v.indexOf('url("data:image/svg+xml,') === 0 && v.indexOf('javascript') < 0)) r.style.setProperty(k, v);
    }
    r.dataset.theme = id;
  } catch (e) { r.classList.add('paint-pending'); }
})();
