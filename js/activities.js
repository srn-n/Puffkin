// Play corner — small, optional, non-competitive activities.
// None of them need health information, and none claim health benefits.
import { store, todayIso } from './store.js';
import { ICONS, FLOWERS } from './icons.js';
import { $, $$, esc, mate, expr, cheer, toast, confetti, currentTheme, motionOn, announce, playLines, vibe } from './ui.js';
import { reactionScript } from './lines.js';
import { gainXP, report } from './progress.js';
import { play } from './sound.js';
import { burst, react, setProp } from './characters.js';
import { themeById } from './themes.js';

export const ACTIVITIES = [
  { id: 'cozy', title: 'Cozy Corner', blurb: 'Your mate is a bit chilly. Pick three comfy things to help.', time: '1 min', e: 'sleepy', prop: 'blanket' },
  { id: 'breathe', title: 'Breathe with me', blurb: 'Follow a soft, slow breathing bubble for a few rounds.', time: '1–2 min', e: 'sleepy' },
  { id: 'petals', title: 'Petal Match', blurb: 'Flip cards, find flower pairs, grow your little garden.', time: '2 min', e: 'happy', prop: 'flower' },
  { id: 'mood', title: 'Heart check-in', blurb: 'Tap how you feel. Your mate answers kindly. Saving is optional.', time: '30 sec', e: 'idle', prop: 'heart' },
];

const bar = (title) => `
  <div class="activity-bar">
    <a class="btn ghost small" href="#/play">${ICONS.left}<span>All activities</span></a>
    <h1 style="margin:0;font-size:1.5rem">${esc(title)}</h1>
    <a class="btn ghost small" href="#/tracker">Back to tracker</a>
  </div>`;

function bubble(stage, text) {
  const b = $('.bubble', stage);
  if (!b) return;
  b.textContent = text;
  b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
}

function award(id, label) {
  gainXP(id === 'mood' ? 3 : 8, label);
  if (id === 'petals') report('petals', 1);
  const t = currentTheme();
  const sid = `${id}:${t.id}`;
  const isNew = !store.get().play.stickers.includes(sid);
  store.addSticker(sid);
  if (isNew) setTimeout(() => toast(`New sticker: ${t.mate} · ${label}`, { e: 'cheer' }), 600);
}

/* ===================== COZY CORNER ===================== */
const CARE = [
  { id: 'blanket', label: 'Soft blanket', icon: 'blanket', prop: 'blanket', fx: 'heart', kind: 'hug', say: 'Ooh, fluffy! That’s so much better.' },
  { id: 'cup', label: 'Warm drink', icon: 'cup', prop: 'cup', fx: 'spark', kind: 'nod', say: 'Mmm, warm hands, warm heart.' },
  { id: 'warm', label: 'Heat pack', icon: 'warm', prop: 'warm', fx: 'heart', kind: 'bounce', say: 'Toasty tummy. Thank you!' },
  { id: 'music', label: 'Quiet song', icon: 'music', prop: '', fx: 'note', kind: 'sway', say: 'La la… I love this one.' },
  { id: 'pat', label: 'Gentle pat', icon: 'pat', prop: '', fx: 'heart', kind: 'hop', say: 'Hehe! Pats are the best.' },
];

function cozy(root) {
  const t = currentTheme();
  const done = new Set();
  const GOAL = 3;
  let finished = false;
  root.innerHTML = `
  <section class="page activity">
    ${bar('Cozy Corner')}
    <div class="card stage">
      <p class="bubble" aria-live="polite">Brr… I’m a little chilly and sleepy today. Could you help me get cosy?</p>
      <button class="scene-mate" data-poke aria-label="Give ${esc(t.mate)} a poke">${mate({ expr: 'sleepy', idle: true })}</button>
      <div class="hearts" role="img" aria-label="Cosiness: 0 of ${GOAL}">${'<span>' + ICONS.heart + '</span>'.repeat(1)}</div>
      <div class="care-actions">
        ${CARE.map((c) => `<button class="btn ghost" data-care="${c.id}">${ICONS[c.icon]}<span>${c.label}</span></button>`).join('')}
      </div>
      <p class="small muted" style="max-width:52ch">Just a little game — looking after ${esc(t.mate)} doesn’t treat anything. But a cosy moment for yourself is always allowed.</p>
      <div class="btn-row" data-end hidden><button class="btn" data-again>Play again</button><a class="btn ghost" href="#/play">Done</a></div>
    </div>
  </section>`;
  const stage = $('.stage', root);
  const svg = $('.mate', stage);
  const heartsEl = $('.hearts', stage);
  const drawHearts = () => {
    heartsEl.innerHTML = Array.from({ length: GOAL }, (_, i) =>
      `<span class="${i < done.size ? 'on' : ''}" style="color:${i < done.size ? 'var(--period)' : 'var(--line)'}">${ICONS.heart.replace('fill="none"', i < done.size ? 'fill="currentColor"' : 'fill="none"')}</span>`).join('');
    heartsEl.setAttribute('aria-label', `Cosiness: ${Math.min(done.size, GOAL)} of ${GOAL}`);
  };
  drawHearts();

  stage.addEventListener('click', async (ev) => {
    if (ev.target.closest('[data-poke]')) {
      play('voice', { species: currentTheme().species });
      expr(svg, 'wink'); bubble(stage, ['Hehe, that tickles!', 'Boop! Hi!', 'You found my ticklish spot!'][Math.floor(Math.random() * 3)]);
      await react(svg, 'wiggle'); setTimeout(() => expr(svg, done.size >= GOAL ? 'happy' : 'idle'), 600);
      return;
    }
    if (ev.target.closest('[data-again]')) return cozy(root);
    const b = ev.target.closest('[data-care]');
    if (!b) return;
    const c = CARE.find((x) => x.id === b.dataset.care);
    if (c.prop) setProp(svg, c.prop, t.char);
    // each comfort has its own sound, then a happy noise from the mate
    play({ blanket: 'swish', cup: 'sip', warm: 'gentle', music: 'tune', pat: 'purr' }[c.id] || 'tap');
    if (c.id === 'pat') play('part', { part: 'pet', species: t.species });
    else setTimeout(() => play('voice', { species: t.species }), c.id === 'music' ? 900 : 420);
    done.add(c.id);
    b.classList.add('done');
    b.setAttribute('aria-pressed', 'true');
    drawHearts();
    bubble(stage, c.say);
    // decided now, not after the animation: quick taps used to jump past the goal and never finish (1.0.8)
    const complete = !finished && done.size >= GOAL;
    if (complete) finished = true;
    await cheer(svg, { e: 'happy', kind: c.kind, fx: c.fx, settle: done.size >= GOAL ? 'happy' : 'idle' });
    if (complete) {
      expr(svg, 'cheer');
      bubble(stage, `All cosy! Thank you for looking after me. You deserve the same kindness today.`);
      confetti();
      award('cozy', 'Cozy Corner');
      $('[data-end]', stage).hidden = false;
      announce('Activity complete. Sticker earned.');
    }
  });
}

/* ===================== BREATHE ===================== */
function breathe(root) {
  const t = currentTheme();
  let timer = null;
  root.innerHTML = `
  <section class="page activity">
    ${bar('Breathe with me')}
    <div class="card stage">
      <p class="bubble" aria-live="polite">Let’s take a few slow breaths together. Stop any time.</p>
      <div class="breath-wrap"><div class="breath-ring" aria-hidden="true"></div>${mate({ expr: 'idle' })}</div>
      <p class="breath-text" aria-live="assertive">Ready when you are</p>
      <div class="progress" role="progressbar" aria-label="Breathing rounds" aria-valuemin="0" aria-valuemax="3" aria-valuenow="0"><i></i></div>
      <div class="btn-row" style="justify-content:center">
        <label class="tog"><input type="radio" name="rounds" value="3" checked>3 rounds</label>
        <label class="tog"><input type="radio" name="rounds" value="5">5 rounds</label>
      </div>
      <div class="btn-row" style="justify-content:center">
        <button class="btn big" data-start>Start</button>
        <button class="btn ghost" data-stop hidden>Stop</button>
      </div>
      <p class="small muted" style="max-width:54ch">Breathe in for 4, hold softly for 2, breathe out for 6. If you feel dizzy or uncomfortable, stop and breathe normally. This is a calm moment, not a treatment.</p>
    </div>
  </section>`;
  const stage = $('.stage', root);
  const ring = $('.breath-ring', stage);
  const text = $('.breath-text', stage);
  const svg = $('.mate', stage);
  const prog = $('.progress', stage);
  const startBtn = $('[data-start]', stage);
  const stopBtn = $('[data-stop]', stage);

  const stop = (finished = false) => {
    clearTimeout(timer); timer = null;
    ring.className = 'breath-ring';
    startBtn.hidden = false; stopBtn.hidden = true;
    startBtn.textContent = finished ? 'Go again' : 'Start';
    $$('input[name=rounds]', stage).forEach((i) => (i.disabled = false));
    if (!finished) { text.textContent = 'Paused. That’s okay.'; expr(svg, 'idle'); }
  };
  const steps = [['in', 'Breathe in…', 4, 'idle'], ['hold', 'Hold softly…', 2, 'idle'], ['out', 'Breathe out…', 6, 'sleepy']];

  const run = (rounds) => {
    let r = 0, s = 0, sec = 0;
    prog.setAttribute('aria-valuemax', rounds);
    const tick = () => {
      if (r >= rounds) {
        stop(true);
        text.textContent = 'All done. Nice and slow.';
        expr(svg, 'happy'); burst(svg, 'spark', 4); react(svg, t.signature);
        bubble(stage, 'Thank you for breathing with me. I feel calmer — I hope you do too.');
        award('breathe', 'Breathe with me');
        announce('Breathing complete. Sticker earned.');
        return;
      }
      const [cls, label, len, e] = steps[s];
      if (sec === 0) { ring.className = `breath-ring ${cls}`; expr(svg, e); if (cls !== 'hold') play(cls === 'in' ? 'breatheIn' : 'breatheOut'); }
      text.textContent = `${label} ${len - sec}`;
      sec++;
      if (sec >= len) { sec = 0; s++; if (s >= steps.length) { s = 0; r++; $('i', prog).style.width = `${(r / rounds) * 100}%`; prog.setAttribute('aria-valuenow', r); } }
      timer = setTimeout(tick, 1000);
    };
    tick();
  };

  stage.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-start]')) {
      const rounds = Number($('input[name=rounds]:checked', stage).value);
      startBtn.hidden = true; stopBtn.hidden = false;
      $$('input[name=rounds]', stage).forEach((i) => (i.disabled = true));
      $('i', prog).style.width = '0%';
      bubble(stage, 'Follow the bubble. In… and out.');
      run(rounds);
    }
    if (ev.target.closest('[data-stop]')) stop(false);
  });
  // stop the timer if the user navigates away
  window.addEventListener('hashchange', () => clearTimeout(timer), { once: true });
}

/* ===================== PETAL MATCH ===================== */
function petals(root) {
  const t = currentTheme();
  const kinds = Object.keys(FLOWERS);
  const deck = [...kinds, ...kinds].map((k, i) => ({ k, i })).sort(() => Math.random() - 0.5);
  let open = [], lock = false, found = 0;
  root.innerHTML = `
  <section class="page activity">
    ${bar('Petal Match')}
    <div class="card stage">
      <p class="bubble" aria-live="polite">Flip two cards to find matching flowers. No timer — take your time!</p>
      <div style="display:flex;gap:14px;align-items:center;justify-content:center;flex-wrap:wrap">
        <div style="width:110px">${mate({ expr: 'happy', idle: true })}</div>
        <p class="chip" data-count aria-live="polite">Pairs found: 0 of ${kinds.length}</p>
      </div>
      <div class="memory" role="grid" aria-label="Flower cards">
        ${deck.map((c, n) => `
          <button class="mcard" data-n="${n}" aria-label="Card ${n + 1}, face down">
            <span class="face back" aria-hidden="true"></span>
            <span class="face front" aria-hidden="true">${FLOWERS[c.k].svg}<span>${FLOWERS[c.k].name}</span></span>
          </button>`).join('')}
      </div>
      <div class="btn-row" data-end hidden><button class="btn" data-again>Play again</button><a class="btn ghost" href="#/play">Done</a></div>
    </div>
  </section>`;
  const stage = $('.stage', root);
  const svg = $('.mate', stage);
  const label = (btn, c, state) => btn.setAttribute('aria-label', `Card ${Number(btn.dataset.n) + 1}, ${state === 'down' ? 'face down' : FLOWERS[c.k].name + (state === 'matched' ? ', matched' : '')}`);

  stage.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-again]')) return petals(root);
    const btn = ev.target.closest('.mcard');
    if (!btn || lock || btn.classList.contains('flip')) return;
    const c = deck[btn.dataset.n];
    play('flip');
    btn.classList.add('flip'); label(btn, c, 'up');
    open.push([btn, c]);
    if (open.length < 2) return;
    lock = true;
    const [[b1, c1], [b2, c2]] = open;
    if (c1.k === c2.k) {
      found++;
      play('ding');
      setTimeout(() => {
        [b1, b2].forEach((b) => { b.classList.add('matched'); b.disabled = true; });
        label(b1, c1, 'matched'); label(b2, c2, 'matched');
        $('[data-count]', stage).textContent = `Pairs found: ${found} of ${kinds.length}`;
        bubble(stage, [`Two ${FLOWERS[c1.k].name.toLowerCase()}s! Pretty!`, 'A pair! You’ve got a good eye.', 'Yay, they match!'][found % 3]);
        cheer(svg, { e: 'happy', kind: 'bounce', fx: 'spark', settle: 'happy' });
        open = []; lock = false;
        if (found === kinds.length) {
          expr(svg, 'cheer');
          bubble(stage, 'Every pair found! A new flower is growing in your garden.');
          store.growGarden(); confetti(); award('petals', 'Petal Match');
          $('[data-end]', stage).hidden = false;
          announce('All pairs found. A flower was added to your garden.');
        }
      }, motionOn() ? 420 : 50);
    } else {
      bubble(stage, ['Ooh, so close!', 'Hmm, not those two. Try again!', 'Almost! Remember where they were.'][Math.floor(Math.random() * 3)]);
      expr(svg, 'wow');
      setTimeout(() => {
        [b1, b2].forEach((b) => b.classList.remove('flip'));
        label(b1, c1, 'down'); label(b2, c2, 'down');
        expr(svg, 'happy');
        open = []; lock = false;
      }, 950);
    }
  });
}

/* ===================== HEART CHECK-IN ===================== */
export const MOODS = [
  { id: 'happy', label: 'Happy', emoji: '😊', e: 'happy' },
  { id: 'calm', label: 'Calm', emoji: '😌', e: 'idle' },
  { id: 'tired', label: 'Tired', emoji: '😴', e: 'sleepy' },
  { id: 'low', label: 'Low', emoji: '😢', e: 'care', link: ['#/guide/mood', 'Read about mood & feelings'] },
  { id: 'tense', label: 'On edge', emoji: '😰', e: 'wow', link: ['#/play/breathe', 'Breathe with me'] },
  { id: 'angry', label: 'Grumpy', emoji: '😠', e: 'eep', link: ['#/play/catch', 'Blow off steam: Treat Catch'] },
  { id: 'sore', label: 'Sore', emoji: '🤕', e: 'care', link: ['#/guide/comfort', 'Comfort ideas'] },
];

function mood(root) {
  const t = currentTheme();
  root.innerHTML = `
  <section class="page activity">
    ${bar('Heart check-in')}
    <div class="card stage">
      <p class="bubble" aria-live="polite">How’s your heart right now? Any answer is okay.</p>
      <div style="width:170px" data-big>${mate({ expr: 'idle', idle: true, prop: 'heart' })}</div>
      <div class="moods" role="group" aria-label="Choose a feeling">
        ${MOODS.map((m) => `<button class="mood-btn" data-mood="${m.id}" aria-pressed="false">${mate({ expr: m.e, label: '' })}<span><span class="emo" aria-hidden="true">${m.emoji}</span> ${m.label}</span></button>`).join('')}
      </div>
      <div data-follow hidden class="btn-row" style="justify-content:center"></div>
      <p class="small muted">Nothing is saved unless you tap “Add to today’s log”.</p>
    </div>
  </section>`;
  const stage = $('.stage', root);
  const svg = $('[data-big] .mate', stage);
  let picked = null;
  let stopLines = null;
  window.addEventListener('hashchange', () => stopLines && stopLines(), { once: true });
  stage.addEventListener('click', async (ev) => {
    const save = ev.target.closest('[data-save]');
    if (save && picked) {
      const iso = todayIso();
      const prev = store.getDay(iso) || { flow: null, symptoms: [], note: '' };
      store.saveDay(iso, { ...prev, mood: picked.id });
      save.disabled = true; save.textContent = 'Saved to today';
      toast(`Feeling “${picked.label}” added to today.`, { e: picked.e === 'care' ? 'care' : 'happy', kind: picked.e === 'care' ? 'nod' : undefined });
      return;
    }
    const b = ev.target.closest('[data-mood]');
    if (!b) return;
    picked = MOODS.find((m) => m.id === b.dataset.mood);
    $$('[data-mood]', stage).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const script = reactionScript({ mood: picked.id }, vibe(), t);
    const lines = vibe() === 'simple' ? script.lines.slice(-1) : vibe() === 'hybrid' ? script.lines.slice(0, 2) : script.lines;
    stopLines && stopLines();
    stopLines = playLines($('.bubble', stage), lines, { onLine: (i) => {
      expr(svg, script.exprs[i] || script.e);
      // a soft nod for hard feelings — no bouncing about pain or sadness
      if (i === 0) cheer(svg, { e: script.exprs[0], kind: script.gentle ? 'nod' : script.kind, fx: script.gentle ? null : script.fx, settle: null });
    } });
    const follow = $('[data-follow]', stage);
    follow.hidden = false;
    follow.innerHTML = `${picked.link ? `<a class="btn ghost" href="${picked.link[0]}">${picked.link[1]}</a>` : ''}<button class="btn" data-save>Add to today’s log</button>`;
    award('mood', 'Heart check-in');
  });
}

export const RUNNERS = { cozy, breathe, petals, mood };
export const BADGE_ICON = { cozy: 'blanket', breathe: 'breathe', petals: 'flower', mood: 'heart' };
export { themeById };
