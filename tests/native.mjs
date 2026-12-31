// Android-app behaviour that a browser can check, with a stand-in for Capacitor's bridge:
// the Back button (js/native.js) and the safe-area insets (css "v1.4 — safe areas").
// Usage: npm run start:app   (serves dist/ on :8766, in another terminal)
//        node tests/native.mjs [baseUrl]
import { createRequire } from 'module';
import { readFileSync } from 'fs';
const pw = createRequire(import.meta.url)('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8766/';

const results = [];
const check = (name, ok, extra = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`); };

const browser = await pw.chromium.launch();
async function open({ onboarded = true, insets = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(([onb, ins]) => {
    try { sessionStorage.setItem('puffkin.splash', '1'); } catch (e) {}
    if (onb && !localStorage.getItem('puffkin.v1')) localStorage.setItem('puffkin.v1', JSON.stringify({ settings: { onboarded: true, vibe: 'engaging', sound: { on: false } } }));
    // stand-in for the Capacitor bridge
    window.__calls = []; window.__back = null;
    window.Capacitor = {
      isNativePlatform: () => true,
      nativePromise: (p, m, o) => { window.__calls.push(`${p}.${m}`); return Promise.resolve({}); },
      addListener: (p, ev, fn) => { if (p === 'App' && ev === 'backButton') window.__back = fn; return { remove() {} }; },
    };
    if (ins) document.addEventListener('DOMContentLoaded', () => {
      for (const [k, v] of Object.entries(ins)) document.documentElement.style.setProperty(`--safe-area-inset-${k}`, v);
    });
  }, [onboarded, insets]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return { ctx, page, errors };
}
const back = async (page) => { await page.evaluate(() => window.__back && window.__back({ canGoBack: true })); await page.waitForTimeout(350); };
const hash = (page) => page.evaluate(() => location.hash);

/* ---------- Back button ---------- */
{
  const { ctx, page, errors } = await open();
  await page.goto(BASE + '#/today');
  await page.waitForTimeout(600);
  check('App mode: html.native set', await page.evaluate(() => document.documentElement.classList.contains('native')));
  check('Back listener registered', await page.evaluate(() => typeof window.__back === 'function'));

  // 1.8.0: Back returns to the page she came from; main tabs go to Today
  const go = async (h) => { await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(300); };
  const steps = [
    [['#/more', '#/guide/partners'], '#/more'],          // More → Partners → Back → More (Notion)
    [['#/more', '#/settings', '#/about'], '#/settings'], // Settings → About → Back → Settings (Notion)
    [[], '#/more'],                                      // …and once more → More
    [['#/more', '#/guide', '#/guide/partners'], '#/guide'],
    [['#/play', '#/play/cozy'], '#/play'],
    [[], '#/today'],                                     // Play is a main tab → Today
    [['#/tracker', '#/tracker/insights'], '#/tracker'],
    [['#/more'], '#/today'],
  ];
  for (const [path, to] of steps) {
    for (const h of path) await go(h);
    const from = await hash(page);
    await back(page);
    check(`Back from ${from} (after ${path.join(' → ') || 'previous'}) goes to ${to}`, (await hash(page)) === to, await hash(page));
  }
  const len = await page.evaluate(() => history.length);
  await page.evaluate((h) => { location.hash = h; }, '#/play/cozy');
  await page.waitForTimeout(300);
  await back(page);
  check('Back replaces history (no growing back-stack)', (await page.evaluate(() => history.length)) === len + 1);

  await page.evaluate(() => { location.hash = '#/today'; });
  await page.waitForTimeout(350);
  await page.evaluate(() => { window.__calls.length = 0; });
  await back(page);
  check('Back on Today minimizes the app', (await page.evaluate(() => window.__calls)).includes('App.minimizeApp'));
  check('…and stays on Today', (await hash(page)) === '#/today');

  // an open sheet closes first
  await page.evaluate(() => { location.hash = '#/settings'; });
  await page.waitForTimeout(500);
  const opened = await page.evaluate(() => {
    const d = document.createElement('dialog'); d.id = 'probe'; document.body.append(d); d.showModal(); return d.open;
  });
  await back(page);
  check('Back closes an open dialog first', opened && !(await page.evaluate(() => document.getElementById('probe').open)));
  check('…without leaving the page', (await hash(page)) === '#/settings');
  check('No page errors (Back)', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ---------- Back with no history (opened straight on a page) ---------- */
for (const [start, to] of [['#/guide/partners', '#/more'], ['#/products', '#/more'], ['#/about', '#/more'], ['#/guide/cramps', '#/guide']]) {
  const { ctx, page } = await open();
  await page.goto(BASE + start);
  await page.waitForTimeout(500);
  await back(page);
  check(`Fresh ${start} → Back → ${to}`, (await hash(page)) === to, await hash(page));
  await ctx.close();
}

/* ---------- onboarding: Back steps back, never dismisses ---------- */
{
  const { ctx, page } = await open({ onboarded: false });
  await page.goto(BASE);
  await page.click('dialog[open] [data-act="no"]', { timeout: 6000 }).catch(() => {}); // the reminders card comes first (1.0.9)
  await page.waitForSelector('dialog.onboard[open]');
  await page.waitForTimeout(500);
  const title1 = await page.textContent('#ob-title');
  await page.click('[data-next]');
  await page.waitForTimeout(400);
  await back(page);
  check('Onboarding: Back steps back', (await page.textContent('#ob-title')) === title1);
  check('Onboarding: still open', await page.evaluate(() => !!document.querySelector('dialog.onboard[open]')));
  await page.evaluate(() => { window.__calls.length = 0; });
  await back(page);
  check('Onboarding first step: Back minimizes, dialog stays', (await page.evaluate(() => window.__calls)).includes('App.minimizeApp') && await page.evaluate(() => !!document.querySelector('dialog.onboard[open]')));
  await ctx.close();
}

/* ---------- app only: smaller page characters and lighter headings (Notion 14 Nov) ---------- */
{
  const { ctx, page } = await open();
  await page.setViewportSize({ width: 360, height: 720 });
  await page.goto(BASE + '#/tracker');
  await page.waitForTimeout(800);
  const m = await page.evaluate(() => ({
    mate: document.querySelector('[data-cal-mate]').getBoundingClientRect().width,
    corner: (() => { const a = document.querySelector('[data-cal-mate]').getBoundingClientRect(), h = document.querySelector('.page-head').getBoundingClientRect(); return Math.abs(a.top - h.top) < 4 && Math.abs(a.right - h.right) < 4; })(),
    h1: getComputedStyle(document.querySelector('main h1')).fontWeight,
  }));
  check('App: tracker mate is small, in the top-right corner', m.mate <= 48 && m.corner, JSON.stringify(m));
  check('App: page headings are lighter', Number(m.h1) <= 500, `weight ${m.h1}`);
  await page.goto(BASE + '#/guide');
  await page.waitForTimeout(800);
  const g = await page.evaluate(() => {
    const m = document.querySelector('.guide-intro .mate'), c = document.querySelector('.guide-intro').getBoundingClientRect();
    const t = document.querySelector('.guide-intro p, .guide-intro strong').getBoundingClientRect();
    return { hidden: !m || getComputedStyle(m).display === 'none', textLeft: t.left - c.left, textWidth: t.width / c.width };
  });
  check('App: Guide intro has no mate, text uses the full width', g.hidden && g.textLeft < 30 && g.textWidth > 0.8, JSON.stringify(g));
  await page.goto(BASE + '#/settings');
  await page.waitForTimeout(800);
  const st = await page.evaluate(() => getComputedStyle(document.querySelector('.theme-detail > .mate')).display);
  check('App: Settings mate card has no character', st === 'none', st);
  await page.goto(BASE + '#/tracker/insights');
  await page.waitForTimeout(800);
  const ins = await page.evaluate(() => { const m = document.querySelector('.ins-mate').getBoundingClientRect(), c = document.querySelector('.ins-hero').getBoundingClientRect(); return { right: c.right - m.right, w: m.width }; });
  check('App: Insights mate is small, top-right', ins.right < 30 && ins.w <= 66, JSON.stringify(ins));
  await page.goto(BASE + '#/guide');
  await page.waitForTimeout(800);
  const tabs = await page.evaluate(() => { const t = document.querySelector('.play-tabs'); return { fits: t.scrollWidth <= t.clientWidth + 1, w: t.getBoundingClientRect().width }; });
  check('App: Guide tabs fit the screen (no edge overlap)', tabs.fits, JSON.stringify(tabs));
  await page.goto(BASE + '#/play');
  await page.waitForTimeout(800);
  const ph = await page.evaluate(() => getComputedStyle(document.querySelector('main h1')).fontWeight);
  check('App: Play keeps its look', Number(ph) === 600, `weight ${ph}`);
  await ctx.close();
}

/* ---------- top bar with a pinned mate: it goes on a trip in its own lane, never behind the brand text ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 360, height: 720 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { try { sessionStorage.setItem('puffkin.splash', '1'); } catch (e) {} localStorage.setItem('puffkin.v1', JSON.stringify({ settings: { onboarded: true, themeMode: 'pinned', theme: 'mochi', sound: { on: false } } })); });
  const page = await ctx.newPage();
  await page.goto(BASE + '#/today');
  await page.waitForTimeout(900);
  const t = await page.evaluate(() => {
    const lane = document.querySelector('.topbar .mate-lane'), brand = document.querySelector('.topbar .brand');
    return { lane: !!lane, queue: !!document.querySelector('.topbar .mate-queue'), trip: lane?.dataset.trip, clear: lane ? lane.getBoundingClientRect().left >= brand.getBoundingClientRect().right : false, moving: lane ? lane.querySelector('.trav').getAnimations().length > 0 : false };
  });
  check('Pinned mate: travels across its own lane after the brand (no face queue)', t.lane && !t.queue && t.clear && t.moving && ['drive', 'swim', 'balloon'].includes(t.trip), JSON.stringify(t));
  await ctx.close();
}

/* ---------- safe areas (status bar + gesture bar) ---------- */
{
  const { ctx, page } = await open({ insets: { top: '32px', bottom: '24px', left: '0px', right: '0px' } });
  await page.goto(BASE + '#/today');
  await page.waitForTimeout(800);
  const m = await page.evaluate(() => {
    const top = document.getElementById('topbar'), tab = document.getElementById('tabbar');
    const tr = tab.getBoundingClientRect();
    return { padTop: parseFloat(getComputedStyle(top).paddingTop), tabGap: innerHeight - tr.bottom };
  });
  check('Top bar clears the status bar', m.padTop >= 32, `padding-top ${m.padTop}px`);
  check('Tab bar clears the gesture bar', m.tabGap >= 24, `gap ${m.tabGap}px`);
  await ctx.close();

  const plain = await open();
  await plain.page.goto(BASE + '#/today');
  await plain.page.waitForTimeout(800);
  const gap = await plain.page.evaluate(() => innerHeight - document.getElementById('tabbar').getBoundingClientRect().bottom);
  check('No insets: tab bar keeps its usual 10px gap', Math.abs(gap - 10) < 1.5, `gap ${gap}px`);
  await plain.ctx.close();
}

/* ---------- 1.0.12: a tapped reminder is said again by the mate ---------- */
{
  const iso = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const flow = (...ns) => Object.fromEntries(ns.map((n) => [iso(n), { flow: 'medium', symptoms: [], mood: null, note: '' }]));
  const app = async ({ days = flow(-2, -1), settings = {}, notify = {}, splash = false, hash: h = '#/today', motion = 'reduce' } = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, reducedMotion: motion });
    await ctx.addInitScript(([st, sp]) => {
      try { if (!sp) sessionStorage.setItem('puffkin.splash', '1'); if (!localStorage.getItem('puffkin.v1')) localStorage.setItem('puffkin.v1', st); } catch (e) {}
      window.__calls = []; window.__opts = [];
      window.Capacitor = {
        isNativePlatform: () => true,
        nativePromise: (p, m, o) => { window.__calls.push(m); window.__opts.push([m, o]); return Promise.resolve(/ermission/.test(m) ? { display: 'granted' } : {}); },
        addListener: (p, ev, fn) => { if (p === 'LocalNotifications') { window.__tap = fn; const q = window.__early; if (q) { window.__early = null; fn(q); } } if (p === 'App') window.__back = fn; return { remove() {} }; },
      };
    }, [JSON.stringify({ version: 1, days, notify: { seen: Date.now(), ...notify }, settings: { onboarded: true, vibe: 'engaging', theme: 'mochi', themeMode: 'pinned', gender: 'female', buddy: true, reminders: true, sound: { on: false }, ...settings } }), splash]);
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(BASE + h); await page.waitForTimeout(splash ? 50 : 700);
    return { ctx, page, errors };
  };
  const ev = (kind, extra = {}, { action = 'tap', id = 4111, at = new Date().toISOString(), title = '🐼 Mochi x', body = 'x' } = {}) => ({ actionId: action, notification: { id, title, body, schedule: { at }, extra: { route: '#/today', start: null, kind, ...extra } } });
  const tap = async (page, e, wait = 900) => { await page.evaluate((x) => window.__tap(x), e); await page.waitForTimeout(wait); };
  const say = (page) => page.evaluate(() => { const p = document.querySelector('.buddy-panel'); return { open: !!p && !p.hidden, text: p?.querySelector('.buddy-say')?.textContent || '', btns: [...(p?.querySelectorAll('.buddy-actions:not([hidden]) .btn') || [])].map((b) => b.textContent.trim()) }; });
  const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('puffkin.v1')).notify);
  const outside = async (page) => { await page.mouse.click(8, 300); await page.waitForTimeout(250); };
  const all = [];

  { // the owner's report: tapped in the panel → Today, and nothing there
    const { ctx, page, errors } = await app({ hash: '#/tracker' }); all.push(errors);
    const e = ev('period', { start: iso(-2), phrase: 'asks: is today Day 3?' }, { body: 'If your period’s still here, log Day 3 in a tap. No rush. 🌸' });
    await tap(page, e); let v = await say(page);
    check('Tapped reminder: opens Today and the mate says it', (await hash(page)) === '#/today' && v.open && /Mochi asks: is today Day 3\?/.test(v.text) && /log Day 3 in a tap/.test(v.text), JSON.stringify(v));
    check('…with the right buttons', v.btns.join() === 'Log Day 3,Not now', v.btns.join());
    await page.evaluate(() => window.dispatchEvent(new Event('hashchange'))); await page.waitForTimeout(300);
    check('…and it stays when the page is drawn again', (await say(page)).open);
    check('…and a check-in never covers it', !(await page.evaluate(() => import('./js/buddy.js').then((m) => m.buddyCheckIn()))) && /Day 3/.test((await say(page)).text));
    await outside(page); const shut = !(await say(page)).open;
    await page.evaluate(() => { location.hash = '#/more'; }); await page.waitForTimeout(400); await page.evaluate(() => { location.hash = '#/today'; }); await page.waitForTimeout(500);
    check('Closed: it does not pop up again', shut && !(await say(page)).open);
    const seen = []; for (let i = 0; i < 5; i++) { await page.click('.buddy-btn'); await page.waitForTimeout(200); v = await say(page); seen.push(v.text); await page.click('.buddy-btn'); await page.waitForTimeout(200); }
    check('Tapping the mate: three different suggestions, then the reminder as the last one', new Set(seen.slice(0, 3)).size === 3 && !seen.slice(0, 3).some((x) => /is today Day/.test(x)) && /is today Day 3/.test(seen[3]) && seen[4] === seen[0], seen.map((x) => x.slice(0, 30)).join(' | '));
    // Android starts a closed app with the last tap again
    await page.evaluate(() => { location.hash = '#/tracker'; }); await page.waitForTimeout(400); await tap(page, e);
    check('The same tap handed over again does nothing', (await hash(page)) === '#/tracker' && !(await say(page)).open);
    await page.evaluate(() => { location.hash = '#/today'; }); await page.waitForTimeout(400);
    await tap(page, ev('period', { start: iso(-2), phrase: 'asks: is today Day 3?' }, { at: new Date(Date.now() + 5).toISOString() }));
    await page.click('.buddy-reminder [data-log]'); await page.waitForTimeout(600);
    check('“Log Day 3” opens today’s log and the chat closes', (await page.evaluate(() => !!document.querySelector('dialog[open]'))) && !(await say(page)).open);
    await ctx.close();
  }
  { // answered already
    const { ctx, page, errors } = await app({ days: flow(-2, -1, 0) }); all.push(errors);
    await tap(page, ev('period', { start: iso(-2), phrase: 'asks: is today Day 3?' }));
    check('Already logged today: “all caught up”, not an old question', /all caught up/.test((await say(page)).text));
    await outside(page); const seen = []; for (let i = 0; i < 4; i++) { await page.click('.buddy-btn'); await page.waitForTimeout(150); seen.push((await say(page)).text); await page.click('.buddy-btn'); await page.waitForTimeout(150); }
    check('…and it is not kept as a suggestion', !seen.some((x) => /caught up|is today/.test(x)));
    check('…and answered questions leave the notification panel', await page.evaluate(() => window.__opts.some(([m, o]) => m === 'removeDeliveredNotificationsById' && o.ids.includes(4110))));
    await ctx.close();
  }
  { // "It's ended" while Today is already open
    const { ctx, page, errors } = await app({ days: flow(-5, -4, -3, -2, -1) }); all.push(errors);
    const had = await page.isVisible('#main [data-ended], main [data-ended]');
    const old = ev('period', { start: iso(-5) }, { action: 'ended' }); await tap(page, old);
    check('“It’s ended”: saved, Today is up to date, and the mate confirms', had && (await saved(page)).ended === iso(-5) && !(await page.evaluate(() => !!document.querySelector('main [data-ended]'))) && /marked as ended/.test((await say(page)).text));
    // next month she ended a newer period; Android hands over the old tap
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('puffkin.v1')); s.notify.ended = '2020-01-01'; localStorage.setItem('puffkin.v1', JSON.stringify(s)); }); await page.reload(); await page.waitForTimeout(700); await tap(page, old);
    check('An old “It’s ended” never overwrites a newer one', (await saved(page)).ended === '2020-01-01');
    await ctx.close();
  }
  { // Day 5–7 question, and "Still going"
    const { ctx, page, errors } = await app({ days: flow(-5, -4, -3, -2, -1) }); all.push(errors);
    await tap(page, ev('period', { start: iso(-5) })); let v = await say(page);
    check('Day 5–7: the same two answers as in the panel', /has your period ended/.test(v.text) && v.btns.join() === 'It’s ended,Still going', v.btns.join());
    await page.click('.buddy-reminder [data-ended]'); await page.waitForTimeout(500);
    check('…“It’s ended” works from the mate too', (await saved(page)).ended === iso(-5) && !(await say(page)).open);
    await ctx.close();
    const b = await app({ days: flow(-5, -4, -3, -2, -1) }); all.push(b.errors);
    await tap(b.page, ev('period', { start: iso(-5) }, { action: 'going' })); v = await say(b.page);
    check('“Still going”: the mate offers to log today', /still here/.test(v.text) && v.btns[0] === 'Log Day 6', JSON.stringify(v));
    await b.ctx.close();
  }
  { // a guy, the monthly Academy note
    const { ctx, page, errors } = await app({ settings: { gender: 'male' }, days: {} }); all.push(errors);
    await tap(page, ev('edu', { route: '#/guide/partners', phrase: 'has a Partner Academy question for you' }, { id: 4150, body: 'Level 1 is waiting.' })); const v = await say(page);
    check('Academy note: opens the partners page with the note', (await hash(page)) === '#/guide/partners' && v.open && /Partner Academy question/.test(v.text) && /Level 1/.test(v.text));
    await ctx.close();
  }
  { // the app was closed: the note waits for the opening screen
    const { ctx, page, errors } = await app({ splash: true, motion: 'no-preference' }); all.push(errors);
    await page.evaluate((x) => { if (window.__tap) window.__tap(x); else window.__early = x; }, ev('care', { phrase: 'has a little care tip' }, { id: 4120, body: 'A warm heat pack can help.' })); await page.waitForTimeout(700);
    const during = await page.evaluate(() => ({ splash: !!document.getElementById('splash'), open: !!document.querySelector('.buddy-panel:not([hidden])') }));
    await page.waitForFunction(() => !document.getElementById('splash'), null, { timeout: 15000 }); await page.waitForTimeout(1200); const v = await say(page);
    check('App was closed: the note shows after the opening screen, not under it', during.splash && !during.open && v.open && /care tip.*heat pack/.test(v.text), JSON.stringify({ during, v }));
    await page.waitForTimeout(500); await page.evaluate(() => window.__back()); await page.waitForTimeout(900);
    check('…the phone’s Back closes it', !(await say(page)).open && (await hash(page)) === '#/today');
    await ctx.close();
  }
  { // a sheet is open
    const { ctx, page, errors } = await app(); all.push(errors);
    await page.click('main [data-log]'); await page.waitForTimeout(500);
    await tap(page, ev('care', { phrase: 'has a little care tip' }, { id: 4120, body: 'Rest.' })); const under = (await say(page)).open;
    await page.evaluate(() => document.querySelector('dialog[open]').close()); await page.waitForTimeout(800);
    check('A sheet is open: the note waits until it is closed', !under && (await say(page)).open);
    await ctx.close();
  }
  { // corner buddy turned off
    const { ctx, page, errors } = await app({ settings: { buddy: false } }); all.push(errors);
    await tap(page, ev('care', { phrase: 'has a little care tip' }, { id: 4120, body: 'Rest.' }));
    check('Corner buddy off: the message card says it', await page.evaluate(() => /care tip/.test(document.querySelector('.moment')?.textContent || '')));
    const sch = await page.evaluate(() => window.__opts.filter(([m]) => m === 'schedule').flatMap(([, o]) => o.notifications));
    check('Notifications can be pulled open to read the whole text', sch.length > 0 && sch.every((n) => n.largeBody === n.body && n.extra.phrase && n.title.includes(n.extra.phrase)));
    await ctx.close();
  }
  check('Reminders: no page errors', all.flat().length === 0, all.flat().join(' | '));
}

/* ---------- How Puffkin works: the app version explains reminders ---------- */
{
  const { ctx, page } = await open();
  await page.goto(BASE + '#/howto');
  await page.waitForTimeout(700);
  const h = await page.evaluate(() => ({ remind: !!document.querySelector('#howto-remind'), data: document.querySelector('#howto-data')?.textContent || '' }));
  check('Opening: the app starts on the launch-screen mint (html.boot-ground)', await page.evaluate(() => document.documentElement.classList.contains('boot-ground')));
  check('App guide: has the reminders topic and app wording for backups', h.remind && h.data.includes('Uninstalling the app'), JSON.stringify({ remind: h.remind }));
  await ctx.close();
}

/* ---------- the app's side rail is unchanged (Notion 26 Nov: only the website lists every page) ---------- */
{
  const { ctx, page } = await open();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + '#/today');
  await page.waitForTimeout(700);
  const ids = await page.$$eval('.rail [data-nav]', (as) => as.map((a) => a.dataset.nav));
  check('App tablet rail keeps Today · Tracker · Play · More', ids.join() === 'today,tracker,play,more' && (await page.locator('.rail [data-rail]').count()) === 0, ids.join());
  await ctx.close();
}

/* ---------- a guy logs his partner's period: Puffkin talks about "her" and coaches him (Notion, 27 Nov) ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { sessionStorage.setItem('puffkin.splash', '1'); if (!localStorage.getItem('puffkin.v1')) localStorage.setItem('puffkin.v1', JSON.stringify({ settings: { onboarded: true, vibe: 'engaging', gender: 'male', sound: { on: false } } })); });
  const page = await ctx.newPage();
  await page.goto(BASE + '#/today'); await page.waitForTimeout(900);
  await page.click('[data-demo]'); await page.waitForTimeout(900);
  const main = await page.evaluate(() => document.querySelector('main').innerText);
  check('Guy: Today says “Her period here or on its way?” and “How’s she feeling?”', main.includes('Her period here or on its way?') && main.includes('How’s she feeling?'));
  check('Guy: no “your period” / “Log today” on Today', !/your period|Log today|My period/i.test(main));
  await page.click('[data-qmood="sore"]'); await page.waitForTimeout(700);
  const bub = await page.textContent('[data-bubble]');
  check('Guy: the mate coaches him when he logs her mood', /She’s hurting/.test(bub), bub);
  await page.goto(BASE + '#/more'); await page.waitForTimeout(700);
  const more = await page.evaluate(() => document.querySelector('main').innerText);
  check('Guy: More lists “For you: how to help her” and “For her”', more.includes('For you: how to help her') && more.includes('For her'));
  await page.goto(BASE + '#/tracker'); await page.waitForTimeout(700);
  check('Guy: Tracker is “Her calendar”', (await page.textContent('main h1')).includes('Her calendar'));
  await ctx.close();
}
/* ---------- a girl keeps her own wording ---------- */
{
  const { ctx, page } = await open();
  await page.goto(BASE + '#/today'); await page.waitForTimeout(900);
  const main = await page.evaluate(() => document.querySelector('main').innerText);
  check('Girl: Today says “Period here or on its way?” and “How’s today?”', main.includes('Period here or on its way?') && main.includes('How’s today?') && !main.includes('Her period here'));
  await ctx.close();
}
/* ---------- welcome: a centred card where every step fits a small phone without scrolling ---------- */
for (const [w, h] of [[360, 640], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { sessionStorage.setItem('puffkin.splash', '1'); });
  const page = await ctx.newPage();
  await page.goto(BASE + '#/today'); await page.waitForTimeout(1500);
  const fits = [];
  for (let i = 0; i < 4; i++) {
    await page.click('dialog[open] [data-act="no"]', { timeout: 6000 }).catch(() => {}); // the reminders card comes first (1.0.9)
  await page.waitForSelector('dialog.onboard[open]'); await page.waitForTimeout(550);
    fits.push(await page.evaluate(() => { const d = document.querySelector('dialog.onboard'), sb = d.querySelector('.sheet-body'), a = d.querySelector('.sheet-actions').getBoundingClientRect(), r = d.getBoundingClientRect(); return sb.scrollHeight - sb.clientHeight <= 1 && a.bottom <= innerHeight && r.top > 0; }));
    if (i < 2) await page.click('dialog.onboard [data-next]'); else if (i === 2) await page.click('dialog.onboard [data-gender="female"]');
  }
  check(`Welcome fits ${w}×${h}: every step, no scrolling, buttons on screen`, fits.every(Boolean), fits.join());
  check(`Welcome ${w}×${h}: no keyboard popped on the name step`, await page.evaluate(() => document.activeElement?.id !== 'ob-name'));
  await ctx.close();
}

/* ---------- games fit a phone screen; Mate Says works (testers, 27 Nov) ---------- */
{
  const { ctx, page } = await open();
  const off = [];
  for (const g of ['catch', 'hop', 'stack', 'bubbles', 'simon', 'snack', 'dressup', 'cozy', 'breathe', 'petals', 'mood']) {
    await page.goto(BASE + '#/play/' + g); await page.waitForTimeout(1100);
    const below = await page.evaluate(() => { const lim = document.querySelector('.tabbar').getBoundingClientRect().top; return [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && b.getBoundingClientRect().bottom > lim + 1).length; });
    if (below) off.push(`${g}:${below}`);
  }
  check('Every game’s buttons are on screen without scrolling (390×800)', !off.length, off.join(' '));
  await page.goto(BASE + '#/play/simon'); await page.waitForTimeout(900);
  await page.tap('[data-start]'); await page.waitForTimeout(1800);
  check('Mate Says: your turn within 2 s of Start (no replay loop)', (await page.locator('[data-pad]:not([disabled])').count()) === 4);
  await page.goto(BASE + '#/play/dressup'); await page.waitForTimeout(900);
  await page.tap('[data-item="bow"]'); await page.waitForTimeout(400);
  const worn = await page.evaluate(() => JSON.parse(localStorage.getItem('puffkin.v1')).settings.outfit.hat);
  await page.tap('[data-item="bow"]'); await page.waitForTimeout(400);
  const off2 = await page.evaluate(() => JSON.parse(localStorage.getItem('puffkin.v1')).settings.outfit.hat);
  check('Dress Up: tap to wear, tap again to take off (no page rebuild)', worn === 'bow' && off2 === 'none' && (await page.locator('[data-dress-mate]').count()) === 1, `${worn}/${off2}`);
  await ctx.close();
}

/* ---------- 1.0.4: reminders offered on the very first screen, before the welcome; "ended" on Today; aftercare; idle CPU ---------- */
for (const [g, choice] of [['female', 'yes'], ['male', 'no']]) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { sessionStorage.setItem('puffkin.splash', '1'); });
  const page = await ctx.newPage();
  await page.goto(BASE + '#/today'); await page.waitForTimeout(1400);
  const title = await page.textContent('dialog.sheet[open] h2').catch(() => '');
  const before = !(await page.$('dialog.onboard'));
  await page.click(`dialog.sheet[open] [data-act="${choice}"]`).catch(() => {}); await page.waitForTimeout(600);
  for (let i = 0; i < 2; i++) { await page.click('dialog.onboard [data-next]'); await page.waitForTimeout(450); }
  await page.click(`dialog.onboard [data-gender="${g}"]`); await page.waitForTimeout(450);
  await page.click('dialog.onboard .sheet-actions .btn:not(.ghost)'); await page.waitForTimeout(2500);
  const next = await page.textContent('dialog.sheet[open] h2').catch(() => '');
  const rem = await page.evaluate(() => JSON.parse(localStorage.getItem('puffkin.v1')).settings.reminders);
  check(`First screen (${g}), before the welcome: reminders card, “${choice === 'yes' ? 'Yes' : 'Not now'}” → reminders ${choice === 'yes' ? 'on' : 'off'}`, before && /reminders/i.test(title) && rem === (choice === 'yes') && !/reminders/i.test(next), `${title} | ${next}`);
  await ctx.close();
}
for (const g of ['female', 'male']) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.clock.install({ time: new Date(2026, 11, 11, 10, 0) });
  await page.addInitScript((g) => { sessionStorage.setItem('puffkin.splash', '1'); if (!localStorage.getItem('puffkin.v1')) localStorage.setItem('puffkin.v1', JSON.stringify({ settings: { onboarded: true, vibe: 'engaging', gender: g, sound: { on: false } }, days: { '2026-12-09': { flow: 'heavy', symptoms: [], mood: null, note: '' }, '2026-12-10': { flow: 'medium', symptoms: [], mood: null, note: '' }, '2026-12-11': { flow: 'light', symptoms: [], mood: null, note: '' } } })); }, g);
  await page.goto(BASE + '#/today'); await page.clock.runFor(1500);
  const label = (await page.textContent('main [data-ended]').catch(() => '')).trim();
  check(`Today (${g}): “${label}” button during a period`, label === (g === 'male' ? 'Her period has ended' : 'My period has ended'));
  await page.click('main [data-ended]'); await page.clock.runFor(800);
  check(`Today (${g}): after tapping, the button becomes a “marked as ended” note`, await page.isVisible('.ended-note') && !(await page.isVisible('main [data-ended]')));
  await page.clock.setSystemTime(new Date(2026, 11, 12, 10, 0)); await page.reload(); await page.clock.runFor(1500);
  const after = (await page.textContent('.aftercare').catch(() => '')).replace(/\s+/g, ' ');
  check(`Next day (${g}): aftercare card ${g === 'male' ? 'on how to help her' : 'for her'}`, g === 'male' ? after.includes('After her period') && after.includes('Help restock') : after.includes('After your period') && after.includes('When to check with a doctor'), after.slice(0, 80));
  await ctx.close();
}
{
  const { ctx, page } = await open();
  // Sitting open must stay cheap. Counting layouts per second measured Chromium's own scheduling (0 or 17 a second for the
  // same page), so this looks at the page itself: what the endless animations change, and whether any script loops.
  await page.addInitScript(() => { window.__raf = 0; const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => { window.__raf++; return r(f); }; });
  await page.goto(BASE + '#/today'); await page.waitForTimeout(3500);
  const idle = await page.evaluate(async () => {
    window.__raf = 0; await new Promise((r) => setTimeout(r, 1500));
    const props = document.getAnimations().filter((a) => a.playState === 'running' && a.effect.getComputedTiming().iterations === Infinity)
      .map((a) => [a.animationName || 'script', [...new Set(a.effect.getKeyframes().flatMap((k) => Object.keys(k)))].filter((k) => !['offset', 'computedOffset', 'easing', 'composite'].includes(k))]);
    return { n: props.length, heavy: props.filter(([, k]) => k.some((x) => !['transform', 'translate', 'rotate', 'scale', 'opacity'].includes(x))).map(([a, k]) => `${a}: ${k}`), raf: window.__raf };
  });
  check('Today idle: the endless animations only use transform and opacity', idle.n >= 5 && idle.heavy.length === 0, `${idle.n} animations${idle.heavy.length ? '; ' + idle.heavy.join(' | ') : ''}`);
  check('Today idle: no script runs every frame', idle.raf < 10, `${idle.raf} frames asked for in 1.5 s`);
  await ctx.close();
}

/* ---------- 1.0.4: Be a Good Mate (both voices) + mood picks on Play ---------- */
for (const g of ['female', 'male']) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.addInitScript((g) => { sessionStorage.setItem('puffkin.splash', '1'); if (!localStorage.getItem('puffkin.v1')) localStorage.setItem('puffkin.v1', JSON.stringify({ settings: { onboarded: true, vibe: 'engaging', gender: g, sound: { on: false } } })); }, g);
  await page.goto(BASE + '#/play/games'); await page.waitForTimeout(900);
  check(`Play (${g}): Be a Good Mate ticket listed`, await page.isVisible('a.ticket[href="#/play/kind"]'));
  await page.click('[data-moodpick="comfort"]');
  const links = await page.$$eval('.mood-link', (as) => as.map((a) => a.getAttribute('href')));
  check(`Play (${g}): “Need comfort” suggests calm activities`, links.join() === '#/play/breathe,#/play/cozy,#/play/mood', links.join());
  await page.click('[data-moodpick="time"]');
  check(`Play (${g}): mood chip switches picks`, (await page.$$eval('.mood-link', (as) => as.map((a) => a.getAttribute('href')))).includes('#/play/kind'));
  await page.goto(BASE + '#/play/kind'); await page.waitForTimeout(700);
  const q = (await page.textContent('[data-q]')).trim();
  const herQ = ['Cramps kick in', 'arrives early', 'Day 2', 'Your friend', 'can’t do normal things', 'gross', 'teary', 'later than usual'];
  const himQ = ['sofa', 'snaps', 'shop', 'cancels', 'Her pain', 'friends start', 'alone time', 'Her period is'];
  check(`Good Mate (${g}): ${g === 'male' ? 'partner' : 'self-care'} moments`, (g === 'male' ? himQ : herQ).some((k) => q.includes(k)), q.slice(0, 60));
  check(`Good Mate (${g}): three answers`, (await page.$$('.kind-opt')).length === 3);
  const fits = await page.evaluate(() => { const r = document.querySelector('.kind-opts').getBoundingClientRect(); const tab = document.querySelector('.tabbar'); const floor = tab && getComputedStyle(tab).display !== 'none' ? tab.getBoundingClientRect().top : innerHeight; return r.bottom <= floor + 1; });
  check(`Good Mate (${g}): answers fit a 360×640 phone without scrolling`, fits);
  for (let i = 0; i < 5; i++) {
    await page.click('.kind-opt[data-score="2"]');
    if (i === 0) check(`Good Mate (${g}): mate explains the pick`, (await page.textContent('.bubble')).startsWith('💗 Kindest pick!'));
    await page.click('[data-go]'); await page.waitForTimeout(100);
  }
  const end = await page.textContent('.bubble');
  check(`Good Mate (${g}): 5 kind picks → 10 hearts, best saved`, end.startsWith('10 of 10 hearts') && (await page.evaluate(() => JSON.parse(localStorage.getItem('puffkin.v1')).play.best.kind)) === 10, end.slice(0, 40));
  check(`Good Mate (${g}): sticker earned`, await page.evaluate(() => JSON.parse(localStorage.getItem('puffkin.v1')).play.stickers.some((s) => s.startsWith('kind:'))));
  await ctx.close();
}

/* ---------- 1.1.3: wording, bars, version ---------- */
{
  // Everything a person reads in the app should say phone or app, never "browser" (the web version keeps it).
  const { ctx, page, errors } = await open();
  await page.goto(BASE + '#/settings'); await page.waitForTimeout(500);
  const box = await page.textContent('.privacy-box');
  check('Settings: the data box talks about the phone, not a browser', !/browser|website|private window|this tab/i.test(box) && /no internet permission/.test(box) && /uninstalling the app/i.test(box));
  await page.click('[data-wipe]'); await page.waitForTimeout(350);
  const ask = await page.textContent('dialog[open]');
  check('Delete everything: says “on this phone”', /on this phone/.test(ask) && !/browser/i.test(ask));
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  const seen = [];
  for (const h of ['today', 'tracker', 'play', 'more', 'settings', 'howto', 'about', 'feedback', 'guide', 'products', 'tracker/insights']) {
    await page.evaluate((x) => { location.hash = '#/' + x; }, h); await page.waitForTimeout(300);
    if (/this browser|browser profile|browsing data|private window|entries stay in/i.test(await page.evaluate(() => document.body.innerText))) seen.push(h);
  }
  check('No page of the app says “this browser”', seen.length === 0, seen.join());
  await page.setViewportSize({ width: 1100, height: 800 }); await page.waitForTimeout(400);
  check('Tablet side rail: “Entries stay on this device only”', /Entries stay on this device only/.test(await page.textContent('#rail')));
  await page.evaluate(() => { location.hash = '#/privacy'; }); await page.waitForTimeout(300);
  const pol = await page.textContent('main');
  check('Privacy policy names both places entries are kept', /Android app’s private storage/.test(pol) && /local storage on the website/.test(pol));
  check('Privacy policy says what girl/guy changes', /talks about your own period or your partner’s/.test(pol));
  await page.evaluate(() => { location.hash = '#/terms'; }); await page.waitForTimeout(300);
  check('Terms: no “once published”', !/once published/.test(await page.textContent('main')));
  check('No page errors (wording)', errors.length === 0, errors[0] || '');
  await ctx.close();

  // Android side, read from the project files: the page must draw behind the bars on every version (it left the space
  // twice on Android 14 and older), and the version name must follow the code.
  const file = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
  const theme = file('android/app/src/main/res/values/styles.xml');
  check('Android: page draws behind the bars on every version', /super\.onCreate\(savedInstanceState\);[\s\S]*WindowCompat\.setDecorFitsSystemWindows\(getWindow\(\), false\);/.test(file('android/app/src/main/java/com/simplymadestudio/puffkin/MainActivity.java')));
  check('Android: see-through bars in the theme', /statusBarColor">@android:color\/transparent/.test(theme) && /navigationBarColor">@color\/nav_bar/.test(theme) && /nav_bar">@android:color\/transparent/.test(file('android/app/src/main/res/values-v26/colors.xml')));
  const gradle = file('android/app/build.gradle');
  const code = Number(gradle.match(/^\s*versionCode (\d+)$/m)[1]), name = gradle.match(/^\s*versionName "([^"]+)"$/m)[1];
  const lock = JSON.parse(file('package-lock.json'));
  check('Version name follows the code (13 = 1.1.3, 20 = 1.2.0)', name === `1.${Math.floor(code / 10)}.${code % 10}`, `${code} = ${name}`);
  check('Same version everywhere', [JSON.parse(file('package.json')).version, lock.version, lock.packages[''].version, file('js/config.js').match(/version: '([^']+)'/)[1]].every((v) => v === name));
}

await browser.close();
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
