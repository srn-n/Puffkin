// Shared UI helpers: mates, toasts, dialogs, confetti, escaping.
import { mateSVG, setExpression, react, burst } from './characters.js';
import { themeById, activeThemeId } from './themes.js';
import { store } from './store.js';
import { play } from './sound.js';
import { dressFields } from './pickers.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (str = '') => String(str).replace(/[&<>"']/g, (c) => ESC[c]);

export const currentTheme = () => themeById(activeThemeId(store.get().settings));
export const vibe = () => store.get().settings.vibe || 'engaging';
export const lively = () => ['engaging', 'funny'].includes(vibe()) && document.documentElement.dataset.motionResolved !== 'minimal';
export const motionOn = () => document.documentElement.dataset.motionResolved !== 'minimal';

/** Render the current (or a given) theme's mate. */
export function mate({ themeId, expr = 'idle', label, prop = '', idle = false, cls = '', dressed = true } = {}) {
  const t = themeById(themeId || activeThemeId(store.get().settings));
  return mateSVG({
    species: t.species, colors: t.char, expr, prop, tid: t.id, outfit: dressed ? store.get().settings.outfit : null,
    label: label === undefined ? `${t.mate} the ${t.species}` : label,
    cls: `${idle ? 'idle' : ''} ${cls}`.trim(),
  });
}

export function expr(svg, e) {
  if (!svg) return;
  setExpression(svg, e, themeById(svg.dataset.tid).char);
}

/** Expression + reaction + optional floating fx, then settle back. */
export async function cheer(svg, { e = 'happy', kind, fx, settle = 'idle', hold = 1400 } = {}) {
  if (!svg) return;
  const t = themeById(svg.dataset.tid);
  expr(svg, e);
  // the mate's own little voice — a soft bell instead for gentle/caring moments
  if (vibe() !== 'simple') play(e === 'care' || kind === 'nod' ? 'gentle' : 'voice', { species: t.species });
  if (fx) burst(svg, fx, 3);
  await react(svg, kind || t.signature);
  if (settle) setTimeout(() => expr(svg, settle), hold);
}

/* ---------- toasts ---------- */
export function toast(msg, { e = 'happy', kind, ms = 3400 } = {}) {
  const box = $('#toasts');
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.innerHTML = `${mate({ expr: e, label: '' })}<span>${esc(msg)}</span>`;
  box.appendChild(el);
  const svg = el.querySelector('.mate');
  react(svg, kind || currentTheme().signature);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 380); }, ms);
}

/* ---------- dialogs ---------- */
export function openSheet(html, { onOpen, labelledBy = 'sheet-title' } = {}) {
  const dlg = document.createElement('dialog');
  dlg.className = 'sheet';
  dlg.setAttribute('aria-labelledby', labelledBy);
  dlg.innerHTML = `<div class="sheet-body"><div class="sheet-grip" aria-hidden="true"></div>${html}</div>`;
  document.body.appendChild(dlg);
  dressFields(dlg); // before it opens, so the first focus never lands on a stock date field
  dlg.addEventListener('close', () => { play('close'); setTimeout(() => dlg.remove(), 50); });
  dlg.addEventListener('click', (ev) => { if (ev.target === dlg) dlg.close('cancel'); }); // tap backdrop
  dlg.showModal();
  play('open');
  onOpen && onOpen(dlg);
  return dlg;
}

export function confirmDialog({ title, body, ok = 'Yes', cancel = 'Keep it', danger = false, e = 'care' }) {
  return new Promise((resolve) => {
    const dlg = openSheet(`
      <div class="sheet-head"><div class="mate-mini">${mate({ expr: e, label: '' })}</div><h2 id="sheet-title">${esc(title)}</h2></div>
      <p>${esc(body)}</p>
      <div class="sheet-actions">
        <button class="btn ghost" value="cancel" data-act="no">${esc(cancel)}</button>
        <button class="btn ${danger ? 'danger' : ''}" data-act="yes">${esc(ok)}</button>
      </div>`);
    dlg.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-act]');
      if (!b) return;
      resolve(b.dataset.act === 'yes');
      dlg.close();
    });
    dlg.addEventListener('cancel', () => resolve(false));
    dlg.addEventListener('close', () => resolve(false)); // closed any other way (a tap outside) = "no"; after a button this does nothing
  });
}

/* ---------- confetti: only for completed optional activities ---------- */
export function confetti(n = 26) {
  play('celebrate');
  if (!lively()) return;
  const t = currentTheme().tokens;
  const colors = [t.primary, t.accent, t.period, '#FFD75E', '#9FD5A1'];
  const wrap = document.createElement('div');
  wrap.className = 'confetti';
  wrap.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.style.left = `${Math.random() * 100}%`;
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = `${Math.random() * 0.4}s`;
    p.style.borderRadius = i % 3 ? '3px' : '50%';
    wrap.appendChild(p);
  }
  document.body.appendChild(wrap);
  setTimeout(() => wrap.remove(), 2400);
}

export function announce(msg) {
  const live = $('#live');
  if (!live) return;
  live.textContent = '';
  setTimeout(() => { live.textContent = msg; }, 30);
}

/* ---------- bubble that plays several lines in a row ---------- */
export function playLines(el, lines, { gap = 2600, onLine } = {}) {
  if (!el || !lines.length) return () => {};
  let i = 0, timer;
  const show = () => {
    el.textContent = lines[i];
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    onLine && onLine(i);
    if (++i < lines.length) timer = setTimeout(show, gap);
  };
  show();
  return () => clearTimeout(timer);
}

/* ---------- macOS-style genie: a card shrinks into the buddy (close) or grows out of it (open) ---------- */
const GENIE_STEPS = (dx, dy) => [
  { transform: 'none', opacity: 1, offset: 0 },
  { transform: `translate(${dx * 0.06}px, ${dy * 0.04}px) scale(1.03, .97)`, opacity: 1, offset: 0.12 },
  { transform: `translate(${dx * 0.3}px, ${dy * 0.35}px) scale(.66, .78)`, opacity: 1, offset: 0.45 },
  { transform: `translate(${dx * 0.78}px, ${dy * 0.82}px) scale(.22, .3)`, opacity: 0.8, offset: 0.8 },
  { transform: `translate(${dx}px, ${dy}px) scale(.06, .08)`, opacity: 0, offset: 1 },
];
const towards = (node, target) => {
  const p = node.getBoundingClientRect();
  return [(target.left + target.width / 2) - (p.left + p.width / 2), (target.top + target.height / 2) - (p.top + p.height / 2)];
};
/** Close: the card glides down into `target` (a DOMRect) and vanishes. */
export function genie(node, target) {
  const [dx, dy] = towards(node, target);
  return node.animate(GENIE_STEPS(dx, dy), { duration: 560, easing: 'cubic-bezier(.45, 0, .3, 1)' });
}
/** Open: the same path backwards, so the card comes out of the spot it later goes back into. */
export function genieOpen(node, target) {
  const [dx, dy] = towards(node, target);
  return node.animate(GENIE_STEPS(dx, dy).reverse().map((k) => ({ ...k, offset: 1 - k.offset })), { duration: 520, easing: 'cubic-bezier(.2, .9, .3, 1.05)' });
}
/** The buddy "catches" something with a little squish. */
export const catchIt = (btn) => btn?.isConnected && btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12, .9)' }, { transform: 'scale(.96, 1.05)' }, { transform: 'scale(1)' }], { duration: 360, easing: 'ease-out' });
/** The visible buddy button, if any (it lives in the bottom bar on phones, floats on desktop). */
export function buddyButton() {
  const b = document.querySelector('#buddy .buddy-btn');
  if (!b) return null;
  const r = b.getBoundingClientRect();
  return r.width > 0 && r.bottom > 0 && r.top < innerHeight ? b : null;
}

/* ---------- "mate moment": a card where the mate reacts in a few lines ---------- */
let momentTimer = null;
export function moment({ lines, e = 'happy', exprs = [], kind, fx, gentle = false }) {
  if (vibe() === 'simple' || !lines || !lines.length) { if (lines && lines[0]) toast(lines[0], { e: gentle ? 'care' : e }); return; }
  if (vibe() === 'hybrid') lines = lines.slice(0, 2);
  document.querySelector('.moment')?.remove();
  clearTimeout(momentTimer);
  const el = document.createElement('div');
  el.className = `moment ${gentle ? 'gentle' : ''}`;
  el.setAttribute('role', 'status');
  el.innerHTML = `
    <button class="moment-close" aria-label="Close">×</button>
    <div class="moment-mate">${mate({ expr: e, label: '' })}</div>
    <div class="moment-body">
      <p class="bubble moment-line" aria-live="polite"></p>
      <div class="moment-dots" aria-hidden="true">${lines.map(() => '<i></i>').join('')}</div>
    </div>`;
  document.body.appendChild(el);
  const svg = el.querySelector('.mate');
  const line = el.querySelector('.moment-line');
  const dots = [...el.querySelectorAll('.moment-dots i')];
  const motion = motionOn() && el.animate;
  // 1.8.0: the card grows out of the buddy in the bottom bar and shrinks back into it when it closes
  const bud = buddyButton();
  if (motion && bud) { el.classList.add('from-buddy'); genieOpen(el, bud.getBoundingClientRect()); }
  let idx = -1, closed = false;
  const show = (i, dir = 1) => {
    if (i < 0 || i >= lines.length) return;
    const first = idx === -1;
    idx = i;
    line.textContent = lines[i];
    if (motion && !first) line.animate([{ transform: `translateX(${dir * 46}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2, .9, .3, 1.1)' });
    else { line.classList.remove('pop'); void line.offsetWidth; line.classList.add('pop'); }
    dots.forEach((d, n) => d.classList.toggle('on', n <= i));
    expr(svg, exprs[i] || e);
    if (first || !gentle) play(gentle ? 'gentle' : 'voice', { species: currentTheme().species });
    if (first || !gentle) react(svg, gentle ? 'nod' : (first ? (kind || currentTheme().signature) : 'bounce'));
    if (fx && !gentle && dir > 0) burst(svg, fx, 2);
    clearTimeout(momentTimer);
    momentTimer = setTimeout(i === lines.length - 1 ? close : () => show(idx + 1), i === lines.length - 1 ? 4200 : 2700);
  };
  const close = (how) => {
    if (closed) return;
    closed = true;
    clearTimeout(momentTimer);
    const b = buddyButton();
    if (how === 'swipe' || !motion || !b) { if (how !== 'swipe') { el.classList.add('out'); } setTimeout(() => el.remove(), 350); return; }
    el.style.pointerEvents = 'none';
    const a = genie(el, b.getBoundingClientRect());
    a.onfinish = a.oncancel = () => { el.remove(); catchIt(b); };
  };
  // swipe left = next line, swipe right = the line before; swiping past the last line puts it away
  let x0 = null, y0 = 0, dx = 0, moved = false;
  el.addEventListener('pointerdown', (ev) => { if (ev.target.closest('.moment-close')) return; x0 = ev.clientX; y0 = ev.clientY; dx = 0; moved = false; el.setPointerCapture?.(ev.pointerId); });
  el.addEventListener('pointermove', (ev) => {
    if (x0 === null) return;
    dx = ev.clientX - x0;
    if (!moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(ev.clientY - y0)) { moved = true; clearTimeout(momentTimer); }
    if (moved && motion) el.style.transform = `translateX(${dx}px) rotate(${dx / 40}deg)`;
  });
  const end = () => {
    if (x0 === null) return;
    x0 = null;
    if (!moved) return;
    const far = Math.abs(dx) > 70;
    const back = () => { if (motion) el.animate([{ transform: el.style.transform || 'none' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2, .9, .3, 1.2)' }); el.style.transform = ''; };
    if (far && dx < 0 && idx < lines.length - 1) { back(); show(idx + 1, 1); return; }
    if (far && dx > 0 && idx > 0) { back(); show(idx - 1, -1); return; }
    if (far) { // past the end (or before the start): fly off that side
      const to = `translateX(${dx < 0 ? -1 : 1}${Math.round(innerWidth)}px) rotate(${dx < 0 ? -12 : 12}deg)`;
      if (motion) el.animate([{ transform: el.style.transform }, { transform: to, opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' });
      close('swipe');
      return;
    }
    back();
    momentTimer = setTimeout(idx === lines.length - 1 ? close : () => show(idx + 1), 2700);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.querySelector('.moment-close').addEventListener('click', (ev) => { ev.stopPropagation(); close(); });
  el.addEventListener('click', (ev) => { if (moved || ev.target.closest('.moment-close')) return; if (idx < lines.length - 1) show(idx + 1, 1); }); // tap = next line
  show(0);
  announce(lines.join(' '));
}
