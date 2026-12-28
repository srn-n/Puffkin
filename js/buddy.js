// Corner buddy: the mate of the day lives in the bottom-right corner doing
// little time-of-day activities (sipping tea, watering, reading, snoozing).
// Tap it for a chat and quick actions. Hidden in the "Simple" vibe.
import { store, todayIso } from './store.js';
import { $, esc, mate, expr, currentTheme, vibe, lively, motionOn, genie, genieOpen, catchIt, moment, toast } from './ui.js';
import { react, burst, setProp } from './characters.js';
import { timeOfDay, BUDDY, buddyLines } from './lines.js';
import { forHer } from './voice.js';
import { keptNote } from './reminders.js';

let loop = null;

// Closing the chat: the panel is sucked down into the buddy like a macOS window minimising into the
// Dock (narrows first, then slides in), instead of just disappearing. Reduced motion: instant.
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
  if (!open || !motionOn() || !open.animate) return;
  // already on its way in (she tapped a tab: the tap closes the chat, then the page changes) → carry on from there
  let from = 0;
  if (el._closing) { from = Number(el._closing.currentTime) || 0; el._closing.onfinish = el._closing.oncancel = null; el._closing.cancel(); el._closing = null; }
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
  if (from) a.currentTime = from;
  a.onfinish = a.oncancel = () => { ghost.remove(); catchIt(document.querySelector('#buddy .buddy-btn')); };
}

/** Put the chat (or the check-in, or a reminder) away, however it was opened. */
function dismiss(el) {
  const panel = el?.querySelector('.buddy-panel');
  if (!panel || panel.hidden || el._closing) return;
  if (note?.shown) note = null; // closed: it doesn't pop up again, it waits as the last suggestion
  clearTimeout(el._close);
  closePanel(el, () => {
    const quick = el.querySelector('.buddy-quick');
    if (quick) quick.hidden = true;
    if (el.classList.contains('checkin')) { el.classList.remove('checkin'); expr(el.querySelector('.buddy-btn .mate'), BUDDY[timeOfDay()].e); }
  });
}
// a tap anywhere else (or Escape) closes it too, so it never gets stuck on the page (1.0.10)
if (!window.__puffkinBuddyAway) {
  window.__puffkinBuddyAway = true;
  document.addEventListener('pointerdown', (ev) => { const el = document.getElementById('buddy'); if (el && !el.contains(ev.target)) dismiss(el); }, true);
  document.addEventListener('keydown', (ev) => {
    const el = document.getElementById('buddy');
    if (ev.key !== 'Escape' || document.querySelector('dialog[open]') || !el?.querySelector('.buddy-panel:not([hidden])')) return;
    dismiss(el); el.querySelector('.buddy-btn').focus({ preventScroll: true });
  });
}

export function renderBuddy() {
  const s = store.get().settings;
  let el = $('#buddy');
  if (!note?.shown) minimiseGhost(el);
  const hide = !s.onboarded || !s.buddy || vibe() === 'simple' || /^#\/play\/./.test(location.hash) || location.hash.startsWith('#/feedback');
  if (hide) { el?.remove(); clearInterval(loop); if (note?.shown) note = null; return; }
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
      <p class="buddy-say" aria-live="polite"></p>
      <div class="buddy-actions buddy-reminder" hidden></div>
      <div class="buddy-actions buddy-usual">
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
    if (!open) { dismiss(el); return; }
    panel.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    if (motionOn() && panel.animate) genieOpen(panel, btn.getBoundingClientRect()); // 1.8.0: grows out of the buddy, like a macOS window
    const svg = btn.querySelector('.mate');
    {
      nextSuggestion(el, t);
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
  // the page was drawn again under an open reminder (it opens on the right page, a new day…): it stays until she closes it
  if (note?.shown) openNote(el, false);
}

/* ---------- what the mate says: three suggestions, then the reminder she tapped (1.0.12) ---------- */
let turn = 0;
function nextSuggestion(el, t) {
  const lines = buddyLines(t, vibe(), Math.floor(turn / 3));
  const kept = keptNote();
  const i = turn++ % (lines.length + (kept ? 1 : 0));
  if (i < lines.length) usual(el, lines[i]); else reminder(el, kept);
}
function usual(el, text) {
  el.querySelector('.buddy-say').textContent = text;
  el.querySelector('.buddy-reminder').hidden = true;
  el.querySelector('.buddy-usual').hidden = false;
}
const noteButtons = (n) => {
  const log = (label, cls = '') => `<button class="btn ${cls} small" data-log="${todayIso()}">${label}</button>`;
  const ok = (label) => `<button class="btn ghost small" data-note-ok>${label}</button>`;
  if (n.kind === 'period' && n.ask) return `<button class="btn small" data-ended>It’s ended</button>${log('Still going', 'ghost')}`;
  if (n.kind === 'period') return log(`Log Day ${n.day}`) + ok('Not now');
  if (n.kind === 'expect') return `<a class="btn small" href="#/tracker">Open Tracker</a>${ok('Okay')}`;
  if (n.kind === 'edu' && !location.hash.startsWith('#/guide/partners')) return `<a class="btn small" href="#/guide/partners">Open the Academy</a>${ok('Later')}`;
  return ok(n.kind === 'care' ? 'Thank you 💛' : 'Okay');
};
function reminder(el, n) {
  const say = el.querySelector('.buddy-say'), row = el.querySelector('.buddy-reminder');
  const head = document.createElement('strong'), body = document.createElement('span');
  head.textContent = `${currentTheme().mate} ${n.phrase}`; body.textContent = n.body;
  say.replaceChildren(head, ' ', body);
  row.innerHTML = noteButtons(n); row.hidden = false;
  row.onclick = (ev) => { if (ev.target.closest('.btn')) dismiss(el); };
  el.querySelector('.buddy-usual').hidden = true;
  const quick = el.querySelector('.buddy-quick'); if (quick) quick.hidden = true;
}

// A reminder was tapped in the notification panel: the mate says it in the app, until she closes it.
let note = null, ready = false;
function openNote(el, first) {
  const panel = el.querySelector('.buddy-panel'), btn = el.querySelector('.buddy-btn'), svg = btn.querySelector('.mate');
  clearTimeout(el._close); // a check-in may be open: the reminder takes its place
  reminder(el, note);
  const closed = panel.hidden;
  panel.hidden = false;
  btn.setAttribute('aria-expanded', 'true');
  el.classList.add('checkin');
  expr(svg, 'happy');
  if (!first) return;
  if (closed && motionOn() && panel.animate) genieOpen(panel, btn.getBoundingClientRect());
  react(svg, currentTheme().signature);
  burst(svg, 'heart', 2);
}
function tryNote() {
  if (!note || note.shown || !ready) return;
  const dlg = document.querySelector('dialog[open]');
  if (dlg) { dlg.addEventListener('close', () => setTimeout(tryNote, 300), { once: true }); return; } // after the open sheet
  const el = document.getElementById('buddy');
  if (el?._closing) { setTimeout(tryNote, 200); return; }
  if (!el) { // the corner buddy is turned off: the message card says it instead
    const n = note, title = `${currentTheme().mate} ${n.phrase}`; note = null;
    if (vibe() === 'simple') toast(`${title} ${n.body}`, { ms: 9000 }); else moment({ lines: [title, n.body] });
    return;
  }
  note.shown = true; turn = 0;
  openNote(el, true);
}
/** The opening screen (or the welcome) is done: a waiting reminder may show. */
export function buddyReady() { ready = true; tryNote(); }
if (!window.__puffkinNote) {
  window.__puffkinNote = true;
  document.addEventListener('puffkin:note', (ev) => { note = { ...ev.detail, shown: false }; setTimeout(tryNote, 350); }); // once the page has changed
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
// A guy looking after his partner gets coaching check-ins instead (Notion, 27 Nov 2026).
const PARTNER_CHECKINS = [
  'Quick check: has she had water and something to eat today? 💧',
  'Small idea: send her a sweet message right now. 💌',
  'Learning how to support her already makes you a great partner. 🌸',
  'How’s she doing today? Ask her, and really listen. 💛',
  'Tiny win: take one chore off her list tonight. 🧺',
];
const PARTNER_REPLIES = [['😊', 'She’s good', 'Yay! Keep the good vibes going: tell her something you love about her.'], ['😐', 'Not sure', 'Just ask her gently: “How are you really feeling?” Then listen.'], ['😢', 'She’s struggling', 'Be patient and gentle. Ask what she needs, help with small things, and if it stays heavy, encourage her to talk to someone she trusts. 💛']];
const checkins = () => (forHer() ? PARTNER_CHECKINS : CHECKINS);
const replies = () => (forHer() ? PARTNER_REPLIES : REPLIES);
let checkinN = 0, pending = false;

export function buddyCheckIn() {
  const el = document.getElementById('buddy');
  if (!el || document.querySelector('dialog[open]')) { pending = true; return false; }
  if (document.hidden) { pending = true; return false; }
  if (el._closing || note) { pending = true; return false; } // never over a reminder
  pending = false;
  const t = currentTheme();
  const panel = el.querySelector('.buddy-panel');
  const say = el.querySelector('.buddy-say');
  const btn = el.querySelector('.buddy-btn');
  const svg = btn.querySelector('.mate');
  usual(el, checkins()[checkinN++ % checkins().length]);
  let quick = el.querySelector('.buddy-quick');
  if (!quick) { quick = document.createElement('div'); quick.className = 'buddy-quick'; say.after(quick); }
  quick.innerHTML = replies().map(([e, l], i) => `<button class="tog" data-reply="${i}" aria-label="${l}">${e}</button>`).join('');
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
    const [, , answer] = replies()[r.dataset.reply];
    say.textContent = answer;
    quick.hidden = true;
    expr(svg, r.dataset.reply === '2' ? 'care' : 'love');
    react(svg, r.dataset.reply === '2' ? 'nod' : 'hop');
    clearTimeout(el._close); el._close = setTimeout(close, 6000);
  };
  const close = () => dismiss(el);
  clearTimeout(el._close); el._close = setTimeout(close, 20000);
  return true;
}

if (!window.__puffkinCheckin) {
  window.__puffkinCheckin = setInterval(() => { if (lively() || vibe() === 'hybrid') buddyCheckIn(); }, 10 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && pending) setTimeout(buddyCheckIn, 1500); });
}
