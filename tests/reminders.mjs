// Gentle notification plan (js/reminders.js plan), plain Node, no browser.
// Usage: node tests/reminders.mjs
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const noop = () => {};
const el = () => ({ classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, style: { setProperty: noop }, dataset: {}, setAttribute: noop, appendChild: noop, addEventListener: noop });
globalThis.window = { addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop }), location: { hash: '' } };
globalThis.document = { documentElement: el(), body: el(), addEventListener: noop, createElement: el, querySelector: () => null, querySelectorAll: () => [], hidden: false };
const { plan, careTip, IDS, noteNow } = await import('../js/reminders.js');
const { getPeriods, fmt, parse, addDays } = await import('../js/store.js');

const H = 3600e3, DAY = 24 * H;
let ok = 0, n = 0;
const check = (name, cond, extra = '') => { n++; if (cond) ok++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`); };
const base = (over = {}) => ({
  days: {}, play: { academy: {} },
  settings: { onboarded: true, reminders: true, gender: 'female', themeMode: 'daily', theme: 'mochi' },
  notify: { seen: 0, log: null, ended: null, edu: null }, ...over,
});
const days = (start, count, extra = {}) => {
  const d = {};
  for (let i = 0; i < count; i++) d[fmt(addDays(parse(start), i))] = { flow: i ? 'medium' : 'heavy', symptoms: [], mood: null, note: '', ...(i === count - 1 ? extra : {}) };
  return d;
};
const kinds = (list, k) => list.filter((x) => x.kind === k);
const hhmm = (d) => `${fmt(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

// --- 1. period days: logged Day 1 at 08:00 → 16 h later, then daily, Days 2..7 = 6 nudges
{
  const now = new Date(2026, 10, 20, 8, 0);
  const s = base({ days: days('2026-11-20', 1), notify: { seen: now.getTime(), log: { iso: '2026-11-20', at: now.getTime() }, ended: null, edu: null } });
  const p = kinds(plan(now, s, getPeriods(s.days)), 'period');
  check('Logged Day 1 → 6 nudges (Days 2–7)', p.length === 6, p.map((x) => x.day).join(','));
  check('First nudge 16 h after the log, moved out of quiet hours (8 am + 16 h = midnight → 9 am)', p[0] && hhmm(p[0].at) === '2026-11-21 09:00', p[0] && hhmm(p[0].at));
  check('Then one a day', p[1] && p[1].at.getTime() - p[0].at.getTime() === DAY);
  check('Days 2–4 ask to log, Days 5–7 ask "has it ended?" with buttons', p.slice(0, 3).every((x) => !x.ask) && p.slice(3).every((x) => x.ask && /ended/.test(x.title)), p.map((x) => x.ask ? 'A' : 'L').join(''));
}
{
  const now = new Date(2026, 10, 22, 21, 0);
  const s = base({ days: days('2026-11-20', 3), notify: { seen: now.getTime(), log: { iso: '2026-11-22', at: now.getTime() }, ended: null, edu: null } });
  const p = kinds(plan(now, s, getPeriods(s.days)), 'period');
  check('Logged at 9 pm → +16 h = 1 pm next day (not in quiet hours)', p[0] && hhmm(p[0].at) === '2026-11-23 13:00', p[0] && hhmm(p[0].at));
  check('Logged up to Day 3 → exactly 4 nudges (Days 4–7)', p.length === 4 && p[0].day === 4 && p[3].day === 7, p.map((x) => x.day).join(','));
}
{
  const now = new Date(2026, 10, 27, 9, 0);
  const s = base({ days: days('2026-11-20', 8), notify: { seen: now.getTime(), log: { iso: '2026-11-27', at: now.getTime() }, ended: null, edu: null } });
  check('Logged Day 8 (past 7) → still counts, but no more nudges', kinds(plan(now, s, getPeriods(s.days)), 'period').length === 0 && getPeriods(s.days).slice(-1)[0].length === 8);
}
{
  const now = new Date(2026, 10, 24, 9, 0);
  const s = base({ days: days('2026-11-20', 5), notify: { seen: now.getTime(), log: { iso: '2026-11-24', at: now.getTime() }, ended: '2026-11-20', edu: null } });
  check('Marked "ended" → no period nudges and no care tip', !kinds(plan(now, s, getPeriods(s.days)), 'period').length && !kinds(plan(now, s, getPeriods(s.days)), 'care').length);
}
{
  // away: logged Day 2 a long time ago → the old nudges are in the past, nothing new about that period
  const now = new Date(2027, 0, 30, 9, 0);
  const s = base({ days: days('2026-11-20', 2), notify: { seen: new Date(2026, 10, 21).getTime(), log: { iso: '2026-11-21', at: new Date(2026, 10, 21, 9).getTime() }, ended: null, edu: null } });
  check('Away for months → no late period nudges fire', kinds(plan(now, s, getPeriods(s.days)), 'period').length === 0);
}

// --- 2. self-care tip 12 h after logging a period day, matching what was logged
{
  const now = new Date(2026, 10, 20, 8, 0);
  const s = base({ days: days('2026-11-20', 1, { flow: 'medium', symptoms: ['cramps'] }), notify: { seen: now.getTime(), log: { iso: '2026-11-20', at: now.getTime() }, ended: null, edu: null } });
  const c = kinds(plan(now, s, getPeriods(s.days)), 'care');
  check('Care tip 12 h after the log', c.length === 1 && c[0].at.getTime() === now.getTime() + 12 * H, c[0] && hhmm(c[0].at));
  check('Care tip fits what she logged (cramps → heat pack)', c[0] && /heat pack/.test(c[0].body));
  check('Heavy flow tip mentions seeing a doctor', /doctor/.test(careTip({ flow: 'heavy' })));
  check('Low mood tip is kind', /kind/.test(careTip({ flow: 'light', mood: 'low' })));
  check('No care tip for a non-period log', !kinds(plan(now, base({ days: { '2026-11-20': { flow: null, symptoms: ['headache'], mood: null, note: '' } }, notify: { seen: now.getTime(), log: { iso: '2026-11-20', at: now.getTime() } } }), getPeriods({ '2026-11-20': { flow: null, symptoms: ['headache'] } })), 'care').length);
}

// --- 3. next-period heads-up: the 7 days before the estimate, one a day
{
  const d = { ...days('2026-09-01', 5), ...days('2026-09-29', 5), ...days('2026-10-27', 5) }; // 28-day cycles → next ≈ 24 Nov
  const now = new Date(2026, 10, 10, 9, 0);
  const s = base({ days: d, notify: { seen: now.getTime(), log: null, ended: '2026-10-27', edu: null } });
  const e = kinds(plan(now, s, getPeriods(d)), 'expect');
  check('Estimate known → 7 heads-ups, one a day for the week before it', e.length === 7 && fmt(e[0].at) === '2026-11-17' && fmt(e[6].at) === '2026-11-23' && e.every((x) => x.at.getHours() === 10), e.map((x) => fmt(x.at)).join(','));
  const one = { ...days('2026-10-27', 5) };
  check('Only one period logged → no estimate, no heads-up', kinds(plan(now, base({ days: one, notify: { seen: now.getTime() } }), getPeriods(one)), 'expect').length === 0);
  const exS = base({ days: one, expected: { date: '2026-11-28', setAt: '2026-11-10' }, notify: { seen: now.getTime() } });
  const ee = kinds(plan(now, exS, getPeriods(one)), 'expect');
  check('Only an expected date set → 7 heads-ups before it', ee.length === 7 && fmt(ee[0].at) === '2026-11-21' && fmt(ee[6].at) === '2026-11-27', ee.map((x) => fmt(x.at)).join(','));
  const late = new Date(2026, 10, 26, 9, 0);
  check('Past the estimated date → nothing more (no nagging)', kinds(plan(late, { ...s, notify: { ...s.notify, seen: late.getTime() } }, getPeriods(d)), 'expect').length === 0);
}

// --- 4. missing you: 30 days after the app was last opened, monthly, 6 at most
{
  const now = new Date(2026, 10, 25, 9, 0);
  const s = base({ notify: { seen: now.getTime(), log: null, ended: null, edu: null } });
  const m = kinds(plan(now, s, []), 'miss');
  check('Missing-you: 6 notes, 30 days apart, starting 30 days after last open', m.length === 6 && Math.round((m[0].at - now) / DAY) === 30 && Math.round((m[5].at - now) / DAY) === 180, m.map((x) => fmt(x.at)).join(','));
  check('Missing-you is kind, not guilt', m.every((x) => !/forgot|streak|lost|should/i.test(x.body)));
}

// --- 5. guys: monthly Partner Academy notes
{
  const now = new Date(2026, 10, 25, 9, 0);
  const guy = base({ settings: { onboarded: true, reminders: true, gender: 'male', themeMode: 'daily' }, notify: { seen: now.getTime(), log: null, ended: null, edu: '2026-11-25' } });
  const e = kinds(plan(now, guy, []), 'edu');
  check('Guy, academy not finished → monthly invite (6 within 6 months)', e.length === 6 && /Academy|Level/.test(e[0].body) && e[0].route === '#/guide/partners', e.length);
  const girl = base({ notify: { seen: now.getTime() } });
  check('Not a guy → no academy notes', kinds(plan(now, girl, []), 'edu').length === 0);
}

// --- every notification: mate picture of the day, unique ids inside each kind's block
{
  const now = new Date(2026, 10, 20, 8, 0);
  const s = base({ days: days('2026-11-20', 1, { symptoms: ['cramps'] }), notify: { seen: now.getTime(), log: { iso: '2026-11-20', at: now.getTime() }, ended: null, edu: null } });
  const all = plan(now, s, getPeriods(s.days));
  check('Every notification has a mate picture', all.every((x) => /^(mochi|pudding|bingsu|macaron|dango|mallow|yuzu)$/.test(x.mate)));
  const wed = all.find((x) => x.at.getDay() === 6);
  check('Picture and name are the mate "on" the day it arrives', all.every((x) => x.title.includes({ 1: 'Mochi', 2: 'Taffy', 3: 'Waffle', 4: 'Truffle', 5: 'Fudge', 6: 'Sweetpea', 0: 'Sunny' }[x.at.getDay()])), wed && wed.title);
  check('Nothing ever lands in quiet hours (9 pm–9 am)', all.every((x) => x.at.getHours() >= 9 && x.at.getHours() < 21), all.map((x) => x.at.getHours()).join(','));
  check('Ids unique', new Set(all.map((x) => x.id)).size === all.length && all.every((x) => x.id >= IDS.period && x.id < IDS.edu + 10));
}

// --- 1.0.12: what a tapped reminder says, worked out again for the moment it is tapped
{
  const day = (f = 'medium') => ({ flow: f, symptoms: [], mood: null, note: '' });
  const s = base({ days: { '2026-11-20': day(), '2026-11-21': day() }, notify: { seen: 0 } });
  const at = (d, h = 10) => new Date(2026, 10, d, h);
  const n = { kind: 'period', start: '2026-11-20' };
  const now = (d, st = s, h) => noteNow(n, at(d, h), st, getPeriods(st.days));
  const planned = plan(at(21, 8), base({ days: { '2026-11-20': day() }, notify: { seen: 0, log: { iso: '2026-11-20', at: at(20, 12).getTime() } } }), getPeriods({ '2026-11-20': day() })).find((x) => x.kind === 'period' && x.day === 3);
  check('Tapped on its day: the same words as in the panel', planned && now(22).phrase === planned.phrase && now(22).body === planned.body, now(22)?.phrase);
  check('Tapped two days late: asks about today, not about then', now(24).day === 5 && now(24).ask && /Day 5 today/.test(now(24).body), now(24)?.body);
  check('Logged today → nothing left to ask', now(21) === null);
  check('Past Day 7 → nothing left to ask', now(27) === null);
  check('Marked ended → nothing left to ask', now(22, { ...s, notify: { ...s.notify, ended: '2026-11-20' } }) === null);
  const newer = { ...s, days: { ...s.days, '2026-12-18': day() } };
  check('A question about an older period is dropped', noteNow(n, new Date(2026, 11, 19, 10), newer, getPeriods(newer.days)) === null);
  const e = base({ expected: { date: '2026-11-28', setOn: '2026-11-20' }, notify: { seen: 0 } });
  const ex = (d, st = e) => noteNow({ kind: 'expect' }, at(d), st, getPeriods(st.days));
  check('Heads-up tapped later counts the days again', /about 6 days/.test(ex(22).phrase) && /tomorrow-ish/.test(ex(27).phrase), `${ex(22)?.phrase} / ${ex(27)?.phrase}`);
  check('Heads-up on or after the date → dropped (no nagging)', ex(28) === null && ex(30) === null);
  check('A care tip is said as it was', noteNow({ kind: 'care', phrase: 'has a little care tip', body: 'Rest.' }, at(22), s, []).body === 'Rest.');
}
{
  // opening the app must not replace the monthly note that is still waiting (it used to take the next month's id)
  const g = (now) => plan(now, base({ settings: { onboarded: true, reminders: true, gender: 'male', themeMode: 'daily', theme: 'mochi' }, notify: { seen: now.getTime(), edu: '2026-01-01' } }), []).filter((x) => x.kind === 'edu').map((x) => x.id);
  const first = g(new Date(2026, 0, 2, 10))[0], after = g(new Date(2026, 1, 1, 10));
  check('Academy note: next months never reuse the id of the one waiting', !after.includes(first) && new Set(after).size === after.length, `${first} / ${after.join(',')}`);
}

// --- Android side: never an exact alarm (that opened "Alarms & reminders" in a loop), and syncs never overlap
{
  const calls = [];
  const realNow = Date.now();
  const state = { settings: { onboarded: true, reminders: true, gender: 'female', themeMode: 'daily', theme: 'mochi' },
    days: { [fmt(new Date(realNow))]: { flow: 'heavy', symptoms: [], mood: null, note: '' } },
    notify: { seen: realNow, log: { iso: fmt(new Date(realNow)), at: realNow }, ended: null, edu: null } };
  const native = {
    isNativePlatform: () => true,
    addListener: noop,
    nativePromise: async (plugin, method, opts) => {
      calls.push({ method, opts });
      await new Promise((r) => setTimeout(r, 5));
      if (method === 'checkPermissions' || method === 'requestPermissions') return { display: 'granted' };
      return {};
    },
  };
  const mod = await import('../js/reminders.js?app=' + Date.now()).catch(() => null);
  // reminders.js reads IS_APP at import; load a fresh copy with the bridge present
  globalThis.window.Capacitor = native;
  globalThis.localStorage.getItem = () => JSON.stringify(state);
  const plat = await import('../js/platform.js?app=1');
  const store2 = await import('../js/store.js?app=1');
  check('Test harness sees the app platform', plat.IS_APP === true);
  const src = (await import('node:fs')).readFileSync(new URL('../js/reminders.js', import.meta.url), 'utf8')
    .replaceAll("'./platform.js'", "'./platform.js?app=1'").replaceAll("'./store.js'", "'./store.js?app=1'");
  const url = 'data:text/javascript;base64,' + Buffer.from(src.replace(/from '\.\/(\w+)\.js(\?app=1)?'/g, (m, f, q) => `from '${new URL('../js/' + f + '.js' + (q || ''), import.meta.url)}'`)).toString('base64');
  const app = await import(url);
  await Promise.all([app.syncReminder(), app.syncReminder(), app.syncReminder()]);
  const sched = calls.filter((c) => c.method === 'schedule');
  const list = sched.flatMap((c) => c.opts.notifications);
  check('Android: notifications are scheduled', list.length > 0, String(list.length));
  check('Android: no notification asks for an exact alarm (no "Alarms & reminders" screen)', list.every((x) => x.isExactNotification === false));
  check('Android: three quick syncs → at most two passes, never overlapping', sched.length <= 2 && sched.length >= 1, String(sched.length));
  void mod; void store2;
}

console.log(`\n${ok}/${n} passed`);
process.exit(ok === n ? 0 : 1);
