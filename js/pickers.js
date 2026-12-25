// Puffkin's own pickers (1.0.9). A date field, a drop-down list or a "fill out this field" bubble normally opens the
// phone's stock pop-up. Here each one becomes a Puffkin button that opens a Puffkin sheet instead.
//
// The real <input type="date"> / <select> stays in the page, hidden, and still holds the value: forms, min/max/required
// checks and change listeners work as before. Fields added later are picked up by themselves (watchPickers).
import { $, $$, esc, mate, openSheet } from './ui.js';
import { ICONS } from './icons.js';
import { store, parse, fmt, addDays, todayIso } from './store.js';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const FIELDS = 'input[type="date"]:not([data-pk]), select:not([data-pk])';
const longDate = (iso) => parse(iso).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const shortDate = (iso) => parse(iso).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', ...(iso.slice(0, 4) === todayIso().slice(0, 4) ? {} : { year: 'numeric' }) });
const monthOf = (iso) => { const d = parse(iso); return new Date(d.getFullYear(), d.getMonth(), 1, 12); };
const CHEVRON = '<svg class="pk-ico" viewBox="0 0 32 32" width="20" height="20" aria-hidden="true"><path d="M9 12.5l7 7 7-7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/* ---------------- the field she sees ---------------- */
let n = 0;
/** Swap every stock field inside `root` for a Puffkin one. Safe to call again. */
export function dressFields(root = document) {
  const list = root.matches?.(FIELDS) ? [root] : [...(root.querySelectorAll?.(FIELDS) || [])];
  list.forEach(dress);
}

function dress(el) {
  const isDate = el.type === 'date';
  el.dataset.pk = isDate ? 'date' : 'list';
  const focused = document.activeElement === el;
  const label = el.labels?.[0];
  const name = (label?.textContent || el.getAttribute('aria-label') || (isDate ? 'Date' : 'Choose')).replace(/\s+/g, ' ').trim();
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'pk-field';
  btn.id = `${el.id || 'pk'}-pk${el.id ? '' : ++n}`;
  btn.setAttribute('aria-haspopup', 'dialog');
  if (label) label.htmlFor = btn.id; // tapping the label opens Puffkin's sheet, never the stock pop-up
  el.classList.add('pk-native');
  el.tabIndex = -1;
  el.setAttribute('aria-hidden', 'true');

  const sync = () => {
    const text = isDate ? (ISO.test(el.value) ? shortDate(el.value) : 'Pick a date') : (el.selectedOptions[0]?.textContent.trim() || 'Choose…');
    btn.innerHTML = `<span class="pk-text">${esc(text)}</span>${isDate ? ICONS.tracker : CHEVRON}`;
    btn.classList.toggle('empty', !el.value);
    btn.setAttribute('aria-label', `${name}: ${text}`);
    btn.disabled = el.disabled;
  };
  // code that sets .value directly fires no event, so watch the property as well
  const own = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value');
  Object.defineProperty(el, 'value', { configurable: true, get() { return own.get.call(this); }, set(v) { own.set.call(this, v); sync(); } });
  el.addEventListener('input', () => { sync(); clearNote(el); });
  el.addEventListener('change', () => { sync(); clearNote(el); });
  el.form?.addEventListener('reset', () => setTimeout(sync));
  btn.addEventListener('click', () => (isDate ? pickDate(el, name) : pickFromList(el, name)));

  el.after(btn);
  sync();
  if (focused) btn.focus({ preventScroll: true });
}

function choose(el, value, dlg) {
  dlg.close('picked');
  if (el.value === value) return;
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

const head = (name, sub, e) => `
  <div class="sheet-head"><div class="mate-mini">${mate({ expr: e, label: '' })}</div>
    <div><h2 id="pk-title">${esc(name)}</h2>${sub ? `<p class="small muted" style="margin:0">${sub}</p>` : ''}</div></div>`;

/* ---------------- the calendar sheet ---------------- */
function pickDate(el, name) {
  const today = todayIso();
  const min = ISO.test(el.min) ? el.min : '1900-01-01', max = ISO.test(el.max) ? el.max : '2100-12-31';
  const ok = (iso) => iso >= min && iso <= max;
  const clamp = (iso) => (iso < min ? min : iso > max ? max : iso);
  let at = clamp(ISO.test(el.value) ? el.value : today); // the day the arrow keys are on
  let month = monthOf(at);

  const dlg = openSheet(`${head(name, '', 'happy')}
    <div data-pk-cal></div>
    <div class="sheet-actions"><button type="button" class="btn ghost" data-pk-close>Cancel</button>
      ${!el.required && el.value ? '<button type="button" class="btn ghost" data-pk-clear>Clear date</button>' : ''}</div>`, { labelledBy: 'pk-title' });
  dlg.classList.add('pk-sheet');
  const box = $('[data-pk-cal]', dlg);

  const draw = (focus) => {
    const y = month.getFullYear(), m = month.getMonth();
    const start = Number(store.get().settings.weekStart ?? 1);
    const first = new Date(y, m, 1, 12);
    const count = new Date(y, m + 1, 0, 12).getDate();
    const lead = (first.getDay() - start + 7) % 7;
    const dow = Array.from({ length: 7 }, (_, i) => new Date(2023, 0, 1 + start + i, 12).toLocaleDateString(undefined, { weekday: 'short' })); // 1 Jan 2023 was a Sunday
    const days = Array.from({ length: count }, (_, i) => {
      const iso = fmt(new Date(y, m, i + 1, 12));
      const cls = `${iso === el.value ? 'on' : ''} ${iso === today ? 'now' : ''}`.trim();
      return `<button type="button" class="pk-day ${cls}" data-pk-day="${iso}" ${i ? '' : `style="grid-column-start:${lead + 1}"`} tabindex="${iso === at ? 0 : -1}" aria-pressed="${iso === el.value}" aria-label="${esc(longDate(iso))}${iso === today ? ', today' : ''}" ${ok(iso) ? '' : 'disabled'}>${i + 1}</button>`;
    }).join('');
    const prev = fmt(new Date(y, m, 0, 12)) >= min, next = fmt(new Date(y, m + 1, 1, 12)) <= max;
    box.innerHTML = `
      <div class="pk-month"><button type="button" class="btn ghost icon" data-pk-go="-1" aria-label="Previous month" ${prev ? '' : 'disabled'}>${CHEVRON}</button>
        <strong aria-live="polite">${esc(first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }))}</strong>
        <button type="button" class="btn ghost icon" data-pk-go="1" aria-label="Next month" ${next ? '' : 'disabled'}>${CHEVRON}</button></div>
      <div class="pk-grid" aria-hidden="true">${dow.map((d) => `<span class="cal-dow">${esc(d)}</span>`).join('')}</div>
      <div class="pk-grid" role="group" aria-label="Days">${days}</div>`;
    if (focus) (focus === 'day' ? $(`[data-pk-day="${at}"]`, box) : $(`[data-pk-go="${focus}"]:not([disabled])`, box) || $('[data-pk-day][tabindex="0"]', box))?.focus({ preventScroll: true });
  };
  const goMonth = (by, focus) => {
    month = new Date(month.getFullYear(), month.getMonth() + by, 1, 12);
    if (fmt(month).slice(0, 7) !== at.slice(0, 7)) at = clamp(fmt(month));
    draw(focus);
  };

  dlg.addEventListener('click', (ev) => {
    const day = ev.target.closest('[data-pk-day]');
    if (day) { choose(el, day.dataset.pkDay, dlg); return; }
    const go = ev.target.closest('[data-pk-go]');
    if (go) { goMonth(Number(go.dataset.pkGo), go.dataset.pkGo); return; }
    if (ev.target.closest('[data-pk-clear]')) { choose(el, '', dlg); return; }
    if (ev.target.closest('[data-pk-close]')) dlg.close('cancel');
  });
  box.addEventListener('keydown', (ev) => {
    if (!ev.target.closest('[data-pk-day]')) return;
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[ev.key];
    if (by) at = clamp(fmt(addDays(parse(at), by)));
    else if (ev.key === 'PageUp' || ev.key === 'PageDown') at = clamp(fmt(addDays(parse(at), ev.key === 'PageUp' ? -28 : 28)));
    else return;
    ev.preventDefault();
    month = monthOf(at);
    draw('day');
  });
  draw('day');
}

/* ---------------- the list sheet ---------------- */
function pickFromList(el, name) {
  const row = (o) => `<button type="button" class="pk-opt ${o.selected ? 'on' : ''}" role="option" aria-selected="${o.selected}" data-pk-opt="${o.index}" ${o.disabled ? 'disabled' : ''}><span>${esc(o.textContent.trim())}</span>${o.selected ? ICONS.check : ''}</button>`;
  const rows = [...el.children].map((c) => (c.tagName === 'OPTGROUP'
    ? `<div role="group" aria-label="${esc(c.label)}"><p class="pk-group" aria-hidden="true">${esc(c.label)}</p>${[...c.children].map(row).join('')}</div>` : row(c))).join('');
  const dlg = openSheet(`${head(name, '', 'happy')}
    <div class="pk-list" role="listbox" aria-labelledby="pk-title">${rows}</div>
    <div class="sheet-actions"><button type="button" class="btn ghost" data-pk-close>Cancel</button></div>`, { labelledBy: 'pk-title' });
  dlg.classList.add('pk-sheet');
  const on = $('.pk-opt.on', dlg) || $('.pk-opt', dlg);
  on?.focus({ preventScroll: true });
  const list = $('.pk-list', dlg);
  if (on) list.scrollTop = on.offsetTop - list.offsetTop - list.clientHeight / 2 + on.offsetHeight / 2;
  dlg.addEventListener('click', (ev) => {
    const o = ev.target.closest('[data-pk-opt]');
    if (o) { choose(el, el.options[Number(o.dataset.pkOpt)].value, dlg); return; }
    if (ev.target.closest('[data-pk-close]')) dlg.close('cancel');
  });
  list.addEventListener('keydown', (ev) => {
    const by = { ArrowUp: -1, ArrowDown: 1 }[ev.key];
    if (!by) return;
    ev.preventDefault();
    const all = $$('.pk-opt:not([disabled])', dlg);
    all[Math.max(0, Math.min(all.length - 1, all.indexOf(document.activeElement) + by))]?.focus();
  });
}

/* ---------------- "please fill this in", in Puffkin's words ---------------- */
function clearNote(el) { el.parentElement?.querySelector(':scope > .pk-note')?.remove(); el.removeAttribute('aria-invalid'); }

function why(el) {
  const v = el.validity;
  if (v.valueMissing) return el.type === 'date' ? 'Pick a date first.' : el.tagName === 'SELECT' ? 'Choose one first.' : 'Write a few words first.';
  if (v.rangeUnderflow) return `Pick ${shortDate(el.min)} or later.`;
  if (v.rangeOverflow) return `Pick ${shortDate(el.max)} or earlier.`;
  return 'Please check this one.';
}

let told = null; // only the first problem in a form gets the note and the focus, like the stock bubble
function onInvalid(ev) {
  const el = ev.target;
  ev.preventDefault(); // no stock bubble
  if (told === el.form) return;
  told = el.form; setTimeout(() => { told = null; });
  clearNote(el);
  const seen = el.dataset.pk ? el.nextElementSibling : el;
  const note = document.createElement('p');
  note.className = 'pk-note';
  note.setAttribute('role', 'alert');
  note.textContent = why(el);
  seen.after(note);
  el.setAttribute('aria-invalid', 'true');
  seen.focus();
}

/** Dress the fields on the page now and any that appear later. */
export function watchPickers() {
  dressFields();
  new MutationObserver((list) => { for (const m of list) for (const x of m.addedNodes) if (x.nodeType === 1) dressFields(x); })
    .observe(document.body, { childList: true, subtree: true });
  document.addEventListener('invalid', onInvalid, true);
  document.addEventListener('input', (ev) => { if (ev.target.getAttribute?.('aria-invalid')) clearNote(ev.target); });
}
