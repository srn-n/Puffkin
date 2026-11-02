// Shared UI helpers: mates, toasts, dialogs, confetti, escaping.
import { mateSVG, setExpression, react, burst } from './characters.js';
import { themeById, activeThemeId } from './themes.js';
import { store } from './store.js';
import { play } from './sound.js';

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
  const dots = [...el.querySelectorAll('.moment-dots i')];
  let idx = 0;
  const close = () => { stop(); clearTimeout(momentTimer); el.classList.add('out'); setTimeout(() => el.remove(), 350); };
  const stop = playLines(el.querySelector('.moment-line'), lines, {
    gap: 2700,
    onLine: (i) => {
      idx = i;
      dots.forEach((d, n) => d.classList.toggle('on', n <= i));
      expr(svg, exprs[i] || e);
      if (i === 0 || !gentle) play(gentle ? 'gentle' : 'voice', { species: currentTheme().species });
      if (i === 0 || !gentle) react(svg, gentle ? 'nod' : (i === 0 ? (kind || currentTheme().signature) : 'bounce'));
      if (fx && !gentle) burst(svg, fx, 2);
      clearTimeout(momentTimer);
      if (i === lines.length - 1) momentTimer = setTimeout(close, 4200);
    },
  });
  el.querySelector('.moment-close').addEventListener('click', close);
  el.addEventListener('click', (ev) => { if (!ev.target.closest('.moment-close') && idx < lines.length - 1) { /* tap to skip ahead */ stop(); const rest = lines.slice(idx + 1); if (rest.length) playLines(el.querySelector('.moment-line'), rest, { gap: 2700, onLine: (j) => { const k = idx + 1 + j; dots.forEach((d, n) => d.classList.toggle('on', n <= k)); expr(svg, exprs[k] || e); if (k === lines.length - 1) { clearTimeout(momentTimer); momentTimer = setTimeout(close, 4200); } } }); idx = lines.length - 1; } });
  announce(lines.join(' '));
}
