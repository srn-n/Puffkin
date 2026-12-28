// Gentle notifications (Android app only). Owner's spec, 25 Nov 2026.
//
// Everything is made on the phone with Capacitor's LocalNotifications plugin: no internet, no server.
// The whole plan is worked out from what's logged (plan()), then scheduled ahead of time, so it still
// arrives when the app stays closed. Every sync cancels the old plan and schedules the new one, so
// logging a day, ending a period or opening the app always moves the plan on.
//
// 1. Period days. 16 hours after she logs a period day, a nudge to log the next day, then one a day
//    after that, up to Day 7 (quiet hours 9 pm–9 am: a nudge that would land then waits until 9 am) (logged up to Day 3 → Days 4, 5, 6, 7 = 4 nudges). Days 5, 6 and 7 ask
//    whether her period has ended, with "It's ended" / "Still going" buttons. No nudges past Day 7:
//    if she logs Day 8 or 9 it still counts, it just isn't asked about. Saying "ended" stops them.
// 2. Self-care. 12 hours after she logs a period day, one kind tip that fits what she logged
//    (cramps, headache, tired, low mood, heavy flow…).
// 3. Next period. Once Puffkin can estimate it (after two logged periods), one note a day on each of
//    the 5 days before the estimated date. If her period has started (logged), the estimate moves on
//    and these stop. Nothing after the estimated date: no nagging when she's late.
// 4. Missing you. 30 days after the app was last opened, a kind "are you okay?" from the mate, then
//    once a month, 6 times at most. Opening the app restarts this clock, so it only reaches people
//    who have been away; after 6 months without opening, nothing more is sent.
// 5. Guys (gender: male). Once a month: an invite to the Partner Academy while it isn't finished, and
//    a care tip from it once it is. Not sent after 6 months without opening the app.
//
// Every notification shows the mate who is "on" that day (or the pinned mate) as its picture.
// Tapping one opens Puffkin and the mate says it again, with the right buttons (onTap → buddy.js). Once closed it
// doesn't pop up again; it waits as the mate's last suggestion for a day, or until it no longer applies (1.0.12).
// Settings → "Gentle notifications" turns them all off. Kind words only: no streaks, no guilt.
import { IS_APP } from './platform.js';
import { store, getPeriods, estimate, parse, addDays, fmt, diffDays, PERIOD_FLOWS } from './store.js';
import { themeById, activeThemeId } from './themes.js';
import { academyProgress, LEVELS } from './partners.js';

const H = 3600e3, DAY = 24 * H;
export const IDS = { period: 4110, care: 4120, expect: 4130, miss: 4140, edu: 4150 }; // each kind owns 10 ids
const ids = (base) => Array.from({ length: 10 }, (_, i) => base + i);
const ALL_IDS = Object.values(IDS).flatMap((b) => ids(b));
const LAST_ASKED_DAY = 7;           // period-day nudges stop after Day 7
const ASK_ENDED_FROM = 5;           // Days 5–7 ask "has it ended?"
const EMOJI = { mochi: '🐼', pudding: '🐱', bingsu: '🐶', macaron: '🦌', dango: '🧸', mallow: '🐰', yuzu: '🦊' };

const at = (iso, hour) => { const d = parse(iso); d.setHours(hour, 0, 0, 0); return d; };
/** Quiet hours: nothing between 9 pm and 9 am. A time inside them moves to 9 am (the next morning if after 9 pm). */
export function quiet(d) {
  const x = new Date(d);
  if (x.getHours() >= 21) { x.setDate(x.getDate() + 1); x.setHours(9, 0, 0, 0); }
  else if (x.getHours() < 9) x.setHours(9, 0, 0, 0);
  return x;
}

/* ---------------- wording ---------------- */
const CARE = {
  cramps: 'A warm heat pack on your tummy or lower back, and a gentle stretch, can ease cramps.',
  backache: 'For an achy back: warmth, a slow stretch and a comfy position. Go easy today.',
  headache: 'Headachey? A big glass of water, a dim quiet spot and a little rest can help.',
  bloating: 'Feeling bloated? Warm drinks, small meals and a short walk can help things settle.',
  tender: 'Tender today? A soft, supportive top and a little warmth can make it comfier.',
  tired: 'Tired is real. An early night or a 20-minute rest is a good idea today.',
  nausea: 'Queasy? Small sips of water and plain snacks, and rest if you can.',
  cravings: 'Cravings are normal. A treat is fine, and a proper meal will keep you going too.',
  skin: 'Skin acting up? Gentle cleansing and no picking. It usually settles after a few days.',
  low: 'Feeling low is okay. Be as kind to yourself as you would be to a friend today. 💛',
  tense: 'On edge? Try three slow breaths: in for 4, out for 6. You’re doing fine.',
  angry: 'Grumpy days happen. A walk, music or a few minutes on your own can take the edge off.',
  sore: 'Sore today? Rest, warmth and something comfy. You don’t have to push through.',
  heavy: 'Heavy day: change pads or tampons regularly, drink water, and see a doctor if you soak through every hour or two.',
  general: 'Drink some water, eat something warm and take it easy if you can. You’re doing great.',
};
export function careTip(entry = {}) {
  if (entry.flow === 'heavy') return CARE.heavy;
  for (const s of entry.symptoms || []) if (CARE[s]) return CARE[s];
  if (entry.mood && CARE[entry.mood]) return CARE[entry.mood];
  return CARE.general;
}
const MISS = [
  ['misses you', 'Just checking in: are you okay? No need to log anything. I’m here whenever you want me. 💛'],
  ['is thinking of you', 'Hope you’re doing alright. If you need a calm minute, I saved you a cosy spot.'],
  ['says hi', 'It’s been a while! I’m not going anywhere. Come say hi whenever you like.'],
  ['sent you a hug', 'Big soft hug from me. Whatever you’re up to, I hope you’re being kind to yourself.'],
  ['is still here', 'Still keeping your corner warm. Pop in any time, even just to say hello.'],
  ['hopes you’re okay', 'Just wanted to say: I hope you’re okay. I’ll be right here if you ever need me. 🌸'],
];
const EDU_CARE = [
  'Cramps can spread to the back and thighs. A heat pack and a cup of tea say “I’ve got you”.',
  'Snapped at over something small? Stay calm, give a little space and check in kindly later.',
  'Asking “What would help right now?” beats guessing every time.',
  'Pain that stops her from school or work every month deserves a doctor. Gently encourage it.',
  'Very heavy bleeding with dizziness or weakness needs urgent medical help.',
  'Mood changes before a period come from hormones. Patience is a superpower.',
];

// the same words in the notification panel and in the app
const periodText = (n, your) => (n >= ASK_ENDED_FROM
  ? { phrase: `asks: has ${your} period ended?`, body: `Day ${n} today. Tap “It’s ended” if it’s over, or log today if it’s still here. 🌸` }
  : { phrase: `asks: is today Day ${n}?`, body: `If ${your} period’s still here, log Day ${n} in a tap. No rush. 🌸` });
const expectText = (k, est, male) => {
  const soon = k === 1 ? 'tomorrow-ish' : k === 7 ? 'in about a week' : `in about ${k} days`;
  return male
    ? { phrase: `says: her period might start ${soon}`, body: `Have a look at Today for how to get ready for her. It’s an estimate (${est.confidence}), so be gentle and patient. 💛` }
    : { phrase: `says: your period might start ${soon}`, body: `Have a look at Today: it’s an estimate (${est.confidence}). Pads and a heat pack ready? Log it when it starts. 🌸` };
};
/** The next period: the date she set herself comes first (1.0.8), else Puffkin's estimate (null before two periods). */
function nextUp(now, s, periods) {
  const est = estimate(periods);
  const ex = s.expected?.date && /^\d{4}-\d{2}-\d{2}$/.test(s.expected.date) && s.expected.date >= fmt(now) ? s.expected.date : null;
  return ex && ex !== est?.center ? { center: ex, confidence: `${s.settings?.gender === 'male' ? 'her' : 'your'} expected date` } : est;
}

/* ---------------- the plan ---------------- */
/**
 * Every notification that should be waiting right now, worked out from what's logged.
 * Pure (no plugin calls), exported for tests. Returns [{ id, kind, at: Date, title, body, mate, ask?, route }].
 */
export function plan(now = new Date(), s = store.get(), periods = getPeriods(s.days)) {
  const out = [];
  const nowMs = now.getTime();
  const settings = s.settings || {};
  const nt = s.notify || {};
  const male = settings.gender === 'male';
  const your = male ? 'her' : 'your';
  const add = (n) => { if (n.at.getTime() > nowMs) out.push(n); };
  const mateAt = (d) => themeById(activeThemeId(settings, d));
  const make = (id, kind, when, title, body, extra = {}) => {
    const t = mateAt(when);
    add({ id, kind, at: when, title: `${EMOJI[t.id] || ''} ${t.mate} ${title}`.trim(), phrase: title, body, mate: t.id, color: t.tokens.primary, route: '#/today', ...extra });
  };

  const last = periods[periods.length - 1];
  const log = nt.log && s.days[nt.log.iso] ? nt.log : null;

  // 1 + 2: a period that is still going (not marked ended, last logged day is Day 1–7)
  if (last && nt.ended !== last.start) {
    const lastDayN = diffDays(parse(last.start), parse(last.end)) + 1;
    // when she logged the last period day (16 h / 12 h are counted from it); otherwise that evening
    const base = log && log.iso === last.end ? log.at : at(last.end, 20).getTime();
    const first = quiet(new Date(base + 16 * H));
    // 1.0.8: the day number comes from the date the nudge arrives (it was wrong when a day was logged late),
    // and days are added on the calendar, so a clock change never moves a nudge into the quiet hours
    for (let k = 0, i = 0; k <= LAST_ASKED_DAY; k++) {
      const when = addDays(first, k);
      const n = diffDays(parse(last.start), when) + 1;
      if (n > LAST_ASKED_DAY) break;
      if (n <= lastDayN) continue;
      const ask = n >= ASK_ENDED_FROM;
      const { phrase, body } = periodText(n, your);
      make(IDS.period + i, 'period', when, phrase, body, { ask, start: last.start, day: n });
      i++;
    }
    // self-care tip, 12 h after logging a period day (only for the latest log, once)
    // not when she's filling in a day from the past
    if (log && log.iso === last.end && diffDays(parse(log.iso), new Date(log.at)) <= 1 && PERIOD_FLOWS.includes(s.days[log.iso]?.flow)) {
      make(IDS.care, 'care', quiet(new Date(log.at + 12 * H)), male ? 'has a tip to help her' : 'has a little care tip', careTip(s.days[log.iso]));
    }
  }

  // 3: once a day for the week before the estimated next period (needs two logged periods; owner, Dec 2026:
  //    "just before 1 week, a reminder once a day to have a look")
  const est = nextUp(now, s, periods);
  if (est) {
    for (let k = 7, i = 0; k >= 1; k--, i++) {
      const day = fmt(addDays(parse(est.center), -k));
      if (last && day <= last.end) continue;                 // a period is already logged by then
      const { phrase, body } = expectText(k, est, male);
      make(IDS.expect + i, 'expect', at(day, 10), phrase, body);
    }
  }

  // 4: missing you, 30 days after the app was last opened, monthly, 6 at most
  const seen = nt.seen || nowMs;
  for (let k = 1; k <= 6; k++) {
    const when = new Date(seen + k * 30 * DAY); when.setHours(11, 0, 0, 0);
    const [t, b] = MISS[k - 1];
    make(IDS.miss + k - 1, 'miss', when, t, b);
  }

  // 5: guys, monthly partner education (anchored to a fixed day so opening the app doesn't push it back)
  if (male) {
    const anchor = nt.edu || fmt(now);
    const acad = academyProgress();
    const unfinished = acad.points < acad.max;
    for (let k = 1, i = 0; k <= 12 && i < 6; k++) {
      const when = at(fmt(addDays(parse(anchor), 30 * k)), 18);
      if (when.getTime() <= nowMs) continue;
      if (when.getTime() > seen + 181 * DAY) break;         // no activity for 6 months: stop
      const next = LEVELS.find((l) => (acad.a[l.id] || 0) < l.qs.length);
      // each month keeps its own id, so opening the app never replaces a note still waiting in the panel (1.0.12)
      make(IDS.edu + ((k - 1) % 10), 'edu', when,
        unfinished ? 'has a Partner Academy question for you' : 'has a care tip for you',
        unfinished ? `${next ? next.title.replace(' · ', ': ') : 'The Partner Academy'} is waiting. A few quick questions on how to really help. 💪`
          : EDU_CARE[(k - 1) % EDU_CARE.length],
        { route: '#/guide/partners' });
      i++;
    }
  }
  return out;
}

/* ---------------- a reminder she tapped ---------------- */
const KEEP = DAY; // how long the mate keeps it as the last suggestion
/**
 * What a reminder says right now, or null when it no longer applies (the day is logged, the period has ended, the
 * date moved on). Tapped a day late, it asks about today, not about yesterday. Pure, exported for tests.
 */
export function noteNow(n, now = new Date(), s = store.get(), periods = getPeriods(s.days)) {
  if (!n) return null;
  const male = s.settings?.gender === 'male', last = periods[periods.length - 1], today = fmt(now);
  if (n.kind === 'period') {
    if (!last || (n.start && n.start !== last.start) || s.notify?.ended === last.start) return null;
    const day = diffDays(parse(last.start), parse(today)) + 1;
    if (day < 1 || day > LAST_ASKED_DAY || PERIOD_FLOWS.includes(s.days[today]?.flow)) return null;
    return { kind: 'period', day, ask: day >= ASK_ENDED_FROM, ...periodText(day, male ? 'her' : 'your') };
  }
  if (n.kind === 'expect') {
    const est = nextUp(now, s, periods), k = est ? diffDays(parse(today), parse(est.center)) : 0;
    if (k < 1 || k > 7 || (last && today <= last.end)) return null;
    return { kind: 'expect', ...expectText(k, est, male) };
  }
  return n.phrase || n.body ? { kind: n.kind, phrase: n.phrase || '', body: n.body || '' } : null;
}
/** The reminder the mate still keeps as the last suggestion, if any. */
export function keptNote(now = new Date()) {
  const n = store.get().notify?.note;
  return n && now.getTime() - n.at < KEEP ? noteNow(n, now) : null;
}

const show = (note) => document.dispatchEvent(new CustomEvent('puffkin:note', { detail: note }));
/** Go to a page, and draw it again if she is already there. */
function go(route) {
  if ((location.hash || '#/today') === route) window.dispatchEvent(new Event('hashchange'));
  else location.hash = route;
}
function onTap(ev) {
  const n = ev?.notification || {}, x = n.extra || {}, s = store.get();
  // When Android restarts a closed app it hands the last tap over again. Only the first time counts, or an old
  // "It's ended" could undo a newer one and an old Academy note would keep opening its page (1.0.12).
  const key = `${n.id}|${n.schedule?.at || ''}`;
  if (s.notify.opened === key) return;
  const male = s.settings.gender === 'male', kind = x.kind || 'care';
  if (kind === 'period') call('removeDeliveredNotificationsById', { ids: ids(IDS.period) }).catch(() => {}); // older ones are out of date
  if (ev.actionId === 'ended' && x.start) {
    const p = getPeriods().find((q) => q.start <= x.start && q.end >= x.start);
    store.setNote(null, key);
    if (p) { store.markEnded(p.start); syncReminder(); }
    go('#/today');
    show({ kind: 'done', phrase: 'says: got it, marked as ended', body: male ? 'I’ll share how to help her tomorrow. 💛' : 'I’ll share some aftercare tomorrow. 🌸' });
    return;
  }
  const raw = { kind, start: x.start || null, phrase: x.phrase || String(n.title || '').replace(/^\P{L}+/u, ''), body: String(n.body || ''), at: Date.now() };
  const now = noteNow(raw);
  store.setNote(now ? raw : null, key);
  go(x.route || '#/today');
  if (now && ev.actionId === 'going') show({ kind: 'period', day: now.day, phrase: 'says: okay, still here', body: `Want to log Day ${now.day}? No rush. 🌸` });
  else show(now || { kind: 'done', phrase: 'says: you’re all caught up', body: 'That reminder was from earlier. Nothing to do now. 🌸' });
}

/* ---------------- plugin side ---------------- */
const call = (method, opts = {}) => {
  try { return window.Capacitor.nativePromise('LocalNotifications', method, opts); }
  catch (e) { return Promise.reject(e); }
};
let asked = false, ready = null;

function setup() {
  if (ready) return ready;
  ready = (async () => {
    // Private on the lock screen: "Contents hidden" unless the phone is unlocked (visibility 0 = private).
    await call('createChannel', { id: 'puffkin', name: 'Gentle notifications', description: 'Kind reminders from your Puffkin mate. Made on this phone.', importance: 3, visibility: 0, vibration: true }).catch(() => {});
    await call('registerActionTypes', { types: [{ id: 'PERIOD_END', actions: [{ id: 'ended', title: 'It’s ended' }, { id: 'going', title: 'Still going' }] }] }).catch(() => {});
    try { window.Capacitor.addListener('LocalNotifications', 'localNotificationActionPerformed', onTap); } catch { /* old shell */ }
  })();
  return ready;
}

/** Rebuild the whole schedule from what's logged. Safe to call often: calls that arrive while one is
 *  running are folded into a single follow-up run, so two passes never overlap. */
let running = null, again = false;
export function syncReminder() {
  if (!IS_APP || !window.Capacitor) return Promise.resolve();
  if (running) { again = true; return running; }
  running = (async () => {
    do { again = false; await syncOnce(); } while (again);
  })().finally(() => { running = null; });
  return running;
}

async function syncOnce() {
  try {
    await setup();
    await call('cancel', { notifications: ALL_IDS.map((id) => ({ id })) });
    // a question she has already answered in the app doesn't stay in the notification panel (1.0.12)
    if (!noteNow({ kind: 'period' })) await call('removeDeliveredNotificationsById', { ids: ids(IDS.period) }).catch(() => {});
    if (!noteNow({ kind: 'expect' })) await call('removeDeliveredNotificationsById', { ids: ids(IDS.expect) }).catch(() => {});
    if (!store.get().settings.reminders) return;
    const s = store.get();
    if (s.settings.gender === 'male' && !s.notify.edu) store.setEduAnchor(fmt(new Date()));
    if (!s.settings.onboarded) return;                       // not before the welcome is done
    const list = plan();
    if (!list.length) return;
    // Only ask for permission once there is something she'd want (a log, an estimate, or a guy's academy note),
    // never for the "missing you" note alone.
    const wanted = list.some((n) => n.kind !== 'miss');
    let perm = await call('checkPermissions');
    if (perm?.display !== 'granted' && !asked && wanted) { asked = true; perm = await call('requestPermissions'); }
    if (perm?.display !== 'granted') return;
    await call('schedule', {
      notifications: list.map((n) => ({
        id: n.id, title: n.title, body: n.body, channelId: 'puffkin',
        largeBody: n.body, // the whole text when it's pulled open; it used to be cut off after one line (1.0.12)
        schedule: { at: n.at.toISOString(), allowWhileIdle: true },
        // Never ask for an exact alarm. The plugin's default (exact) opens Android's "Alarms & reminders"
        // screen whenever that permission is missing, and Puffkin removes it on purpose (manifest), so the
        // screen opened again every time the app came back: a loop (1.0.0 code 2, testers 26 Nov 2026).
        // Gentle reminders don't need to-the-minute timing; an inexact alarm may drift a few minutes.
        isExactNotification: false,
        smallIcon: 'ic_stat_puffkin', largeIcon: `mate_${n.mate}`, iconColor: n.color,
        actionTypeId: n.ask ? 'PERIOD_END' : undefined,
        extra: { route: n.route, start: n.start || null, kind: n.kind, phrase: n.phrase },
        autoCancel: true,
      })),
    });
  } catch { /* plugin missing (old app) or permission denied: just no notifications */ }
}

/** Ask Android for notification permission now (the card on the very first screen). Returns true if allowed. */
export async function askPermission() {
  if (!IS_APP || !window.Capacitor) return false;
  try {
    await setup();
    let perm = await call('checkPermissions');
    if (perm?.display !== 'granted') { asked = true; perm = await call('requestPermissions'); }
    return perm?.display === 'granted';
  } catch { return false; }
}

/** Is it allowed already? (Android 12 and older allow notifications without asking.) */
export async function hasPermission() {
  try { return (await call('checkPermissions'))?.display === 'granted'; } catch { return false; }
}

/** App opened or back in front: remember it (the "missing you" clock) and rebuild the plan. */
export function initNotifications() {
  if (!IS_APP) return;
  const seen = () => { store.markSeen(); syncReminder(); };
  seen();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) seen(); });
}
