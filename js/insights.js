// Insights: what the logged data says, a plan for each phase of the cycle,
// expected-date tracking, charts and symptom/mood patterns.
// Everything is computed on the device from the user's own entries.
// It describes patterns; it never diagnoses or predicts health outcomes.
import { store, getPeriods, estimate, status, todayIso, parse, fmt, addDays, diffDays, niceDate, isPeriodDay } from './store.js';
import { SOURCES } from './guide-content.js';
import { MOODS } from './activities.js';
import { ICONS } from './icons.js';
import { esc, mate, currentTheme } from './ui.js';
import { forHer, say, W } from './voice.js';

const SYM = { cramps: ['Cramps', '😖'], backache: ['Back ache', '💢'], headache: ['Headache', '🤕'], bloating: ['Bloating', '🎈'], tender: ['Tender breasts', '💗'], tired: ['Tired', '🥱'], skin: ['Skin changes', '🫧'], nausea: ['Nausea', '🤢'], cravings: ['Cravings', '🍫'] };
const short = (iso) => niceDate(iso, { month: 'short', day: 'numeric' });
const src = (k) => `<a href="${SOURCES[k].url}" target="_blank" rel="noopener noreferrer" class="src-chip">${esc(SOURCES[k].org)}<span class="sr-only"> (opens in a new tab)</span></a>`;

/* ---------------- the plan for each phase ---------------- */
export const PHASES = [
  {
    id: 'between', emoji: '🌿', title: 'Feel-good stretch', when: 'More than a week to go',
    partner: [
      ['A calm stretch: plan something fun together.', null],
      ['Learn her pattern: log how she feels so you can spot what helps.', null],
      ['Quietly check the pads, tampons or whatever she uses are stocked.', null],
    ],
    tips: [
      ['Keep logging moods and symptoms — patterns appear after a few cycles.', null],
      ['Regular activity across the month may help with PMS and cramps.', 'owhPMS'],
      ['A good time to restock pads, tampons or whatever you use.', null],
    ],
  },
  {
    id: 'week', emoji: '🌙', title: 'PMS window', when: 'About a week before',
    partner: [
      ['Many people notice PMS in the week or two before a period: mood swings, tiredness, bloating. It’s real, not “drama”.', 'owhPMS'],
      ['Be patient, help with sleep and stress: take a chore, plan a quiet night in.', 'owhPMS'],
      ['Keep the first couple of her period days lighter if you can.', null],
    ],
    tips: [
      ['Many people notice PMS in the week or two before a period — mood swings, tiredness, bloating.', 'owhPMS'],
      ['Prioritise sleep and gentle activity, and find healthy ways to handle stress: talking, journaling, yoga.', 'owhPMS'],
      ['If you can, keep the first couple of period days a little lighter in your calendar.', null],
    ],
  },
  {
    id: 'three', emoji: '🎒', title: 'Get ready', when: '3 days before',
    partner: [
      ['Get her kit ready with her: pads or tampons, spare underwear, a small bag.', 'hdHeavy'],
      ['Have comfort ready: a heat pack or hot-water bottle, her favourite snacks.', 'nhsPain'],
      ['If she uses pain relief, check there’s some at home.', 'nhsPain'],
    ],
    tips: [
      ['Pack a period kit for school or work: pads or tampons, spare underwear, a small bag.', 'hdHeavy'],
      ['Get your comfort ready: heat pack or hot-water bottle, comfy clothes.', 'nhsPain'],
      ['If you use pain relief, check you have it — and follow the label or ask a pharmacist what suits you.', 'nhsPain'],
    ],
  },
  {
    id: 'start', emoji: '💧', title: 'Day 1–2', when: 'The first days',
    partner: [
      ['Bleeding is often heaviest in the first 2 days, and cramps can be strong.', 'nhsPeriods'],
      ['Offer warmth, rest and a gentle massage, and take something off her plate.', 'nhsPain'],
      ['If she’s changing a pad every 1–2 hours or bleeding through clothes, encourage her to get checked.', 'nhsHeavy'],
    ],
    tips: [
      ['Bleeding is often heaviest in the first 2 days.', 'nhsPeriods'],
      ['Warmth, rest, gentle movement and massage are comfort ideas many people try.', 'nhsPain'],
      ['Log your flow each day. Changing a pad every 1–2 hours or bleeding through clothes is worth checking.', 'nhsHeavy'],
    ],
  },
  {
    id: 'during', emoji: '🌸', title: 'Rest of the period', when: 'Day 3 onwards',
    partner: [
      ['Flow usually gets lighter now. Keep checking in kindly.', 'nhsPeriods'],
      ['If bleeding goes on for more than about 7 days, encourage her to talk to a doctor.', 'acogHeavy'],
      ['Keep doing whatever comfort helps her most.', null],
    ],
    tips: [
      ['Flow usually gets lighter — it may look pink or brown.', 'nhsPeriods'],
      ['Periods often last 2–7 days. Bleeding for more than about 7 days is worth talking to a doctor about.', 'acogHeavy'],
      ['Keep doing whatever comfort helps you most.', null],
    ],
  },
  {
    id: 'after', emoji: '✨', title: 'Wrap-up', when: 'Just after',
    partner: [
      ['Her period ends on the last day you logged — nothing else to do.', null],
      ['Help restock her kit, and remember what helped this time.', null],
      ['Bleeding between periods should be checked by a doctor.', 'nhsPeriods'],
    ],
    tips: [
      ['Your period ends on the last day you logged — nothing else to do.', null],
      ['Restock your kit and note what helped this time.', null],
      ['Bleeding between periods should be checked by a doctor.', 'nhsPeriods'],
    ],
  },
];

/** The tips to show: hers, or how a partner can help. */
export const tipsFor = (p) => (forHer() && p.partner ? p.partner : p.tips);

/** Where are we in the plan, and how far to the next period? */
export function planState(iso = todayIso()) {
  const st = status(iso);
  const est = st.est || estimate();
  const ex = store.get().expected;
  const anchor = ex ? ex.date : est ? est.center : null;
  const anchorKind = ex ? `${W.your} expected date` : est ? `${W.your} logged history` : null;
  let phase = null, daysUntil = null;
  if (st.kind === 'period' || st.kind === 'period-maybe') phase = st.periodDay <= 2 ? 'start' : 'during';
  else if (st.last && diffDays(parse(st.last.end), parse(iso)) <= 3 && diffDays(parse(st.last.end), parse(iso)) >= 1) phase = 'after';
  if (anchor) {
    daysUntil = diffDays(parse(iso), parse(anchor));
    if (!phase) phase = daysUntil <= 3 ? 'three' : daysUntil <= 10 ? 'week' : 'between';
  }
  return { st, est, ex, anchor, anchorKind, phase, daysUntil };
}

/* ---------------- analysis ---------------- */
export function analyse() {
  const days = store.get().days;
  const periods = getPeriods();
  const cycles = periods.map((p) => p.cycle).filter((c) => c && c >= 10 && c <= 120);
  const lens = periods.map((p) => p.length);
  const last6 = cycles.slice(-6);
  const range = last6.length ? Math.max(...last6) - Math.min(...last6) : null;
  const steadiness = range === null ? null : range <= 7 ? 'Fairly steady' : range <= 20 ? 'Varies' : 'Varies a lot';

  // symptom & mood patterns relative to period starts
  const starts = periods.map((p) => p.start);
  const pattern = {};
  const add = (key, kind, offset) => { (pattern[key] ||= { key, kind, pre: [], during: [], count: 0 }); pattern[key].count++; if (offset.pre) pattern[key].pre.push(offset.pre); if (offset.day) pattern[key].during.push(offset.day); };
  for (const [iso, e] of Object.entries(days)) {
    const d = parse(iso);
    const within = periods.find((p) => iso >= p.start && iso <= p.end);
    const next = starts.find((s) => s > iso);
    const off = within ? { day: diffDays(parse(within.start), d) + 1 } : next && diffDays(d, parse(next)) <= 10 ? { pre: diffDays(d, parse(next)) } : {};
    (e.symptoms || []).forEach((sk) => add(sk, 'sym', off));
    if (e.mood) add(e.mood, 'mood', off);
  }
  const patterns = Object.values(pattern).sort((a, b) => b.count - a.count).slice(0, 6).map((p) => {
    const label = p.kind === 'sym' ? SYM[p.key] || [p.key, '•'] : (() => { const m = MOODS.find((x) => x.id === p.key); return m ? [m.label, m.emoji] : [p.key, '•']; })();
    const rng = (arr) => { const a = Math.min(...arr), b = Math.max(...arr); return a === b ? `${a}` : `${a}–${b}`; };
    let when = 'at different times';
    if (p.pre.length >= Math.max(1, p.during.length) && p.pre.length) when = `usually ${rng(p.pre)} day${Math.max(...p.pre) > 1 ? 's' : ''} before ${W.your} period`;
    else if (p.during.length) when = `usually on period day ${rng(p.during)}`;
    return { ...p, name: label[0], emoji: label[1], when };
  });

  const hist = store.get().expectHistory;
  const avgOff = hist.length ? hist.reduce((s, h) => s + h.diff, 0) / hist.length : null;
  return { periods, cycles, lens, range, steadiness, patterns, hist, avgOff, est: estimate(periods) };
}

/* ---------------- rendering ---------------- */
/** A small inline "pick a date" form (kept as #expect-date / data-expect-form, which the tests drive). */
function expectForm(iso, value, label = 'Set date') {
  return `<form class="expect-form" data-expect-form>
        <label for="expect-date" class="sr-only">Expected start date</label>
        <input type="date" id="expect-date" name="date" min="${iso}" max="${fmt(addDays(parse(iso), 120))}" value="${value}" required>
        <button class="btn period small" type="submit">${label}</button>
      </form>`;
}
const inDays = (n) => (n > 0 ? `in ${n} day${n === 1 ? '' : 's'}` : n === 0 ? 'today' : `${-n} day${n === -1 ? '' : 's'} ago`);

/**
 * "Next period" (1.0.5 rework, owner: "don't ask the same thing again and again"). One card, three states:
 *  1. her date is set → show it (★). Never ask again; she can change or clear it.
 *  2. no date, but two periods are logged → show Puffkin's guess (☆, lighter) with "Looks right" to confirm it.
 *  3. neither → ask once for the start of her last two periods (that's all the estimate needs), or the date she expects.
 */
/* Drops for "her date" (filled) and "Puffkin's guess" (outline); the calendar uses the same ones (1.0.7). */
const DROP_PATH = 'M6 1.2C6 1.2 1.6 6.4 1.6 9.2a4.4 4.4 0 0 0 8.8 0C10.4 6.4 6 1.2 6 1.2Z';
export const DROP_FULL = `<svg class="dmark full" viewBox="0 0 12 14" aria-hidden="true"><path d="${DROP_PATH}"/></svg>`;
export const DROP_LINE = `<svg class="dmark line" viewBox="0 0 12 14" aria-hidden="true"><path d="${DROP_PATH}"/></svg>`;
const tile = (date, kind) => {
  const d = parse(date);
  return `<div class="nx-tile ${kind}" aria-hidden="true"><span class="nx-mon">${d.toLocaleDateString(undefined, { month: 'short' })}</span><span class="nx-day">${d.getDate()}</span>${kind === 'own' ? DROP_FULL : DROP_LINE}</div>`;
};
const lateNote = (daysLate) => (daysLate > 14 ? ' More than two weeks late? If a pregnancy is possible, a test can tell you; a doctor can help with any worry.' : '');

export function expectCardHTML() {
  const ex = store.get().expected;
  const iso = todayIso();
  const periods = getPeriods();
  const est = estimate(periods);
  if (ex) {
    const until = diffDays(parse(iso), parse(ex.date));
    const differs = est && Math.abs(diffDays(parse(ex.date), parse(est.center))) >= 3;
    return `
  <div class="card expect-card next-card" data-nx="own">
    <h2>${say('Your next period', 'Her next period')}</h2>
    <div class="nx-main">${tile(ex.date, 'own')}
      <div class="nx-text">
        <p class="expect-now"><strong>Expected around ${short(ex.date)}</strong></p>
        <p class="nx-kind">${ex.guess ? 'Puffkin’s guess, confirmed' : say('Your date', 'Her date')} · ${inDays(until)}</p>
      </div>
    </div>
    <p class="small muted">${differs ? `From the periods you logged I’d guess around ${short(est.center)}. ` : ''}${until < 0 ? `Not here yet? That’s common — timing shifts for lots of reasons. When it arrives, log the first day.${lateNote(-until)}` : 'When it arrives, log the first day — I’ll note whether it came on time, earlier or later.'}</p>
    <div class="btn-row"><button class="btn period small" data-log="${iso}">It started today</button><button class="btn ghost small" data-expect-clear>Clear date</button></div>
    <details class="expect-other"><summary>Change the date</summary>${expectForm(iso, ex.date >= iso ? ex.date : fmt(addDays(parse(iso), 7)), 'Save date')}</details>
  </div>`;
  }
  if (est) {
    const until = diffDays(parse(iso), parse(est.center));
    const n = periods.length;
    return `
  <div class="card expect-card next-card" data-nx="guess">
    <h2>${say('Your next period', 'Her next period')}</h2>
    <div class="nx-main">${tile(est.center, 'guess')}
      <div class="nx-text">
        <p class="expect-now"><strong>Around ${short(est.center)}</strong></p>
        <p class="nx-kind">Puffkin’s guess · ${inDays(until)}</p>
      </div>
    </div>
    <p class="small muted">From the ${n} period${n === 1 ? '' : 's'} you logged: could start ${short(est.from)} – ${short(est.to)} (${est.confidence}). ${until < 0 ? `It’s past the guess — late periods are common. When it comes, log the first day.${lateNote(-until)}` : 'Does it look right?'} Guesses can’t be used as contraception.</p>
    ${until >= 0 ? `<div class="btn-row"><button class="btn period small" data-expect-confirm="${est.center}">Yes, that looks right</button></div>` : `<div class="btn-row"><button class="btn period small" data-log="${iso}">It started today</button></div>`}
    <details class="expect-other"><summary>Pick another date</summary>${expectForm(iso, est.center >= iso ? est.center : fmt(addDays(parse(iso), 7)), 'Save date')}</details>
  </div>`;
  }
  const one = periods.length === 1;
  const before = one ? fmt(addDays(parse(periods[0].start), -15)) : iso;
  return `
  <div class="card expect-card next-card" data-nx="setup">
    <h2>${one ? 'One more date' : say('Let’s find your next period', 'Let’s find her next period')}</h2>
    <p class="small muted">${one
      ? `I know ${say('your', 'her')} period that started ${short(periods[0].start)}. When did the one before it start? Then I can guess the next one.`
      : say('When did your last two periods start? That’s all I need to guess the next one. Not sure about the one before? Leave it empty.', 'When did her last two periods start? That’s all I need to guess the next one. Not sure about the one before? Leave it empty.')}</p>
    <form class="setup-form" data-setup-form novalidate>
      ${one ? '' : `<div class="field"><label for="su-last">${say('Last period started', 'Her last period started')}</label><input type="date" id="su-last" name="last" max="${iso}" required></div>`}
      <div class="field"><label for="su-prev">${one ? 'The one before started' : 'One before <span class="muted small">(optional)</span>'}</label><input type="date" id="su-prev" name="prev" max="${before}" ${one ? 'required' : ''}></div>
      ${one ? '' : `<div class="field"><label for="su-len">Usually lasts</label><select id="su-len" name="len">${[3, 4, 5, 6, 7, 8].map((d) => `<option value="${d}" ${d === 5 ? 'selected' : ''}>${d} days</option>`).join('')}</select></div>`}
      <p class="small" data-setup-msg role="alert"></p>
      <button class="btn period small" type="submit">Save</button>
    </form>
    <p class="small muted or-line">${say('Or, if you just know when you expect the next one:', 'Or, if she just knows when she expects the next one:')}</p>
    ${expectForm(iso, fmt(addDays(parse(iso), 14)))}
  </div>`;
}

function bars(values, { unit = 'd', max, label }) {
  if (!values.length) return '';
  const m = max || Math.max(...values);
  return `<div class="bars" role="img" aria-label="${esc(label)}: ${values.join(', ')} days">${values.map((v, i) => `<div class="bar"><i style="height:${Math.max(8, (v / m) * 100)}%"></i><b>${v}${unit}</b><small>#${i + 1}</small></div>`).join('')}</div>`;
}

export function insightsHTML() {
  const t = currentTheme();
  const a = analyse();
  const ps = planState();
  const unlocked = a.periods.length >= 3;
  const progress = Math.min(3, a.periods.length);
  const phaseIdx = PHASES.findIndex((p) => p.id === ps.phase);
  const nextLine = ps.anchor
    ? (ps.daysUntil > 0 ? `${say('Next period', 'Her next period')} ${ps.ex ? 'expected' : 'might start'} around <strong>${short(ps.anchor)}</strong> — about ${ps.daysUntil} day${ps.daysUntil === 1 ? '' : 's'} away (from ${ps.anchorKind}).` : ps.daysUntil === 0 ? `${W.Your} next period ${ps.ex ? 'is expected' : 'might start'} <strong>around today</strong>.` : `It’s ${-ps.daysUntil} day${ps.daysUntil === -1 ? '' : 's'} past ${ps.ex ? `${W.your} expected date` : 'the estimate'}. Late periods are common — <a href="#/guide/late">read more</a>.`)
    : say('Set an expected date (below) or log two periods, and your personal plan will appear here.', 'Set an expected date (below) or log two of her periods, and your support plan will appear here.');
  return `
  <div class="insights">
    <div class="card ins-hero stitched">
      <div class="ins-mate">${mate({ expr: unlocked ? 'cheer' : 'wow', idle: true })}</div>
      <div>
        <p class="eyebrow">📊 Insights</p>
        <h2>${say('Your cycle story', 'Her cycle story')}</h2>
        <p>${nextLine}</p>
        <div class="unlock"><div class="progress big" role="progressbar" aria-label="Periods logged towards full insights" aria-valuemin="0" aria-valuemax="3" aria-valuenow="${progress}"><i style="width:${(progress / 3) * 100}%"></i></div>
        <p class="small">${unlocked ? `✨ Full insights unlocked from ${a.periods.length} logged periods.` : `${progress} of 3 periods logged — charts and patterns unlock at 3.`}</p></div>
      </div>
    </div>

    <div class="card plan">
      <h2>${say('Your plan, phase by phase', 'How to support her, phase by phase')}</h2>
      <p class="small muted">General ideas many people find useful — not medical advice. ${ps.phase ? `${esc(t.mate)} has marked where ${say('you are', 'she is')} now.` : ''}</p>
      <ol class="phases">
        ${PHASES.map((p, i) => `
          <li class="phase ${i === phaseIdx ? 'now' : ''} ${phaseIdx > -1 && i < phaseIdx ? 'past' : ''}">
            <div class="ph-dot" aria-hidden="true">${p.emoji}</div>
            <div class="ph-body">
              <p class="ph-when">${esc(p.when)}${i === phaseIdx ? ` <span class="you">${say('You are here', 'She’s here')} ${t.toy}</span>` : ''}</p>
              <h3>${esc(p.title)}</h3>
              <ul>${tipsFor(p).map(([tip, s]) => `<li>${esc(tip)} ${s ? src(s) : ''}</li>`).join('')}</ul>
            </div>
          </li>`).join('')}
      </ol>
    </div>

    <div class="ins-grid">
      ${expectCardHTML()}
      <div class="card">
        <h2>🎯 Expected vs actual</h2>
        ${a.hist.length ? `
          <ul class="history">${a.hist.slice().reverse().map((h) => `<li><span class="h-dot" aria-hidden="true">${h.diff === 0 ? '🎯' : h.diff > 0 ? '⏩' : '⏪'}</span><div class="h-main"><strong>${h.diff === 0 ? 'Right on the day!' : `${Math.abs(h.diff)} day${Math.abs(h.diff) === 1 ? '' : 's'} ${h.diff > 0 ? 'later' : 'earlier'}`}</strong><span>Expected ${short(h.expected)} · arrived ${short(h.actual)}</span></div></li>`).join('')}</ul>
          <p class="small muted">On average ${W.your} period came ${Math.abs(a.avgOff) < 0.5 ? 'right around' : `${Math.abs(a.avgOff).toFixed(1)} days ${a.avgOff > 0 ? 'after' : 'before'}`} your expected date. Being off by a few days is very normal.</p>`
        : '<p class="muted">Set an expected date, then log the first day when it comes. I’ll show how close it was here.</p>'}
      </div>
    </div>

    <div class="card ${unlocked ? '' : 'locked'}">
      <h2>📈 Cycle charts</h2>
      ${unlocked ? `
        <div class="stat-row">
          <div class="stat"><b>${a.est ? a.est.avgCycle : '–'}</b><span>avg. cycle (days)</span></div>
          <div class="stat"><b>${Math.round(a.lens.reduce((s, x) => s + x, 0) / a.lens.length)}</b><span>avg. period (days)</span></div>
          <div class="stat"><b>${a.steadiness || '–'}</b><span>cycle-to-cycle${a.range !== null ? ` (±${Math.ceil(a.range / 2)}d)` : ''}</span></div>
        </div>
        <div class="charts">
          <div><h3>Cycle length</h3>${bars(a.cycles.slice(-6), { label: 'Cycle lengths' })}</div>
          <div><h3>Period length</h3>${bars(a.lens.slice(-6), { label: 'Period lengths', max: Math.max(8, ...a.lens) })}</div>
        </div>
        <p class="small muted">Many people’s cycles fall roughly between 21 and 35 days ${src('nhsPeriods')}. ${a.steadiness === 'Varies a lot' ? 'Yours vary quite a bit — that can happen for many reasons, and irregular periods are worth mentioning to a doctor, especially if they’ve changed.' : ''}</p>`
      : `<p class="muted">🔒 Log ${3 - progress} more period${3 - progress === 1 ? '' : 's'} to unlock cycle and period length charts.</p>`}
    </div>

    <div class="card ${unlocked ? '' : 'locked'}">
      <h2>🔍 ${say('Your patterns', 'Her patterns')}</h2>
      ${a.patterns.length ? `
        <ul class="patterns">${a.patterns.map((p) => `<li><span class="pt-emo" aria-hidden="true">${p.emoji}</span><div><strong>${esc(p.name)}</strong><span>logged ${p.count} time${p.count === 1 ? '' : 's'} · ${esc(p.when)}</span></div></li>`).join('')}</ul>
        <p class="small muted">Patterns come only from what you log — the more you log, the clearer they get. They describe your entries; they aren’t a diagnosis.</p>`
      : '<p class="muted">Log moods and symptoms (they’re optional) and patterns like “bloating usually 2–3 days before” will show up here.</p>'}
    </div>
    <p class="small muted">Insights are worked out on this device from your own entries. They can be wrong, and estimates can’t be used as contraception.</p>
  </div>`;
}
