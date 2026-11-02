// Corner buddy: the mate of the day lives in the bottom-right corner doing
// little time-of-day activities (sipping tea, watering, reading, snoozing).
// Tap it for a chat and quick actions. Hidden in the "Simple" vibe.
import { store } from './store.js';
import { $, esc, mate, expr, currentTheme, vibe, lively } from './ui.js';
import { react, burst, setProp } from './characters.js';
import { timeOfDay, BUDDY, buddyLine } from './lines.js';

let loop = null;

export function renderBuddy() {
  const s = store.get().settings;
  let el = $('#buddy');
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
    const open = panel.hidden;
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    const svg = btn.querySelector('.mate');
    if (open) {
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
  const close = () => { panel.hidden = true; quick.hidden = true; btn.setAttribute('aria-expanded', 'false'); el.classList.remove('checkin'); expr(svg, BUDDY[timeOfDay()].e); };
  clearTimeout(el._close); el._close = setTimeout(close, 20000);
  return true;
}

if (!window.__puffkinCheckin) {
  window.__puffkinCheckin = setInterval(() => { if (lively() || vibe() === 'hybrid') buddyCheckIn(); }, 10 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && pending) setTimeout(buddyCheckIn, 1500); });
}
