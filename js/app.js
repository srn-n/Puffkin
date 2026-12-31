// Puffkin — app shell, router and main views.
import { THEMES, WEEK, DAY_NAMES, themeById, themeForDate, activeThemeId, applyThemeTokens } from './themes.js';
import {
  store, usualLength, status, getPeriods, estimate, todayIso, parse, fmt, addDays, diffDays, niceDate, isPeriodDay, PERIOD_FLOWS, periodDay, niceRange,
} from './store.js';
import { ICONS, FLOW_ICON, badge } from './icons.js';
import { $, $$, esc, mate, expr, cheer, toast, openSheet, confirmDialog, currentTheme, motionOn, announce, moment, vibe, lively, confetti } from './ui.js';
import { mateSVG, react, burst } from './characters.js';
import { ACTIVITIES, RUNNERS, BADGE_ICON, MOODS } from './activities.js';
import { TOPICS, URGENT, SOURCES, QUIZ, TIPS } from './guide-content.js';
import { GAMES, GAME_RUNNERS, GAME_BADGE } from './games.js';
import { greeting, reactionScript, timeOfDay, TOD, AFTERCARE, afterLine, dailyAsk } from './lines.js';
import { renderBuddy, buddyReady } from './buddy.js';
import { startOnboarding, VIBES } from './onboarding.js';
import { feedbackView } from './feedback.js';
import { partnersHTML, bindAcademy, academyProgress } from './partners.js';
import { insightsHTML, expectCardHTML, planState, analyse, PHASES, tipsFor, DROP_FULL, DROP_LINE } from './insights.js';
import { productsView } from './products.js';
import { emergencyHTML } from './emergency.js';
import { aboutView, termsView, privacyView } from './legal.js';
import { howtoView } from './howto.js';
import { STUDIO } from './config.js';
import { runSplash } from './splash.js';
import { play as sfx, buzz, SOUND_DEFAULTS } from './sound.js';
import { IS_APP } from './platform.js';
import { progress, todaysChallenge, weekDots, UNLOCKS } from './progress.js';
import { bindHero } from './hero.js';
import { randomNickname } from './nicknames.js';
import { initNative } from './native.js';
import { syncReminder, initNotifications, askPermission, hasPermission } from './reminders.js';
import { watchPickers } from './pickers.js';
import { forHer, say, W, logLabel, logShort, pastLabel } from './voice.js';

const main = $('#main');
const NAV = [
  ['today', 'Today', ICONS.today],
  ['tracker', 'Tracker', ICONS.tracker],
  ['play', 'Play', ICONS.play],
  ['more', 'More', ICONS.more], // Guide, Products, Settings, About… live under More (Notion, 15 Nov 2026)
];
// Website side rail (wide screens, Notion 26 Nov 2026): no "More" — every page is listed so the site
// reads like a website. The bottom tab bar (phones) and the Android app keep Today · Tracker · Play · More.
const RAIL_WEB = [
  [null, [['today', 'Today', ICONS.today, '#/today'], ['tracker', 'Tracker', ICONS.tracker, '#/tracker'], ['play', 'Play', ICONS.play, '#/play']]],
  ['Guide', [['guide', 'For you', ICONS.guide, '#/guide'], ['partners', 'For guys & partners', ICONS.heart, '#/guide/partners'], ['products', 'Period products', ICONS.bag, '#/products']]],
  ['Puffkin', [['howto', 'How Puffkin works', ICONS.sparkle, '#/howto'], ['settings', 'Settings', ICONS.settings, '#/settings'], ['feedback', 'Send feedback', ICONS.smile, '#/feedback'], ['about', 'About the studio', ICONS.flower, '#/about']]],
];
// which website rail item a page belongs to (pages not listed — More, Terms, Privacy — light none)
function railId(view, sub) {
  if (view === 'guide') return sub === 'partners' ? 'partners' : 'guide';
  return ['today', 'tracker', 'play', 'products', 'howto', 'settings', 'feedback', 'about'].includes(view) ? view : null;
}
// sections and pages shown under the More tab
const UNDER_MORE = ['guide', 'products', 'settings', 'more', 'howto', 'feedback', 'about', 'terms', 'privacy'];
const FLOW_LABEL = { spotting: 'Spotting', light: 'Light', medium: 'Medium', heavy: 'Heavy', unlogged: 'Period day (flow not logged)' };
const SYMPTOMS = [['cramps', 'Cramps', '😖'], ['backache', 'Back ache', '💢'], ['headache', 'Headache', '🤕'], ['bloating', 'Bloating', '🎈'], ['tender', 'Tender breasts', '💗'], ['tired', 'Tired', '🥱'], ['skin', 'Skin changes', '🫧'], ['nausea', 'Nausea', '🤢'], ['cravings', 'Cravings', '🍫']];
const SYM_LABEL = Object.fromEntries(SYMPTOMS);

let calMonth = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1, 12); })();
let selected = null;

/* ================= motion & theme ================= */
const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
function resolveMotion() {
  const pref = store.get().settings.motion;
  const minimal = pref === 'minimal' || (pref === 'system' && mq.matches) || store.get().settings.vibe === 'simple';
  document.documentElement.dataset.motionResolved = minimal ? 'minimal' : 'playful';
}
mq.addEventListener?.('change', resolveMotion);

function applyTheme() {
  const s = store.get().settings;
  applyThemeTokens(themeById(activeThemeId(s)));
  document.documentElement.dataset.solid = String(!!s.solid);
  document.documentElement.dataset.vibe = s.vibe || 'engaging';
  document.documentElement.dataset.tod = timeOfDay();
  resolveMotion();
}

/* ================= shell ================= */
function renderNav() {
  const t = currentTheme();
  const links = NAV.map(([id, label, icon]) => `<a class="navlink" href="#/${id}" data-nav="${id}">${icon}<span>${label}</span></a>`).join('');
  const mateLine = store.get().settings.themeMode === 'pinned' ? `<strong>Your pinned mate: ${esc(t.mate)}</strong>` : `<strong>${esc(DAY_NAMES[new Date().getDay()])}’s mate: ${esc(t.mate)}</strong> — a new friend visits tomorrow!`;
  const brand = `<a class="brand" href="#/today"><span class="brand-mark">${mate({ label: '' })}</span><span>Puffkin<small>with ${esc(t.mate)}</small></span></a>`;
  $('#rail').innerHTML = IS_APP ? `
    ${brand}
    <nav aria-label="Main">${links}</nav>
    <div class="rail-foot">${mateLine}<br><span class="small">Entries stay on this device only.</span> <a href="#/feedback">Send feedback</a>
      <p class="studio small">Made by <a href="#/about">${esc(STUDIO.name)}</a><br><a href="#/terms">Terms</a> · <a href="#/privacy">Privacy</a></p></div>` : `
    ${brand}
    <nav class="rail-full" aria-label="Main">${RAIL_WEB.map(([head, items]) => `${head ? `<p class="rail-head">${head}</p>` : ''}${items.map(([id, label, icon, href]) => `<a class="navlink" href="${href}" data-rail="${id}">${icon}<span>${id === 'guide' ? say(label, 'For her') : id === 'partners' ? say(label, 'For you: how to help') : label}</span></a>`).join('')}`).join('')}</nav>
    <div class="rail-foot">${mateLine}<br><span class="small">Entries stay in this browser only.</span>
      <p class="studio small">Made by <a href="#/about">${esc(STUDIO.name)}</a><br><a href="#/terms">Terms</a> · <a href="#/privacy">Privacy</a></p></div>`;
  $('#topbar').innerHTML = `
    <a class="brand" href="#/today"><span class="brand-mark">${mate({ label: '' })}</span><span>Puffkin<small>with ${esc(t.mate)}</small></span></a>
    ${topbarMates(t)}
    <span class="chip lock-chip" aria-label="Your entries stay on this device">${ICONS.lock.replace('<svg ', '<svg width="16" height="16" ')}<span>On this device</span></span>`;
  $('#tabbar').innerHTML = links;
  document.dispatchEvent(new Event('puffkin:render')); // the website's install button listens (js/install.js)
}

/* Top bar, next to "Puffkin with …" (Notion, 15 Nov 2026):
   - daily mates: the faces of the mates coming next, in order (tomorrow first), shifting every day;
   - a pinned mate: just that mate, driving / swimming / floating across the bar from left to right
     (in its own lane after the brand, never behind the text). The activity changes with the weekday. */
const TRIPS = ['drive', 'swim', 'balloon'];
function topbarMates(t) {
  if (store.get().settings.themeMode === 'pinned') {
    const trip = TRIPS[new Date().getDay() % TRIPS.length];
    const word = { drive: 'driving', swim: 'swimming', balloon: 'floating by' }[trip];
    return `<span class="mate-lane" data-trip="${trip}" role="img" aria-label="${esc(t.mate)} ${word}">
      <span class="trav">${trip === 'balloon' ? '<span class="tr-balloon"></span>' : ''}<span class="tr-mate">${mate({ label: '', idle: true })}</span>${trip === 'drive' ? '<span class="tr-car"><i></i><i></i></span>' : ''}${trip === 'swim' ? '<span class="tr-water"></span>' : ''}</span>
    </span>`;
  }
  const today = new Date();
  const next = [1, 2, 3, 4, 5, 6].map((i) => { const d = new Date(today); d.setDate(d.getDate() + i); return [themeForDate(d), i === 1 ? 'Tomorrow' : DAY_NAMES[d.getDay()]]; });
  return `<ol class="mate-queue" aria-label="Coming next: ${esc(next.map(([m, day]) => `${day} ${m.mate}`).join(', '))}">
    ${next.map(([m, day], i) => `<li class="mq-face" style="--i:${i}" title="${esc(day)}: ${esc(m.mate)}">${mate({ themeId: m.id, label: '', dressed: false })}</li>`).join('')}
  </ol>`;
}

/* Tap a character in the top bar (or the side rail): a little left-right jiggle of the head. The left one also goes home. */
document.addEventListener('click', (ev) => {
  const el = ev.target.closest?.('#topbar :is(.brand, .mq-face, .mate-lane), #rail .brand');
  if (el) react(el.querySelector('.mate'), 'jiggle');
});

let lastNav = null;
let lastRail = null;
let currentRail = null;
function markNav(id, rail = currentRail) {
  // the icon hop plays only when the section really changes — not when the nav is rebuilt
  const moved = id !== lastNav;
  const railMoved = rail !== lastRail;
  lastNav = id; lastRail = rail; currentRail = rail;
  const mark = (sel, key, want, hop) => $$(sel).forEach((a) => {
    if (a.dataset[key] === want) {
      a.setAttribute('aria-current', 'page');
      if (hop) { a.classList.add('just'); setTimeout(() => a.classList.remove('just'), 600); }
    } else { a.removeAttribute('aria-current'); a.classList.remove('just'); }
  });
  mark('[data-nav]', 'nav', id, moved);
  mark('[data-rail]', 'rail', rail, railMoved); // website side rail lists every page
}

function demoBanner() {
  return store.get().demo
    ? `<div class="demo-banner" role="note"><span>You’re looking at sample data, not real entries.</span><button class="btn small" data-clear-demo>Clear sample data</button></div>`
    : '';
}

/* ================= router ================= */
const TITLES = { today: 'Today', tracker: 'Tracker', play: 'Play', more: 'More', guide: 'Guide', settings: 'Settings' };
let lastRoute = { hash: null, section: null };

/* Her place on each page (1.0.10). Going back (the phone's Back, the browser's Back / Forward, or from a page under More
   to More, from a game to the games) lands where she was; opening a section fresh still starts at the top. */
const spots = new Map();
let visits = 0, cameBack = false;
try {
  history.scrollRestoration = 'manual';
  for (const [h, y] of JSON.parse(sessionStorage.getItem('puffkin.spots') || '[]')) spots.set(String(h), Number(y) || 0);
  visits = Number(history.state?.pk) || 0; // a reload: this visit is already numbered
} catch { /* private mode: only this page's memory */ }
document.addEventListener('puffkin:back', () => { cameBack = true; }); // the app's Back button (native.js)
window.addEventListener('pagehide', () => {
  try { spots.set(lastRoute.hash, window.scrollY); sessionStorage.setItem('puffkin.spots', JSON.stringify([...spots].slice(-30))); } catch { /* fine */ }
});
/** Is `to` the page this one was opened from? More ← everything under it; the lists in Play ← a game or activity. */
function goesUp(from, to, fromSection) {
  if (to === '#/more') return fromSection !== 'more' && UNDER_MORE.includes(fromSection);
  return ['#/play', '#/play/games'].includes(to) && /^#\/play\/(?!games$)./.test(from || '');
}
function route() {
  const [, view = 'today', sub] = (location.hash || '#/today').split('/');
  const EXTRA = { howto: 'How Puffkin works', feedback: 'Feedback', about: 'About', terms: 'Terms of Use', privacy: 'Privacy Policy' };
  const UNDER = { products: ['guide', 'Products'] }; // pages that live inside another section's tabs
  const VIEWS = { today, tracker, play, more, guide, settings, products: () => productsView(main, guideTabs('products')), feedback: () => feedbackView(main), about: () => aboutView(main), howto: () => howtoView(main), terms: () => termsView(main), privacy: () => privacyView(main) };
  // only our own routes — never inherited object keys like "__proto__" or "constructor"
  const v = Object.prototype.hasOwnProperty.call(VIEWS, view) ? view : 'today';
  const isExtra = Object.prototype.hasOwnProperty.call(EXTRA, v);
  const under = Object.prototype.hasOwnProperty.call(UNDER, v) ? UNDER[v] : null;
  const section = isExtra ? v : under ? under[0] : v;
  // How should the new page arrive?
  //  - same address again (a save, a setting, another tab, the hourly refresh): no animation, keep scroll
  //  - another tab inside the same section (Guide → Partners, Tracker → Insights): content slides in sideways
  //  - a different section or page: the full springy entrance
  const hash = location.hash || '#/today';
  const same = hash === lastRoute.hash;
  let enter = same ? '' : 'enter';
  const tabIndex = () => [...main.querySelectorAll(':scope > .page > .play-tabs .ptab')].findIndex((t) => t.classList.contains('on'));
  const oldTab = tabIndex();
  const keepY = window.scrollY;
  const lastSection = lastRoute.section;
  const seen = Number(history.state?.pk) || 0; // numbered = she has been on this history entry before
  const back = !same && spots.has(hash) && (cameBack || seen > 0 || goesUp(lastRoute.hash, hash, lastSection));
  cameBack = false;
  if (!same && lastRoute.hash) spots.set(lastRoute.hash, keepY);
  if (!seen) { try { history.replaceState({ ...history.state, pk: ++visits }, ''); } catch { /* fine */ } }
  lastRoute = { hash, section };
  document.documentElement.dataset.section = section; // lets CSS treat sections differently (e.g. the app keeps Play as is)
  markNav(UNDER_MORE.includes(section) ? 'more' : section, railId(v, sub));
  main.innerHTML = '';
  try { VIEWS[v](sub); } catch (err) { console.warn('Puffkin view error', err); main.innerHTML = '<section class="page"><h1>Oops — that page tripped over</h1><p>Your entries are safe. <a href="#/today">Back to Today</a></p></section>'; }
  document.dispatchEvent(new Event('puffkin:render'));
  const page = main.querySelector(':scope > .page');
  if (enter && page) {
    // switching tabs inside a section: the header stays, the content slides in from the tab's side
    const newTab = tabIndex();
    if (section === lastSection && oldTab >= 0 && newTab >= 0) {
      enter = 'enter-tab';
      page.style.setProperty('--dir', newTab < oldTab ? -1 : 1);
    }
    page.classList.add(enter);
    if (back) page.classList.add('back'); // no waiting for her turn: everything settles at once
  }
  if (same) window.scrollTo(0, keepY);
  else if (back) window.scrollTo(0, spots.get(hash));
  else if (!sub || v !== 'guide') window.scrollTo(0, 0);
  document.title = `${isExtra ? EXTRA[v] : under ? under[1] : TITLES[v] || 'Puffkin'} · Puffkin`;
  renderBuddy();
  main.focus({ preventScroll: true });
}

/* ================= TODAY ================= */

/** The journey bar: Day 1, Day 2, Day 3… with the mate hopping along. */
function journeyBar(st, iso, { compact = false } = {}) {
  if (!st.last || st.kind === 'empty') return '';
  const days = store.get().days;
  const inPeriod = st.kind === 'period' || st.kind === 'period-maybe';
  const start = parse(st.last.start);
  let n, cur, title, sub;
  if (inPeriod) {
    cur = st.periodDay; n = Math.max(7, cur);
    title = `Period day ${cur}`;
    sub = 'Many periods last about 4–7 days — yours may be different.';
  } else {
    cur = Math.max(1, st.cycleDay); n = Math.min(60, st.est ? Math.max(st.est.avgCycle, cur, diffDays(start, parse(st.est.to)) + 1) : cur);
    title = `Cycle day ${cur}`;
    sub = st.est ? `Next period might start around ${niceDate(st.est.from, { month: 'short', day: 'numeric' })} – ${niceDate(st.est.to, { month: 'short', day: 'numeric' })}.` : 'Log one more period and a rough estimate will appear here.';
  }
  const off = Math.max(0, cur - n); // a very long gap: the bar shows the latest days, so today stays on it (1.0.8)
  const segs = Array.from({ length: n }, (_, k) => {
    const i = k + off;
    const d = fmt(addDays(start, i));
    const e = days[d];
    const p = isPeriodDay(e);
    const cls = [p ? 'p' : '', i + 1 === cur ? 't' : '', d > iso ? 'f' : '', !inPeriod && st.est && d >= st.est.from && d <= st.est.to && d > iso ? 'w' : ''].join(' ');
    // a weekly number too close to today's would run into it ("20" + "21" read as "2021")
    const near = i + 1 !== cur && Math.abs(i + 1 - cur) < 3;
    const label = inPeriod || i + 1 === cur || (!near && (k === 0 || (i + 1) % 7 === 0)) ? `<small>${inPeriod ? `Day ${i + 1}` : i + 1}</small>` : '';
    // a period day fills up by its flow (heavy full … light a third), same as the calendar — no drop icons
    return `<li class="j-seg ${cls}"${p ? ` data-flow="${e.flow}"` : ''} style="--i:${k}">${p ? '<span class="fill" aria-hidden="true"></span>' : ''}${label}</li>`;
  }).join('');
  const pct = ((cur - off - 0.5) / n) * 100;
  const logged = store.getDay(iso);
  const tag = inPeriod ? `Day ${cur}!` : vibe() === 'funny' ? 'Me!' : 'Today';
  return `
  <div class="journey ${inPeriod ? 'is-period' : 'is-cycle'} ${compact ? 'compact' : ''} jt-${currentTheme().id}">
    <div class="j-head"><strong>${title}</strong><span>${sub}</span></div>
    <div class="j-track" role="img" aria-label="${title}. ${inPeriod ? `${st.last.days.length} period day${st.last.days.length > 1 ? 's' : ''} logged so far.` : ''} ${sub}">
      <div class="j-hopper" style="left:${pct}%;--jt:-${Date.now() % 2600}ms">${mate({ expr: inPeriod && logged && logged.flow === 'heavy' ? 'care' : 'happy', label: '' })}<span class="j-tag">${tag}</span><span class="j-toy" aria-hidden="true">${currentTheme().toy}</span></div>
      <ol class="j-segs" style="--n:${n}">${segs}</ol>
    </div>
    <ul class="legend"><li><span class="bead p"></span>Period day${inPeriod ? ` (fills up with ${W.your} flow)` : ''}</li><li><span class="bead t"></span>Today</li>${!inPeriod && st.est ? '<li><span class="bead w"></span>Possible start</li>' : ''}</ul>
  </div>`;
}

function estLine(est) {
  if (!est) return '';
  return `<p>${say('Next period', 'Her next period')} <strong>might</strong> start around <strong>${niceDate(est.from, { month: 'short', day: 'numeric' })} – ${niceDate(est.to, { month: 'short', day: 'numeric' })}</strong>.
    <span class="muted small">A ${est.confidence} from ${est.cyclesUsed} cycle${est.cyclesUsed > 1 ? 's' : ''} you logged (they ranged ${est.minCycle === est.maxCycle ? `${est.minCycle}` : `${est.minCycle}–${est.maxCycle}`} days).</span></p>`;
}

/** "My period has ended" on Today too (owner, Dec 2026: it was only in the notification and on Tracker).
 *  From Day 2, or the day after the last logged day. */
const endedBtn = (st) => (store.get().notify?.ended === st.last.start
  ? `<p class="small ended-note">${ICONS.check}${say('Marked as ended. Your mate will share some aftercare tomorrow.', 'Marked as ended. Your mate will share how to help her tomorrow.')}</p>`
  : st.kind === 'period-maybe' || st.periodDay >= 2
  ? `<button class="btn ghost ended-btn" data-ended>${ICONS.check}${say('My period has ended', 'Her period has ended')}</button>` : '');

function statusHTML(st, iso) {
  const entry = store.getDay(iso);
  const timing = st.timing && st.timing.kind !== 'within'
    ? `<div class="notice">${ICONS.moon}<p class="small">${W.Your} latest period came about ${Math.abs(st.timing.days)} day${Math.abs(st.timing.days) === 1 ? '' : 's'} ${st.timing.kind === 'early' ? 'earlier' : 'later'} than estimated. That’s normal variation — estimates adjust as you log. <a href="#/guide/late">Why timing changes</a></p></div>`
    : '';
  switch (st.kind) {
    case 'empty': {
      const n = Object.keys(store.get().days).length;
      const ex = store.get().expected;
      if (n || ex) {
        return `<div class="status-line"><span class="status-icon">${badge('drop', 'period')}</span><div><h2 style="margin:0">No period days yet</h2><p class="muted" style="margin:0">${n ? `You’ve logged ${n} day${n === 1 ? '' : 's'} — thank you!` : say('Your expected date is set.', 'Her expected date is set.')}</p></div></div>
          <p class="small">${W.Your} Day 1, Day 2, Day 3… bar starts when you log a <strong>light, medium or heavy</strong> day. (Spotting, moods and symptoms are saved too, but don’t start a period.)</p>
          ${ex ? `<p class="small"><strong>Expected around ${niceDate(ex.date, { month: 'short', day: 'numeric' })}.</strong> When it comes, log ${say('the', 'her')} first day.</p>` : ''}`;
      }
      // 1.0.6 (owner): Today is the mate's page. Dates live on Tracker; Today only points there.
      return `<div class="status-line"><span class="status-icon">${badge('drop', 'period')}</span><div><h2 style="margin:0">${say('Let’s find your next period', 'Let’s find her next period')}</h2><p class="muted" style="margin:0">${say('Add your last periods on the Tracker and I’ll guess the next one.', 'Add her last periods on the Tracker and I’ll guess the next one.')}</p></div></div>
        <p class="small muted"><a href="#/tracker">${say('Go to Tracker', 'Go to her Tracker')} →</a> · Just exploring? <button class="linkish" data-demo>Try it with sample data</button> (you can clear it any time).</p>`;
    }
    case 'period':
      return `${journeyBar(st, iso)}${endedBtn(st)}<p class="small muted">If bleeding goes on longer than usual or feels very heavy, the <a href="#/guide/heavy">guide</a> has signs to watch for.</p>${timing}`;
    case 'period-maybe':
      return `${journeyBar(st, iso)}<p class="small">${say('Still bleeding? Log today. Finished? Tap below, or do nothing — your period ends on the last day you logged.', 'Is she still bleeding? Log her day. Finished? Tap below, or do nothing — her period ends on the last day you logged.')}</p>${endedBtn(st)}${timing}`;
    case 'late':
      return `${journeyBar(st, iso)}<div class="notice">${ICONS.moon}<div><p><strong>No period logged in the estimated window yet.</strong> Periods often come a little early or late — stress, illness, travel and many other things can shift timing. If it has arrived, log the first day. ${say('If you might be pregnant, a test can help you find out.', 'If she might be pregnant, a test can help her find out. Be calm and on her side, whatever she’s feeling.')}</p>
        <p class="small muted">Missed 3 periods in a row, or worried? <a href="#/guide/late">Read about late or missed periods</a>.</p></div></div>`;
    default:
      if (st.kind === 'cycle' && st.afterDays) return `${journeyBar(st, iso)}${aftercareHTML(st)}${timing}`;
      return `${journeyBar(st, iso)}${st.est ? `<p class="small muted">A ${st.est.confidence} from ${st.est.cyclesUsed} cycle${st.est.cyclesUsed > 1 ? 's' : ''} you logged.</p>` : ''}${timing}`;
  }
}

/** The first 3 days after a period: what to do and what to notice (owner, Dec 2026). */
function aftercareHTML(st) {
  const list = forHer() ? AFTERCARE.partner : AFTERCARE.her;
  return `<div class="aftercare"><h3>🌷 ${say('After your period', 'After her period')} <span class="muted small">· day ${st.afterDays} after</span></h3>
    <ul>${list.map(([em, t, b]) => `<li><span class="ac-em" aria-hidden="true">${em}</span><span><strong>${t}.</strong> ${b}</span></li>`).join('')}</ul>
    <p class="small muted">General ideas, not medical advice. <a href="#/guide/heavy">Signs worth checking</a></p></div>`;
}

/** One-tap answers under the mate's daily question (1.0.6). */
function askChips(ask) {
  return `<div class="ask-chips" data-ask-chips role="group" aria-label="Answer ${esc(ask.q)}">${ask.replies.map(([label], i) => `<button type="button" class="ask-chip" data-ask-reply="${i}">${esc(label)}</button>`).join('')}</div>`;
}

/** What was logged today (inner part of the Today card). */
function todayLogHTML(iso) {
  const e = store.getDay(iso);
  if (!e) return `<div class="today-log empty"><h2>📝 ${say('Today', 'Her day today')}</h2><p class="muted">${say('How are you feeling? Tap a mood above — that’s all. Your mate will remember it for today.', 'How’s she feeling? Tap a mood above — that’s all.')}</p></div>`;
  const mood = e.mood && MOODS.find((m) => m.id === e.mood);
  const chips = [
    e.flow ? `<span class="chip">${FLOW_ICON[e.flow].replace('<svg ', '<svg width="22" height="18" style="color:var(--period)" ')}${FLOW_LABEL[e.flow]}${PERIOD_FLOWS.includes(e.flow) && e.flow !== 'unlogged' ? ' flow' : ''}</span>` : '<span class="chip">No bleeding</span>',
    mood ? `<span class="chip"><span class="emo" aria-hidden="true">${mood.emoji}</span>${mood.label}</span>` : '',
    ...e.symptoms.map((k) => { const s = SYMPTOMS.find((x) => x[0] === k); return s ? `<span class="chip"><span class="emo" aria-hidden="true">${s[2]}</span>${s[1]}</span>` : ''; }),
  ].join('');
  return `<div class="today-log"><h2>📝 ${say('Today’s log', 'Her day today')} <span class="chip ok">✓ Saved</span></h2><div class="chips">${chips}</div>${e.note ? `<p class="small note-preview">“${esc(e.note)}”</p>` : ''}</div>`;
}

/** One line from Insights, shown inside the cycle card. */
function insightsPeek() {
  const ps = planState();
  const a = analyse();
  const ph = PHASES.find((p) => p.id === ps.phase);
  return `<a class="insight-peek" href="#/tracker/insights">
    <span class="ip-emo" aria-hidden="true">${ph ? ph.emoji : '📊'}</span>
    <span>${ph ? `<strong>${esc(ph.title)}</strong> — ${esc(tipsFor(ph)[0][0])}` : `<span class="muted">Set an expected date or log ${W.your} periods to get a phase-by-phase plan.</span>`}
      <small>${a.periods.length >= 3 ? `${a.periods.length} periods logged · cycles ${a.steadiness ? a.steadiness.toLowerCase() : '—'}` : `${a.periods.length} of 3 periods logged for full charts`} · Insights →</small></span>
  </a>`;
}

/** Little critters of today's species playing in the background (tap them!). */
function critters(t) {
  const items = [0, 1, 2].map((i) => `<span class="critter c${i}" data-critter aria-hidden="true">${mateSVG({ species: t.species, colors: t.char, expr: i === 1 ? 'yum' : 'happy', tid: t.id, label: '' })}<span class="c-toy">${t.toy}</span></span>`).join('');
  return `<div class="critters" aria-hidden="true">${items}</div>`;
}

/** Quick mood row in the hero: one tap saves today's mood. */
function moodRow(iso) {
  const cur = store.getDay(iso)?.mood;
  return `<div class="hero-moods" data-nosound role="group" aria-label="${say('How are you feeling today?', 'How is she feeling today?')}">
    <span class="hm-label">${say('How’s today?', 'How’s she feeling?')}</span>
    <div class="hm-list">${MOODS.map((m) => `<button type="button" class="hm ${cur === m.id ? 'on' : ''}" data-qmood="${m.id}" aria-pressed="${cur === m.id}" title="${m.label}"><span aria-hidden="true">${m.emoji}</span><span class="sr-only">${m.label}</span></button>`).join('')}</div>
  </div>`;
}

function quickLinks(st, t) {
  const inP = st.kind === 'period' || st.kind === 'period-maybe';
  const tomorrow = themeForDate(addDays(new Date(), 1));
  const pinned = store.get().settings.themeMode === 'pinned';
  return `<div class="quick-links">
    <a class="ql" href="#/play/${st.kind === 'period' ? 'cozy' : 'snack'}">${badge(st.kind === 'period' ? 'blanket' : 'heart')}<span><strong>${st.kind === 'period' ? 'Cozy Corner' : `Feed ${esc(t.mate)}`}</strong><small>${st.kind === 'period' ? 'A tiny, optional moment' : 'Snack Time in the Game Garden'}</small></span></a>
    ${forHer() ? `<a class="ql" href="#/guide/partners">${badge('guide')}<span><strong>${inP ? 'How to help her today' : 'Partner Academy'}</strong><small>${inP ? 'Small things that really help' : 'Learn how to support her'}</small></span></a>` : `<a class="ql" href="#/guide/${inP ? 'comfort' : st.kind === 'late' ? 'late' : 'expect'}">${badge('guide')}<span><strong>${inP ? 'Comfort ideas' : st.kind === 'late' ? 'Late periods' : 'Period basics'}</strong><small>From trusted health sources</small></span></a>`}
  </div>
  <p class="next-mate small">${pinned ? `${esc(t.mate)} is pinned as your mate. <a href="#/settings">Daily mates</a>` : `Tomorrow: <strong>${esc(tomorrow.mate)}</strong> the ${esc(tomorrow.speciesName)} ${mateSVG({ species: tomorrow.species, colors: tomorrow.char, expr: 'wink', tid: tomorrow.id, label: '' })}`}</p>`;
}

function today() {
  const t = currentTheme();
  const s = store.get().settings;
  const iso = todayIso();
  const st = status(iso);
  const loggedToday = store.getDay(iso);
  const tod = timeOfDay();
  // 1.0.6: not on a period → the mate is a daily companion: a question that fits the time of day, with one-tap
  // answers (a new one every refresh, see dailyAsk). On a period → the period-day lines as before.
  const onPeriod = st.kind === 'period' || st.kind === 'period-maybe';
  const ask = !onPeriod && vibe() !== 'simple' && !(st.kind === 'cycle' && st.afterDays) ? dailyAsk() : null;
  const line = ask ? ask.q : greeting({ theme: t, st, vibe: vibe(), logged: !!loggedToday, nudge: s.nudge });
  const name = s.name ? `, ${esc(s.name)}` : '';
  // 1.0.5: the Next-period card (her date, Puffkin's guess, or the two-dates setup) shows whenever she isn't on her
  // period; during a period only while Puffkin still needs dates for a guess.
  main.innerHTML = `
  <section class="page">
    ${demoBanner()}
    <div class="today stagger">
      <div class="card scene tod-${tod}" data-scene>
       <div class="room">
        <div class="rug" aria-hidden="true"></div>
        ${critters(t)}
        <div class="scene-inner">
          <div class="scene-copy">
            <p class="eyebrow"><span aria-hidden="true">${TOD[tod].emoji}</span> ${TOD[tod].word}${name}</p>
            <h1>Today with ${esc(t.mate)}</h1>
            <p class="date">${new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <p class="bubble" data-bubble ${ask ? 'data-ask="1"' : ''} aria-live="polite" title="${ask ? 'Tap for another question' : 'Tap for another line'}">${esc(line)}</p>
            ${ask ? askChips(ask) : ''}
            <p class="mood-link small" data-mood-link></p>
          </div>
          <div class="scene-art">
            <div class="window" data-window data-nosound aria-hidden="true"><span class="sky-thing"></span><i class="star s1"></i><i class="star s2"></i><i class="shoot"></i></div>
            <button class="scene-mate" data-poke data-nosound aria-label="Play with ${esc(t.mate)}" title="Tap me — or stroke me to pet!">${mate({ idle: true, expr: tod === 'night' ? 'sleepy' : 'idle' })}</button>
            <p class="scene-play small" aria-hidden="true">${t.toy} ${esc(t.mate)} is ${esc(t.play)}</p>
          </div>
        </div>
       </div>
        ${moodRow(iso)}
      </div>
      <div class="card status-card">
        ${statusHTML(st, iso)}
        ${onPeriod ? `<div class="today-actions">
          <button class="btn big" data-log="${iso}">${ICONS.plus}${logLabel(loggedToday)}</button>
          <div class="btn-row">
            <a class="btn ghost" href="#/tracker">${ICONS.tracker}Calendar</a>
            <button class="btn ghost" data-range>${ICONS.edit}${pastLabel()}</button>
          </div>
        </div>` : `<div class="today-actions period-cta">
          <button class="btn big" data-log="${iso}" data-to-tracker>🩸 ${say('Period here or on its way? Log it', 'Her period here or on its way? Log it')}</button>
          <a class="btn ghost" href="#/tracker">${ICONS.tracker}Calendar</a>
        </div>`}
        ${insightsPeek()}
      </div>
      <div class="card today-card" data-today-card>
        ${todayLogHTML(iso)}
        ${quickLinks(st, t)}
      </div>
    </div>
  </section>`;
  bindHero(main.querySelector('[data-scene]'), {
    iso, theme: t,
    onMood: () => {
      const card = $('[data-today-card] .today-log');
      if (card) card.outerHTML = todayLogHTML(iso);
      const btn = $('.today-actions [data-log]');
      if (btn && onPeriod) btn.innerHTML = `${ICONS.plus}${logLabel(!!store.getDay(iso))}`; // otherwise it's the "Period here?" button
    },
  });
}

/* ================= DAY SHEET ================= */
/* "When did this period start?" (1.8.0): the 7 dates around the day (3 before, 3 after). She taps the start; Puffkin
   then knows this day is Day N. Later dates can't be a start, so they're shown but not tappable. Pre-picked: the start
   of the period this day belongs to (or would join), otherwise the day itself (Day 1). */
function startPicker(iso, e) {
  const day = parse(iso);
  const pd = periodDay(iso) || periodDay(fmt(addDays(day, -1))) || periodDay(fmt(addDays(day, -2)));
  const guess = pd ? pd.period.start : iso;
  const dates = [-3, -2, -1, 0, 1, 2, 3].map((n) => fmt(addDays(day, n)));
  if (guess < dates[0]) dates.unshift(guess);          // the known start, if it's further back
  const chip = (d) => {
    const later = d > iso, n = later ? 0 : diffDays(parse(d), day) + 1;
    return `<label class="sp-day ${d === iso ? 'is-day' : ''}" title="${later ? 'After this day, so it can’t be the start' : `Start here → this day is Day ${n}`}">
      <input type="radio" name="pstart" value="${d}" ${d === guess ? 'checked' : ''} ${later ? 'disabled' : ''}>
      <span class="sp-wd">${niceDate(d, { weekday: 'short' })}</span><span class="sp-dn">${parse(d).getDate()}</span>
      <span class="sp-mark">${d === iso ? (iso === todayIso() ? 'today' : 'this day') : later ? '' : niceDate(d, { month: 'short' })}</span></label>`;
  };
  return `<fieldset class="field start-pick" data-start-pick ${PERIOD_FLOWS.includes(e.flow) ? '' : 'hidden'}>
    <legend>${say('When did this period start?', 'When did her period start?')}</legend>
    <div class="sp-days">${dates.map(chip).join('')}</div>
    <div class="sp-earlier"><label for="sp-other" class="small">Started earlier than these?</label>
      <input type="date" id="sp-other" name="pstart_other" min="${fmt(addDays(day, -14))}" max="${fmt(addDays(day, -1))}"></div>
    <p class="hint" data-start-say aria-live="polite"></p>
  </fieldset>`;
}

function openDay(iso) {
  const t = currentTheme();
  const e = store.getDay(iso) || { flow: null, symptoms: [], mood: null, note: '' };
  const future = iso > todayIso();
  const flowOpt = (v, label) => `<label class="choice${v === 'ended' ? ' ended-choice' : ''}"><input type="radio" name="flow" value="${v}" ${e.flow === v ? 'checked' : ''} ${future ? 'disabled' : ''}>${FLOW_ICON[v] || '<span class="flow-emoji" aria-hidden="true">🏁</span>'}<span>${label}</span></label>`;
  // 1.0.6 (owner): "None" is gone — no flow is simply nothing ticked (tap a ticked one again to untick it).
  // "Period ended" shows on a period day or the 3 days after one: that day becomes the last day.
  const pNear = getPeriods().find((p) => p.start <= iso && diffDays(parse(p.end), parse(iso)) <= 3);
  const dlg = openSheet(`
    <form method="dialog" data-day-form>
      <div class="sheet-head"><div class="mate-mini">${mate({ expr: 'idle', label: '' })}</div>
        <div><h2 id="sheet-title">${niceDate(iso, { weekday: 'long', month: 'long', day: 'numeric' })}</h2>
        ${iso === todayIso() ? '<span class="chip">Today</span>' : ''}</div></div>
      ${future ? '<p class="notice small">This day hasn’t happened yet, so it can’t be logged.</p>' : ''}
      <fieldset class="field"><legend>Bleeding</legend>
        <div class="flows">${flowOpt('spotting', 'Spotting')}${flowOpt('light', 'Light')}${flowOpt('medium', 'Medium')}${flowOpt('heavy', 'Heavy')}${e.flow === 'unlogged' ? flowOpt('unlogged', 'Not sure') : ''}${pNear && !future ? flowOpt('ended', 'Period ended') : ''}</div>
        <p class="hint" style="margin-top:8px">Light, medium and heavy count as period days. Spotting is saved, but doesn’t start a period.${pNear && !future ? ` <strong>Period ended</strong> makes this ${say('your', 'her')} period’s last day.` : ''} Tap a ticked one again to untick it.</p>
      </fieldset>
      ${!future && iso < todayIso() && !isPeriodDay(e) ? `<div class="quick-start"><button type="button" class="btn ghost" data-qstart>🩸 ${say('My period started this day', 'Her period started this day')}</button>
        <p class="hint">Saves ${usualLength()} days from here as a period (flow not logged). You can fine-tune each day after.</p></div>` : ''}
      ${future ? '' : startPicker(iso, e)}
      <fieldset class="field"><legend>Anything else? <span class="muted small">(optional)</span></legend>
        <div class="chips">${SYMPTOMS.map(([v, l, em]) => `<label class="tog"><input type="checkbox" name="sym" value="${v}" ${e.symptoms.includes(v) ? 'checked' : ''} ${future ? 'disabled' : ''}><span class="emo" aria-hidden="true">${em}</span>${l}</label>`).join('')}</div>
      </fieldset>
      <fieldset class="field"><legend>${say('Mood', 'Her mood')} <span class="muted small">(optional)</span></legend>
        <div class="chips">${MOODS.map((m) => `<label class="tog"><input type="radio" name="mood" value="${m.id}" ${e.mood === m.id ? 'checked' : ''} ${future ? 'disabled' : ''}><span class="emo" aria-hidden="true">${m.emoji}</span>${m.label}</label>`).join('')}
        <label class="tog"><input type="radio" name="mood" value="" ${!e.mood ? 'checked' : ''} ${future ? 'disabled' : ''}>Skip</label></div>
      </fieldset>
      <div class="field"><label for="note">Note <span class="muted small">(optional, stays on this device)</span></label>
        <textarea id="note" name="note" maxlength="500" placeholder="${say('Anything you want to remember…', 'Anything to remember: what she needed, what helped…')}" ${future ? 'disabled' : ''}>${esc(e.note)}</textarea></div>
      <div class="sheet-actions">
        ${store.getDay(iso) ? `<button type="button" class="btn danger small" data-del>${ICONS.trash}Delete</button>` : '<span></span>'}
        <div class="btn-row" style="flex:1;justify-content:flex-end">
          <button type="button" class="btn ghost" data-cancel>Cancel</button>
          <button type="submit" class="btn primary-save" ${future ? 'disabled' : ''}>${ICONS.check}Save</button>
        </div>
      </div>
    </form>`);
  const sheetMate = $('.mate-mini .mate', dlg);
  const picker = $('[data-start-pick]', dlg);
  const syncPicker = () => {
    if (!picker) return;
    const flow = $('input[name=flow]:checked', dlg)?.value;
    picker.hidden = !PERIOD_FLOWS.includes(flow);
    picker.disabled = picker.hidden; // a hidden, half-typed date must not block Save (1.0.8)
    const other = $('input[name=pstart_other]', dlg)?.value;
    const st = other || $('input[name=pstart]:checked', dlg)?.value;
    const who = iso === todayIso() ? 'Today' : 'This day';
    if (st) $('[data-start-say]', dlg).textContent = st === iso ? `${who} is Day 1 of this period.` : `${who} is Day ${diffDays(parse(st), parse(iso)) + 1}. Any day before it that isn’t logged is filled in as a period day.`;
  };
  syncPicker();
  // tap a ticked flow again to untick it (there's no "None" any more)
  $$('input[name=flow]', dlg).forEach((r) => {
    r.addEventListener('pointerdown', () => { r.dataset.was = r.checked ? '1' : ''; });
    r.addEventListener('click', () => { if (r.dataset.was) { r.checked = false; r.dataset.was = ''; syncPicker(); } });
  });
  dlg.addEventListener('change', (ev) => {
    if (ev.target.name === 'pstart') { const o = $('input[name=pstart_other]', dlg); if (o) o.value = ''; }
    if (ev.target.name === 'pstart_other' && ev.target.value) $$('input[name=pstart]', dlg).forEach((r) => { r.checked = false; });
    if (ev.target.name === 'flow' || ev.target.name === 'pstart' || ev.target.name === 'pstart_other') syncPicker();
    if (ev.target.name === 'flow') {
      const heavy = ev.target.value === 'heavy';
      expr(sheetMate, heavy ? 'care' : ev.target.value === 'ended' ? 'cheer' : 'happy');
      if (!heavy) react(sheetMate, 'nod');
    }
    if (ev.target.name === 'mood') {
      const m = MOODS.find((x) => x.id === ev.target.value);
      expr(sheetMate, m ? m.e : 'idle');
      if (m) react(sheetMate, m.id === 'angry' ? 'flinch' : ['low', 'sore', 'tense'].includes(m.id) ? 'nod' : t.signature);
    }
    if (ev.target.name === 'sym' && ev.target.checked) react(sheetMate, ev.target.value === 'cramps' ? 'nod' : 'bounce');
  });
  $('[data-cancel]', dlg).addEventListener('click', () => dlg.close());
  const qs = $('[data-qstart]', dlg);
  if (qs) qs.addEventListener('click', () => { dlg.close(); periodStartedOn(iso); });
  const del = $('[data-del]', dlg);
  if (del) del.addEventListener('click', async () => {
    dlg.close();
    if (await confirmDialog({ title: 'Delete this day?', body: `This removes everything logged for ${niceDate(iso)}.`, ok: 'Delete', danger: true })) {
      store.deleteDay(iso);
      syncReminder();
      toast('Deleted. That day is clear now.', { e: 'idle', kind: 'nod' });
      route();
    }
  });
  $('[data-day-form]', dlg).addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = new FormData(ev.target);
    const picked = f.get('flow') || null;
    const ended = picked === 'ended';
    // "Period ended": a period day keeps its flow and becomes the last day; a day after the period has no flow
    const flow = ended ? (isPeriodDay(e) ? e.flow : null) : picked;
    const symptoms = f.getAll('sym');
    const entry = { flow, symptoms, mood: f.get('mood') || null, note: (f.get('note') || '').trim() };
    store.saveDay(iso, entry);
    if (ended) {
      store.endPeriodOn(iso);
      syncReminder();
      dlg.close();
      if (store.lastSaveOk) { sfx('save'); toast(`${say('Got it — your period is marked as ended.', 'Got it — her period is marked as ended.')} ${afterLine(1, vibe())}`, { e: 'happy', ms: 5200 }); }
      route();
      return;
    }
    // 1.8.0: she said which day her period started → Day 1 is that date, earlier unlogged days get filled in
    // an "earlier" start (1.0.5) wins over the chips; only 1–14 days back is accepted
    const other = f.get('pstart_other');
    const okOther = other && other < iso && diffDays(parse(other), parse(iso)) <= 14;
    const start = okOther ? other : f.get('pstart');
    if (PERIOD_FLOWS.includes(flow) && start) store.setPeriodStart(iso, start);
    syncReminder();
    dlg.close();
    afterSave(iso, entry, t);
  });
}

/** The mate answers one of the daily-question chips (1.0.6). Nothing is saved; it's just a chat. */
function answerAsk(i) {
  const ask = dailyAsk();
  const r = ask.replies[i];
  if (!r) return;
  const bubble = $('[data-bubble]');
  const svg = $('.scene-mate .mate');
  if (bubble) { bubble.textContent = r[1]; bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop'); }
  if (svg) { expr(svg, r[2]); react(svg, r[2] === 'care' || r[2] === 'sleepy' ? 'nod' : 'hop'); if (r[2] === 'love') burst(svg, 'heart', 3); }
  sfx(r[2] === 'care' ? 'gentle' : 'sparkle');
  const chips = $('[data-ask-chips]');
  if (chips) { chips.innerHTML = `<button type="button" class="ask-chip ghost" data-ask-next>Ask me something else</button>`; }
}

document.addEventListener('click', (ev) => {
  const nextBtn = ev.target.closest('[data-ask-next], [data-bubble][data-ask]');
  if (!nextBtn) return;
  const ask = dailyAsk({ next: true });
  const bubble = $('[data-bubble]');
  if (bubble) { bubble.textContent = ask.q; bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop'); }
  const chips = $('[data-ask-chips]');
  if (chips) chips.outerHTML = askChips(ask);
  const svg = $('.scene-mate .mate');
  if (svg) { expr(svg, 'happy'); react(svg, 'nod'); setTimeout(() => expr(svg, 'idle'), 1200); }
});

/** "My period started on this day" for a past day (calendar, 1.0.5): logs her usual length as one period. */
function periodStartedOn(iso) {
  const r = store.addPastPeriod(iso);
  if (!r) return;
  const res = store.resolveExpectation();
  syncReminder();
  const d = parse(iso);
  calMonth = new Date(d.getFullYear(), d.getMonth(), 1, 12); selected = iso;
  if (store.lastSaveOk) {
    sfx('save');
    const est = estimate();
    toast(`Saved ${niceDate(r.start, { month: 'short', day: 'numeric' })}${r.end !== r.start ? ` – ${niceDate(r.end, { month: 'short', day: 'numeric' })}` : ''} as a period.${est && !store.get().expected ? ` Next one: around ${niceDate(est.center, { month: 'short', day: 'numeric' })} (my guess).` : ''}`, { e: 'happy', ms: 5200 });
    if (res) setTimeout(() => toast(expectLine(res), { e: 'happy', ms: 5200 }), 900);
  }
  route();
}

/** A future day on the calendar (1.0.5): it can't be logged, but it can be the day she expects her period. */
function openFutureDay(iso) {
  const ex = store.get().expected;
  const est = estimate();
  const isEx = ex && ex.date === iso;
  const isGuess = !ex && est && est.center === iso;
  const dlg = openSheet(`
    <form method="dialog" data-future-form>
      <div class="sheet-head"><div class="mate-mini">${mate({ expr: 'wink', label: '' })}</div>
        <div><h2 id="sheet-title">${niceDate(iso, { weekday: 'long', month: 'long', day: 'numeric' })}</h2><span class="chip">in ${diffDays(parse(todayIso()), parse(iso))} day${diffDays(parse(todayIso()), parse(iso)) === 1 ? '' : 's'}</span></div></div>
      <p class="small">${isEx ? `This is ${W.your} expected date (the filled drop on the calendar).` : isGuess ? `This is my guess for ${W.your} next period (the outlined drop on the calendar), from the periods you logged.` : `This day hasn’t happened yet, so it can’t be logged. ${ex ? `${W.Your} expected date is ${niceDate(ex.date, { month: 'short', day: 'numeric' })}.` : est ? `My guess for the next period is ${niceDate(est.center, { month: 'short', day: 'numeric' })}.` : ''}`}</p>
      <div class="sheet-actions"><span></span><div class="btn-row">
        <button type="button" class="btn ghost" data-cancel>Close</button>
        ${isEx ? `<button type="button" class="btn ghost" data-fx="clear">Clear expected date</button>`
          : `<button type="button" class="btn" data-fx="set">${isGuess ? `${ICONS.check}Yes, confirm this date` : `${say('I expect my period this day', 'She expects it this day')}`}</button>`}
      </div></div>
    </form>`);
  $('[data-cancel]', dlg).addEventListener('click', () => dlg.close());
  $('[data-fx]', dlg).addEventListener('click', (ev) => {
    dlg.close();
    if (ev.currentTarget.dataset.fx === 'clear') { store.setExpected(null); syncReminder(); toast('Expected date cleared.', { e: 'idle', kind: 'nod' }); route(); return; }
    setExpectedDate(iso, { guess: isGuess });
  });
}

const EXPECT_MAX_DAYS = 120; // a date further out is almost always a typo (1.0.7)
function setExpectedDate(date, { guess = false } = {}) {
  if (diffDays(parse(todayIso()), parse(date)) > EXPECT_MAX_DAYS) { toast('That’s more than 4 months away. Pick a date in the next 4 months — Puffkin keeps it to one cycle at a time.', { e: 'idle', kind: 'nod', ms: 5200 }); return; }
  store.setExpected(date, { guess: guess || estimate()?.center === date });
  syncReminder(); // heads-ups for the week before it
  const days = diffDays(parse(todayIso()), parse(date));
  toast(`Got it! Expecting it around ${niceDate(date, { month: 'short', day: 'numeric' })}${days > 0 ? ` — in ${days} day${days === 1 ? '' : 's'}` : ''}. I’ll give you a heads-up the week before.`, { e: 'happy', ms: 5000 });
  route();
}

function expectLine(r) {
  return r.diff === 0 ? 'And it came right on your expected date! 🎯 Noted in Insights.' : `It came ${Math.abs(r.diff)} day${Math.abs(r.diff) === 1 ? '' : 's'} ${r.diff > 0 ? 'later' : 'earlier'} than you expected — that’s very normal. Noted in Insights. 📊`;
}

function afterSave(iso, entry, t) {
  const empty = !entry.flow && !entry.symptoms.length && !entry.mood && !entry.note;
  const script = reactionScript(entry, vibe(), t);
  const d = parse(iso);
  if (location.hash.startsWith('#/tracker')) { calMonth = new Date(d.getFullYear(), d.getMonth(), 1, 12); selected = iso; }
  // before drawing the page, so an answered expected date is gone from it straight away (1.0.8)
  const res = store.lastSaveOk && !empty ? store.resolveExpectation() : null;
  if (res) syncReminder();
  route();
  const cell = $(`[data-day="${iso}"]`);
  if (cell) cell.classList.add('just-saved');
  if (!store.lastSaveOk) return; // the storage warning explains what happened
  if (empty) { toast('Saved — nothing logged for that day.', { e: 'idle', kind: 'nod' }); return; }
  sfx(script.gentle ? 'gentle' : 'save');
  const lines = res ? [...script.lines, expectLine(res)] : script.lines;
  moment({ lines, e: script.e, exprs: script.exprs, kind: script.kind, fx: script.fx, gentle: script.gentle });
  const pageMate = $('.scene-mate .mate') || $('[data-cal-mate] .mate');
  if (pageMate) cheer(pageMate, script.gentle ? { e: 'care', kind: 'nod', settle: 'idle', hold: 2200 } : { e: script.e, fx: script.fx || 'heart' });
  const hop = $('.j-hopper .mate');
  if (hop) react(hop, script.gentle ? 'nod' : 'hop');
}

function openRange() {
  const iso = todayIso();
  // 1.0.5: it's a *past* period, so don't default the last day to today (that made a 15-day "period" or an error
  // as soon as she changed the first day). Default: about one cycle before the last logged start, her usual length.
  const ps = getPeriods(), len = usualLength();
  const back = ps.length ? fmt(addDays(parse(ps[0].start), -(estimate(ps)?.avgCycle || 28))) : fmt(addDays(parse(iso), -28));
  const start = back > iso ? fmt(addDays(parse(iso), -28)) : back;
  const endOf = (st) => { const e = fmt(addDays(parse(st), len - 1)); return e > iso ? iso : e; };
  const dlg = openSheet(`
    <form method="dialog" data-range-form novalidate>
      <div class="sheet-head"><div class="mate-mini">${mate({ expr: 'idle', label: '' })}</div><h2 id="sheet-title">${say('Log a past period', 'Log her past period')}</h2></div>
      <p class="small muted">Pick the first and last day you bled. You can fine-tune each day afterwards.</p>
      <div class="grid two-dates" style="grid-template-columns:1fr 1fr;gap:12px">
        <div class="field"><label for="r-start">First day</label><input type="date" id="r-start" name="start" value="${start}" max="${iso}" required></div>
        <div class="field"><label for="r-end">Last day</label><input type="date" id="r-end" name="end" value="${endOf(start)}" max="${iso}" required></div>
      </div>
      <div class="field"><label for="r-flow">Usual flow</label><select id="r-flow" name="flow"><option value="light">Light</option><option value="medium" selected>Medium</option><option value="heavy">Heavy</option></select></div>
      <p class="small" data-range-msg role="alert"></p>
      <div class="sheet-actions"><span></span><div class="btn-row"><button type="button" class="btn ghost" data-cancel>Cancel</button><button class="btn" type="submit">${ICONS.check}Save period</button></div></div>
    </form>`);
  $('[data-cancel]', dlg).addEventListener('click', () => dlg.close());
  // the last day follows the first day (her usual length) until she changes it herself
  let endTouched = false;
  $('#r-end', dlg).addEventListener('input', () => { endTouched = true; });
  $('#r-start', dlg).addEventListener('change', (ev) => { if (!endTouched && /^\d{4}-\d{2}-\d{2}$/.test(ev.target.value)) $('#r-end', dlg).value = endOf(ev.target.value); });
  $('[data-range-form]', dlg).addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = new FormData(ev.target);
    const s = f.get('start'), e = f.get('end');
    const msg = $('[data-range-msg]', dlg);
    const warn = (t) => { msg.textContent = t; sfx('warn'); };
    if (!s || !e) { warn('Please choose both dates.'); return; }
    if (e < s) { warn('The last day needs to be on or after the first day.'); return; }
    if (e > iso) { warn('Future days can’t be logged yet.'); return; }
    if (s > iso) { warn('Future days can’t be logged yet.'); return; }
    if (s < '1900-01-01') { warn('Please pick a date after 1900.'); return; }
    if (diffDays(parse(s), parse(e)) > 14) { warn('That’s more than 15 days. Please log long bleeds day by day — and if bleeding lasts this long, it’s worth talking to a doctor.'); return; }
    const n = store.logRange(s, e, f.get('flow'));
    const res = store.resolveExpectation();
    if (res) setTimeout(() => toast(expectLine(res), { e: 'happy', ms: 5200 }), 900);
    dlg.close();
    const d = parse(s);
    calMonth = new Date(d.getFullYear(), d.getMonth(), 1, 12);
    if (store.lastSaveOk) sfx('save');
    if (store.lastSaveOk) toast(`Saved ${n} day${n > 1 ? 's' : ''}: ${niceDate(s, { month: 'short', day: 'numeric' })} – ${niceDate(e, { month: 'short', day: 'numeric' })}.`);
    location.hash === '#/tracker' ? route() : (location.hash = '#/tracker');
  });
}

/* ================= TRACKER ================= */
function calendarHTML() {
  const s = store.get().settings;
  const days = store.get().days;
  const iso = todayIso();
  const est = estimate();
  const exp = store.get().expected ? store.get().expected.date : null;
  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  const first = new Date(y, m, 1, 12);
  const offset = (first.getDay() - s.weekStart + 7) % 7;
  const start = addDays(first, -offset);
  const dows = Array.from({ length: 7 }, (_, i) => addDays(start, i).toLocaleDateString(undefined, { weekday: 'short' }));
  let cells = '';
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i);
    const di = fmt(d);
    const e = days[di];
    const period = isPeriodDay(e);
    const maybe = !period && est && di >= est.from && di <= est.to && di >= iso;
    const guess = !period && est && di === est.center && di !== exp && di >= iso; // Puffkin's guess (1.0.5)
    const cls = ['day', d.getMonth() !== m ? 'out' : '', period ? 'period' : '', e && e.flow === 'spotting' ? 'spot' : '', maybe ? 'maybe' : '', guess ? 'guess' : '', di === exp ? 'expected' : '', di === iso ? 'today' : '', di === selected ? 'selected' : ''].join(' ');
    const flow = e && (period || e.flow === 'spotting') ? e.flow : ''; // the cell fills up to match the flow
    const extra = e && (e.symptoms.length || e.mood || e.note);
    const label = [
      d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }),
      di === iso ? 'today' : '',
      period ? (e.flow === 'unlogged' ? 'period day, flow not logged' : `period day, ${e.flow} flow`) : e && e.flow === 'spotting' ? 'spotting' : '',
      maybe ? 'possible period start (estimate)' : '',
      di === exp ? `${W.your} expected start date` : '',
      guess ? 'Puffkin’s guess for the next period' : '',
      extra ? 'has notes or symptoms' : '',
    ].filter(Boolean).join(', ');
    cells += `<button class="${cls}" data-day="${di}"${flow ? ` data-flow="${flow}"` : ''} aria-label="${label}">
      ${flow ? `<span class="fill" aria-hidden="true"></span><span class="fill-num" aria-hidden="true"><span>${d.getDate()}</span><span class="marks"></span></span>` : ''}<span class="num" aria-hidden="true">${d.getDate()}</span>
      <span class="marks" aria-hidden="true">${di === exp && !period ? DROP_FULL : guess ? DROP_LINE : ''}</span>
      ${extra ? '<span class="note-dot" aria-hidden="true"></span>' : ''}
    </button>`;
  }
  return `
    <div class="cal-head">
      <button class="btn ghost icon" data-month="-1" aria-label="Previous month">${ICONS.left}</button>
      <h2 aria-live="polite">${calMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
      <button class="btn ghost icon" data-month="1" aria-label="Next month">${ICONS.right}</button>
    </div>
    <div class="cal-grid" role="group" aria-label="Calendar days">
      ${dows.map((w) => `<div class="cal-dow" aria-hidden="true">${w}</div>`).join('')}
      ${cells}
    </div>
    <ul class="legend" style="margin-top:12px">
      <li class="fill-key"><span class="fk" data-flow="spotting"></span><span class="fk" data-flow="light"></span><span class="fk" data-flow="medium"></span><span class="fk" data-flow="heavy"></span>Filled by flow: spotting → heavy</li>
      ${Object.values(store.get().days).some((x) => x.flow === 'unlogged') ? '<li class="fill-key"><span class="fk" data-flow="unlogged"></span>Period day, flow not logged</li>' : ''}
      ${est ? '<li><span class="lg-day maybe" aria-hidden="true"></span>Could start (Puffkin’s range)</li>' : ''}
      ${est ? `<li><span class="lg-day guess" aria-hidden="true">${DROP_LINE}</span>Puffkin’s guess — tap it to confirm</li>` : ''}
      <li><span class="lg-day expected" aria-hidden="true">${DROP_FULL}</span>${say('Your expected date', 'Her expected date')}</li>
      <li><span class="lg-day today" aria-hidden="true"></span>Today</li>
      <li><span class="lg-dot" aria-hidden="true"></span>Notes / symptoms</li>
    </ul>`;
}

function trackerTabs(ins) {
  return `<div class="play-tabs" role="tablist" aria-label="Tracker sections">
      <a role="tab" class="ptab ${ins ? '' : 'on'}" aria-selected="${!ins}" href="#/tracker">📅 Calendar</a>
      <a role="tab" class="ptab ${ins ? 'on' : ''}" aria-selected="${ins}" href="#/tracker/insights">📊 Insights</a>
    </div>`;
}

function tracker(sub) {
  if (sub === 'insights') {
    main.innerHTML = `<section class="page">${demoBanner()}
      <div class="page-head"><div><p class="eyebrow">${ICONS.tracker.replace('<svg ', '<svg width="18" height="18" ')}Tracker</p><h1>Insights</h1><p>Your patterns, your plan, and how your expected dates turned out.</p></div></div>
      ${trackerTabs(true)}${insightsHTML()}</section>`;
    return;
  }
  const t = currentTheme();
  const periods = getPeriods();
  const est = estimate(periods);
  const st = status();
  const recent = [...periods].reverse().slice(0, 8);
  main.innerHTML = `
  <section class="page">
    ${demoBanner()}
    <div class="page-head"><div><p class="eyebrow">${ICONS.tracker.replace('<svg ', '<svg width="18" height="18" ')}Tracker</p><h1>${say('Your calendar', 'Her calendar')}</h1><p>${say('Tap a past day to log it or say your period started then; tap a future day to set the date you expect it.', 'Tap a past day to log it or say her period started then; tap a future day to set the date she expects it.')}</p></div>
      <div data-cal-mate style="width:84px">${mate({ idle: true })}</div></div>
    ${trackerTabs(false)}
    ${st.kind !== 'empty' ? `<div class="card journey-card">${journeyBar(st, todayIso())}</div>` : ''}
    <div class="tracker">
      <div class="card">
        ${calendarHTML()}
        <div class="cal-quick">
          <button class="btn period" data-log="${todayIso()}">${ICONS.plus}${logShort(!!store.getDay(todayIso()))}</button>
          <button class="btn ghost" data-range>${ICONS.edit}${pastLabel()}</button>
          ${(st.kind === 'period' || st.kind === 'period-maybe') && store.get().notify?.ended !== st.last.start ? `<button class="btn ghost" data-ended style="grid-column:1/-1">${say('My period has ended', 'Her period has ended')}</button>` : ''}
          <button class="btn ghost small" data-month="0" style="grid-column:1/-1">Jump to this month</button>
        </div>
      </div>
      <div class="grid">
        ${expectCardHTML()}
        <div class="card">
          <h2>Looking ahead</h2>
          ${est ? `
            <div class="stat-row">
              <div class="stat"><b>${est.avgCycle}</b><span>avg. cycle (days)</span></div>
              <div class="stat"><b>${est.avgLength}</b><span>avg. period (days)</span></div>
              <div class="stat"><b>±${est.spread}</b><span>wiggle room (days)</span></div>
            </div>
            ${estLine(est)}
            ${st.kind === 'late' ? `<div class="notice">${ICONS.moon}<p class="small">No period logged in that window yet. Late periods are common. If it’s arrived, log the first day. <a href="#/guide/late">Read about late or missed periods</a>.</p></div>` : ''}
          ` : `<p>${periods.length === 0 ? 'No periods logged yet.' : 'One period logged so far.'} I need at least two logged periods before I can make even a rough guess — so for now, no estimate.</p>`}
          <p class="small muted">Cycles and periods vary from person to person and month to month. A period lasting roughly 4–7 days is a general reference, not a rule. Estimates are based only on what you log, can be wrong, and <strong>can’t be used as contraception</strong>.</p>
        </div>
        <div class="card">
          <h2>Logged periods</h2>
          ${recent.length ? `<ul class="history">${recent.map((p) => `
            <li>
              <span class="h-dot" aria-hidden="true">${p.length}</span>
              <div class="h-main"><strong>${niceRange(p.start, p.end)}</strong>
                <span>${p.length} day${p.length > 1 ? 's' : ''}${p.cycle ? ` · next began ${p.cycle} days later` : ' · most recent'}</span></div>
              <button class="btn ghost icon" data-goto="${p.start}" aria-label="Edit period starting ${niceDate(p.start)}">${ICONS.edit}</button>
              <button class="btn ghost icon" data-delp="${p.start}" aria-label="Delete period starting ${niceDate(p.start)}">${ICONS.trash}</button>
            </li>`).join('')}</ul>` : `<p class="muted">Periods you log will appear here, with their length and the gap between them.</p>`}
        </div>
      </div>
    </div>
  </section>`;
}

/* ================= PLAY ================= */
function playProgress() {
  const p = progress();
  const ch = todaysChallenge();
  const next = Object.keys(UNLOCKS).map(Number).find((l) => l > p.level);
  const dots = weekDots();
  return `<div class="card play-progress merged">
    <div class="pp-level">
      <div class="lv-badge" aria-hidden="true">${p.level}</div>
      <div><h2>Puffkin level ${p.level}</h2>
        <div class="progress big" role="progressbar" aria-label="Hearts to next level" aria-valuemin="0" aria-valuemax="${p.need}" aria-valuenow="${p.into}"><i style="width:${p.pct}%"></i></div>
        <p class="small muted">💗 ${p.xp} hearts${next ? ` · Level ${next} unlocks: ${esc(UNLOCKS[next])}` : ''}</p></div>
    </div>
    <a class="pp-daily ${ch.done ? 'done' : ''}" href="#/play/${ch.game}">
      <h2>${ch.done ? '✅' : '🎯'} Today’s challenge</h2>
      <p>${esc(ch.text)}</p>
      <p class="small muted">${ch.done ? 'Done! A new one arrives tomorrow.' : `Best today: ${ch.best} / ${ch.goal} · +40 💗`}</p>
    </a>
    <div class="pp-week">
      <h2>🗓️ This week</h2>
      <div class="week-dots">${dots.map((d) => `<span class="${d.on ? 'on' : ''} ${d.today ? 'today' : ''}" title="${d.d}">${d.on ? '💗' : ''}</span>`).join('')}</div>
      <p class="small muted">Days you played. Skipping a day never resets anything.</p>
    </div>
  </div>`;
}

/* Play: "How are you feeling?" picks (Notion games task, Dec 2026).
   Three moods, each pointing at a few activities or games. No data saved; it only suggests. */
const PLAY_MOODS = [
  { id: 'comfort', label: '🫶 Need comfort', line: 'Gentle and slow. Pick one:', picks: ['breathe', 'cozy', 'mood'] },
  { id: 'fun', label: '🎉 Want some fun', line: 'Let’s play! Pick one:', picks: ['catch', 'hop', 'bubbles'] },
  { id: 'time', label: '☕ Just passing time', line: 'Easy, no rush. Pick one:', picks: ['sprout', 'dressup', 'kind'] },
];
function moodPicksHTML(id) {
  const m = PLAY_MOODS.find((x) => x.id === id);
  if (!m) return '';
  const find = (pid) => ACTIVITIES.find((a) => a.id === pid) || GAMES.find((g) => g.id === pid);
  return `<p class="small muted">${m.line}</p><div class="mood-links">${m.picks.map(find).filter(Boolean).map((x) =>
    `<a class="chip mood-link" href="#/play/${x.id}">${x.emoji ? `<span aria-hidden="true">${x.emoji}</span> ` : ''}${esc(x.title)}</a>`).join('')}</div>`;
}
const moodBox = () => `
    <div class="card mood-picks">
      <h2>How are you feeling?</h2>
      <div class="mood-chips" role="group" aria-label="Pick a mood">${PLAY_MOODS.map((m) => `<button class="mood-chip" data-moodpick="${m.id}" aria-pressed="false">${m.label}</button>`).join('')}</div>
      <div data-mood-out aria-live="polite"></div>
    </div>`;

function play(sub) {
  if (sub && Object.prototype.hasOwnProperty.call(RUNNERS, sub)) { RUNNERS[sub](main); return; }
  if (sub && Object.prototype.hasOwnProperty.call(GAME_RUNNERS, sub)) { GAME_RUNNERS[sub](main); return; }
  const games = sub === 'games';
  const stickers = store.get().play.stickers;
  const garden = store.get().play.garden;
  const t = currentTheme();
  const total = THEMES.length * (ACTIVITIES.length + GAMES.length + 1);
  const badgeFor = (act) => ICONS[BADGE_ICON[act] || GAME_BADGE[act] || (act === 'academy' ? 'guide' : 'sparkle')];
  const flowerSvg = (i) => `<svg viewBox="0 0 32 44" aria-hidden="true"><path d="M16 44V22" stroke="#5F9E63" stroke-width="3"/><g fill="${['#F48AA0', '#FFD75E', '#BBA9FF', '#FF9C57'][i % 4]}"><circle cx="16" cy="9" r="6"/><circle cx="23" cy="16" r="6"/><circle cx="16" cy="23" r="6"/><circle cx="9" cy="16" r="6"/></g><circle cx="16" cy="16" r="4" fill="#fff"/></svg>`;
  main.innerHTML = `
  <section class="page">
    <div class="page-head"><div><p class="eyebrow">${ICONS.play.replace('<svg ', '<svg width="18" height="18" ')}Play</p><h1>${games ? `Game Garden with ${esc(t.mate)}` : 'Calm corner'}</h1>
      <p>${games ? 'Cute little games — feed, dress up, garden and catch treats with today’s mate.' : 'Quick, soothing moments. No scores, no timers, no health info needed.'}</p></div></div>
    <div class="play-tabs" role="tablist" aria-label="Play sections">
      <a role="tab" class="ptab ${games ? '' : 'on'}" aria-selected="${!games}" href="#/play">🌿 Calm corner</a>
      <a role="tab" class="ptab ${games ? 'on' : ''}" aria-selected="${games}" href="#/play/games">🎮 Game garden</a>
    </div>
    ${moodBox()}
    ${playProgress()}
    <div class="play-grid stagger">
      ${games ? GAMES.map((g) => `
        <a class="ticket game" href="#/play/${g.id}">
          <span class="t-art">${mate({ expr: g.e, prop: g.prop || '', label: '' })}<span class="t-emoji" aria-hidden="true">${g.emoji}</span></span>
          <span><h3>${g.title}</h3><p>${g.blurb}</p>${g.tag ? `<span class="chip">${g.tag}</span>` : ''}${store.get().play.best[g.id] ? `<span class="chip">⭐ Best ${store.get().play.best[g.id]}</span>` : ''}</span>
        </a>`).join('') : ACTIVITIES.map((a) => `
        <a class="ticket" href="#/play/${a.id}">
          <span class="t-art">${mate({ expr: a.e, prop: a.prop || '', label: '' })}</span>
          <span><h3>${a.title}</h3><p>${a.blurb}</p><span class="chip">${a.time}</span></span>
        </a>`).join('')}
    </div>
    <div class="card stitched collection">
      <section>
        <h2>Sticker shelf <small>${stickers.length} of ${total} collected</small></h2>
        <p class="small muted">Finish an activity, game or Partner Academy level to earn a sticker of the mate you’re with. A new mate visits every day — collect the whole family!</p>
        <div class="shelf">${stickers.length ? stickers.map((sid) => {
          const [act, tid] = sid.split(':');
          const th = themeById(tid);
          return `<span class="sticker" title="${esc(th.mate)} · ${esc(act)}">${mateSVG({ species: th.species, colors: th.char, expr: 'happy', tid: th.id, label: `${th.mate} sticker` })}<span class="badge">${badgeFor(act)}</span></span>`;
        }).join('') : '<p class="muted">No stickers yet — they’ll collect here.</p>'}</div>
      </section>
      <section>
        <h2>Your garden <small>${garden} flower${garden === 1 ? '' : 's'}</small></h2>
        <p class="small muted">Petal Match and Sprout Garden both plant flowers here.</p>
        <div class="garden" role="img" aria-label="${garden} flower${garden === 1 ? '' : 's'} in your garden">${garden ? Array.from({ length: garden }, (_, i) => flowerSvg(i)).join('') : '<p class="muted">Nothing planted yet.</p>'}</div>
      </section>
    </div>
  </section>`;
}

/* ================= GUIDE ================= */
function srcList(keys) {
  return `<div class="sources"><h3>Sources</h3><ul>${keys.map((k) => {
    const s = SOURCES[k];
    return `<li><a href="${s.url}" target="_blank" rel="noopener noreferrer">${esc(s.org)} — ${esc(s.title)}<span class="sr-only"> (opens in a new tab)</span></a> <span class="date">· ${esc(s.date)}</span></li>`;
  }).join('')}</ul></div>`;
}

const QUIZ_LEN = 7;
let quizIdx = 0, quizScore = 0, quizStreak = 0, quizSet = null, quizAnswered = false;
const quizAdvance = () => { quizAnswered = false; quizIdx++; if (quizIdx >= QUIZ_LEN) store.setBest('quiz', quizScore); };
const quizQs = () => (quizSet ||= [...QUIZ].sort(() => Math.random() - 0.5).slice(0, QUIZ_LEN));
function quizHTML() {
  if (quizIdx >= QUIZ_LEN) {
    return `<div class="quiz-q"><p class="quiz-num">All done!</p><h3>You got ${quizScore} of ${QUIZ_LEN} ${quizScore >= QUIZ_LEN - 1 ? '— superstar! 🌟' : '— nice learning together! 💛'}</h3><p class="small muted">Best score: ${Math.max(store.get().play.best.quiz || 0, quizScore)}/${QUIZ_LEN} · ${QUIZ.length} questions in the deck — play again for a new mix.</p></div>
      <div class="btn-row"><button class="btn small" data-quiz-reset>Play again</button></div>`;
  }
  const q = quizQs()[quizIdx];
  return `<div class="quiz-q"><p class="quiz-num">Question ${quizIdx + 1} of ${QUIZ_LEN}${quizStreak >= 2 ? ` · 🔥 ${quizStreak} in a row` : ''}</p><h3>“${esc(q.q)}”</h3></div>
    <div class="btn-row quiz-answers"><button class="btn" data-quiz="fact">✅ Fact</button><button class="btn accent" data-quiz="myth">🙅 Myth</button></div>
    <div class="quiz-why" data-quiz-why hidden></div>`;
}

function guideTabs(which = 'you') {
  const tab = (id, href, label) => `<a role="tab" class="ptab ${which === id ? 'on' : ''}" aria-selected="${which === id}" href="${href}">${label}</a>`;
  return `<div class="play-tabs" role="tablist" aria-label="Guide sections">
      ${tab('you', '#/guide', say('🌸 For you', '🌸 For her'))}${tab('partners', '#/guide/partners', say('👋 Partners', '👋 For you'))}${tab('products', '#/products', '🛍️ Products')}
    </div>`;
}

function guide(sub) {
  const read = store.get().play.read;
  if (sub === 'partners' || sub === 'academy') {
    const p = academyProgress();
    main.innerHTML = `
    <section class="page">
      <div class="page-head"><div><p class="eyebrow">${ICONS.guide.replace('<svg ', '<svg width="18" height="18" ')}Health guide</p><h1>${say('For guys & partners', 'For you: how to help her')}</h1>
        <p>Partner Academy: ${p.pct}% · ${esc(p.rank)}</p></div></div>
      ${guideTabs('partners')}
      ${partnersHTML()}
      <p class="small muted" style="margin-top:18px">Facts are summarised from the linked sources (checked 1 November 2026). Support tips are Puffkin’s friendly suggestions.</p>
    </section>`;
    bindAcademy(main);
    if (sub === 'academy') setTimeout(() => $('#topic-academy')?.scrollIntoView({ block: 'start', behavior: motionOn() ? 'smooth' : 'auto' }), 60);
    return;
  }
  if (quizAnswered) quizAdvance(); // she left after answering: go on, so a question never counts twice (1.0.8)
  main.innerHTML = `
  <section class="page">
    <div class="page-head"><div><p class="eyebrow">${ICONS.guide.replace('<svg ', '<svg width="18" height="18" ')}Health guide</p><h1>Gentle, honest info</h1>
      <p>${read.length} of ${TOPICS.length} topics read ${'🌸'.repeat(read.length)}</p></div></div>
    ${guideTabs('you')}
    ${forHer() ? `<div class="notice partner-note">${ICONS.heart}<p class="small"><strong>This guide is written to her</strong>, so it says “you” and “your period”. Reading it helps you understand what she goes through. For how to help her, see <a href="#/guide/partners">For you</a>.</p></div>` : ''}
    <div class="guide-top">
      <div class="card guide-intro">
        ${mate({ expr: 'care' })}
        <div>
          <p style="margin-bottom:6px"><strong>General information, written in plain language and based on the public-health and clinical sources listed under each topic.</strong></p>
          <p class="small muted" style="margin:0">It can’t diagnose you or replace advice from a doctor, nurse or pharmacist. Advice, medicines and services differ by age and country — if you’re a young teen, a parent, carer, school nurse or other trusted adult can help you get support.</p>
        </div>
      </div>
      <a class="urgent-cta" href="#/guide/urgent" data-jump="urgent">${badge('alert', 'period')}<span><strong>Need help now?</strong>Signs that need urgent or emergency care</span></a>
    </div>
    <div class="card quiz stitched" data-quiz-card>
      <div class="quiz-mate">${mate({ expr: 'wow', idle: true })}</div>
      <div class="quiz-body"><p class="eyebrow">🧠 Myth or fact?</p><div data-quiz-box>${quizHTML()}</div></div>
    </div>
    <nav class="topic-nav" aria-label="Guide topics">
      ${TOPICS.map((tp) => `<a class="chip" href="#/guide/${tp.id}" data-jump="${tp.id}">${read.includes(tp.id) ? '✓ ' : ''}${esc(tp.title)}</a>`).join('')}
      <a class="chip" href="#/guide/urgent" data-jump="urgent" style="border-color:var(--period)">Get help now</a>
    </nav>
    <div class="topics">
      ${TOPICS.map((tp) => `
        <article class="card topic ${tp.quiet ? 'quiet' : ''}" id="topic-${tp.id}" aria-labelledby="h-${tp.id}">
          <div class="topic-head">${badge(tp.icon)}<div><span class="chip">${esc(tp.tag)}</span><h2 id="h-${tp.id}">${esc(tp.title)}</h2></div></div>
          <p><strong>${esc(tp.short)}</strong></p>
          <ul>${tp.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
          <div class="tip"><span class="tip-mate">${mate({ expr: tp.quiet ? 'care' : 'happy', label: '' })}</span><p><strong>${esc(currentTheme().mate)}’s tip:</strong> ${esc(TIPS[tp.id] || '')}</p></div>
          <details><summary>More detail</summary><ul>${tp.more.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></details>
          <div class="advice"><h3>${ICONS.heart.replace('<svg ', '<svg width="18" height="18" ')}Worth talking to a doctor or nurse if…</h3><ul>${tp.advice.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>
          <button class="tog read-btn ${read.includes(tp.id) ? 'on' : ''}" data-read="${tp.id}" aria-pressed="${read.includes(tp.id)}">${read.includes(tp.id) ? '✓ Read' : 'Mark as read'}</button>
          ${srcList(tp.sources)}
        </article>`).join('')}
      <article class="card urgent topic quiet" id="topic-urgent" aria-labelledby="h-urgent" style="grid-column:1/-1">
        <h2 id="h-urgent">${ICONS.alert.replace('<svg ', '<svg width="30" height="30" style="color:var(--period)" ')}Get help now</h2>
        <p>Don’t wait, and don’t worry about “overreacting”. These signs need prompt care.</p>
        <div class="u-block em"><h3>Call your local emergency number or go to an emergency department if:</h3><ul>${URGENT.emergency.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>
        <div class="u-block"><h3>Get urgent advice the same day if:</h3><ul>${URGENT.sameDay.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>
        ${emergencyHTML()}
        ${srcList(URGENT.sources)}
      </article>
    </div>
    <p class="small muted" style="margin-top:18px">Summaries written for Puffkin from the linked sources, checked 1 November 2026 (emergency numbers: 26 December 2026). Dates show when each source page was last reviewed or updated.</p>
  </section>`;
  if (sub) {
    const el = document.getElementById(`topic-${sub}`);
    if (el) setTimeout(() => { el.scrollIntoView({ behavior: motionOn() ? 'smooth' : 'auto', block: 'start' }); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }, 60);
  }
}

function answerQuiz(ans) {
  if (quizAnswered) return;
  quizAnswered = true;
  const q = quizQs()[quizIdx];
  const right = (ans === 'fact') === q.fact;
  if (right) { quizScore++; quizStreak++; } else quizStreak = 0;
  const box = $('[data-quiz-box]');
  $$('[data-quiz]', box).forEach((b) => (b.disabled = true));
  const why = $('[data-quiz-why]', box);
  why.hidden = false;
  why.innerHTML = `<p><strong>${right ? 'Yes! 🎉' : 'Ooh, sneaky one! 🙈'}</strong> It’s a <strong>${q.fact ? 'fact' : 'myth'}</strong>. ${esc(q.why)} <span class="small muted">— ${esc(SOURCES[q.src].org)}</span></p><button class="btn small" data-quiz-next>${quizIdx + 1 < QUIZ_LEN ? 'Next question' : 'See my score'}</button>`;
  const svg = $('.quiz-mate .mate');
  cheer(svg, right ? { e: 'cheer', fx: 'spark', settle: 'happy' } : { e: 'eep', kind: 'wiggle', settle: 'happy' });
  announce(`${right ? 'Correct' : 'Not quite'}. It’s a ${q.fact ? 'fact' : 'myth'}. ${q.why}`);
}

/* ================= SETTINGS ================= */
function themeCard(th, active) {
  const k = th.tokens;
  const isToday = th.day === new Date().getDay();
  return `<button class="tcard" data-theme="${th.id}" aria-pressed="${active}" style="background:${k.surface};color:${k.ink}" aria-label="${esc(th.mate)} — ${esc(th.name)}, ${DAY_NAMES[th.day]}'s mate${active ? ', active' : ''}">
    <span class="t-scene" style="background:${k.bg};background-image:${th.pattern}">
      <span class="t-mini" style="background:${k.surface}">${[k.period, k.period, k.surface2, k.surface2, k.surface2, k.primary, k.surface2, k.accent].map((c, i) => `<i style="background:${c};${i === 7 ? '' : `border:1.5px solid ${k.line}`}"></i>`).join('')}</span>
      <span class="t-mode" style="background:${isToday ? k.primary : k.surface};color:${isToday ? k.onPrimary : k.ink}">${isToday ? 'Today · ' : ''}${DAY_NAMES[th.day].slice(0, 3)}</span>
      ${mateSVG({ species: th.species, colors: th.char, expr: active ? 'happy' : 'idle', tid: th.id, label: '' })}
    </span>
    <span class="t-check" style="background:${k.primary};color:${k.onPrimary}">✓</span>
    <span class="t-info"><strong>${esc(th.mate)}</strong><span style="color:${k.inkSoft}">${esc(th.name)}</span></span>
  </button>`;
}

function soundSettingsHTML() {
  const so = { ...SOUND_DEFAULTS, ...(store.get().settings.sound || {}) };
  const own = (k) => k === 'on' || k === 'vibrate'; // these two work on their own
  const row = (k, label, hint) => `<div class="switch-row"><div><strong>${label}</strong><div class="small muted">${hint}</div></div><span class="switch"><input type="checkbox" name="snd-${k}" ${so[k] ? 'checked' : ''} ${!so.on && !own(k) ? 'disabled' : ''} aria-label="${label}"><span></span></span></div>`;
  const canBuzz = typeof navigator.vibrate === 'function';
  return `<div class="sound-settings">
    ${row('on', 'Sound effects', 'Cute taps, chimes and mate voices. Made on your device — no audio files.')}
    <div class="field vol"><label for="snd-volume">Volume <span class="muted small" data-vol-out>${so.volume}%</span></label>
      <input type="range" id="snd-volume" name="snd-volume" min="0" max="100" step="5" value="${so.volume}" ${so.on ? '' : 'disabled'}></div>
    ${row('ui', 'Buttons & taps', 'Soft pops, page chimes and save sounds.')}
    ${row('mates', 'Mate voices', 'Each mate has its own little voice. Gentle bells for caring moments.')}
    ${row('games', 'Game sounds', 'Pops, dings and boings in the Game Garden.')}
    ${row('celebrate', 'Celebrations', 'Sparkles for finished activities and level-ups.')}
    ${row('vibrate', 'Vibration', canBuzz ? 'Each mate has its own buzz when you touch them, pet them or pick a mood.' : 'Each mate has its own buzz on phones that support it (Android). iPhones don’t let websites vibrate.')}
    <button type="button" class="btn ghost small" data-sound-test data-nosound>🔊 Test sounds & vibration</button>
  </div>`;
}

/* ================= more ================= */
function more() {
  const t = currentTheme();
  const row = (href, icon, title, text) => `<li><a class="more-row" href="${href}"><span class="more-ic" aria-hidden="true">${icon}</span><span class="more-tx"><strong>${title}</strong><span>${text}</span></span><span class="more-go" aria-hidden="true">${ICONS.right}</span></a></li>`;
  main.innerHTML = `
  <section class="page more-page">
    <div class="page-head"><div><p class="eyebrow">${ICONS.more.replace('<svg ', '<svg width="18" height="18" ')}More</p><h1>Everything else</h1>
      <p>The health guide, period products, how the app works, and your settings.</p></div></div>
    <ul class="more-list card" style="--i:1">
      ${forHer() ? `${row('#/guide/partners', '<span class="more-emoji">👋</span>', 'For you: how to help her', 'Understand her cycle and how to support her · Partner Academy')}
      ${row('#/guide', '<span class="more-emoji">🌸</span>', 'For her', 'Her health guide: periods, pain, PMS and when she should see someone')}` : `${row('#/guide', '<span class="more-emoji">🌸</span>', 'For you', 'The health guide: periods, pain, PMS and when to see someone')}
      ${row('#/guide/partners', '<span class="more-emoji">👋</span>', 'For guys & partners', 'Understand periods and how to help · Partner Academy')}`}
      ${row('#/products', ICONS.bag, 'Period products', 'Pads, tampons, cups and period underwear near you')}
    </ul>
    <ul class="more-list card" style="--i:2">
      ${row('#/howto', '<span class="more-emoji">🧭</span>', 'How Puffkin works', 'Every feature explained: logging, the calendar, mates, games and your data')}
      ${row('#/settings', ICONS.settings, 'Settings', `Mates, vibe, sounds and your data · ${esc(t.mate)} today`)}
      ${row('#/feedback', '<span class="more-emoji">💌</span>', 'Send feedback', 'Ideas, bugs, kind words')}
      ${row('#/about', '<span class="more-emoji">🌱</span>', `About ${esc(STUDIO.name)}`, 'Who made Puffkin')}
    </ul>
    <p class="small muted more-legal"><a href="#/privacy">Privacy Policy</a> · <a href="#/terms">Terms of Use</a></p>
  </section>`;
}

function settings() {
  const s = store.get().settings;
  const t = currentTheme();
  const storageOk = store.storageAvailable();
  const daily = s.themeMode !== 'pinned';
  const sw = IS_APP ? 'Always — it’s an app, so everything is already on your phone.' : 'serviceWorker' in navigator ? (navigator.serviceWorker.controller ? 'Ready — after this first visit, the site opens without internet.' : 'Getting ready. Reload once while online to finish offline setup.') : 'This browser doesn’t support offline mode.';
  const seg = (name, val, label) => `<label class="tog"><input type="radio" name="${name}" value="${val}" ${String(s[name]) === String(val) ? 'checked' : ''}>${label}</label>`;
  const sw2 = (name, label, hint, on = s[name]) => `<div class="switch-row"><div><strong>${label}</strong><div class="small muted">${hint}</div></div><span class="switch"><input type="checkbox" name="${name}" ${on ? 'checked' : ''} aria-label="${label}"><span></span></span></div>`;
  main.innerHTML = `
  <section class="page">
    <div class="page-head"><div><p class="eyebrow">${ICONS.settings.replace('<svg ', '<svg width="18" height="18" ')}Settings</p><h1>Make it yours</h1><p>Mates, vibe, comfort and your data.</p></div></div>
    <div class="settings">
      <div class="card span-all">
        <div class="theme-detail" data-theme-detail>
          ${mate({ expr: 'happy', idle: true })}
          <div>
            <p class="eyebrow">${daily ? `${DAY_NAMES[new Date().getDay()]}’s mate` : 'Pinned mate'} · ${esc(t.name)}</p>
            <h2 style="margin-bottom:4px">${esc(t.mate)} the ${esc(t.speciesName)}</h2>
            <p class="bubble" aria-live="polite" data-theme-say>${esc(t.hello[0])}</p>
            <dl><dt>Personality</dt><dd>${esc(t.personality)}</dd><dt>Motion</dt><dd>${esc(t.motion)}</dd><dt>Calendar</dt><dd>${esc(t.calendarDetail)}</dd></dl>
            <div class="swatches" aria-hidden="true">${['bg', 'surface', 'primary', 'accent', 'period'].map((k) => `<i style="background:${t.tokens[k]}"></i>`).join('')}</div>
          </div>
        </div>
        ${sw2('daily', 'New mate every day', 'A different friend (and colour theme) visits each day of the week. Turn off to keep one favourite.', daily)}
        <h3 style="margin-top:16px">The Puffkin family</h3>
        <p class="small muted">${daily ? 'Here’s who visits on each day. Tap a mate to pin them instead.' : `You’ve pinned ${esc(t.mate)}. Tap another mate to switch, or turn on “New mate every day”.`}</p>
        <div class="theme-grid" role="group" aria-label="Mates">${WEEK.map((th) => themeCard(th, th.id === t.id)).join('')}</div>
      </div>
      <div class="card">
        <h2>Your vibe</h2>
        <p class="small muted">Changes how lively Puffkin feels everywhere.</p>
        <div class="vibes compact" role="radiogroup" aria-label="Vibe">
          ${VIBES.map((v) => `<label class="vibe-card"><input type="radio" name="vibe" value="${v.id}" ${s.vibe === v.id ? 'checked' : ''}><span class="v-emoji" aria-hidden="true">${v.emoji}</span><strong>${v.label}</strong><small>${v.blurb}</small></label>`).join('')}
        </div>
        <h2 style="margin-top:20px">Sounds &amp; vibration</h2>
        ${soundSettingsHTML()}
        <h2 style="margin-top:20px">Comfort</h2>
        <fieldset class="field"><legend>Motion</legend>
          <div class="seg">${seg('motion', 'system', 'Follow my device')}${seg('motion', 'playful', 'Playful')}${seg('motion', 'minimal', 'Minimal')}</div>
          <p class="hint" style="margin-top:8px">Minimal turns off bounces, hover pops, floating hearts, confetti and page transitions. “Follow my device” uses your system’s reduce-motion setting${mq.matches ? ' (currently on)' : ''}. The Simple vibe always uses minimal motion.</p>
        </fieldset>
        ${sw2('buddy', 'Corner buddy', 'Your mate hangs out with you: in the middle of the bottom bar on phones, in the corner on bigger screens. Hidden in the Simple vibe.')}
        ${sw2('solid', 'Solid surfaces', 'Turns off the see-through blur on navigation bars for easier reading.')}
        ${IS_APP ? sw2('reminders', 'Gentle notifications', say('Your mate nudges you to log period days (and asks from Day 5 if it has ended), sends a self-care tip, gives a heads-up before your next period, and checks in if you’ve been away. Made on this phone, nothing is sent anywhere, hidden on a locked screen.', 'Once a month your mate sends you a Partner Academy invite or a tip on caring for her, and checks in if you’ve been away. Made on this phone, nothing is sent anywhere, hidden on a locked screen.')) : ''}
        <div class="field" style="margin-top:14px"><label for="name">What should your mates call you? <span class="muted small">(optional)</span></label>
          <div class="ob-name-row"><input type="text" id="name" name="name" maxlength="30" value="${esc(s.name)}" placeholder="Leave blank to skip" autocomplete="off">
          <button type="button" class="btn ghost" data-nickname aria-label="Give me a random cute nickname" title="Random cute nickname">🎲</button></div></div>
        <fieldset class="field"><legend>I am</legend><div class="seg">${seg('gender', 'female', '👧 Girl')}${seg('gender', 'male', '👦 Guy')}${seg('gender', '', 'Rather not say')}</div><p class="hint">A guy logs his partner’s period: Puffkin talks about <strong>her</strong> and your mate coaches you on how to help. Also sets the 🎲 nickname style.</p></fieldset>
        <fieldset class="field"><legend>Week starts on</legend><div class="seg">${seg('weekStart', 1, 'Monday')}${seg('weekStart', 0, 'Sunday')}${seg('weekStart', 6, 'Saturday')}</div></fieldset>
        <div class="btn-row"><button class="btn ghost small" data-replay-intro>👋 Replay welcome</button><a class="btn ghost small" href="#/feedback">💬 Send feedback</a><a class="btn ghost small" href="#/about">💛 About</a></div>
        <p class="small muted" style="margin-top:10px">Puffkin by <a href="#/about">${esc(STUDIO.name)}</a> · <a href="#/terms">Terms of Use</a> · <a href="#/privacy">Privacy Policy</a></p>
        ${IS_APP ? '' : `<div class="notice" style="margin-top:12px">${ICONS.moon}<p class="small"><strong>Reminders</strong> are only in the Android app, where notifications work reliably. On the website, Today asks whether you want to log when a period day is still empty.</p></div>`}
      </div>
      <div class="card stitched">
        <h2>Your data & privacy</h2>
        ${storageOk ? '' : `<div class="notice" role="alert">${ICONS.alert}<p>${IS_APP ? '<strong>Puffkin can’t save on this phone right now</strong> (its storage may be full). Entries will disappear when you close the app.' : '<strong>This browser is blocking storage</strong> (maybe private mode). Entries will disappear when you close this tab.'}</p></div>`}
        <div class="privacy-box">
          <div class="row">${ICONS.device}<p class="small"><strong>${IS_APP ? 'Saved only inside the app on this phone' : 'Saved only in this browser on this device'}</strong> (${IS_APP ? 'the app’s private storage' : 'browser “local storage”'}). There is no account.</p></div>
          <div class="row">${ICONS.cloudOff}<p class="small"><strong>Nothing you log is sent to a server.</strong> No ads, no analytics, no tracking. ${IS_APP ? 'The app has no internet permission.' : 'The server only delivers the website files.'} Feedback is only shared if you copy, download or email it yourself.</p></div>
          <div class="row">${ICONS.alert}<p class="small"><strong>It can be lost:</strong> ${IS_APP ? 'uninstalling the app, clearing its storage or changing phones removes your entries.' : 'clearing browsing/site data, private windows, or switching browser or device will remove or hide entries.'} Export a backup to keep a copy.</p></div>
          <div class="row">${ICONS.lock}<p class="small"><strong>No passcode yet.</strong> Anyone ${IS_APP ? 'who can open this phone' : 'using this browser profile'} can open Puffkin and see your entries.</p></div>
          <div class="row">${ICONS.sparkle}<p class="small"><strong>Offline:</strong> ${sw}</p></div>
        </div>
        <div class="btn-row" style="margin-top:14px">
          <button class="btn small" data-export>${ICONS.download}Export backup</button>
          <label class="btn ghost small" style="cursor:pointer">${ICONS.upload}Import backup<input type="file" accept="application/json,.json" data-import class="sr-only"></label>
        </div>
        <div class="btn-row" style="margin-top:10px">
          ${store.get().demo ? '<button class="btn ghost small" data-clear-demo>Clear sample data</button>' : '<button class="btn ghost small" data-demo>Load sample data</button>'}
          <button class="btn danger small" data-wipe>${ICONS.trash}Delete all my data</button>
        </div>
      </div>
    </div>
  </section>`;
}

async function chooseTheme(id, ev) {
  const s = store.get().settings;
  if (s.themeMode === 'pinned' && id === s.theme) return;
  const apply = () => { store.setSetting('theme', id); store.setSetting('themeMode', 'pinned'); applyTheme(); renderNav(); markNav('more'); settings(); };
  await withTransition(apply, ev.currentTarget);
  justPicked($('.tcard[aria-pressed="true"]'));
  const t = currentTheme();
  const svg = $('[data-theme-detail] .mate');
  cheer(svg, { e: 'cheer', fx: 'heart', settle: 'happy' });
  const say = $('[data-theme-say]');
  if (say) { say.textContent = `Hi! I’m ${t.mate}. ${t.hello[1]}`; say.classList.add('pop'); }
  toast(`${t.mate} pinned. Turn on “New mate every day” to rotate again.`, { e: 'happy', ms: 4200 });
  announce(`${t.mate} — ${t.name} pinned.`);
}

async function withTransition(apply, el) {
  if (document.startViewTransition && lively()) {
    const r = el?.getBoundingClientRect?.() || { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    document.documentElement.style.setProperty('--vt-x', `${r.left + r.width / 2}px`);
    document.documentElement.style.setProperty('--vt-y', `${r.top + r.height / 2}px`);
    await document.startViewTransition(apply).finished.catch(() => {});
  } else apply();
}

/* ================= events ================= */
document.addEventListener('click', async (ev) => {
  const el = ev.target.closest('[data-log],[data-range],[data-day],[data-month],[data-goto],[data-delp],[data-ended],[data-demo],[data-clear-demo],[data-poke],[data-theme],[data-export],[data-wipe],[data-jump],[data-quiz],[data-quiz-next],[data-quiz-reset],[data-read],[data-replay-intro],[data-expect-clear],[data-expect-confirm],[data-ask-reply],[data-sound-test],[data-nickname],[data-moodpick]');
  if (!el) return;
  const d = el.dataset;
  if (d.moodpick) {
    $$('[data-moodpick]').forEach((b) => b.setAttribute('aria-pressed', String(b === el)));
    const out = $('[data-mood-out]');
    if (out) out.innerHTML = moodPicksHTML(d.moodpick);
    return;
  }
  if (d.expectConfirm) return setExpectedDate(d.expectConfirm, { guess: true });
  if (d.askReply !== undefined) return answerAsk(Number(d.askReply));
  if (d.log && 'toTracker' in d) { const day = d.log; location.hash = '#/tracker'; setTimeout(() => { if (!document.querySelector('dialog[open]')) openDay(day); }, 120); return; }
  if (d.log) return openDay(d.log);
  if ('range' in d) return openRange();
  if (d.day) {
    selected = d.day;
    const sd = parse(d.day);
    if (sd.getMonth() !== calMonth.getMonth()) { calMonth = new Date(sd.getFullYear(), sd.getMonth(), 1, 12); }
    $$('.day.selected').forEach((x) => x.classList.remove('selected'));
    el.classList.add('selected');
    return d.day > todayIso() ? openFutureDay(d.day) : openDay(d.day);
  }
  if (d.month !== undefined) {
    const n = Number(d.month);
    calMonth = n === 0 ? (() => { const x = new Date(); return new Date(x.getFullYear(), x.getMonth(), 1, 12); })() : new Date(calMonth.getFullYear(), calMonth.getMonth() + n, 1, 12);
    tracker();
    const m = $('[data-cal-mate] .mate');
    if (m && n !== 0) react(m, 'nod');
    $(`[data-month="${n}"]`)?.focus({ preventScroll: true }); // the page was redrawn: keep the keyboard where it was
    return;
  }
  if (d.goto) { const g = parse(d.goto); calMonth = new Date(g.getFullYear(), g.getMonth(), 1, 12); selected = d.goto; tracker(); window.scrollTo({ top: 0 }); toast('Tap any day of that period to change its flow, or delete it.', { e: 'idle', kind: 'nod' }); return; }
  if (d.delp) {
    const p = getPeriods().find((x) => x.start === d.delp);
    if (p && await confirmDialog({ title: 'Delete this period?', body: `This removes the bleeding entries from ${niceDate(p.start)} to ${niceDate(p.end)}. Notes and symptoms on those days are kept.`, ok: 'Delete period', danger: true })) {
      store.deletePeriod(p); syncReminder(); toast('Period deleted.', { e: 'idle', kind: 'nod' }); tracker();
    }
    return;
  }
  if ('ended' in d) {
    const last = getPeriods().slice(-1)[0];
    store.markEnded(last.start); syncReminder(); route(); // no more "has it ended?" notifications for this one
    toast(`Got it. ${W.Your} period ends on the last day you logged (${niceDate(last.end, { month: 'short', day: 'numeric' })}). ${afterLine(1, store.get().settings.vibe)}`, { e: 'happy', ms: 6000 });
    return;
  }
  if ('demo' in d) {
    if (!store.loadDemo()) { toast('You already have your own entries, so I kept them. Sample data only works on an empty calendar.', { e: 'care', kind: 'nod', ms: 5200 }); return; }
    syncReminder(); toast('Sample data loaded — four made-up periods. Clear it any time.', { e: 'wink', ms: 4200 }); route(); return;
  }
  if ('clearDemo' in d) {
    if (await confirmDialog({ title: 'Clear sample data?', body: 'This removes the sample entries. Anything you logged yourself stays, and so do your settings and stickers.', ok: 'Clear it', e: 'idle' })) { store.clearDemo(); syncReminder(); toast('Sample data cleared. Fresh start!'); route(); }
    return;
  }
  if ('poke' in d && !el.closest('.stage')) {
    const t = currentTheme();
    const svg = $('.mate', el);
    const b = $('.scene .bubble');
    const pool = vibe() === 'funny' ? t.funny : t.hello;
    if (b) { b.textContent = pool[Math.floor(Math.random() * pool.length)]; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
    // whole-body play: wave, dance, spin, jump or the mate's signature move
    const moves = ['wave', 'dance', 'spin', 'jump', t.signature];
    cheer(svg, { e: Math.random() > 0.5 ? 'wink' : 'cheer', kind: moves[Math.floor(Math.random() * moves.length)], fx: 'heart' });
    return;
  }
  if (d.theme && el.classList.contains('tcard')) return chooseTheme(d.theme, { currentTarget: el });
  if ('export' in d) {
    if (IS_APP) {
      // Android's web view can't download files, so the app hands the backup over as copyable text.
      const json = store.exportJSON();
      const dlg = openSheet(`<div class="sheet-head"><h2 id="sheet-title">Your backup</h2></div>
        <p class="small muted">Copy this text and keep it somewhere private (for example a notes app or an email to yourself). To restore, save it as a .json file and use Import backup.</p>
        <textarea readonly rows="8" data-backup-text>${esc(json)}</textarea>
        <div class="sheet-actions"><button type="button" class="btn ghost" data-close>Close</button><button type="button" class="btn" data-copy-backup>Copy backup</button></div>`);
      dlg.addEventListener('click', async (e2) => {
        if (e2.target.closest('[data-close]')) dlg.close();
        if (e2.target.closest('[data-copy-backup]')) {
          try { await navigator.clipboard.writeText(json); toast('Backup copied. Paste it somewhere private.', { e: 'happy' }); }
          catch { const ta = $('[data-backup-text]', dlg); ta.focus(); ta.select(); toast('Select all and copy the text.', { e: 'idle' }); }
        }
      });
      return;
    }
    const blob = new Blob([store.exportJSON()], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `puffkin-backup-${todayIso()}.json` });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Backup file downloaded. Keep it somewhere private.', { e: 'happy' });
    return;
  }
  if ('wipe' in d) {
    if (await confirmDialog({ title: 'Delete everything?', body: `This permanently deletes all entries, stickers and settings stored by Puffkin ${IS_APP ? 'on this phone' : 'in this browser'}. It can’t be undone unless you have a backup file.`, ok: 'Delete everything', danger: true })) {
      store.clearData({ keepSettings: false }); syncReminder(); applyTheme(); renderNav(); toast(`All Puffkin data deleted from this ${IS_APP ? 'phone' : 'browser'}.`, { e: 'care', kind: 'nod' }); route();
    }
    return;
  }
  if (d.jump && location.hash === `#/guide/${d.jump}`) { ev.preventDefault(); guide(d.jump); }
  if (d.quiz) return answerQuiz(d.quiz);
  if ('quizNext' in d) {
    quizAdvance();
    $('[data-quiz-box]').innerHTML = quizHTML(); expr($('.quiz-mate .mate'), quizIdx >= QUIZ_LEN ? 'cheer' : 'wow');
    if (quizIdx >= QUIZ_LEN && quizScore >= QUIZ_LEN - 1) confetti();
    return;
  }
  if ('quizReset' in d) { quizIdx = 0; quizScore = 0; quizStreak = 0; quizSet = null; quizAnswered = false; $('[data-quiz-box]').innerHTML = quizHTML(); return; }
  if (d.read) {
    store.markRead(d.read);
    el.classList.add('on'); el.setAttribute('aria-pressed', 'true'); el.textContent = '✓ Read';
    const head = $('.page-head p'); const r = store.get().play.read.length;
    if (head) head.textContent = `${r} of ${TOPICS.length} topics read ${'🌸'.repeat(r)}`;
    const tm = $('.tip-mate .mate', el.closest('.topic'));
    if (tm) cheer(tm, { e: 'happy', kind: 'nod', settle: null });
    if (r === TOPICS.length) toast('You read every topic! Knowledge is power. 🌸', { e: 'cheer' });
    return;
  }
  if ('expectClear' in d) { store.setExpected(null); syncReminder(); toast('Expected date cleared.', { e: 'idle', kind: 'nod' }); route(); return; }
  if ('nickname' in d) {
    const input = $('#name');
    const nick = randomNickname(store.get().settings.gender, input?.value.trim());
    store.setSetting('name', nick);
    if (input) input.value = nick;
    toast(`Hi, ${nick}! 💗`, { e: 'happy' });
    renderNav(); markNav('more');
    return;
  }
  if ('soundTest' in d) {
    const sp = currentTheme().species;
    ['tap', 'save', 'sparkle'].forEach((n, i) => setTimeout(() => sfx(n), i * 380));
    setTimeout(() => sfx('voice', { species: sp }), 1250);
    ['nose', 'belly', 'tail'].forEach((part, i) => setTimeout(() => sfx('part', { part, species: sp }), 1800 + i * 650));
    buzz('test', sp);
    return;
  }
  if ('replayIntro' in d) { startOnboarding(() => { applyTheme(); renderNav(); route(); }); }
});

document.addEventListener('submit', (ev) => {
  const setup = ev.target.closest('[data-setup-form]');
  if (setup) { ev.preventDefault(); saveSetup(setup); return; }
  const f = ev.target.closest('[data-expect-form]');
  if (!f) return;
  ev.preventDefault();
  const date = new FormData(f).get('date');
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < todayIso()) { toast('Please pick today or a later date.', { e: 'idle', kind: 'nod' }); return; }
  setExpectedDate(date);
});

/* Checks the two start dates people type (1.0.7, from the scenario review): accepts them in either order, treats
   the same date twice as one, refuses future dates and gaps that can't be one cycle (with a reason that also
   covers "that was one long period"). Returns { last, prev } or { msg }. */
function checkStarts(last, prev, who = 'your') {
  const iso = todayIso();
  const ok = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '') && v >= '1900-01-01';
  if (!ok(last) && ok(prev)) { last = prev; prev = ''; }
  if (!ok(last)) return { msg: `Please pick the day ${who === 'her' ? 'her' : 'your'} last period started.` };
  if (prev && !ok(prev)) return { msg: 'Please pick a real date for the one before, or leave it empty.' };
  if (prev && prev > last) [last, prev] = [prev, last];
  if (last > iso) return { msg: 'That date is in the future. A period that hasn’t started yet goes in “the date you expect it” instead.' };
  if (prev === last) prev = '';
  if (prev) {
    const gap = diffDays(parse(prev), parse(last));
    if (gap < 15) return { msg: `Those two starts are only ${gap} day${gap === 1 ? '' : 's'} apart. If it was one long period, enter just its first day. Otherwise the one before should be earlier — most cycles are about 21–35 days.` };
    if (gap > 90) return { msg: `Those are ${gap} days apart — too long for one cycle. If a period came in between, enter that one; or leave “the one before” empty.` };
  }
  return { last, prev };
}

/* "When did your last two periods start?" (1.0.5). Each start becomes a period with Day 1 marked, her usual length
   long (never past today), so the estimate has its one full cycle. Checks the gap is a real cycle (15–90 days). */
function saveSetup(form) {
  const f = new FormData(form);
  const iso = todayIso();
  const periods = getPeriods();
  const one = periods.length === 1;
  const len = Number(f.get('len')) || usualLength();
  const msg = $('[data-setup-msg]', form);
  const warn = (t) => { msg.textContent = t; sfx('warn'); };
  if (one && !f.get('prev')) { warn('Please pick the day the one before started.'); return; }
  // with one period known, the new date may be older (the one before) or newer (a later period she forgot)
  const c = checkStarts(one ? periods[0].start : f.get('last'), f.get('prev') || '', forHer() ? 'her' : 'your');
  if (c.msg) { warn(c.msg); return; }
  const known = one ? periods[0].start : null;
  if (c.prev && c.prev !== known) store.addPastPeriod(c.prev, len);
  if (c.last !== known) store.addPastPeriod(c.last, len);
  const res = store.resolveExpectation();
  syncReminder();
  if (!store.lastSaveOk) { route(); return; }
  sfx('save');
  const est = estimate();
  toast(est ? `Saved! My guess for the next one: around ${niceDate(est.center, { month: 'short', day: 'numeric' })}. Tap “Yes, that looks right” to confirm it.` : say('Saved! Add the one before too and I can guess your next period.', 'Saved! Add the one before too and I can guess her next period.'), { e: 'happy', ms: 5600 });
  if (res) setTimeout(() => toast(expectLine(res), { e: 'happy', ms: 5200 }), 900);
  route();
}

document.addEventListener('change', async (ev) => {
  const el = ev.target;
  if (!el.closest('.settings') && !el.matches('[data-import]')) return;
  if (el.matches('[data-import]')) {
    const file = el.files[0];
    if (!file) return;
    try {
      if (file.size > 15 * 1024 * 1024) throw new Error('That file is too big to be a Puffkin backup.');
      const text = await file.text();
      // a backup replaces everything here, so ask first when there are entries to lose (1.0.8)
      const mine = store.hasOwnData() ? Object.keys(store.get().days).length : 0;
      if (mine && !(await confirmDialog({ title: 'Replace your entries?', body: `This backup takes the place of everything in Puffkin now, including the ${mine} day${mine === 1 ? '' : 's'} you’ve logged. Export a backup first if you want to keep them.`, ok: 'Replace', danger: true }))) { el.value = ''; return; }
      const r = store.importJSON(text);
      syncReminder();
      applyTheme(); renderNav(); markNav('more'); settings();
      toast(r.kept < r.total ? `Backup imported: ${r.kept} of ${r.total} days kept (invalid or very old entries were skipped).` : `Backup imported: ${r.kept} day${r.kept === 1 ? '' : 's'}.`, { e: 'cheer', ms: 5000 });
    } catch (err) { toast(err.message || 'That file couldn’t be read.', { e: 'care', kind: 'nod' }); }
    el.value = '';
    return;
  }
  if (el.name === 'motion') { store.setSetting('motion', el.value); resolveMotion(); toast(el.value === 'minimal' ? 'Minimal motion on. Things will stay still.' : 'Motion setting saved.', { e: 'happy' }); }
  if (el.name === 'weekStart') { store.setSetting('weekStart', Number(el.value)); toast('Calendar week updated.'); }
  if (el.name === 'gender') { store.setSetting('gender', el.value); syncReminder(); renderNav(); markNav('more', 'settings'); toast(el.value === 'male' ? 'Got it! Puffkin will talk about her, and your mate will coach you on how to help. 💛' : 'Saved. Tap 🎲 for a new nickname.', { e: 'happy', ms: 4200 }); }
  if (el.name === 'solid') { store.setSetting('solid', el.checked); applyTheme(); toast(el.checked ? 'Solid surfaces on.' : 'See-through surfaces back on.'); }
  if (el.name === 'nudge') { store.setSetting('nudge', el.checked); toast('Saved.'); }
  if (el.name === 'reminders') { store.setSetting('reminders', el.checked); (el.checked ? askPermission() : Promise.resolve(false)).then((ok) => { syncReminder(); toast(el.checked ? (ok ? 'Notifications on.' : 'Turned on. Allow notifications for Puffkin in your phone’s settings to get them.') : 'Notifications off.', { e: 'happy' }); }); }
  if (el.name && el.name.startsWith('snd-')) {
    const so = { ...SOUND_DEFAULTS, ...(store.get().settings.sound || {}) };
    const key = el.name.slice(4);
    if (key === 'volume') so.volume = Math.max(0, Math.min(100, Number(el.value) || 0));
    else so[key] = el.checked;
    store.setSetting('sound', so);
    if (key === 'volume') { const out = $('[data-vol-out]'); if (out) out.textContent = `${so.volume}%`; sfx('tap'); }
    if (key === 'vibrate') { if (so.vibrate) buzz('test', currentTheme().species); toast(so.vibrate ? `Vibration on — that’s ${currentTheme().mate}’s buzz! 📳` : 'Vibration off.', { e: 'happy' }); }
    if (key === 'on') { $$('.sound-settings input').forEach((i) => { if (i.name !== 'snd-on' && i.name !== 'snd-vibrate') i.disabled = !so.on; }); if (so.on) setTimeout(() => sfx('sparkle'), 60); toast(so.on ? 'Sounds on 🔊' : 'Sounds off 🔇', { e: 'happy' }); }
  }
  if (el.name === 'buddy') { store.setSetting('buddy', el.checked); renderBuddy(); toast(el.checked ? 'Your corner buddy is back! 👋' : 'Corner buddy hidden.'); }
  if (el.name === 'daily') {
    await withTransition(() => { store.setSetting('themeMode', el.checked ? 'daily' : 'pinned'); if (!el.checked) store.setSetting('theme', currentTheme().id); applyTheme(); renderNav(); markNav('more'); settings(); }, el);
    toast(el.checked ? `Daily mates on! Today it’s ${currentTheme().mate}.` : `${currentTheme().mate} will stay with you every day.`, { e: 'happy' });
  }
  if (el.name === 'vibe') {
    store.setSetting('vibe', el.value); applyTheme(); renderNav(); markNav('more'); settings(); renderBuddy();
    const v = VIBES.find((x) => x.id === el.value);
    toast(`${v.emoji} ${v.label} vibe on.`, { e: el.value === 'funny' ? 'wink' : 'happy' });
  }
  if (el.name === 'name') {
    store.setSetting('name', el.value.trim().slice(0, 30));
    toast(el.value.trim() ? `Nice to meet you, ${el.value.trim().slice(0, 30)}!` : 'Okay — no name. That’s fine too.', { e: 'happy' });
    renderNav(); markNav('more');
  }
});

/* gentle random blinks for idle mates — paused when motion is minimal */
setInterval(() => {
  if (!motionOn() || vibe() === 'simple' || document.hidden) return;
  const idle = $$('.mate.idle').filter((m) => m.dataset.expr === 'idle');
  if (!idle.length) return;
  const m = idle[Math.floor(Math.random() * idle.length)];
  expr(m, 'blink');
  setTimeout(() => m.dataset.expr === 'blink' && expr(m, 'idle'), 170);
}, 3200);

/* ================= sounds for every tap ================= */
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('button, a, label.tog, label.choice, label.vibe-card, label.rate, summary');
  if (!el || el.closest('[data-nosound], .stage, #splash, .moment') || el.matches('[type=submit], [data-log], [data-day]')) return;
  sfx(el.matches('.navlink, .ptab, .ticket, .mini-link') ? 'nav' : 'tap');
}, true);
document.addEventListener('click', (ev) => { if (ev.target.closest('[data-log], [data-day]')) sfx('tap'); }, true);
/** Give the control you just changed a one-off pop (re-renders never replay it). */
function justPicked(el) {
  if (!el) return;
  el.classList.remove('just'); void el.offsetWidth; el.classList.add('just');
  setTimeout(() => el.classList.remove('just'), 600);
}
document.addEventListener('change', (ev) => {
  const i = ev.target;
  if (i.checked && i.matches('input[type=checkbox], input[type=radio]')) justPicked(i.closest('.tog, .choice, .rate'));
  if (i.matches('.switch input[type=checkbox]') && !i.name.startsWith('snd-')) sfx(i.checked ? 'toggleOn' : 'toggleOff');
}, true);

/* ================= storage safety ================= */
let lastSaveWarn = 0;
store.onSaveError(() => {
  if (Date.now() - lastSaveWarn < 4000) return;
  lastSaveWarn = Date.now();
  setTimeout(() => toast(`Couldn’t save — ${IS_APP ? 'the phone’s storage may be full' : 'this browser’s storage is full or blocked (private mode?)'}. Export a backup or free up space.`, { e: 'care', kind: 'nod', ms: 7000 }), 350);
});
store.onExternalChange(() => {
  // another tab changed Puffkin: refresh so this tab never works with stale data
  applyTheme(); renderNav();
  if (!document.querySelector('dialog[open]') && !/^#\/play\/./.test(location.hash)) route();
});

/* ---------- the very first screen of the app: the one permission Puffkin needs (owner, 25 Dec 2026) ---------- */
// A friendly card says what the reminders are, then Android's own prompt. "Not now" turns them off (Settings →
// Gentle notifications turns them back on), so Puffkin never asks again by itself. Asked before the welcome, so the
// words fit girls and guys alike. Skipped if it was answered already and the welcome was left half-way.
async function askFirst() {
  if (!IS_APP || !store.get().settings.reminders || await hasPermission()) return;
  const answer = confirmDialog({
    title: 'First things first: gentle reminders? 🔔',
    body: 'Your mate can nudge you to log period days, share a little care tip, and give a heads-up the week before the next period. Never between 9 pm and 9 am, hidden on a locked screen, made on this phone: nothing is sent anywhere. It’s the only permission Puffkin asks for, and you can change it any time in Settings.',
    ok: 'Yes, remind me', cancel: 'Not now', e: 'happy',
  });
  document.activeElement?.blur(); // no focus ring on either answer before she has touched anything
  const yes = await answer;
  store.setSetting('reminders', yes);
  if (yes) await askPermission();
}

/* First run, after the welcome, 1.0.6 owner: ask for the last two
   period starts, so the first guess is there from day one. Skip → just the latest one. Not sure → nothing.
   Each start is saved as a period (usual length 5 days, never past today) with Day 1 marked. */
function askPastPeriods() {
  if (getPeriods().length) return;
  const iso = todayIso();
  const step = (two) => {
    const dlg = openSheet(`
    <form method="dialog" data-past-form>
      <div class="sheet-head"><div class="mate-mini">${mate({ expr: 'happy', label: '' })}</div>
        <div><h2 id="sheet-title">${two ? say('Your last two periods', 'Her last two periods') : say('Just the latest one, then', 'Just her latest one, then')}</h2></div></div>
      <p class="small">${two
        ? say(`When did they start? With two dates I can guess your next period straight away. Everything stays on this ${IS_APP ? 'phone' : 'device'}.`, `When did they start? With two dates I can guess her next period straight away. Everything stays on this ${IS_APP ? 'phone' : 'device'}.`)
        : say('When did your last period start? Rough is fine — you can fix it on the Tracker later.', 'When did her last period start? Rough is fine — you can fix it on the Tracker later.')}</p>
      <div class="field"><label for="pp-last">${say('Last period started', 'Her last period started')}</label><input type="date" id="pp-last" name="last" max="${iso}"></div>
      ${two ? `<div class="field"><label for="pp-prev">The one before started</label><input type="date" id="pp-prev" name="prev" max="${iso}"></div>` : ''}
      <p class="small" data-pp-msg role="alert" style="color:var(--danger,#b3261e)"></p>
      <div class="sheet-actions"><span></span><div class="btn-row">
        <button type="button" class="btn ghost" data-pp-skip>${two ? 'Skip' : 'Not sure'}</button>
        <button type="submit" class="btn">${ICONS.check}Save</button>
      </div></div>
    </form>`);
    const msg = $('[data-pp-msg]', dlg);
    $('[data-pp-skip]', dlg).addEventListener('click', () => {
      dlg.close();
      if (two) setTimeout(() => step(false), 250);
      else toast(say('No problem! Add dates any time on the Tracker.', 'No problem! Add her dates any time on the Tracker.'), { e: 'idle', kind: 'nod', ms: 4200 });
    });
    $('[data-past-form]', dlg).addEventListener('submit', (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      const c = checkStarts(f.get('last'), f.get('prev') || '', forHer() ? 'her' : 'your');
      if (c.msg) { msg.textContent = c.msg; sfx('warn'); return; }
      if (c.prev) store.addPastPeriod(c.prev, 5);
      store.addPastPeriod(c.last, 5);
      syncReminder();
      dlg.close();
      if (!store.lastSaveOk) return;
      sfx('save');
      const est = estimate();
      toast(est ? `Saved! My guess for the next one: around ${niceDate(est.center, { month: 'short', day: 'numeric' })}. It’s on the Tracker.` : say('Saved! Log the next one when it comes and I’ll start guessing.', 'Saved! Log her next one when it comes and I’ll start guessing.'), { e: 'happy', ms: 5600 });
      route();
    });
  };
  step(true);
}

/* ================= boot ================= */
initNative(); // Android app: Back button order, html.native (does nothing on the website)
watchPickers(); // Puffkin's own calendar and lists instead of the phone's stock ones
applyTheme();
renderNav();
window.addEventListener('hashchange', route);
route();
// when the splash hands over, play the page's entrance again so it arrives as the splash melts away
window.addEventListener('puffkin:arrive', () => {
  const pg = main.querySelector('.page');
  if (!pg) return;
  pg.classList.remove('enter', 'enter-tab'); void pg.offsetWidth; pg.classList.add('enter');
});
initNotifications(); // gentle notifications: remember the app was opened and rebuild the on-phone plan (app only)
runSplash(currentTheme()).then(async () => {
  if (store.get().settings.onboarded) { buddyReady(); return; }
  await askFirst();
  startOnboarding(() => { applyTheme(); renderNav(); route(); buddyReady(); syncReminder(); setTimeout(askPastPeriods, 1400); });
});

/* a new day brings a new mate (and the time of day changes the scene) */
let lastDay = todayIso(), lastTod = timeOfDay();
function checkDay() {
  const day = todayIso(), tod = timeOfDay();
  if (day === lastDay && tod === lastTod) return;
  if (document.querySelector('dialog[open]')) return; // look again once the sheet is closed, so nothing changes under it
  const newDay = day !== lastDay;
  const old = parse(lastDay);
  lastDay = day; lastTod = tod;
  if (newDay && calMonth.getMonth() === old.getMonth() && calMonth.getFullYear() === old.getFullYear()) { const x = parse(day); calMonth = new Date(x.getFullYear(), x.getMonth(), 1, 12); }
  applyTheme(); renderNav();
  if (!/^#\/play\/./.test(location.hash)) route();
  if (newDay && store.get().settings.themeMode !== 'pinned') toast(`It’s a new day — say hi to ${currentTheme().mate}! 👋`, { e: 'cheer' });
}
setInterval(checkDay, 60000);
// phones pause that timer: check as soon as Puffkin is back on screen, or "Log today" could still mean yesterday (1.0.8)
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDay(); });
window.addEventListener('pageshow', checkDay);

// The Android app ships its files inside the app, so it doesn't need (or want) a service worker.
if (!IS_APP && 'serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
