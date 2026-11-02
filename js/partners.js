// "For guys & partners" — helping boyfriends, husbands, brothers, dads and
// friends understand periods, why moods and behaviour can change, and how to
// help. Facts come from the guide's sources; support tips are Puffkin's own
// common-sense suggestions and are labelled that way.
import { store } from './store.js';
import { SOURCES } from './guide-content.js';
import { ICONS, badge } from './icons.js';
import { $, $$, esc, mate, expr, cheer, toast, confetti, currentTheme, announce } from './ui.js';

const LEARN = [
  {
    id: 'what', icon: 'drop', title: 'What a period actually is',
    points: [
      'A period is when blood and tissue from the lining of the womb leave the body. It’s a normal part of the menstrual cycle.',
      'It usually comes roughly every 21 to 35 days and lasts about 2 to 7 days. The first 2 days are often the heaviest.',
      'Over a period, people lose around 20–90 ml of blood (1 to 5 tablespoons) — some lose more.',
      'Cycles vary from person to person and month to month. There’s no single “normal” that fits everyone.',
    ],
    sources: ['nhsPeriods'],
  },
  {
    id: 'why', icon: 'heart', title: 'Why mood and behaviour can change',
    points: [
      'In the week or two before a period, hormone levels change. This can cause premenstrual symptoms (PMS).',
      'PMS can include irritability, tension or anxiety, sadness or crying, mood swings, tiredness, trouble sleeping, food cravings and trouble concentrating.',
      'Period pain is real and can be exhausting: cramps in the tummy that spread to the back and thighs, sometimes with nausea or headaches.',
      'For some people it’s much more severe. PMDD can cause serious depression, irritability, anxiety or panic — and it’s treatable.',
      'These are physical causes, not “being dramatic”. But not every bad mood is about periods either — ask, don’t assume.',
    ],
    sources: ['owhPMS', 'owhPMDD', 'nhsPain', 'acogPain'],
  },
  {
    id: 'help', icon: 'blanket', title: 'How you can help',
    tip: true,
    points: [
      'Ask what helps instead of guessing: “Do you want company, space, or snacks?”',
      'Offer comfort many people find useful: a hot-water bottle or heat pad (wrapped in a towel), a warm drink, a blanket.',
      'Take something off their plate — cook, do a chore, run the errand.',
      'Keep supplies around at home (pads, tampons, pain relief) without making it a big deal.',
      'Listen without trying to “fix” everything. Being there counts.',
      'Never mock, roll your eyes or joke about “PMS-ing”. Take pain seriously.',
    ],
    sources: ['nhsPain'],
  },
];

const SWAPS = [
  ['“Are you on your period or something?”', '“You seem stressed — want to talk, or would you like some space?”'],
  ['“It can’t hurt that much.”', '“That sounds really painful. What can I get you?”'],
  ['“Just take a painkiller and get over it.”', '“Want me to grab your heat pack or anything else?”'],
  ['“Ew, gross.”', '“Need me to pick anything up from the shop?”'],
];

/* ---------------- Partner Academy ---------------- */
export const LEVELS = [
  {
    id: 'basics', title: 'Level 1 · The Basics', emoji: '📘',
    qs: [
      { q: 'How often do periods usually come?', a: ['Every week', 'Roughly every 21–35 days', 'Once a year'], ok: 1, why: 'Many people bleed about every 28 days, but 21–35 days is common.', src: 'nhsPeriods' },
      { q: 'How long does the bleeding usually last?', a: ['Exactly 1 day', 'About 2–7 days', 'A whole month'], ok: 1, why: 'Usually 2–7 days, about 5 on average.', src: 'nhsPeriods' },
      { q: 'Which days are often the heaviest?', a: ['The first couple of days', 'The very last day', 'It’s always the same'], ok: 0, why: 'Bleeding tends to be heaviest in the first 2 days.', src: 'nhsPeriods' },
      { q: 'Can a tampon get lost inside the body?', a: ['Yes, easily', 'No — it’s held in place and removed by the string'], ok: 1, why: 'It can’t get lost; the vagina holds it in place.', src: 'nhsPeriods' },
      { q: 'Can period-tracker dates be used as birth control?', a: ['Yes, totally reliable', 'No — they can’t prevent pregnancy'], ok: 1, why: 'Fertile days are hard to predict and sperm can survive up to 7 days.', src: 'nhsPeriods' },
    ],
  },
  {
    id: 'feelings', title: 'Level 2 · Feelings & Bodies', emoji: '💗',
    qs: [
      { q: 'Mood changes before a period are often linked to…', a: ['Changing hormone levels', 'Being dramatic', 'A bad attitude'], ok: 0, why: 'Hormone changes in the week or two before a period can cause PMS.', src: 'owhPMS' },
      { q: 'When do PMS symptoms usually show up?', a: ['1–2 weeks before a period', 'Only after a period ends', 'At random, never related'], ok: 0, why: 'PMS happens in the week or two before a period starts.', src: 'owhPMS' },
      { q: 'Which of these can be part of PMS?', a: ['Irritability', 'Sadness or crying', 'Tiredness', 'All of these'], ok: 3, why: 'PMS can bring irritability, sadness, tiredness, mood swings and more.', src: 'owhPMS' },
      { q: 'Period cramps can spread to…', a: ['The back and thighs', 'Only the fingers', 'Nowhere, they stay put'], ok: 0, why: 'Cramps can spread from the tummy to the back and thighs.', src: 'nhsPain' },
      { q: 'PMDD is…', a: ['Just a bad mood', 'A more severe condition that can cause serious depression or anxiety — and it’s treatable', 'Made up'], ok: 1, why: 'PMDD is more serious than PMS and a doctor can help treat it.', src: 'owhPMDD' },
    ],
  },
  {
    id: 'support', title: 'Level 3 · Being Supportive', emoji: '🦸',
    qs: [
      { q: 'She’s curled up with cramps. What’s the best move?', a: ['Tell her to toughen up', 'Bring a hot-water bottle wrapped in a towel and ask what else would help', 'Ask “Is it that time again?” with a smirk'], ok: 1, why: 'Warmth is a common comfort — and asking shows you care.', src: 'nhsPain' },
      { q: 'She snaps at you over something small. Best response?', a: ['“Are you on your period?”', 'Snap back', 'Stay calm, give a little space, and check in kindly later'], ok: 2, why: 'Feelings are real whatever the cause. Kindness beats blame. (Puffkin tip)', src: 'owhPMS' },
      { q: 'Period pain stops her going to school or work every month. You could…', a: ['Say it’s normal and nothing can be done', 'Gently encourage her to see a doctor — this deserves care', 'Ignore it'], ok: 1, why: 'Pain that disrupts daily life is worth a doctor’s visit — treatments can help.', src: 'hdPain' },
      { q: 'She’s soaking through pads very fast and feels dizzy and weak. What now?', a: ['Wait a week and see', 'Get urgent medical help', 'Make her a sandwich and move on'], ok: 1, why: 'Very heavy bleeding with dizziness or weakness needs urgent care.', src: 'hdHeavy' },
      { q: 'She says she feels hopeless and is having thoughts of harming herself.', a: ['Change the subject', 'Take it seriously: stay with her and contact a crisis line or emergency services', 'Tell her it’s just hormones'], ok: 1, why: 'Thoughts of self-harm need help right away. PMDD can cause these feelings and is treatable.', src: 'owhPMDD' },
    ],
  },
];

export function academyProgress() {
  const a = store.get().play.academy || {};
  const done = LEVELS.filter((l) => (a[l.id] || 0) >= 4).length;
  const points = LEVELS.reduce((s, l) => s + (a[l.id] || 0), 0);
  const max = LEVELS.reduce((s, l) => s + l.qs.length, 0);
  const rank = points >= max ? 'Period Pro 🏆' : done >= 2 ? 'Support Hero 🦸' : done >= 1 ? 'Kind Helper 💛' : points > 0 ? 'Rookie 🌱' : 'Not started yet';
  return { a, done, points, max, rank, pct: Math.round((points / max) * 100) };
}

export function partnersHTML() {
  const p = academyProgress();
  const src = (keys) => `<div class="sources"><h3>Sources</h3><ul>${keys.map((k) => `<li><a href="${SOURCES[k].url}" target="_blank" rel="noopener noreferrer">${esc(SOURCES[k].org)} — ${esc(SOURCES[k].title)}<span class="sr-only"> (opens in a new tab)</span></a> <span class="date">· ${esc(SOURCES[k].date)}</span></li>`).join('')}</ul></div>`;
  return `
    <div class="card partner-hero stitched">
      <div class="ph-mate">${mate({ expr: 'happy', idle: true })}</div>
      <div>
        <p class="eyebrow">👋 For guys & partners</p>
        <h2>Understanding periods — and how to be a great support</h2>
        <p>For boyfriends, husbands, brothers, dads, sons and friends. Learn what’s going on, why moods can change, and what actually helps. Then test yourself in the Partner Academy.</p>
        <div class="academy-progress">
          <div class="progress big" role="progressbar" aria-label="Partner Academy progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.pct}"><i style="width:${p.pct}%"></i></div>
          <p class="small"><strong>${p.pct}%</strong> complete · Rank: <strong>${p.rank}</strong></p>
        </div>
        <a class="btn" href="#/guide/academy" data-jump-academy>🎓 Start the Partner Academy</a>
      </div>
    </div>
    <div class="topics" style="margin-top:18px">
      ${LEARN.map((t) => `
        <article class="card topic" id="topic-${t.id}">
          <div class="topic-head">${badge(t.icon)}<div><span class="chip">${t.tip ? 'Puffkin tips' : 'Learn'}</span><h2>${esc(t.title)}</h2></div></div>
          <ul>${t.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
          ${t.tip ? '<p class="small muted">These support ideas are Puffkin’s friendly suggestions, not medical advice — everyone is different, so ask what they’d like.</p>' : ''}
          ${src(t.sources)}
        </article>`).join('')}
      <article class="card topic">
        <div class="topic-head">${badge('smile')}<div><span class="chip">Say this, not that</span><h2>Words that help</h2></div></div>
        <ul class="swaps">${SWAPS.map(([no, yes]) => `<li><span class="no">🙅 ${esc(no)}</span><span class="yes">💬 ${esc(yes)}</span></li>`).join('')}</ul>
      </article>
      <article class="card topic urgent quiet" style="grid-column:1/-1">
        <h2>${ICONS.alert.replace('<svg ', '<svg width="26" height="26" style="color:var(--period)" ')}When to help them get care</h2>
        <ul>
          <li>Encourage a doctor’s visit if pain stops school, work or daily life, if periods become much heavier or more painful, or if mood symptoms really affect life.</li>
          <li>Get urgent help for very heavy bleeding with dizziness or weakness, sudden severe tummy pain (especially if pregnancy is possible), or feeling very unwell while using a tampon or cup.</li>
          <li>Thoughts of self-harm need help right away — stay with them and contact a crisis line or emergency services.</li>
        </ul>
        <a class="btn ghost small" href="#/guide/urgent">See “Get help now”</a>
        ${src(['nhsPain', 'hdHeavy', 'nhsTSS', 'owhPMDD'])}
      </article>
    </div>
    <div class="card academy" id="topic-academy" style="margin-top:18px" data-academy>${academyHome()}</div>`;
}

function academyHome() {
  const p = academyProgress();
  return `
    <div class="ac-head"><div class="ac-mate">${mate({ expr: 'wow', idle: true })}</div>
      <div><p class="eyebrow">🎓 Partner Academy</p><h2>How supportive are you?</h2>
      <p class="muted">3 levels, 5 questions each. Get 4 or more right to pass a level. Your progress is saved on this device.</p></div></div>
    <div class="levels">
      ${LEVELS.map((l, i) => {
        const best = p.a[l.id] || 0;
        const locked = i > 0 && (p.a[LEVELS[i - 1].id] || 0) < 4;
        return `<button class="level ${best >= 4 ? 'passed' : ''}" data-level="${l.id}" ${locked ? 'disabled aria-disabled="true"' : ''}>
          <span class="lv-emoji" aria-hidden="true">${locked ? '🔒' : l.emoji}</span>
          <strong>${esc(l.title)}</strong>
          <small>${locked ? 'Pass the level before to unlock' : best ? `Best: ${best}/${l.qs.length} ${best >= 4 ? '✓ Passed' : ''}` : 'Not played yet'}</small>
          <span class="lv-stars" aria-hidden="true">${'★'.repeat(best)}${'☆'.repeat(l.qs.length - best)}</span>
        </button>`;
      }).join('')}
    </div>
    <p class="small"><strong>Overall:</strong> ${p.points}/${p.max} points · Rank: <strong>${p.rank}</strong></p>`;
}

let run = null;
function questionHTML() {
  const l = LEVELS.find((x) => x.id === run.level);
  if (run.i >= l.qs.length) {
    const passed = run.score >= 4;
    return `<div class="ac-result"><div class="ac-mate big">${mate({ expr: passed ? 'cheer' : 'happy' })}</div>
      <h2>${run.score}/${l.qs.length} ${passed ? '— level passed! 🎉' : '— so close!'}</h2>
      <p>${passed ? 'You’re becoming a real support superstar.' : 'Have another go — every try teaches something new.'}</p>
      <div class="btn-row" style="justify-content:center"><button class="btn" data-level="${l.id}">Play again</button><button class="btn ghost" data-ac-home>All levels</button></div></div>`;
  }
  const q = l.qs[run.i];
  return `
    <div class="ac-top"><button class="btn ghost small" data-ac-home>${ICONS.left}Levels</button><span class="chip">${esc(l.title)}</span><span class="chip">⭐ ${run.score}</span></div>
    <div class="progress" role="progressbar" aria-label="Question progress" aria-valuemin="0" aria-valuemax="${l.qs.length}" aria-valuenow="${run.i}"><i style="width:${(run.i / l.qs.length) * 100}%"></i></div>
    <div class="ac-q"><div class="ac-mate">${mate({ expr: 'idle' })}</div><div><p class="quiz-num">Question ${run.i + 1} of ${l.qs.length}</p><h3>${esc(q.q)}</h3></div></div>
    <div class="ac-answers">${q.a.map((a, n) => `<button class="ans" data-ans="${n}">${esc(a)}</button>`).join('')}</div>
    <div class="quiz-why" data-ac-why hidden></div>`;
}

export function bindAcademy(root) {
  const box = $('[data-academy]', root);
  if (!box) return;
  box.addEventListener('click', (ev) => {
    const lv = ev.target.closest('[data-level]');
    if (lv && !lv.disabled) { run = { level: lv.dataset.level, i: 0, score: 0 }; box.innerHTML = questionHTML(); box.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
    if (ev.target.closest('[data-ac-home]')) { run = null; box.innerHTML = academyHome(); refreshHero(root); return; }
    const ans = ev.target.closest('[data-ans]');
    if (ans && run) {
      const l = LEVELS.find((x) => x.id === run.level);
      const q = l.qs[run.i];
      const right = Number(ans.dataset.ans) === q.ok;
      if (right) run.score++;
      $$('[data-ans]', box).forEach((b, n) => { b.disabled = true; if (n === q.ok) b.classList.add('right'); else if (b === ans) b.classList.add('wrong'); });
      const why = $('[data-ac-why]', box);
      why.hidden = false;
      why.innerHTML = `<p><strong>${right ? 'Nailed it! 🎉' : 'Not quite! 🙈'}</strong> ${esc(q.why)} <span class="small muted">— ${esc(SOURCES[q.src].org)}</span></p><button class="btn small" data-ac-next>${run.i + 1 < l.qs.length ? 'Next' : 'See result'}</button>`;
      const svg = $('.ac-q .mate', box);
      cheer(svg, right ? { e: 'cheer', fx: 'spark', settle: null } : { e: 'eep', kind: 'wiggle', settle: null });
      announce(`${right ? 'Correct' : 'Not quite'}. ${q.why}`);
      return;
    }
    if (ev.target.closest('[data-ac-next]') && run) {
      run.i++;
      const l = LEVELS.find((x) => x.id === run.level);
      if (run.i >= l.qs.length) {
        const improved = store.setAcademy(run.level, run.score);
        if (run.score >= 4) {
          confetti();
          const t = currentTheme();
          const sid = `academy:${t.id}`;
          if (!store.get().play.stickers.includes(sid)) { store.addSticker(sid); toast(`New sticker: ${t.mate} · Partner Academy`, { e: 'cheer' }); }
        }
        if (improved) toast('New best score saved!', { e: 'happy' });
      }
      box.innerHTML = questionHTML();
    }
  });
  root.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-jump-academy]')) { ev.preventDefault(); box.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  });
}

function refreshHero(root) {
  const p = academyProgress();
  const bar = $('.academy-progress', root);
  if (bar) bar.innerHTML = `<div class="progress big" role="progressbar" aria-label="Partner Academy progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.pct}"><i style="width:${p.pct}%"></i></div><p class="small"><strong>${p.pct}%</strong> complete · Rank: <strong>${p.rank}</strong></p>`;
}
