// 5-second loading screen themed to the mate of the day: today's colours,
// today's mate as the star, their toy floating around, the family hopping
// in a wave, a filling progress bar, and the studio credit.
// Plays once per visit; tap to skip; calmer with reduced motion.
import { WEEK, DAY_NAMES } from './themes.js';
import { mateSVG } from './characters.js';

export function runSplash(theme) {
  return new Promise((resolve) => {
    const el = document.getElementById('splash');
    let seen = false;
    try { seen = !!sessionStorage.getItem('puffkin.splash'); sessionStorage.setItem('puffkin.splash', '1'); } catch { /* storage blocked: still show */ }
    if (!el || seen || document.documentElement.classList.contains('no-splash')) { el?.remove(); return resolve(); }
    const reduced = document.documentElement.dataset.motionResolved === 'minimal';
    const total = reduced ? 2500 : 5000;
    el.style.setProperty('--sp-total', `${total}ms`);
    el.dataset.mate = theme.id;
    document.documentElement.classList.add('splashing'); // the hidden page underneath holds still (saves work every frame)
    el.classList.add('go', 'prep'); // .go stops the no-script failsafe; .prep paints the pieces invisibly while we get ready
    const hero = document.getElementById('sp-hero');
    if (hero) hero.innerHTML = mateSVG({ species: theme.species, colors: theme.char, expr: 'cheer', tid: theme.id, label: '' });
    const row = document.getElementById('sp-mates');
    if (row) row.innerHTML = WEEK.map((w, i) => `<span class="sp-mate ${w.id === theme.id ? 'me' : ''}" style="--i:${i}">${mateSVG({ species: w.species, colors: w.char, expr: w.id === theme.id ? 'love' : 'happy', tid: w.id, label: '' })}</span>`).join('');
    const tag = el.querySelector('.sp-tag');
    if (tag) tag.textContent = `${DAY_NAMES[new Date().getDay()]} is ${theme.mate}’s day ${theme.toy}`;
    // today's toy floats around the screen
    const stage = el.querySelector('.sp-stage');
    if (!reduced && stage) {
      const toys = document.createElement('div');
      toys.className = 'sp-toys';
      toys.setAttribute('aria-hidden', 'true');
      toys.innerHTML = Array.from({ length: 9 }, (_, i) => `<span style="--x:${(i * 11 + 4) % 96}%;--d:${(i % 4) * 0.35 + 0.3}s;--s:${0.8 + (i % 3) * 0.35}">${theme.toy}</span>`).join('');
      el.prepend(toys);
    }
    // 1.9.0: start everything on the same frame. Wait (briefly) for the logo font and for the browser to finish
    // its first paints, so the pop-ins and the 5 s timer begin together instead of half-way through a busy frame.
    let done = false, timer = 0;
    const start = () => {
      if (done || !el.isConnected) return;
      el.classList.remove('prep');
      el.classList.add(reduced ? 'calm' : 'lively');
      timer = setTimeout(finish, total - (reduced ? 200 : 650));
    };
    splashReady().then(start);
    const finish = () => {
      if (done) return;
      done = true;
      document.documentElement.classList.remove('splashing');
      el.classList.add('out');
      // 1.8.0: the app arrives *while* the splash melts away (one smooth hand-off instead of fade, then a static page)
      if (!reduced) {
        document.documentElement.classList.add('arriving');
        window.dispatchEvent(new Event('puffkin:arrive'));
        setTimeout(() => document.documentElement.classList.remove('arriving'), 1100);
      }
      setTimeout(() => { el.remove(); resolve(); }, reduced ? 200 : 680);
    };
    const skip = () => { clearTimeout(timer); finish(); };
    el.addEventListener('click', skip);
    document.addEventListener('keydown', function k(e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { document.removeEventListener('keydown', k); skip(); } });
  });
}

// Resolves when the loading screen can start smoothly: the Fredoka logo font is in (so letters don't swap
// mid-drop), two frames have been painted, and the main thread has a quiet moment. Never waits more than ~0.9 s.
export function splashReady({ cap = 900 } = {}) {
  const font = (() => {
    try { return document.fonts ? Promise.all([document.fonts.load('700 48px Fredoka'), document.fonts.load('600 16px Fredoka')]) : Promise.resolve(); }
    catch { return Promise.resolve(); }
  })();
  const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const idle = () => new Promise((r) => ('requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout: 250 }) : setTimeout(r, 30)));
  const ready = font.catch(() => {}).then(frames).then(idle).then(frames);
  return Promise.race([ready, new Promise((r) => setTimeout(r, cap))]);
}
