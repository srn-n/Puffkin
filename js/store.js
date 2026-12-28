// Puffkin data store.
// EVERYTHING lives in this browser's localStorage under one key.
// Nothing is sent to any server. Clearing site data deletes it.

const KEY = 'puffkin.v1';
// 'unlogged' (1.8.0) = a period day whose flow wasn't logged: filled in when she says which day of her period it is
const FLOWS = ['spotting', 'light', 'medium', 'heavy', 'unlogged'];
export const PERIOD_FLOWS = ['light', 'medium', 'heavy', 'unlogged'];

const DEFAULT = () => ({
  version: 1,
  days: {}, // 'YYYY-MM-DD' -> { flow, symptoms:[], mood, note, start? } (start: true = Day 1 of a period, set by her)
  settings: {
    theme: 'mochi', themeMode: 'daily', vibe: 'engaging', onboarded: false, buddy: true,
    motion: 'system', solid: false, name: '', gender: '', weekStart: 1, nudge: true, reminders: true,
    outfit: { hat: 'none', glasses: 'none', neck: 'none', glam: 'none' },
    country: '',
    sound: { on: true, volume: 60, ui: true, mates: true, games: true, celebrate: true, vibrate: true },
  },
  play: { stickers: [], garden: 0, plots: [], best: { catch: 0, simon: 0, quiz: 0, bubbles: 0, stack: 0, hop: 0 }, read: [], fed: 0, academy: {}, xp: 0, days: [], daily: null, album: {} },
  feedback: [],
  expected: null,        // { date: 'YYYY-MM-DD', setOn: 'YYYY-MM-DD' } — the user's own guess
  expectHistory: [],     // [{ expected, actual, diff }] — how guesses compared with reality
  demo: false,
  // 1.0.0 notifications (app only): when things happened, so the on-phone schedule can be rebuilt any time.
  // seen = last time the app was opened (ms); log = the last day she saved and when (ms);
  // ended = Day 1 of the period she said has ended; edu = first date of the monthly partner-education notes;
  // note = the reminder she last tapped (the mate keeps it for a day); opened = which one that was, so it only counts once.
  notify: { seen: 0, log: null, ended: null, edu: null, note: null, opened: '' },
});

/* ---------------- validation: never trust stored or imported data ---------------- */
const MOOD_IDS = ['happy', 'calm', 'tired', 'low', 'tense', 'angry', 'sore'];
const SYMPTOM_IDS = ['cramps', 'backache', 'headache', 'bloating', 'tender', 'tired', 'skin', 'nausea', 'cravings'];
const THEME_IDS = ['mochi', 'pudding', 'bingsu', 'macaron', 'dango', 'mallow', 'yuzu'];
const MAX_DAYS = 5000;
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const str = (v, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v, min = 0, max = 1e9) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : min);
const oneOf = (v, list, dflt) => (list.includes(v) ? v : dflt);
const word = (v) => typeof v === 'string' && /^[a-z0-9_-]{1,24}$/i.test(v) && !['__proto__', 'constructor', 'prototype'].includes(v);
function validIso(k) {
  if (typeof k !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(k)) return false;
  const [y, m, d] = k.split('-').map(Number);
  if (y < 1900 || y > 2200) return false;
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}
function cleanEntry(v) {
  if (!isObj(v)) return null;
  const e = {
    flow: oneOf(v.flow, FLOWS, null),
    symptoms: Array.isArray(v.symptoms) ? [...new Set(v.symptoms.filter((x) => SYMPTOM_IDS.includes(x)))] : [],
    mood: oneOf(v.mood, MOOD_IDS, null),
    note: str(v.note, 500),
  };
  if (v.start === true && PERIOD_FLOWS.includes(e.flow)) e.start = true;
  if (v.sample === true) e.sample = true; // made-up entry from “Try it with sample data” (1.0.8)
  return e.flow || e.symptoms.length || e.mood || e.note ? e : null;
}
function sanitize(raw) {
  const d = DEFAULT();
  if (!isObj(raw)) return d;
  const out = d;
  // days (most recent MAX_DAYS kept)
  const keys = isObj(raw.days) ? Object.keys(raw.days).filter(validIso).sort().slice(-MAX_DAYS) : [];
  for (const k of keys) { const e = cleanEntry(raw.days[k]); if (e) out.days[k] = e; }
  // settings
  const s = isObj(raw.settings) ? raw.settings : {};
  const o = isObj(s.outfit) ? s.outfit : {};
  out.settings = {
    theme: oneOf(s.theme, THEME_IDS, 'mochi'), themeMode: oneOf(s.themeMode, ['daily', 'pinned'], 'daily'),
    vibe: oneOf(s.vibe, ['engaging', 'funny', 'hybrid', 'simple'], 'engaging'), onboarded: s.onboarded === true,
    buddy: s.buddy !== false, motion: oneOf(s.motion, ['system', 'playful', 'minimal'], 'system'), solid: s.solid === true,
    name: str(s.name, 30), gender: oneOf(s.gender, ['', 'female', 'male'], ''), weekStart: oneOf(s.weekStart, [0, 1, 6], 1), nudge: s.nudge !== false, reminders: s.reminders !== false,
    outfit: Object.fromEntries(['hat', 'glasses', 'neck', 'glam'].map((p) => [p, word(o[p]) ? o[p] : 'none'])),
    country: typeof s.country === 'string' && /^[a-z]{2,6}$/.test(s.country) ? s.country : '',
    sound: (() => { const so = isObj(s.sound) ? s.sound : {}; return { on: so.on !== false, volume: Math.round(num(typeof so.volume === 'number' ? so.volume : 60, 0, 100)), ui: so.ui !== false, mates: so.mates !== false, games: so.games !== false, celebrate: so.celebrate !== false, vibrate: so.vibrate !== false }; })(),
  };
  // play
  const p = isObj(raw.play) ? raw.play : {};
  const numMap = (m, max) => Object.fromEntries(Object.entries(isObj(m) ? m : {}).filter(([k, v]) => word(k) && typeof v === 'number' && Number.isFinite(v)).map(([k, v]) => [k, num(v, 0, max)]));
  out.play = {
    stickers: Array.isArray(p.stickers) ? [...new Set(p.stickers.filter((x) => typeof x === 'string' && /^[a-z]{2,12}:[a-z]{2,12}$/.test(x)))].slice(0, 300) : [],
    garden: Math.round(num(p.garden, 0, 60)),
    plots: Array.isArray(p.plots) && p.plots.length === 6 ? p.plots.map((x) => (isObj(x) && Number.isInteger(x.stage) && x.stage >= 1 && x.stage <= 4 && word(x.kind) ? { stage: x.stage, kind: x.kind, t: num(x.t, 0, 1e15), golden: x.golden === true } : { stage: 0, kind: null })) : [],
    best: { ...d.play.best, ...numMap(p.best, 1e6) },
    read: Array.isArray(p.read) ? [...new Set(p.read.filter(word))].slice(0, 50) : [],
    fed: Math.round(num(p.fed, 0, 1e7)),
    academy: numMap(p.academy, 5),
    xp: Math.round(num(p.xp, 0, 1e7)),
    days: Array.isArray(p.days) ? p.days.filter(validIso).slice(-60) : [],
    daily: isObj(p.daily) && validIso(p.daily.date) && word(p.daily.id) ? { date: p.daily.date, id: p.daily.id, best: num(p.daily.best, 0, 1e6), done: p.daily.done === true } : null,
    album: numMap(p.album, 1e6),
    favFound: Object.fromEntries(Object.entries(isObj(p.favFound) ? p.favFound : {}).filter(([k, v]) => THEME_IDS.includes(k) && v === true)),
  };
  out.feedback = Array.isArray(raw.feedback) ? raw.feedback.filter(isObj).slice(-50).map((f) => ({
    rating: Number.isInteger(f.rating) && f.rating >= 1 && f.rating <= 5 ? f.rating : null,
    kinds: Array.isArray(f.kinds) ? f.kinds.filter(word).slice(0, 6) : [],
    area: str(f.area, 40), message: str(f.message, 2000), contact: str(f.contact, 120), at: validIso(str(f.at, 10)) ? f.at.slice(0, 30) : new Date().toISOString(),
  })) : [];
  out.expected = isObj(raw.expected) && validIso(raw.expected.date) ? { date: raw.expected.date, setOn: validIso(raw.expected.setOn) ? raw.expected.setOn : raw.expected.date, ...(raw.expected.guess === true ? { guess: true } : {}) } : null;
  out.expectHistory = Array.isArray(raw.expectHistory) ? raw.expectHistory.filter((h) => isObj(h) && validIso(h.expected) && validIso(h.actual) && Number.isFinite(h.diff)).slice(-24).map((h) => ({ expected: h.expected, actual: h.actual, diff: Math.round(num(h.diff, -400, 400)) })) : [];
  out.demo = raw.demo === true;
  const nt = isObj(raw.notify) ? raw.notify : {};
  out.notify = {
    seen: Math.round(num(nt.seen, 0, 1e14)),
    log: isObj(nt.log) && validIso(nt.log.iso) ? { iso: nt.log.iso, at: Math.round(num(nt.log.at, 0, 1e14)) } : null,
    ended: validIso(nt.ended) ? nt.ended : null,
    edu: validIso(nt.edu) ? nt.edu : null,
    note: isObj(nt.note) && word(nt.note.kind) ? { kind: nt.note.kind, start: validIso(nt.note.start) ? nt.note.start : null, phrase: str(nt.note.phrase, 160), body: str(nt.note.body, 400), at: Math.round(num(nt.note.at, 0, 1e14)) } : null,
    opened: str(nt.opened, 80),
  };
  return out;
}

let state = load();
let rev = 0; // bumps on every change, used to cache cycle maths
const listeners = new Set();
const saveErrorListeners = new Set();
const externalListeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT();
    return sanitize(JSON.parse(raw));
  } catch {
    return DEFAULT();
  }
}

/** Persist. Returns false (and tells listeners) if the browser refused to save. */
function save() {
  rev++;
  let ok = true;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (err) { ok = false; saveErrorListeners.forEach((fn) => fn(err)); }
  store.lastSaveOk = ok;
  listeners.forEach((fn) => fn(state));
  return ok;
}

// Keep several open tabs in sync, so one tab never overwrites another's entries.
try {
  window.addEventListener('storage', (ev) => {
    if (ev.key !== KEY) return;
    try { state = ev.newValue ? sanitize(JSON.parse(ev.newValue)) : DEFAULT(); } catch { return; }
    rev++;
    externalListeners.forEach((fn) => fn(state));
  });
} catch { /* not in a browser */ }

export const store = {
  get: () => state,
  lastSaveOk: true,
  subscribe: (fn) => (listeners.add(fn), () => listeners.delete(fn)),
  onSaveError: (fn) => saveErrorListeners.add(fn),
  onExternalChange: (fn) => externalListeners.add(fn),
  storageAvailable() {
    try { localStorage.setItem('__pm', '1'); localStorage.removeItem('__pm'); return true; } catch { return false; }
  },
  setSetting(k, v) { state.settings[k] = v; save(); },
  /** The app was opened or came back to the front (notifications plan from this). */
  markSeen(at = Date.now()) { state.notify.seen = at; save(); },
  /**
   * "Period ended" on a day (1.0.6, replaces "None" in the day sheet). If the day is inside a period, it becomes that
   * period's last day: period days logged after it are taken off (moods, symptoms and notes stay). If it is 1–3 days
   * after a period, that period simply ended before it. Either way the period is marked ended (no more "has it
   * ended?" notes). Returns the period's first day, or null when there is no period to end.
   */
  endPeriodOn(iso) {
    if (!validIso(iso)) return null;
    const periods = getPeriods();
    let p = periods.find((x) => x.start <= iso && x.end >= iso);
    if (p) {
      let d = addDays(parse(iso), 1);
      while (fmt(d) <= p.end) {
        const k = fmt(d), e = state.days[k];
        if (e && PERIOD_FLOWS.includes(e.flow)) {
          if (e.symptoms.length || e.mood || e.note) { state.days[k] = { ...e, flow: null }; delete state.days[k].start; } else delete state.days[k];
        }
        d = addDays(d, 1);
      }
    } else {
      p = [...periods].reverse().find((x) => x.end < iso && diffDays(parse(x.end), parse(iso)) <= 3);
    }
    if (!p) return null;
    state.notify.ended = p.start;
    save();
    return p.start;
  },
  /** She says the period that started on startIso has ended: stop asking about it. */
  markEnded(startIso) { if (validIso(startIso)) { state.notify.ended = startIso; save(); } },
  /** A reminder was tapped: remember which one, and what it said (null = nothing to keep). */
  setNote(note, opened) { state.notify.note = note; if (opened) state.notify.opened = opened; save(); },
  /** First date the monthly partner-education note is anchored to (set once). */
  setEduAnchor(iso) { if (validIso(iso)) { state.notify.edu = iso; save(); } },
  getDay: (iso) => state.days[iso] || null,
  saveDay(iso, entry) {
    const clean = {
      flow: FLOWS.includes(entry.flow) ? entry.flow : null,
      symptoms: Array.isArray(entry.symptoms) ? entry.symptoms.slice(0, 12) : [],
      mood: entry.mood || null,
      note: (entry.note || '').slice(0, 500),
    };
    const old = state.days[iso];
    if (old && old.start && PERIOD_FLOWS.includes(clean.flow)) clean.start = true; // keep her "Day 1" mark
    if (old && old.sample) clean.sample = true; // a changed sample day is still a sample day
    if (!clean.flow && !clean.symptoms.length && !clean.mood && !clean.note) delete state.days[iso];
    else { state.days[iso] = clean; state.notify.log = { iso, at: Date.now() }; }
    save();
  },
  deleteDay(iso) { delete state.days[iso]; save(); },
  /**
   * She says her period started on `startIso` and `iso` is a day of it (1.8.0). Marks startIso as Day 1,
   * fills the days in between that aren't period days yet as "flow not logged", and clears any other Day 1
   * mark inside the range, so Day 1, Day 2… counting and the estimates follow what she said.
   */
  setPeriodStart(iso, startIso) {
    if (!validIso(iso) || !validIso(startIso) || startIso > iso) return;
    for (let d = parse(startIso); fmt(d) <= iso; d = addDays(d, 1)) {
      const k = fmt(d), e = state.days[k];
      if (k === iso && !(e && PERIOD_FLOWS.includes(e.flow))) continue; // today's own flow comes from her log
      if (!e) state.days[k] = { flow: 'unlogged', symptoms: [], mood: null, note: '' };
      else if (!PERIOD_FLOWS.includes(e.flow)) e.flow = 'unlogged';
      if (k === startIso) state.days[k].start = true; else delete state.days[k].start;
    }
    save();
  },
  /**
   * Log a past period as one block (1.0.5 rewrite). Days already logged as period days keep their flow.
   * The block is joined to a period right before or after it (≤ 2 days apart, the same rule getPeriods uses), so
   * adding the first days of the current period no longer splits it in two; Day 1 is marked on the real first day.
   */
  logRange(startIso, endIso, flow = 'medium') {
    if (!validIso(startIso) || !validIso(endIso) || endIso < startIso) return 0;
    let d = parse(startIso);
    const end = parse(endIso);
    let n = 0;
    while (d <= end && n < 15) {
      const iso = fmt(d);
      const prev = state.days[iso] || { symptoms: [], note: '', mood: null };
      state.days[iso] = { ...prev, flow: PERIOD_FLOWS.includes(prev.flow) ? prev.flow : flow };
      delete state.days[iso].start;
      d = addDays(d, 1); n++;
    }
    const last = fmt(addDays(d, -1));
    fixStarts(startIso, last);
    save();
    return n;
  },
  /** "My period started on this day" for a past day: logs `length` days (flow not logged), never past today. */
  addPastPeriod(startIso, length = usualLength()) {
    const today = todayIso();
    if (!validIso(startIso) || startIso > today) return null;
    const len = Math.max(1, Math.min(10, Math.round(length) || 5));
    let endIso = fmt(addDays(parse(startIso), len - 1));
    if (endIso > today) endIso = today;
    const n = this.logRange(startIso, endIso, 'unlogged');
    return { start: startIso, end: endIso, n };
  },
  deletePeriod(p) {
    let d = parse(p.start);
    const end = parse(p.end);
    while (d <= end) {
      const iso = fmt(d);
      const e = state.days[iso];
      if (e) {
        if (e.symptoms.length || e.mood || e.note) { state.days[iso] = { ...e, flow: null }; delete state.days[iso].start; }
        else delete state.days[iso];
      }
      d = addDays(d, 1);
    }
    save();
  },
  addSticker(id) {
    if (!state.play.stickers.includes(id)) state.play.stickers.push(id);
    save();
  },
  growGarden() { state.play.garden = Math.min(state.play.garden + 1, 60); save(); },
  setOutfit(part, value) { state.settings.outfit = { ...state.settings.outfit, [part]: value }; save(); },
  setPlots(plots) { state.play.plots = plots; save(); },
  setBest(game, n) { if (n > (state.play.best[game] || 0)) { state.play.best[game] = n; save(); return true; } return false; },
  setAcademy(level, score) { const a = state.play.academy || (state.play.academy = {}); if (score > (a[level] || 0)) { a[level] = score; save(); return true; } return false; },
  markRead(id) { if (!state.play.read.includes(id)) { state.play.read.push(id); save(); } },
  addFed() { state.play.fed += 1; save(); },
  touch() { save(); },
  /** Her expected start date. guess = she confirmed Puffkin's estimate rather than typing her own. */
  setExpected(date, { guess = false } = {}) { state.expected = validIso(date) ? { date, setOn: todayIso(), ...(guess ? { guess: true } : {}) } : null; save(); },
  /** After logging, see whether a new period answers the user's expected date. */
  resolveExpectation() {
    const ex = state.expected;
    if (!ex) return null;
    const periods = getPeriods();
    // Only a period that began around or after the day she set it answers it (1.0.5: logging an older,
    // forgotten period used to "resolve" it as weeks early and wipe her date). Up to 14 days early, 45 late.
    // 1.0.7: a period that starts after she set the date answers it even when it is very late (up to 120 days);
    // before, a period more than 45 days late left the old date "overdue" for ever.
    const hit = periods.find((p) => p.start >= fmt(addDays(parse(ex.setOn), -3)) && p.start >= fmt(addDays(parse(ex.date), -14)) && diffDays(parse(ex.date), parse(p.start)) <= (p.start >= ex.setOn ? 120 : 45));
    if (!hit) return null;
    const rec = { expected: ex.date, actual: hit.start, diff: diffDays(parse(ex.date), parse(hit.start)) };
    state.expectHistory = [...state.expectHistory.filter((h) => h.actual !== rec.actual), rec].slice(-24);
    state.expected = null;
    save();
    return rec;
  },
  addFeedback(f) { state.feedback.push({ ...f, at: new Date().toISOString() }); state.feedback = state.feedback.slice(-50); save(); },
  /** Has she logged (or planned) anything of her own? Sample data must never replace it (1.0.8). */
  hasOwnData: () => !state.demo && (Object.keys(state.days).length > 0 || !!state.expected),
  /** Fills in four made-up periods. Does nothing (returns false) when she has entries of her own. */
  loadDemo() {
    if (this.hasOwnData()) return false;
    const today = parse(todayIso());
    const days = {};
    // four past periods, cycles 27–31 days, so estimates can be shown
    const starts = [-112, -83, -55, -27].map((o) => addDays(today, o));
    const lens = [5, 6, 4, 5];
    const flowsFor = (n) => ['medium', 'heavy', 'medium', 'light', 'light', 'spotting'].slice(0, n);
    starts.forEach((s, i) => {
      flowsFor(lens[i]).forEach((f, j) => {
        const iso = fmt(addDays(s, j));
        days[iso] = { flow: f === 'spotting' ? 'light' : f, symptoms: j < 2 ? ['cramps'] : [], mood: j === 0 ? 'tired' : null, note: '' };
      });
    });
    days[fmt(addDays(starts[3], 0))].note = 'Sample note: hot water bottle + early night.';
    days[fmt(addDays(today, -10))] = { flow: null, symptoms: ['bloating'], mood: 'calm', note: '' };
    // a few pre-period moods/symptoms so Insights has patterns to show
    [[starts[1], -2, ['bloating'], 'tense'], [starts[2], -3, ['bloating', 'tired'], 'low'], [starts[3], -2, ['bloating'], 'angry'], [starts[3], -1, ['cravings'], 'tired']].forEach(([s0, off, sym, mood]) => {
      days[fmt(addDays(s0, off))] = { flow: null, symptoms: sym, mood, note: '' };
    });
    state.expectHistory = [
      { expected: fmt(addDays(starts[2], -2)), actual: fmt(starts[2]), diff: 2 },
      { expected: fmt(addDays(starts[3], 1)), actual: fmt(starts[3]), diff: -1 },
    ];
    Object.values(days).forEach((e) => { e.sample = true; });
    state.days = days;
    state.demo = true;
    save();
    return true;
  },
  /** Takes the sample entries away again. What she logged herself meanwhile stays, and so do stickers, hearts and feedback. */
  clearDemo() {
    const marked = Object.values(state.days).some((e) => e.sample); // sample data loaded before 1.0.8 has no marks
    state.days = marked ? Object.fromEntries(Object.entries(state.days).filter(([, e]) => !e.sample)) : {};
    state.expected = null;
    state.expectHistory = [];
    state.notify.ended = null;
    if (state.notify.log && !state.days[state.notify.log.iso]) state.notify.log = null;
    state.demo = false;
    save();
  },
  clearData({ keepSettings = true } = {}) {
    const s = state.settings;
    const { seen = 0, opened = '' } = state.notify || {};
    state = DEFAULT();
    Object.assign(state.notify, { seen, opened });
    if (keepSettings) state.settings = s;
    else try { localStorage.removeItem('puffkin.ask'); } catch { /* storage blocked */ }
    save();
  },
  exportJSON: () => JSON.stringify({ app: 'Puffkin', exported: new Date().toISOString(), ...state }, null, 2),
  importJSON(text) {
    let data;
    try { data = JSON.parse(text); } catch { throw new Error('That file isn’t a Puffkin backup (it couldn’t be read).'); }
    if (!isObj(data) || !isObj(data.days)) throw new Error('That file doesn’t look like a Puffkin backup.');
    const total = Object.keys(data.days).length;
    state = sanitize(data);
    const ok = save();
    return { kept: Object.keys(state.days).length, total, ok };
  },
};

/* Day 1 marks around a block of period days just written (startIso..endIso):
   - a period that starts right after the block (1–2 days later) is the same period → its Day 1 mark goes;
   - the block's own first day is Day 1 unless a period ends right before it (then it continues that one). */
function fixStarts(startIso, endIso) {
  for (let k = 1; k <= 2; k++) {
    const iso = fmt(addDays(parse(endIso), k));
    const e = state.days[iso];
    if (e && PERIOD_FLOWS.includes(e.flow)) { delete e.start; break; }
  }
  const before = [1, 2].some((k) => isPeriodDay(state.days[fmt(addDays(parse(startIso), -k))]));
  if (!before) state.days[startIso].start = true;
}

/** Her usual period length: the average of what she logged, or 5 days. */
export function usualLength() {
  const lens = getPeriods().slice(-6).map((p) => p.length).filter((n) => n >= 2 && n <= 10);
  return lens.length ? Math.round(mean(lens)) : 5;
}

/* ---------------- dates ---------------- */
export const pad = (n) => String(n).padStart(2, '0');
export const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const todayIso = () => fmt(new Date());
export const diffDays = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
export const niceDate = (iso, opts = { weekday: 'short', month: 'short', day: 'numeric' }) => parse(iso).toLocaleDateString(undefined, opts);
/** "Dec 7 – 10", "Nov 29 – Dec 3" in her own date style; the year only when it isn't this one. */
export function niceRange(from, to) {
  const o = { month: 'short', day: 'numeric', ...(to.slice(0, 4) === todayIso().slice(0, 4) ? {} : { year: 'numeric' }) };
  try { return new Intl.DateTimeFormat(undefined, o).formatRange(parse(from), parse(to)); } catch { return `${niceDate(from, { month: 'short', day: 'numeric' })} – ${niceDate(to, o)}`; }
}

/* ---------------- cycle maths ---------------- */
/** Which period (if any) a day belongs to, and its day number in it. */
export function periodDay(iso, periods = getPeriods()) {
  for (const p of periods) if (iso >= p.start && iso <= p.end) return { period: p, n: diffDays(parse(p.start), parse(iso)) + 1 };
  return null;
}
export function isPeriodDay(entry) { return !!entry && PERIOD_FLOWS.includes(entry.flow); }

/** Group logged period days into periods. A single missing day doesn't split a period. */
let periodCache = { rev: -1, val: null };
export function getPeriods(days = state.days) {
  if (days === state.days && periodCache.rev === rev) return periodCache.val;
  const val = computePeriods(days);
  if (days === state.days) periodCache = { rev, val };
  return val;
}
function computePeriods(days) {
  const dates = Object.keys(days).filter((k) => isPeriodDay(days[k])).sort();
  const periods = [];
  for (const iso of dates) {
    const last = periods[periods.length - 1];
    if (last && !days[iso].start && diffDays(parse(last.end), parse(iso)) <= 2) { last.end = iso; last.days.push(iso); }
    else periods.push({ start: iso, end: iso, days: [iso] });
  }
  periods.forEach((p, i) => {
    p.length = diffDays(parse(p.start), parse(p.end)) + 1;
    const next = periods[i + 1];
    p.cycle = next ? diffDays(parse(p.start), parse(next.start)) : null;
  });
  return periods;
}

const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };

/**
 * Estimate the next period start from logged history.
 * Needs at least 2 logged periods (1 full cycle). Uses up to the last 6 cycles,
 * ignores implausible gaps (<15 or >90 days, usually missed logs).
 * Returns null when there isn't enough information — we never invent one.
 */
export function estimate(periods = getPeriods()) {
  if (periods.length < 2) return null;
  const cycles = periods.map((p) => p.cycle).filter((c) => c && c >= 15 && c <= 90).slice(-6);
  if (!cycles.length) return null;
  const avg = mean(cycles);
  const spread = Math.min(7, Math.max(cycles.length < 2 ? 4 : 2, Math.round(sd(cycles) + 1)));
  const last = periods[periods.length - 1];
  const center = addDays(parse(last.start), Math.round(avg));
  const lens = periods.slice(-6).map((p) => p.length);
  return {
    avgCycle: Math.round(avg),
    minCycle: Math.min(...cycles),
    maxCycle: Math.max(...cycles),
    cyclesUsed: cycles.length,
    avgLength: Math.round(mean(lens)),
    spread,
    center: fmt(center),
    from: fmt(addDays(center, -spread)),
    to: fmt(addDays(center, spread)),
    confidence: cycles.length === 1 ? 'first guess' : cycles.length < 4 || sd(cycles) > 4 ? 'rough estimate' : 'steadier estimate',
  };
}

/** Everything the Today screen needs, based only on what's logged. */
export function status(iso = todayIso()) {
  const periods = getPeriods();
  const today = parse(iso);
  if (!periods.length) return { kind: 'empty', periods };
  const last = periods[periods.length - 1];
  const est = estimate(periods);
  const sinceEnd = diffDays(parse(last.end), today);
  const cycleDay = diffDays(parse(last.start), today) + 1;
  // 1–3 days after the last period day: Today shows aftercare (owner, Dec 2026)
  const base = { periods, last, est, cycleDay, afterDays: sinceEnd >= 1 && sinceEnd <= 3 ? sinceEnd : 0 };

  // how did the most recent period compare with the estimate made before it?
  let timing = null;
  if (periods.length >= 3) {
    const prior = estimate(periods.slice(0, -1));
    if (prior) {
      if (last.start < prior.from) timing = { kind: 'early', days: diffDays(parse(last.start), parse(prior.center)) };
      else if (last.start > prior.to) timing = { kind: 'late', days: diffDays(parse(prior.center), parse(last.start)) };
      else timing = { kind: 'within' };
    }
  }
  base.timing = timing;

  if (cycleDay < 1) return { ...base, kind: 'future' };
  if (sinceEnd <= 0) return { ...base, kind: 'period', periodDay: cycleDay, loggedToday: true };
  if (sinceEnd === 1 && last.length < 10 && state.notify?.ended !== last.start) return { ...base, kind: 'period-maybe', periodDay: cycleDay };
  if (est && iso > est.to) return { ...base, kind: 'late', daysPast: diffDays(parse(est.center), today) };
  if (est && iso >= est.from) return { ...base, kind: 'window' };
  return { ...base, kind: 'cycle' };
}
