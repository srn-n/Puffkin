// Period-day reminder timing (js/reminders.js nextReminder), plain Node, no browser.
// Usage: node tests/reminders.mjs
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = {}; globalThis.document = { documentElement: { dataset: {} } };
const { nextReminder } = await import('../js/reminders.js');
const P = (start, end) => [{ start, end, days: [], length: 0 }];
const now = new Date(2026, 10, 17, 9, 0); // Tue 17 Nov 2026, 09:00
let ok = 0, n = 0;
const check = (name, cond, extra = '') => { n++; if (cond) ok++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`); };
const at = (r) => r && `${r.day} Day ${r.n} ${r.at.getHours()}:00`;
let r = nextReminder(now, P('2026-11-16', '2026-11-17'), { '2026-11-16': {}, '2026-11-17': {} });
check('Logged today (Day 2) → reminder tomorrow at midday for Day 3', at(r) === '2026-11-18 Day 3 12:00', at(r));
r = nextReminder(now, P('2026-11-15', '2026-11-16'), { '2026-11-16': {} });
check('Logged yesterday, not yet today (9am) → today at midday', at(r) === '2026-11-17 Day 3 12:00', at(r));
check('Logged yesterday, already past midday → nothing', !nextReminder(new Date(2026, 10, 17, 15), P('2026-11-15', '2026-11-16'), {}));
check('Period ended days ago → nothing', !nextReminder(now, P('2026-11-10', '2026-11-14'), {}));
check('Past Day 10 → nothing', !nextReminder(now, P('2026-11-08', '2026-11-17'), {}));
check('Next day already logged → nothing', !nextReminder(now, P('2026-11-16', '2026-11-17'), { '2026-11-18': {} }));
check('No periods → nothing', !nextReminder(now, [], {}));
console.log(`\n${ok}/${n} passed`);
process.exit(ok === n ? 0 : 1);
