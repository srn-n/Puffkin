// Period-day reminders (1.8.0), Android app only.
//
// While a period is going (her last logged period day is today or yesterday), Puffkin keeps ONE local
// notification scheduled for midday of the next day she hasn't logged: "Day 3? Log today in a tap."
// Logging that day moves it on to the following day; logging a day without bleeding (or turning the
// setting off) cancels it. After day 10 of a period it stops. Kind wording, no streaks, no guilt.
//
// Everything happens on the phone through Capacitor's LocalNotifications plugin. No internet, no server.
// Android asks once for the notification permission, the first time a reminder is needed.
// On the website there are no notifications; the Today screen's gentle "log today?" nudge covers it.
import { IS_APP } from './platform.js';
import { store, getPeriods, todayIso, parse, addDays, fmt, diffDays } from './store.js';
import { themeById, activeThemeId } from './themes.js';

const ID = 4101;          // the one reminder we ever schedule
const MAX_DAY = 10;       // no reminders past day 10 of a period
const call = (method, opts = {}) => {
  try { return window.Capacitor.nativePromise('LocalNotifications', method, opts); }
  catch (e) { return Promise.reject(e); }
};

/** What to schedule right now, or null. Exported for tests. */
export function nextReminder(now = new Date(), periods = getPeriods(), days = store.get().days) {
  const last = periods[periods.length - 1];
  if (!last) return null;
  const today = fmt(now);
  const gap = diffDays(parse(last.end), parse(today));          // 0 = logged today, 1 = logged yesterday
  if (gap < 0 || gap > 1) return null;                          // period over (or a future date)
  const target = gap === 0 ? fmt(addDays(parse(today), 1)) : today;
  if (days[target]) return null;                                // already logged that day
  const n = diffDays(parse(last.start), parse(target)) + 1;
  if (n > MAX_DAY) return null;
  const at = parse(target); at.setHours(12, 0, 0, 0);           // midday: half the day without a log
  if (at <= now) return null;
  return { day: target, n, at };
}

let asked = false;
export async function syncReminder() {
  if (!IS_APP || !window.Capacitor) return;
  try {
    await call('cancel', { notifications: [{ id: ID }] });
    if (!store.get().settings.reminders) return;
    const r = nextReminder();
    if (!r) return;
    let perm = await call('checkPermissions');
    if (perm?.display !== 'granted' && !asked) { asked = true; perm = await call('requestPermissions'); }
    if (perm?.display !== 'granted') return;
    const t = themeById(activeThemeId(store.get().settings, r.at));
    await call('schedule', {
      notifications: [{
        id: ID,
        title: `${t.mate}: is today Day ${r.n}?`,
        body: 'If your period’s still here, log it in a tap. No rush. 🌸',
        schedule: { at: r.at.toISOString(), allowWhileIdle: true },
        isExactNotification: false,   // inexact is fine for a gentle reminder, and needs no alarm permission
        smallIcon: 'ic_stat_puffkin',
        iconColor: '#B5530F',
        autoCancel: true,
      }],
    });
  } catch { /* plugin missing (old app) or permission denied: just no reminder */ }
}
