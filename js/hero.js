// The Today hero: a little room you can play in.
// - the mate's eyes (and the room, a tiny bit) follow your pointer
// - tap the mate for a move, stroke it side to side to pet it
// - tap the speech bubble for another line, the window for a sky surprise,
//   the critters to make them hop
// - one-tap mood buttons save today's mood and the mate answers
// Everything decorative switches off with Minimal motion or the Simple vibe;
// the mood buttons always work.
import { store } from './store.js';
import { $, $$, esc, cheer, expr, vibe, motionOn } from './ui.js';
import { react, burst } from './characters.js';
import { MOODS } from './activities.js';
import { reactionScript } from './lines.js';
import { play as sfx } from './sound.js';

const PET_LINES = {
  engaging: ['Ooh, that’s nice. 🥰', 'Hehe — more please!', 'You give the best pats. 💗', 'I could stay like this all day.'],
  funny: ['Pat detected. Happiness levels: critical. 🚨', 'Keep going, I’m charging up. 🔋', 'This is my favourite part of the job.', 'Five stars. Would get patted again. ⭐'],
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const decorative = () => motionOn() && vibe() !== 'simple';

let unbind = null;

export function bindHero(scene, { iso, theme, onMood }) {
  if (unbind) unbind();
  if (!scene) return;
  const ac = new AbortController();
  const on = (el, type, fn, opts = {}) => el && el.addEventListener(type, fn, { signal: ac.signal, ...opts });
  unbind = () => ac.abort();

  const mateBtn = $('.scene-mate', scene);
  const svg = $('.mate', mateBtn);
  const bubble = $('[data-bubble]', scene);
  const say = (text) => {
    if (!bubble) return;
    bubble.textContent = text;
    bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
  };

  /* ---------- look at the pointer ---------- */
  let raf = 0, lx = 0, ly = 0;
  const paint = () => { raf = 0; scene.style.setProperty('--lx', lx.toFixed(3)); scene.style.setProperty('--ly', ly.toFixed(3)); };
  on(scene, 'pointermove', (e) => {
    if (!decorative() || e.pointerType === 'touch') return;
    const r = (mateBtn || scene).getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height * 0.4;
    lx = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth / 3)));
    ly = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight / 3)));
    scene.classList.add('looking');
    if (!raf) raf = requestAnimationFrame(paint);
  });
  on(scene, 'pointerleave', () => { lx = 0; ly = 0; scene.classList.remove('looking'); if (!raf) raf = requestAnimationFrame(paint); });

  /* ---------- stroke to pet ---------- */
  let lastX = null, dir = 0, flips = 0, dist = 0, since = 0, down = false, moved = 0, petCool = 0, suppress = false;
  const resetStroke = () => { lastX = null; dir = 0; flips = 0; dist = 0; };
  const pet = () => {
    if (Date.now() < petCool) return;
    petCool = Date.now() + 1600;
    scene.classList.add('petted');
    setTimeout(() => scene.classList.remove('petted'), 900);
    say(pick(PET_LINES[vibe() === 'funny' ? 'funny' : 'engaging']));
    if (decorative()) burst(svg, 'heart', 4);
    cheer(svg, { e: 'happy', kind: 'purr', settle: 'idle', hold: 1200 });
  };
  on(mateBtn, 'pointerdown', (e) => { down = true; moved = 0; resetStroke(); lastX = e.clientX; since = Date.now(); });
  on(window, 'pointerup', () => { down = false; });
  on(mateBtn, 'pointermove', (e) => {
    // mouse can stroke just by hovering; touch/pen while pressed
    if (e.pointerType !== 'mouse' && !down) return;
    if (lastX === null) { lastX = e.clientX; since = Date.now(); return; }
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    if (down) moved += Math.abs(dx);
    if (Math.abs(dx) < 2) return;
    const d = Math.sign(dx);
    if (dir && d !== dir) flips++;
    dir = d; dist += Math.abs(dx);
    if (Date.now() - since > 1600) { flips = 0; dist = 0; since = Date.now(); }
    if (flips >= 3 && dist > 90) { pet(); resetStroke(); if (down) suppress = true; }
  });
  on(mateBtn, 'pointerleave', resetStroke);
  // a drag that turned into petting shouldn't also count as a tap
  on(mateBtn, 'click', (e) => { if (suppress || moved > 24) { e.stopPropagation(); e.preventDefault(); } suppress = false; moved = 0; }, { capture: true });

  /* ---------- bubble: tap for another line ---------- */
  on(bubble, 'click', () => {
    const pool = vibe() === 'funny' ? theme.funny : theme.hello;
    let next = pick(pool);
    if (pool.length > 1) while (next === bubble.textContent) next = pick(pool);
    say(next);
    react(svg, 'nod');
  });

  /* ---------- window: a little sky surprise ---------- */
  on($('[data-window]', scene), 'click', (e) => {
    const w = e.currentTarget;
    w.classList.remove('wink'); void w.offsetWidth; w.classList.add('wink');
    setTimeout(() => w.classList.remove('wink'), 1600);
    sfx('sparkle');
    expr(svg, 'wow'); setTimeout(() => expr(svg, 'idle'), 1200);
  });

  /* ---------- critters hop when tapped ---------- */
  $$('[data-critter]', scene).forEach((c) => on(c, 'click', () => {
    if (!decorative()) return;
    c.classList.remove('hop'); void c.offsetWidth; c.classList.add('hop');
    setTimeout(() => c.classList.remove('hop'), 800);
    sfx('hop');
  }));

  /* ---------- one-tap mood ---------- */
  on(scene, 'click', (e) => {
    const b = e.target.closest('[data-qmood]');
    if (!b) return;
    const prev = store.getDay(iso) || { flow: null, symptoms: [], note: '', mood: null };
    const mood = prev.mood === b.dataset.qmood ? null : b.dataset.qmood; // tap again to clear
    store.saveDay(iso, { ...prev, mood });
    if (!store.lastSaveOk) return;
    $$('[data-qmood]', scene).forEach((x) => { const sel = x.dataset.qmood === mood; x.classList.toggle('on', sel); x.setAttribute('aria-pressed', String(sel)); });
    const linkSlot = $('[data-mood-link]', scene);
    if (!mood) {
      say('Mood cleared. That’s okay too.');
      if (linkSlot) linkSlot.innerHTML = '';
      onMood?.();
      return;
    }
    const m = MOODS.find((x) => x.id === mood);
    const script = reactionScript({ mood }, vibe(), theme);
    say(script.lines[0]);
    if (linkSlot) linkSlot.innerHTML = m.link ? `<a href="${m.link[0]}">${esc(m.link[1])} →</a>` : '';
    sfx(script.gentle ? 'gentle' : 'save');
    if (decorative()) { b.classList.remove('picked'); void b.offsetWidth; b.classList.add('picked'); }
    cheer(svg, script.gentle ? { e: m.e, kind: 'nod', settle: 'idle', hold: 2200 } : { e: m.e, kind: script.kind, fx: script.fx || 'heart' });
    onMood?.();
  });
}
