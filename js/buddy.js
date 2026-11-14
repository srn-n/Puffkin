// Corner buddy: the mate of the day lives in the bottom-right corner doing
// little time-of-day activities (sipping tea, watering, reading, snoozing).
// Tap it for a chat and quick actions. Hidden in the "Simple" vibe.
import { store } from './store.js';
import { $, esc, mate, expr, currentTheme, vibe, lively, motionOn } from './ui.js';
import { react, burst, setProp } from './characters.js';
import { timeOfDay, BUDDY, buddyLine } from './lines.js';

let loop = null;

// Closing the chat: the panel is sucked down into the buddy like a macOS window minimising into the
// Dock (narrows first, then slides in), instead of just disappearing. Reduced motion: instant.
function genie(node, target) {
  const p = node.getBoundingClientRect();
  const dx = (target.left + target.width / 2) - (p.left + p.width / 2), dy = (target.top + target.height / 2) - (p.top + p.height / 2);
  return node.animate([
    { transform: 'none', opacity: 1, offset: 0 },
    { transform: `translate(${dx * 0.06}px, ${dy * 0.04}px) scale(1.03, .97)`, opacity: 1, offset: 0.12 },
    { transform: `translate(${dx * 0.3}px, ${dy * 0.35}px) scale(.66, .78)`, opacity: 1, offset: 0.45 },
    { transform: `translate(${dx * 0.78}px, ${dy * 0.82}px) scale(.22, .3)`, opacity: 0.8, offset: 0.8 },
    { transform: `translate(${dx}px, ${dy}px) scale(.06, .08)`, opacity: 0, offset: 1 },
  ], { duration: 560, easing: 'cubic-bezier(.45, 0, .3, 1)' }); // 1.6.0: moves from the first frame, glides in, settles softly
}
const catchIt = (btn) => btn?.isConnected && btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12, .9)' }, { transform: 'scale(.96, 1.05)' }, { transform: 'scale(1)' }], { duration: 360, easing: 'ease-out' });

function closePanel(el, after) {
  const panel = el.querySelector('.buddy-panel');
  const btn = el.querySelector('.buddy-btn');
  const done = () => { panel.hidden = true; panel.classList.remove('closing'); el._closing = null; btn.setAttribute('aria-expanded', 'false'); after?.(); };
  if (panel.hidden) { after?.(); return; }
  if (el._closing) return;
  if (!motionOn() || !panel.animate) { done(); return; }
  panel.classList.add('closing');
  btn.setAttribute('aria-expanded', 'false');
  el._closing = genie(panel, btn.getBoundingClientRect());
  el._closing.onfinish = () => { done(); catchIt(btn); };
  el._closing.oncancel = done;
}

// When the buddy is re-drawn (after Log / Play / Feedback / Hide) while its chat is open, a copy of the
// open panel minimises into where the buddy is, so the chat never just vanishes.
function minimiseGhost(el) {
  const open = el?.querySelector('.buddy-panel:not([hidden])');
  if (!open || el._closing || !motionOn() || !open.animate) return;
  const r = open.getBoundingClientRect();
  const target = el.querySelector('.buddy-btn').getBoundingClientRect();
  const ghost = open.cloneNode(true);
  ghost.removeAttribute('aria-live');
  ghost.querySelectorAll('[aria-live]').forEach((n) => n.removeAttribute('aria-live'));
  ghost.classList.add('buddy-ghost');
  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, margin: '0', zIndex: '41', pointerEvents: 'none' });
  document.body.appendChild(ghost);
  const a = genie(ghost, target);
  a.onfinish = a.oncancel = () => { ghost.remove(); catchIt(document.querySelector('#buddy .buddy-btn')); };
}

export function renderBuddy() {
  const s = store.get().settings;
  let el = $('#buddy');
  minimiseGhost(el);
  const hide = !s.onboarded || !s.buddy || vibe() === 'simple' || /^#\/play\/./.test(location.hash) || location.hash.startsWith('#/feedback');
  if (hide) { el?.remove(); clearInterval(loop); return; }
  const t = currentTheme();
  const tod = timeOfDay();
  const b = BUDDY[tod];
  if (!el) {
    el = document.createElement('div');
    el.id = 'buddy';
    document.body.appendChild(el);
  }
  el.className = `buddy tod-${tod}`;
  el.innerHTML = `
    <div class="buddy-panel" hidden>
      <p class="buddy-say" aria-live="polite">${esc(buddyLine(t, vibe()))}</p>
      <div class="buddy-actions">
        <a class="btn small" href="#/tracker">Log</a>
        <a class="btn ghost small" href="#/play/games">Play</a>
        <a class="btn ghost small" href="#/feedback">Feedback</a>
        <button class="btn ghost small" data-buddy-hide aria-label="Hide corner buddy">Hide</button>
      </div>
    </div>
    <button class="buddy-btn" aria-expanded="false" aria-label="${esc(t.mate)} is ${b.doing}. Open chat">${mate({ expr: b.e, prop: b.prop, label: '' })}</button>`;
  const btn = el.querySelector('.buddy-btn');
  const panel = el.querySelector('.buddy-panel');
  btn.addEventListener('click', () => {
    if (el._closing) return;
    const open = panel.hidden;
    if (!open) { closePanel(el); return; }
    panel.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    const svg = btn.querySelector('.mate');
    {
      el.querySelector('.buddy-say').textContent = buddyLine(t, vibe());
      expr(svg, tod === 'night' ? 'wink' : 'happy');
      react(svg, t.signature);
      setTimeout(() => expr(svg, b.e), 1400);
    }
  });
  el.querySelector('[data-buddy-hide]').addEventListener('click', () => {
    store.setSetting('buddy', false);
    renderBuddy();
  });
  // every so often, a tiny activity — only in the lively vibes
  clearInterval(loop);
  loop = setInterval(() => {
    if (!lively() || document.hidden) return;
    const svg = $('#buddy .buddy-btn .mate');
    if (!svg) return;
    burst(svg, b.fx, 2);
    react(svg, tod === 'night' ? 'nod' : 'bounce');
  }, 9000);
  if (tod === 'night') setProp(btn.querySelector('.mate'), '', t.char);
}

/* ---------- every 10 minutes: a gentle "I'm still here" check-in ---------- */
const CHECKINS = [
  'Hey, just checking in — I’m still here. How are you doing? 💛',
  'Psst! Quick break? Roll your shoulders and sip some water. 💧',
  'I’m right here if you need me. How’s your heart right now?',
  'Just popping by to say you’re doing great. 🌸',
  'Still browsing? I like your company. How are you feeling?',
];
const REPLIES = [['😊', 'Good', 'Yay! That makes me happy too.'], ['😐', 'Okay', 'Okay is okay. I’m here either way.'], ['😢', 'Not great', 'I’m sorry. Be gentle with yourself — and if it gets heavy, reach out to someone you trust. 💛']];
let checkinN = 0, pending = false;

export function buddyCheckIn() {
  const el = document.getElementById('buddy');
  if (!el || document.querySelector('dialog[open]')) { pending = true; return false; }
  if (document.hidden) { pending = true; return false; }
  if (el._closing) { pending = true; return false; }
  pending = false;
  const t = currentTheme();
  const panel = el.querySelector('.buddy-panel');
  const say = el.querySelector('.buddy-say');
  const btn = el.querySelector('.buddy-btn');
  const svg = btn.querySelector('.mate');
  say.textContent = CHECKINS[checkinN++ % CHECKINS.length];
  let quick = el.querySelector('.buddy-quick');
  if (!quick) { quick = document.createElement('div'); quick.className = 'buddy-quick'; say.after(quick); }
  quick.innerHTML = REPLIES.map(([e, l], i) => `<button class="tog" data-reply="${i}" aria-label="${l}">${e}</button>`).join('');
  quick.hidden = false;
  panel.hidden = false;
  btn.setAttribute('aria-expanded', 'true');
  el.classList.add('checkin');
  expr(svg, 'happy');
  react(svg, t.signature);
  burst(svg, 'heart', 2);
  quick.onclick = (ev) => {
    const r = ev.target.closest('[data-reply]');
    if (!r) return;
    const [, , answer] = REPLIES[r.dataset.reply];
    say.textContent = answer;
    quick.hidden = true;
    expr(svg, r.dataset.reply === '2' ? 'care' : 'love');
    react(svg, r.dataset.reply === '2' ? 'nod' : 'hop');
    clearTimeout(el._close); el._close = setTimeout(close, 6000);
  };
  const close = () => closePanel(el, () => { quick.hidden = true; el.classList.remove('checkin'); expr(svg, BUDDY[timeOfDay()].e); });
  clearTimeout(el._close); el._close = setTimeout(close, 20000);
  return true;
}

if (!window.__puffkinCheckin) {
  window.__puffkinCheckin = setInterval(() => { if (lively() || vibe() === 'hybrid') buddyCheckIn(); }, 10 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && pending) setTimeout(buddyCheckIn, 1500); });
}
