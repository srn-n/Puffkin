// Game Garden — cute games with the mate of the day.
// Built for coming back: levels, combos, personal bests, a flower album, daily
// challenges and Puffkin level unlocks (see progress.js). No ads, no streaks to
// break, and no health info needed.
import { store } from './store.js';
import { ICONS, FLOWERS } from './icons.js';
import { $, $$, esc, mate, expr, cheer, toast, confetti, currentTheme, motionOn, announce, lively } from './ui.js';
import { react, burst, OUTFIT } from './characters.js';
import { gainXP, report, levelOK, progress, addToAlbum, album } from './progress.js';
import { play } from './sound.js';
import { SCENES, shuffled } from './goodmate.js';
import { forHer } from './voice.js';

export const GAMES = [
  { id: 'catch', title: 'Treat Catch', blurb: 'Catch falling treats. Build combos, grab power-ups — it speeds up!', emoji: '🧁', e: 'cheer', tag: 'Arcade' },
  { id: 'hop', title: 'Garden Hop', blurb: 'Hop between three garden paths, collect petals and dodge puddles.', emoji: '🌸', e: 'happy', tag: 'New · Arcade' },
  { id: 'stack', title: 'Snack Stack', blurb: 'Drop snacks at just the right moment to build the tallest tower.', emoji: '🥞', e: 'wow', tag: 'New · Timing' },
  { id: 'bubbles', title: 'Bubble Pop', blurb: 'Endless levels of bubbles. Rainbow bubbles pop everything!', emoji: '🫧', e: 'wow', tag: 'Levels' },
  { id: 'simon', title: 'Mate Says', blurb: 'Watch the pattern, copy it. One more each round — how far can you go?', emoji: '🎵', e: 'wink', tag: 'Memory' },
  { id: 'snack', title: 'Snack Time', blurb: 'Your mate orders snacks — serve them right and find their favourite.', emoji: '🍓', e: 'yum', tag: 'Care' },
  { id: 'sprout', title: 'Sprout Garden', blurb: 'Plants keep growing while you’re away. Collect every flower — and rare golden ones.', emoji: '🌱', e: 'happy', prop: 'can', tag: 'Collect' },
  { id: 'kind', title: 'Be a Good Mate', blurb: 'Everyday period moments, three answers each. Pick the kindest — your mate explains why.', emoji: '💗', e: 'love', tag: 'New · Care' },
  { id: 'dressup', title: 'Dress Up', blurb: 'Hats, glasses, capes and glam. Level up to unlock more.', emoji: '🎀', e: 'love', tag: 'Style' },
];

const bar = (title) => `
  <div class="activity-bar">
    <a class="btn ghost small" href="#/play/games">${ICONS.left}<span>All games</span></a>
    <h1>${esc(title)}</h1>
    <a class="btn ghost small" href="#/tracker">Back to tracker</a>
  </div>`;

function say(stage, text) {
  const b = $('.bubble', stage);
  if (!b) return;
  b.textContent = text;
  b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
}

function award(id, label) {
  const t = currentTheme();
  const sid = `${id}:${t.id}`;
  if (!store.get().play.stickers.includes(sid)) {
    store.addSticker(sid);
    setTimeout(() => toast(`New sticker: ${t.mate} · ${label}`, { e: 'cheer' }), 500);
  }
}

/** Stop a game loop when leaving the page, or pause it (stop(true)) while the tab or app is hidden; `back` runs on return. */
function lifecycle(stop, back) {
  const onHash = () => { stop(); window.removeEventListener('hashchange', onHash); document.removeEventListener('visibilitychange', onVis); };
  const onVis = () => { if (document.hidden) stop(true); else back?.(); };
  window.addEventListener('hashchange', onHash);
  document.addEventListener('visibilitychange', onVis);
}

/** Phones: size a play area to the room left on screen, so the buttons under it stay visible
 *  without scrolling, whatever the phone's height or text size (testers, 27 Nov 2026). */
function fitArea(area, min = 170) {
  const cssMax = parseFloat(getComputedStyle(area).height) || 440;
  const fit = () => {
    if (!area.isConnected) { window.removeEventListener('resize', fit); return; }
    if (innerWidth > 640) { area.style.height = ''; return; }
    area.style.height = '';
    const tab = document.querySelector('.tabbar');
    const floor = tab && getComputedStyle(tab).display !== 'none' ? tab.getBoundingClientRect().top : innerHeight;
    const stage = area.closest('.stage');
    const below = stage.getBoundingClientRect().bottom - area.getBoundingClientRect().bottom;
    const room = floor - 10 - (area.getBoundingClientRect().top + window.scrollY) - below;
    area.style.height = `${Math.round(Math.max(min, Math.min(cssMax, room)))}px`;
  };
  fit();
  requestAnimationFrame(fit);
  window.addEventListener('resize', fit);
}

const hud = (items) => `<div class="catch-hud">${items.map(([k, label, v]) => `<span class="chip">${label}: <b data-${k}>${v}</b></span>`).join('')}</div>`;

/** Fly an emoji from one element to another (skipped when motion is minimal). */
function fly(emoji, from, to) {
  return new Promise((resolve) => {
    if (!motionOn() || !from || !to) return resolve();
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    const el = document.createElement('span');
    el.className = 'flyer';
    el.textContent = emoji;
    el.style.left = `${a.left + a.width / 2 - 18}px`;
    el.style.top = `${a.top + a.height / 2 - 18}px`;
    document.body.appendChild(el);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height * 0.55 - (a.top + a.height / 2);
    el.animate([
      { transform: 'translate(0,0) scale(1)' },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 70}px) scale(1.3)`, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(.4)`, opacity: 0.2 },
    ], { duration: 520, easing: 'cubic-bezier(.3,.7,.4,1)' }).finished.then(() => { el.remove(); resolve(); });
  });
}

/* ===================== SNACK TIME — orders ===================== */
const FOODS = [
  { id: 'strawberry', emoji: '🍓', name: 'Strawberry' }, { id: 'cookie', emoji: '🍪', name: 'Cookie' },
  { id: 'onigiri', emoji: '🍙', name: 'Rice ball' }, { id: 'cupcake', emoji: '🧁', name: 'Cupcake' },
  { id: 'apple', emoji: '🍎', name: 'Apple' }, { id: 'carrot', emoji: '🥕', name: 'Carrot' },
  { id: 'honey', emoji: '🍯', name: 'Honey' }, { id: 'fish', emoji: '🐟', name: 'Fish' },
  { id: 'bone', emoji: '🦴', name: 'Chew bone' }, { id: 'bamboo', emoji: '🎋', name: 'Bamboo' },
  { id: 'berries', emoji: '🫐', name: 'Blueberries' }, { id: 'chili', emoji: '🌶️', name: 'Chilli' },
];

function snack(root) {
  const t = currentTheme();
  const FULL = 10;
  let tummy = 0, served = 0, busy = false, order = null;
  const fav = FOODS.find((f) => f.id === t.food);
  const found = () => (store.get().play.favFound || {})[t.id];
  const newOrder = () => {
    const pool = FOODS.filter((f) => f.id !== 'chili' && f.id !== (order && order.id));
    order = Math.random() < 0.25 ? fav : pool[Math.floor(Math.random() * pool.length)];
    const o = $('[data-order]', root);
    if (o) { o.innerHTML = `<span aria-hidden="true">${order.emoji}</span><small>${order.name}, please!</small>`; o.classList.remove('pop'); void o.offsetWidth; o.classList.add('pop'); }
  };
  root.innerHTML = `
  <section class="page activity">
    ${bar('Snack Time')}
    <div class="card stage">
      <p class="bubble" aria-live="polite">I’m peckish! Serve what I order — and maybe discover my favourite. 😋</p>
      <div class="game-top"><div class="snack-wrap">
        <div class="order" data-order aria-live="polite"></div>
        <div class="snack-mate" data-target>${mate({ expr: 'idle', idle: true })}</div>
      </div>
      ${hud([['served', '🧾 Orders served', 0], ['fav', '💛 Favourite', found() ? fav.emoji : '???']])}</div>
      <div class="meter" role="progressbar" aria-label="Tummy" aria-valuemin="0" aria-valuemax="${FULL}" aria-valuenow="0"><i></i><span>Tummy</span></div>
      <div class="food-tray" role="group" aria-label="Snacks">
        ${FOODS.map((f) => `<button class="food" data-food="${f.id}" aria-label="Serve ${f.name}"><span aria-hidden="true">${f.emoji}</span><small>${f.name}</small></button>`).join('')}
      </div>
      <div class="btn-row" data-end hidden><button class="btn" data-again>Play again</button><a class="btn ghost" href="#/play/games">More games</a></div>
    </div>
  </section>`;
  newOrder();
  const stage = $('.stage', root);
  const svg = $('.mate', stage);
  const meter = $('.meter', stage);
  stage.addEventListener('click', async (ev) => {
    if (ev.target.closest('[data-again]')) return snack(root);
    const b = ev.target.closest('[data-food]');
    if (!b || busy || tummy >= FULL) return;
    busy = true;
    const f = FOODS.find((x) => x.id === b.dataset.food);
    await fly(f.emoji, b, $('[data-target]', stage));
    busy = false;
    if (f.id === 'chili') { play('sizzle'); setTimeout(() => play('boing'), 220); expr(svg, 'eep'); say(stage, 'HOT HOT HOT! 🥵 That was NOT on the menu!'); react(svg, 'flinch'); setTimeout(() => expr(svg, 'idle'), 1200); return; }
    const isFav = f.id === t.food;
    const right = f.id === order.id;
    // munch first, then how the mate feels about it (and a happy noise in their own voice)
    play('munch');
    setTimeout(() => { play(isFav ? 'sparkle' : right ? 'ding' : 'crunch'); if (isFav || right) setTimeout(() => play('voice', { species: t.species }), 160); }, 330);
    if (isFav && !found()) { (store.get().play.favFound ||= {})[t.id] = true; store.touch(); $('[data-fav]', stage).textContent = fav.emoji; gainXP(10, 'Found the favourite!'); }
    tummy = Math.min(FULL, tummy + (right ? 2 : 1));
    if (right) { served++; $('[data-served]', stage).textContent = served; report('snack', served); }
    store.addFed();
    $('i', meter).style.width = `${(tummy / FULL) * 100}%`;
    meter.setAttribute('aria-valuenow', tummy);
    expr(svg, isFav ? 'love' : 'yum');
    say(stage, right ? (isFav ? `${f.emoji} My order AND my favourite! You know me so well! 💖` : `${f.emoji} Order up! Exactly what I wanted!`) : isFav ? `${f.emoji} Not my order… but it’s my FAVOURITE! 😍` : `${f.emoji} Ooh, not what I ordered, but yum!`);
    burst(svg, isFav || right ? 'heart' : 'spark', isFav ? 4 : 2);
    react(svg, right || isFav ? 'hop' : 'yum');
    if (tummy >= FULL) {
      expr(svg, 'sleepy'); burst(svg, 'z', 3);
      const stars = served >= 4 ? 3 : served >= 2 ? 2 : 1;
      say(stage, `So full! You served ${served} order${served === 1 ? '' : 's'} right. ${'⭐'.repeat(stars)} *food nap* 😴`);
      confetti(); award('snack', 'Snack Time'); gainXP(6 + served * 3, 'Snack Time');
      $('[data-order]', stage).innerHTML = '<span aria-hidden="true">😴</span><small>Full!</small>';
      $('[data-end]', stage).hidden = false;
      announce('Tummy full.');
    } else { newOrder(); clearTimeout(svg._idle); svg._idle = setTimeout(() => expr(svg, 'idle'), 1100); }
  });
}

/* ===================== DRESS UP — a little dressing room (reworked 27 Nov 2026) ===================== */
// The mate stands on a spotlight stage. Tabs (one row) switch the rack without rebuilding the page;
// tapping an item dresses the mate on the spot with a twirl and a sound for that category, tapping the
// worn item again takes it off. Locked items say how many levels to go. "Pose" is a little photo moment.
const PARTS = [['hat', 'Hats', '🎩'], ['glasses', 'Glasses', '👓'], ['neck', 'Neck', '🧣'], ['glam', 'Glam', '✨']];
const PART_SOUND = { hat: 'pop', glasses: 'blip', neck: 'swish', glam: 'sparkle' };
const COMPLIMENTS = ['Ooh la la! 💅', 'Do I look cute? I feel cute.', 'Fashion icon, coming through! ✨', 'This is SO me.', 'Runway ready!', 'Twirl-worthy! 💫'];
const POSES = ['Click! Did you get my good side? 📸', 'Strike a pose! 💃', 'Cover star, right here! 🌟', 'Say cheese! 🧀'];

function dressup(root, startPart = 'hat') {
  const t = currentTheme();
  const lv = progress().level;
  let part = startPart;
  const lookLine = () => {
    const o = store.get().settings.outfit;
    const worn = PARTS.map(([k]) => o[k]).map((id, n) => (id && id !== 'none' ? OUTFIT[PARTS[n][0]][id] : null)).filter(Boolean);
    return worn.length ? worn.map((x) => `${x.emoji} ${x.name}`).join(' · ') : 'Natural fluff ☁️';
  };
  const rack = () => {
    const o = store.get().settings.outfit;
    return Object.entries(OUTFIT[part]).map(([id, item]) => {
      const locked = item.lv && lv < item.lv;
      const on = (o[part] || 'none') === id;
      return `<button class="ward ${on ? 'on' : ''} ${locked ? 'locked' : ''}" data-item="${id}" aria-pressed="${on}" ${locked ? `aria-disabled="true" title="Unlocks at level ${item.lv}"` : ''}><span aria-hidden="true">${locked ? '🔒' : item.emoji}</span><small>${locked ? `${item.lv - lv} level${item.lv - lv === 1 ? '' : 's'} to go` : esc(item.name)}</small></button>`;
    }).join('');
  };
  root.innerHTML = `
  <section class="page activity">
    ${bar('Dress Up')}
    <div class="card stage dress">
      <p class="bubble" aria-live="polite">Style me! Tap again to take it off. ✨</p>
      <div class="dress-room">
        <div class="dress-spot" aria-hidden="true"></div>
        <div class="dress-mate" data-dress-mate>${mate({ expr: 'happy', idle: true })}</div>
      </div>
      <p class="dress-look small" data-look aria-live="polite">${lookLine()}</p>
      <div class="dress-tabs" role="tablist" aria-label="Wardrobe">
        ${PARTS.map(([id, label, em]) => `<button class="tog ${id === part ? 'on' : ''}" role="tab" aria-selected="${id === part}" data-part="${id}"><span aria-hidden="true">${em}</span> ${label}</button>`).join('')}
      </div>
      <div class="wardrobe" role="group" data-rack aria-label="${PARTS.find((p) => p[0] === part)[1]}">${rack()}</div>
      <div class="dress-actions">
        <button class="btn accent small" data-random>🎲 Surprise</button>
        <button class="btn small" data-pose>📸 Pose</button>
        <button class="btn ghost small" data-off>Reset</button>
      </div>
      <p class="small muted">You’re level ${lv}. Play any game to earn hearts 💗 and unlock new looks.</p>
    </div>
  </section>`;
  const stage = $('.stage', root);
  const host = $('[data-dress-mate]', stage);
  // dress the mate in place (no page rebuild), with a little twirl
  const redraw = (line, fx = 'spark') => {
    host.innerHTML = mate({ expr: 'love', idle: true });
    const svg = $('.mate', host);
    host.classList.remove('twirl'); void host.offsetWidth; if (motionOn()) host.classList.add('twirl');
    $('[data-look]', stage).textContent = lookLine();
    if (line) say(stage, line);
    burst(svg, fx, 3);
    setTimeout(() => expr(svg, 'happy'), 900);
  };
  const showRack = () => {
    $$('[data-part]', stage).forEach((b) => { const on = b.dataset.part === part; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    const r = $('[data-rack]', stage);
    r.innerHTML = rack();
    r.setAttribute('aria-label', PARTS.find((p) => p[0] === part)[1]);
  };
  stage.addEventListener('click', (ev) => {
    const p = ev.target.closest('[data-part]');
    if (p) { part = p.dataset.part; play('tap'); showRack(); return; }
    const it = ev.target.closest('[data-item]');
    if (it) {
      const item = OUTFIT[part][it.dataset.item];
      if (item.lv && lv < item.lv) { play('warn'); react($('.mate', host), 'nod'); say(stage, `${item.emoji} ${item.name} unlocks at level ${item.lv}. Play any game to earn hearts 💗`); return; }
      const worn = (store.get().settings.outfit[part] || 'none') === it.dataset.item;
      const next = worn ? 'none' : it.dataset.item;
      store.setOutfit(part, next);
      play(next === 'none' ? 'swish' : PART_SOUND[part]);
      if (next !== 'none') { setTimeout(() => play('twirl'), 120); setTimeout(() => play('voice', { species: t.species }), 420); }
      showRack();
      redraw(next === 'none' ? (worn ? 'Off it comes! Still cute, right? ☁️' : 'Simple and classic. Also cute!') : `${item.emoji} ${COMPLIMENTS[Math.floor(Math.random() * COMPLIMENTS.length)]}`);
      if (next !== 'none') award('dressup', 'Dress Up');
      return;
    }
    if (ev.target.closest('[data-random]')) {
      for (const [k] of PARTS) { const keys = Object.keys(OUTFIT[k]).filter((id) => levelOK(OUTFIT[k][id].lv)); store.setOutfit(k, keys[Math.floor(Math.random() * keys.length)]); }
      play('twirl'); setTimeout(() => play('voice', { species: t.species }), 300);
      showRack(); redraw('Surprise look! I love it! 🎲', 'heart');
      return;
    }
    if (ev.target.closest('[data-pose]')) {
      play('shutter');
      host.classList.remove('flash'); void host.offsetWidth; host.classList.add('flash');
      const svg = $('.mate', host);
      expr(svg, 'cheer'); react(svg, t.signature).then(() => expr(svg, 'happy'));
      burst(svg, 'heart', 4);
      say(stage, POSES[Math.floor(Math.random() * POSES.length)]);
      return;
    }
    if (ev.target.closest('[data-off]')) {
      for (const [k] of PARTS) store.setOutfit(k, 'none');
      play('swish'); showRack(); redraw('Back to my natural fluff. ☁️');
    }
  });
}

/* ===================== SPROUT GARDEN — grows while you're away ===================== */
const STAGES = ['Empty soil', 'Seed', 'Sprout', 'Bud', 'Bloom'];
const GROW_MS = 3 * 60 * 60 * 1000; // a plant also grows one stage every 3 hours by itself
const soil = '<svg viewBox="0 0 60 30" aria-hidden="true"><ellipse cx="30" cy="20" rx="28" ry="9" fill="#9B6B4A"/><ellipse cx="30" cy="17" rx="24" ry="6" fill="#B5835E"/></svg>';
const plantSVG = (stage, kind) => {
  if (stage === 1) return '<svg viewBox="0 0 60 60" aria-hidden="true"><ellipse cx="30" cy="50" rx="5" ry="3.5" fill="#7A5236"/></svg>';
  if (stage === 2) return '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 54V36" stroke="#4F9A5B" stroke-width="3.5"/><path d="M30 40c-8 0-12-6-12-10 7 0 11 4 12 10zM30 38c6-1 10-6 10-10-6 0-9 4-10 10z" fill="#6BB574"/></svg>';
  if (stage === 3) return '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 56V20" stroke="#4F9A5B" stroke-width="3.5"/><path d="M30 44c-8 0-12-6-12-10 7 0 11 4 12 10z" fill="#6BB574"/><ellipse cx="30" cy="16" rx="7" ry="10" fill="#F48AA0"/><path d="M24 20c2 4 10 4 12 0" fill="#6BB574"/></svg>';
  if (stage === 4) return FLOWERS[kind].svg;
  return '';
};

function sprout(root) {
  let plots = store.get().play.plots;
  if (!Array.isArray(plots) || plots.length !== 6) plots = Array.from({ length: 6 }, () => ({ stage: 0, kind: null }));
  const kinds = Object.keys(FLOWERS);
  plots = plots.map((p) => (p && p.stage >= 1 && Object.prototype.hasOwnProperty.call(FLOWERS, p.kind) ? p : { stage: 0, kind: null }));
  let grewAway = 0;
  const now = Date.now();
  plots.forEach((p) => {
    if (p.stage >= 1 && p.stage < 4 && p.t) {
      const steps = Math.floor((now - p.t) / GROW_MS);
      if (steps > 0) { const to = Math.min(4, p.stage + steps); grewAway += to - p.stage; p.stage = to; p.t = now; if (to === 4) p.golden = levelOK(4) && Math.random() < 0.18; }
    }
  });
  if (grewAway) store.setPlots(plots);
  let picked = 0;
  const albumHTML = () => {
    const a = album();
    return `<div class="album">${kinds.map((k) => `<div class="al ${a[k] ? 'got' : ''}" title="${FLOWERS[k].name}">${a[k] ? FLOWERS[k].svg : '<span aria-hidden="true">?</span>'}<small>${a[k] ? `${FLOWERS[k].name} ×${a[k]}` : '???'}</small>${a[`${k}*`] ? `<b class="gold-badge" title="Golden ×${a[`${k}*`]}">✨${a[`${k}*`]}</b>` : ''}</div>`).join('')}</div>`;
  };
  root.innerHTML = `
  <section class="page activity">
    ${bar('Sprout Garden')}
    <div class="card stage">
      <p class="bubble" aria-live="polite">${grewAway ? `Look! Your plants grew ${grewAway} stage${grewAway === 1 ? '' : 's'} while you were away! 🌱` : 'Tap soil to plant, tap again to water. Plants also grow by themselves every few hours!'}</p>
      <div class="plots-wrap">
        <div class="gardener" aria-hidden="true">${mate({ expr: 'happy', prop: 'can', label: '' })}</div>
        <div class="plots">${plots.map((p, i) => `<button class="plot" data-plot="${i}"></button>`).join('')}</div>
      </div>
      <p class="small muted">Garden: <strong data-garden>${store.get().play.garden}</strong> picked. ${levelOK(4) ? 'Rare ✨golden✨ blooms can appear!' : 'Reach level 4 for rare golden blooms.'}</p>
      <h3 style="margin:6px 0 0">Flower album</h3>
      <div class="album-box" data-album>${albumHTML()}</div>
    </div>
  </section>`;
  const stage = $('.stage', root);
  const gardener = $('.gardener', stage);
  const svg = $('.mate', gardener);
  const draw = () => $$('.plot', stage).forEach((b, i) => {
    const p = plots[i];
    b.innerHTML = `<span class="plant ${p.golden && p.stage === 4 ? 'golden' : ''}">${plantSVG(p.stage, p.kind)}</span>${soil}<small>${p.stage === 4 ? `${p.golden ? '✨ ' : ''}${FLOWERS[p.kind].name} – pick!` : p.stage === 0 ? 'Plant' : 'Water'}</small>`;
    b.setAttribute('aria-label', `Plot ${i + 1}: ${STAGES[p.stage]}${p.stage === 4 ? ` (${p.golden ? 'golden ' : ''}${FLOWERS[p.kind].name}), tap to pick` : p.stage === 0 ? ', tap to plant' : ', tap to water'}`);
    b.dataset.stage = p.stage;
  });
  draw();
  const hopTo = (btn) => {
    const wrap = $('.plots-wrap', stage).getBoundingClientRect();
    const r = btn.getBoundingClientRect();
    gardener.style.transform = `translate(${r.left - wrap.left + r.width / 2 - 40}px, ${r.top - wrap.top - 70}px)`;
  };
  hopTo($('.plot', stage));
  stage.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-plot]');
    if (!b) return;
    const p = plots[b.dataset.plot];
    hopTo(b);
    react(svg, 'hop');
    play(p.stage === 0 ? 'hop' : p.stage < 3 ? 'splash' : p.stage === 3 ? 'sparkle' : 'ding');
    if (p.stage === 0) { p.kind = kinds[Math.floor(Math.random() * kinds.length)]; p.stage = 1; p.t = Date.now(); p.golden = false; say(stage, 'A seed! I wonder what it’ll be… 🌱'); }
    else if (p.stage < 4) {
      p.stage++; p.t = Date.now(); burst(svg, 'spark', 2);
      if (p.stage === 4) { p.golden = levelOK(4) && Math.random() < 0.18; expr(svg, 'love'); setTimeout(() => expr(svg, 'happy'), 1200); }
      say(stage, p.stage === 4 ? (p.golden ? `A GOLDEN ${FLOWERS[p.kind].name.toLowerCase()}!! So rare! ✨` : `It bloomed! A ${FLOWERS[p.kind].name.toLowerCase()}! 🌸`) : ['Splish splash! 💧', 'Grow, little one! 💧', 'Look, it’s getting bigger!'][p.stage - 2]);
    } else {
      const isNew = !album()[p.kind];
      store.growGarden(); addToAlbum(p.kind, p.golden); picked++;
      say(stage, `${p.golden ? 'Golden ' : ''}${FLOWERS[p.kind].name.toLowerCase()} picked! ${isNew ? 'New in your album! 📖' : '💐'}`);
      cheer(svg, { e: 'cheer', fx: 'heart', settle: 'happy' });
      gainXP(p.golden ? 15 : isNew ? 10 : 5, p.golden ? 'Golden bloom!' : isNew ? 'New flower!' : '');
      report('sprout', picked);
      p.stage = 0; p.kind = null; p.golden = false;
      $('[data-garden]', stage).textContent = store.get().play.garden;
      $('[data-album]', stage).innerHTML = albumHTML();
      award('sprout', 'Sprout Garden');
    }
    store.setPlots(plots);
    draw();
  });
}

/* ===================== TREAT CATCH — combos, power-ups, speeds up ===================== */
const TREATS = ['🍓', '🍪', '🧁', '🍩', '🍬', '🍒', '🫐', '🍯'];

function catchGame(root) {
  const ROUND = 45;
  let raf = null, running = false, score = 0, left = ROUND, x = 0.5, target = 0.5, items = [], lastSpawn = 0, lastT = 0, elapsed = 0;
  let combo = 0, bestCombo = 0, dbl = 0, magnet = 0;
  root.innerHTML = `
  <section class="page activity">
    ${bar('Treat Catch')}
    <div class="card stage">
      <p class="bubble" aria-live="polite">Catch treats! 5 in a row = combo. ⭐ doubles points, 🧲 makes me a treat magnet. 🥦 just breaks the combo.</p>
      ${hud([['score', '🍬 Score', 0], ['combo', '🔥 Combo', 'x1'], ['time', '⏱️', ROUND], ['b', '⭐ Best', store.get().play.best.catch || 0]])}
      <div class="catch-area" tabindex="0" aria-label="Game area. Use left and right arrow keys to move.">
        <div class="power" data-power aria-live="polite"></div>
        <div class="catcher">${mate({ expr: 'happy', label: '' })}</div>
      </div>
      <div class="btn-row" style="justify-content:center">
        <button class="btn ghost icon" data-move="-1" aria-label="Move left">${ICONS.left}</button>
        <button class="btn big" data-start>Start</button>
        <button class="btn ghost" data-stop hidden>Stop</button>
        <button class="btn ghost icon" data-move="1" aria-label="Move right">${ICONS.right}</button>
      </div>
      <p class="small muted">Drag, tap, use arrow keys or the buttons. It gets faster as you go — missed treats just roll away.</p>
    </div>
  </section>`;
  const stage = $('.stage', root);
  const area = $('.catch-area', stage);
  fitArea(area);
  const catcher = $('.catcher', stage);
  const svg = $('.mate', catcher);
  const powerEl = $('[data-power]', stage);
  const place = () => { const w = area.clientWidth - catcher.offsetWidth; catcher.style.transform = `translateX(${x * w}px)`; };
  place();
  const setTarget = (clientX) => { const r = area.getBoundingClientRect(); target = Math.min(1, Math.max(0, (clientX - r.left - catcher.offsetWidth / 2) / (r.width - catcher.offsetWidth))); };
  area.addEventListener('pointermove', (e) => { if (running) setTarget(e.clientX); });
  area.addEventListener('pointerdown', (e) => { if (running) setTarget(e.clientX); });
  const nudge = (d) => { target = Math.min(1, Math.max(0, target + d * 0.18)); if (!running) { x = target; place(); } };
  area.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { nudge(-1); e.preventDefault(); } if (e.key === 'ArrowRight') { nudge(1); e.preventDefault(); } });
  const setCombo = (n) => { combo = n; bestCombo = Math.max(bestCombo, n); const m = 1 + Math.min(3, Math.floor(combo / 5)); $('[data-combo]', stage).textContent = `x${m}${combo >= 5 ? ' 🔥' : ''}`; return m; };

  const end = (finished) => {
    running = false; cancelAnimationFrame(raf);
    items.forEach((it) => it.el.remove()); items = [];
    powerEl.textContent = ''; catcher.classList.remove('magnet');
    $('[data-start]', stage).hidden = false; $('[data-stop]', stage).hidden = true;
    $('[data-start]', stage).textContent = 'Play again';
    if (!finished) { say(stage, 'Paused! Come back any time.'); return; }
    const best = store.setBest('catch', score);
    if (best) $('[data-b]', stage).textContent = score;
    expr(svg, 'cheer');
    say(stage, `${score} points! Best combo: ${bestCombo}. ${best ? 'A new personal best! 🏆' : 'Yum, what a feast!'}`);
    if (best) confetti();
    report('catch', score); gainXP(5 + score / 4, 'Treat Catch');
    award('catch', 'Treat Catch');
    announce(`Round over. ${score} points.`);
  };

  const frame = (now) => {
    if (!running) return;
    const dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now;
    left -= dt; elapsed += dt; dbl = Math.max(0, dbl - dt); magnet = Math.max(0, magnet - dt);
    powerEl.textContent = `${dbl ? `⭐ Double ${Math.ceil(dbl)}s ` : ''}${magnet ? `🧲 Magnet ${Math.ceil(magnet)}s` : ''}`;
    catcher.classList.toggle('magnet', magnet > 0);
    $('[data-time]', stage).textContent = Math.max(0, Math.ceil(left));
    if (left <= 0) return end(true);
    const speedUp = 1 + elapsed / 30;
    x += (target - x) * Math.min(1, dt * 10); place();
    if (now - lastSpawn > Math.max(300, 650 / speedUp)) {
      lastSpawn = now;
      const r = Math.random();
      const kind = r < 0.06 ? 'star' : r < 0.11 ? 'magnet' : r < 0.21 ? 'broc' : r < 0.32 ? 'fav' : 'treat';
      const el = document.createElement('span');
      el.className = `treat ${kind}`;
      el.textContent = { star: '⭐', magnet: '🧲', broc: '🥦', fav: '💖', treat: TREATS[Math.floor(Math.random() * TREATS.length)] }[kind];
      area.appendChild(el);
      items.push({ el, kind, x: Math.random() * (area.clientWidth - 36), y: -40, v: (120 + Math.random() * 90) * speedUp });
    }
    const H = area.clientHeight, cx = x * (area.clientWidth - catcher.offsetWidth) + catcher.offsetWidth / 2;
    const reach = catcher.offsetWidth * (magnet ? 1.1 : 0.55);
    items = items.filter((it) => {
      it.y += it.v * dt;
      it.el.style.transform = `translate(${it.x}px, ${it.y}px)`;
      if (it.y > H - catcher.offsetHeight * 0.75 && it.y < H - 20 && Math.abs(it.x + 18 - cx) < reach) {
        it.el.remove();
        if (it.kind === 'broc') { play('boing'); setCombo(0); expr(svg, 'eep'); say(stage, ['Blegh, broccoli! 🥦 Combo reset!', 'Who put a vegetable in here?! 🥦'][Math.floor(Math.random() * 2)]); setTimeout(() => running && expr(svg, 'happy'), 500); return false; }
        play(it.kind === 'star' || it.kind === 'magnet' ? 'powerup' : it.kind === 'fav' ? 'ding' : 'blip');
        if (it.kind === 'star') { dbl = 6; say(stage, 'DOUBLE POINTS! ⭐'); }
        if (it.kind === 'magnet') { magnet = 6; say(stage, 'Treat magnet ON! 🧲'); }
        const m = setCombo(combo + 1);
        score += (it.kind === 'fav' ? 2 : 1) * m * (dbl ? 2 : 1);
        $('[data-score]', stage).textContent = score;
        if (combo === 5 || combo === 10 || combo === 15) say(stage, `Combo x${m}! 🔥`);
        expr(svg, it.kind === 'fav' ? 'love' : 'yum'); setTimeout(() => running && expr(svg, 'happy'), 250);
        if (lively()) burst(svg, it.kind === 'fav' ? 'heart' : 'spark', 1);
        return false;
      }
      if (it.y > H) { it.el.remove(); if (['treat', 'fav'].includes(it.kind)) setCombo(0); return false; }
      return true;
    });
    raf = requestAnimationFrame(frame);
  };

  stage.addEventListener('click', (ev) => {
    const m = ev.target.closest('[data-move]');
    if (m) return nudge(Number(m.dataset.move));
    if (ev.target.closest('[data-start]')) {
      score = 0; left = ROUND; elapsed = 0; dbl = 0; magnet = 0; bestCombo = 0; setCombo(0); running = true; lastT = performance.now(); lastSpawn = 0;
      $('[data-score]', stage).textContent = 0;
      $('[data-start]', stage).hidden = true; $('[data-stop]', stage).hidden = false;
      play('powerup');
      say(stage, 'Here they come! Catch, catch, catch! 🧁');
      area.focus({ preventScroll: true });
      raf = requestAnimationFrame(frame);
    }
    if (ev.target.closest('[data-stop]')) end(false);
  });
  lifecycle(() => { if (running) end(false); });
}

/* ===================== BUBBLE POP — endless levels ===================== */
function bubbles(root) {
  let level = 1, popped = 0, golden = 0, timer = null, running = false, lastPop = 0, chain = 0;
  const goal = () => 8 + level * 4;
  root.innerHTML = `
  <section class="page activity">
    ${bar('Bubble Pop')}
    <div class="card stage">
      <p class="bubble" aria-live="polite">Pop bubbles to fill each level. 🌈 Rainbow bubbles pop everything on screen!</p>
      ${hud([['lv', '🎚️ Level', 1], ['pop', '🫧 Popped', `0 / ${goal()}`], ['gold', '🌟 Golden', 0], ['b', '⭐ Best level', store.get().play.best.bubbles || 0]])}
      <div class="bubble-area" aria-label="Bubble area">
        <div class="bubble-mate">${mate({ expr: 'wow', idle: true })}</div>
      </div>
      <div class="btn-row" style="justify-content:center"><button class="btn big" data-start>Start</button><button class="btn ghost" data-stop hidden>Stop</button></div>
      <p class="small muted">Pop quickly for chains. Bubbles get faster each level. No losing — stop whenever you like.</p>
    </div>
  </section>`;
  const stage = $('.stage', root);
  const area = $('.bubble-area', stage);
  fitArea(area);
  const svg = $('.bubble-mate .mate', stage);
  const upd = () => { $('[data-lv]', stage).textContent = level; $('[data-pop]', stage).textContent = `${popped} / ${goal()}`; $('[data-gold]', stage).textContent = golden; };
  const spawn = () => {
    if (!running) return;
    const r = Math.random();
    const kind = r < 0.04 ? 'rainbow' : r < 0.14 ? 'gold' : '';
    const b = document.createElement('button');
    b.className = `soap ${kind}`;
    b.setAttribute('aria-label', kind ? `${kind} bubble` : 'Bubble');
    const size = Math.max(36, 44 + Math.random() * 34 - level * 2);
    b.style.width = b.style.height = `${size}px`;
    b.style.left = `${Math.random() * (area.clientWidth - size)}px`;
    b.style.setProperty('--dur', `${Math.max(2.6, 6 + Math.random() * 3 - level * 0.4)}s`);
    b.style.setProperty('--drift', `${(Math.random() - 0.5) * 60}px`);
    area.appendChild(b);
    b.addEventListener('animationend', () => { if (!b.classList.contains('popped')) b.remove(); });
    timer = setTimeout(spawn, Math.max(220, 560 - level * 30) + Math.random() * 300);
  };
  const pop = (b) => {
    if (!b || b.classList.contains('popped')) return 0;
    b.classList.add('popped'); setTimeout(() => b.remove(), 260);
    if (b.classList.contains('gold')) golden++;
    return 1;
  };
  const hit = (ev) => {
    const b = ev.target.closest('.soap');
    if (!b || !running || b.classList.contains('popped')) return;
    let n = 0;
    play(b.classList.contains('rainbow') || b.classList.contains('gold') ? 'sparkle' : 'pop');
    if (b.classList.contains('rainbow')) { $$('.soap', area).forEach((x) => (n += pop(x))); say(stage, `RAINBOW! ${n} bubbles at once! 🌈`); burst(svg, 'heart', 4); expr(svg, 'love'); }
    else { const g = b.classList.contains('gold'); n = pop(b); if (g) { burst(svg, 'heart', 2); expr(svg, 'love'); } else expr(svg, 'happy'); }
    const now = performance.now();
    chain = now - lastPop < 650 ? chain + 1 : 1; lastPop = now;
    if (chain === 5 || chain === 10) say(stage, `Chain x${chain}! 🔥`);
    popped += n; react(svg, 'bounce');
    if (popped >= goal()) {
      popped = 0; level++; play('ding');
      if (store.setBest('bubbles', level)) $('[data-b]', stage).textContent = level;
      report('bubbles', level); gainXP(4 + level * 2, `Bubble level ${level}`);
      say(stage, `Level ${level}! The bubbles are getting faster… 🫧`); expr(svg, 'cheer'); burst(svg, 'spark', 4);
      if (level === 3) award('bubbles', 'Bubble Pop');
      if (level % 5 === 0) confetti();
    }
    upd();
  };
  area.addEventListener('pointerdown', hit);
  area.addEventListener('click', hit); // Enter / Space and screen readers (a popped bubble doesn't count twice)
  const stop = (msg = 'Paused! Come back any time.') => {
    running = false; clearTimeout(timer); $$('.soap', area).forEach((x) => x.remove());
    $('[data-start]', stage).hidden = false; $('[data-start]', stage).textContent = 'Start over'; $('[data-stop]', stage).hidden = true;
    say(stage, msg);
  };
  stage.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-start]')) {
      level = 1; popped = 0; golden = 0; upd();
      running = true; ev.target.closest('[data-start]').hidden = true; $('[data-stop]', stage).hidden = false;
      say(stage, 'Here they come! 🫧'); spawn();
    }
    if (ev.target.closest('[data-stop]')) stop(`Paused at level ${level}! Come back any time. 🫧`);
  });
  lifecycle(() => running && stop());
}

/* ===================== MATE SAYS — memory, with milestones ===================== */
const PADS = [['🌸', 'Flower'], ['⭐', 'Star'], ['💧', 'Drop'], ['🍀', 'Clover']];
function simon(root) {
  const t = currentTheme();
  let seq = [], pos = 0, busy = true, best = store.get().play.best.simon || 0, turn = 0, active = false;
  root.innerHTML = `
  <section class="page activity">
    ${bar('Mate Says')}
    <div class="card stage">
      <p class="bubble" aria-live="polite">Watch me tap the pads, then copy me! Each round adds one more — and gets a little faster.</p>
      <div class="game-top"><div class="simon-mate">${mate({ expr: 'wink', idle: true })}</div>
      ${hud([['round', '🎵 Round', 0], ['best', '⭐ Best', best]])}</div>
      <div class="pads" role="group" aria-label="Pattern pads">
        ${PADS.map(([e, n], i) => `<button class="pad p${i}" data-pad="${i}" aria-label="${n}" disabled><span aria-hidden="true">${e}</span></button>`).join('')}
      </div>
      <div class="btn-row" style="justify-content:center"><button class="btn big" data-start>Start</button></div>
      <p class="small muted">Milestones at 5, 10 and 15. Each pad has its own emoji and name, so you don’t need to rely on colour.</p>
    </div>
  </section>`;
  const stage = $('.stage', root);
  const svg = $('.simon-mate .mate', stage);
  const pads = $$('.pad', stage);
  const flash = (i, ms = 420) => new Promise((r) => { play(`note${i}`); pads[i].classList.add('lit'); setTimeout(() => { pads[i].classList.remove('lit'); setTimeout(r, 120); }, ms); });
  // (named "show", not "play": a local "play" hid the sound player, so every note restarted the pattern)
  const show = async () => {
    const mine = ++turn; // a newer turn, leaving the page or hiding the app cancels this one
    busy = true; pads.forEach((p) => (p.disabled = true));
    $('[data-round]', stage).textContent = seq.length;
    say(stage, `Round ${seq.length} — watch closely… 👀`);
    expr(svg, 'wow');
    await new Promise((r) => setTimeout(r, 500));
    for (const i of seq) { if (mine !== turn) return; await flash(i, Math.max(220, 460 - seq.length * 18)); }
    if (mine !== turn) return;
    say(stage, 'Your turn! 🎵'); expr(svg, 'happy');
    pos = 0; busy = false; pads.forEach((p) => (p.disabled = false));
  };
  const next = () => { if (!active) return; seq.push(Math.floor(Math.random() * 4)); if (!document.hidden) show(); };
  stage.addEventListener('click', async (ev) => {
    if (ev.target.closest('[data-start]')) { ev.target.closest('[data-start]').hidden = true; seq = []; active = true; next(); return; }
    const p = ev.target.closest('[data-pad]');
    if (!p || busy) return;
    const i = Number(p.dataset.pad);
    flash(i, 200);
    if (i !== seq[pos]) {
      busy = true; active = false; pads.forEach((x) => (x.disabled = true));
      const score = seq.length - 1;
      if (store.setBest('simon', score)) { best = score; $('[data-best]', stage).textContent = best; }
      play('boing'); expr(svg, 'eep'); react(svg, 'flinch');
      say(stage, score >= 3 ? `Oops! You remembered ${score} in a row — amazing! 🎉` : `Oops, mixed up! You got ${score}. Try again?`);
      gainXP(3 + score * 2, 'Mate Says');
      if (score >= 3) award('simon', 'Mate Says');
      const st = $('[data-start]', stage); st.hidden = false; st.textContent = 'Play again';
      return;
    }
    pos++;
    if (pos === seq.length) {
      busy = true; report('simon', seq.length);
      const ms = [5, 10, 15].includes(seq.length);
      expr(svg, 'cheer'); burst(svg, 'spark', ms ? 5 : 2); react(svg, t.signature);
      say(stage, ms ? `${seq.length} in a row! Milestone! 🏅` : ['Perfect! 🌟', 'You got it!', 'Wow, great memory!'][seq.length % 3]);
      if (ms) confetti();
      setTimeout(next, 900);
    }
  });
  // back in the app: show the pattern again (it used to stay frozen, 1.0.8)
  lifecycle((hidden) => { turn++; if (!hidden) active = false; }, () => { if (active) show(); });
}

/* ===================== SNACK STACK — new! timing tower ===================== */
const STACK_FOODS = [['🥞', '#F7C873'], ['🍰', '#F7B6CC'], ['🍪', '#D9A06B'], ['🧁', '#BBA9FF'], ['🍩', '#FF9EB8'], ['🍞', '#E8C27A'], ['🍫', '#C08A63'], ['🍉', '#9FD5A1']];
function stack(root) {
  const BH = 30;
  let blocks = [], cur = null, raf = null, running = false, dir = 1, speed = 160, lastT = 0, perfectRun = 0;
  root.innerHTML = `
  <section class="page activity">
    ${bar('Snack Stack')}
    <div class="card stage">
      <p class="bubble" aria-live="polite">Tap (or press space) to drop the snack onto the tower. Line it up perfectly to keep it wide!</p>
      ${hud([['h', '🥞 Height', 0], ['perfect', '✨ Perfect in a row', 0], ['b', '⭐ Best', store.get().play.best.stack || 0]])}
      <div class="stack-area" tabindex="0" aria-label="Stacking area. Press space or tap to drop.">
        <div class="tower"></div>
        <div class="stack-mate">${mate({ expr: 'wow', label: '' })}</div>
      </div>
      <div class="btn-row" style="justify-content:center"><button class="btn big" data-start>Start</button><button class="btn" data-drop hidden>Drop! ⬇️</button></div>
      <p class="small muted">It speeds up as the tower grows. Three perfect drops in a row make the snack wider again!</p>
    </div>
  </section>`;
  const stage = $('.stage', root);
  const area = $('.stack-area', stage);
  fitArea(area);
  const tower = $('.tower', stage);
  const svg = $('.stack-mate .mate', stage);
  const W = () => area.clientWidth;
  const blockEl = (b, i) => {
    const [emo, col] = STACK_FOODS[i % STACK_FOODS.length];
    const el = document.createElement('div');
    el.className = 'sblock';
    el.style.cssText = `left:${b.x}px;width:${b.w}px;bottom:${i * BH}px;background:${col}`;
    el.innerHTML = `<span aria-hidden="true">${emo}</span>`;
    tower.appendChild(el);
    return el;
  };
  const camera = () => { const h = blocks.length * BH; const shift = Math.max(0, h - area.clientHeight * 0.55); tower.style.transform = `translateY(${shift}px)`; };
  const spawn = () => {
    const prev = blocks[blocks.length - 1];
    cur = { x: dir > 0 ? 0 : W() - prev.w, w: prev.w };
    cur.el = blockEl(cur, blocks.length);
    cur.el.classList.add('moving');
  };
  const frame = (now) => {
    if (!running) return;
    const dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now;
    cur.x += dir * speed * dt;
    if (cur.x <= 0) { cur.x = 0; dir = 1; } if (cur.x + cur.w >= W()) { cur.x = W() - cur.w; dir = -1; }
    cur.el.style.left = `${cur.x}px`;
    raf = requestAnimationFrame(frame);
  };
  const finish = () => {
    running = false; cancelAnimationFrame(raf);
    const h = blocks.length - 1;
    const best = store.setBest('stack', h);
    if (best) { $('[data-b]', stage).textContent = h; confetti(); }
    expr(svg, 'eep'); react(svg, 'flinch');
    say(stage, `Wobble! Your tower was ${h} snack${h === 1 ? '' : 's'} tall. ${best ? 'New best! 🏆' : ''}`);
    gainXP(4 + h * 1.5, 'Snack Stack'); report('stack', h);
    if (h >= 5) award('stack', 'Snack Stack');
    $('[data-start]', stage).hidden = false; $('[data-start]', stage).textContent = 'Build again'; $('[data-drop]', stage).hidden = true;
  };
  const drop = () => {
    if (!running || !cur) return;
    const prev = blocks[blocks.length - 1];
    const l = Math.max(cur.x, prev.x), r = Math.min(cur.x + cur.w, prev.x + prev.w);
    const overlap = r - l;
    cur.el.classList.remove('moving');
    if (overlap <= 4) { play('boing'); cur.el.classList.add('fall'); cur = null; return finish(); }
    const perfect = Math.abs(cur.x - prev.x) < 5;
    play(perfect ? 'ding' : 'thud');
    if (perfect) {
      cur.x = prev.x; perfectRun++; burst(svg, 'spark', 2); expr(svg, 'love'); say(stage, perfectRun >= 3 ? `PERFECT x${perfectRun}! ✨` : 'Perfect! ✨');
      if (perfectRun % 3 === 0) { cur.w = Math.min(W() * 0.7, cur.w + 14); cur.x = Math.max(0, cur.x - 7); }
    } else { cur.w = overlap; cur.x = l; perfectRun = 0; expr(svg, 'happy'); }
    cur.el.style.left = `${cur.x}px`; cur.el.style.width = `${cur.w}px`;
    blocks.push({ x: cur.x, w: cur.w });
    $('[data-h]', stage).textContent = blocks.length - 1; $('[data-perfect]', stage).textContent = perfectRun;
    react(svg, 'nod');
    speed = Math.min(420, 160 + blocks.length * 11);
    camera(); spawn();
  };
  stage.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-start]')) {
      tower.innerHTML = ''; blocks = []; perfectRun = 0; speed = 160; dir = 1; tower.style.transform = '';
      const w = W() * 0.6; const base = { x: (W() - w) / 2, w }; blocks.push(base); blockEl(base, 0);
      $('[data-h]', stage).textContent = 0; $('[data-perfect]', stage).textContent = 0;
      running = true; lastT = performance.now(); spawn();
      ev.target.closest('[data-start]').hidden = true; $('[data-drop]', stage).hidden = false;
      say(stage, 'Drop it when it lines up! 🥞'); area.focus({ preventScroll: true });
      raf = requestAnimationFrame(frame);
      return;
    }
    if (ev.target.closest('[data-drop]')) drop();
  });
  area.addEventListener('pointerdown', (e) => { e.preventDefault(); drop(); });
  area.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); drop(); } });
  // hidden: the browser pauses the animation itself, so the tower is still there on return (it used to freeze, 1.0.8)
  lifecycle((hidden) => { if (hidden) return; running = false; cancelAnimationFrame(raf); });
}

/* ===================== GARDEN HOP — new! three-lane runner ===================== */
function hop(root) {
  let lane = 1, items = [], raf = null, running = false, lastT = 0, lastSpawn = 0, petals = 0, dist = 0, speed = 170;
  root.innerHTML = `
  <section class="page activity">
    ${bar('Garden Hop')}
    <div class="card stage">
      <p class="bubble" aria-live="polite">Hop left and right to collect petals 🌸 and dodge puddles 💧. 🌼 is worth 5!</p>
      ${hud([['p', '🌸 Petals', 0], ['d', '🐾 Distance', 0], ['b', '⭐ Best', store.get().play.best.hop || 0]])}
      <div class="hop-area" tabindex="0" aria-label="Garden paths. Use left and right arrow keys, swipe, or tap a side to hop.">
        <div class="lanes" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="hopper-mate">${mate({ expr: 'happy', label: '' })}</div>
      </div>
      <div class="btn-row" style="justify-content:center">
        <button class="btn ghost icon" data-lane="-1" aria-label="Hop left">${ICONS.left}</button>
        <button class="btn big" data-start>Start</button>
        <button class="btn ghost icon" data-lane="1" aria-label="Hop right">${ICONS.right}</button>
      </div>
      <p class="small muted">The path speeds up the further you go. A puddle just ends the run with a splash — no harm done!</p>
    </div>
  </section>`;
  const stage = $('.stage', root);
  const area = $('.hop-area', stage);
  fitArea(area);
  const hopper = $('.hopper-mate', stage);
  const svg = $('.mate', hopper);
  const laneX = (l) => (area.clientWidth / 3) * (l + 0.5);
  const placeHopper = () => { hopper.style.left = `${laneX(lane)}px`; };
  placeHopper();
  const move = (d) => { if (!running) return; const n = Math.max(0, Math.min(2, lane + d)); if (n !== lane) { lane = n; placeHopper(); play('hop'); react(svg, 'hop'); } };
  area.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { move(-1); e.preventDefault(); } if (e.key === 'ArrowRight') { move(1); e.preventDefault(); } });
  let sx = null;
  area.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  area.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 30) move(dx > 0 ? 1 : -1);
    else { const r = area.getBoundingClientRect(); move(e.clientX - r.left < r.width / 2 ? -1 : 1); }
  });
  const end = (splash) => {
    running = false; cancelAnimationFrame(raf);
    items.forEach((it) => it.el.remove()); items = [];
    const best = splash && store.setBest('hop', petals);
    if (best) { $('[data-b]', stage).textContent = petals; confetti(); }
    expr(svg, splash ? 'eep' : 'happy'); if (splash) react(svg, 'flinch');
    say(stage, splash ? `SPLASH! 💦 You collected ${petals} petals over ${Math.round(dist)} hops. ${best ? 'New best! 🏆' : ''}` : 'Paused! Come back any time.');
    if (splash) { gainXP(4 + petals / 3, 'Garden Hop'); report('hop', petals); if (petals >= 20) award('hop', 'Garden Hop'); }
    const st = $('[data-start]', stage); st.hidden = false; st.textContent = 'Hop again';
  };
  const frame = (now) => {
    if (!running) return;
    const dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now;
    dist += (dt * speed) / 40; speed = Math.min(460, 170 + dist * 1.6);
    $('[data-d]', stage).textContent = Math.round(dist);
    if (now - lastSpawn > Math.max(330, 760 - dist * 3)) {
      lastSpawn = now;
      const l = Math.floor(Math.random() * 3);
      const r = Math.random();
      let kind = r < 0.32 ? 'puddle' : r < 0.4 ? 'gold' : 'petal';
      // never block all three paths at once
      if (kind === 'puddle' && items.filter((i) => i.kind === 'puddle' && i.y < 80).length >= 2) kind = 'petal';
      const el = document.createElement('span');
      el.className = `hop-item ${kind}`; el.textContent = { puddle: '💧', gold: '🌼', petal: '🌸' }[kind];
      area.appendChild(el);
      items.push({ el, kind, l, y: -40 });
    }
    const H = area.clientHeight, hy = H - 70;
    items = items.filter((it) => {
      it.y += speed * dt;
      it.el.style.transform = `translate(${laneX(it.l) - 18}px, ${it.y}px)`;
      if (running && it.l === lane && it.y > hy - 30 && it.y < hy + 30) {
        it.el.remove();
        if (it.kind === 'puddle') { play('splash'); end(true); return false; }
        play(it.kind === 'gold' ? 'sparkle' : 'ding');
        petals += it.kind === 'gold' ? 5 : 1; $('[data-p]', stage).textContent = petals;
        expr(svg, it.kind === 'gold' ? 'love' : 'happy'); if (lively()) burst(svg, it.kind === 'gold' ? 'heart' : 'spark', 1);
        if (petals > 0 && petals % 25 === 0) say(stage, `${petals} petals! What a bouquet! 💐`);
        return false;
      }
      if (it.y > H) { it.el.remove(); return false; }
      return true;
    });
    if (running) raf = requestAnimationFrame(frame);
  };
  stage.addEventListener('click', (ev) => {
    const l = ev.target.closest('[data-lane]');
    if (l) return move(Number(l.dataset.lane));
    if (ev.target.closest('[data-start]')) {
      petals = 0; dist = 0; speed = 170; lane = 1; placeHopper(); items.forEach((it) => it.el.remove()); items = [];
      $('[data-p]', stage).textContent = 0;
      running = true; lastT = performance.now(); lastSpawn = 0;
      ev.target.closest('[data-start]').hidden = true;
      say(stage, 'Hop hop hop! 🌸'); expr(svg, 'happy'); area.focus({ preventScroll: true });
      raf = requestAnimationFrame(frame);
    }
  });
  lifecycle(() => { if (running) end(false); });
}


/* ===================== BE A GOOD MATE — kind choices, explained ===================== */
const KIND_ROUNDS = 5;
function kind(root) {
  const t = currentTheme();
  const partner = forHer();
  const deck = shuffled(SCENES[partner ? 'partner' : 'her']).slice(0, KIND_ROUNDS);
  let i = 0, hearts = 0, best = store.get().play.best.kind || 0, picked = false;
  root.innerHTML = `
  <section class="page activity">
    ${bar('Be a Good Mate')}
    <div class="card stage kind-stage">
      <p class="bubble" aria-live="polite">${partner ? 'Let’s practise being a great partner! Pick what you’d do — I’ll tell you why it works.' : 'Let’s practise looking after you (and your friends)! Pick what you’d do.'}</p>
      <div class="game-top"><div class="kind-mate">${mate({ expr: 'love', idle: true })}</div>
      ${hud([['n', '📖 Moment', `1 / ${KIND_ROUNDS}`], ['h', '💗 Hearts', 0], ['b', '⭐ Best', best]]).replace('catch-hud', 'catch-hud kind-hud')}</div>
      <div class="kind-q" data-q aria-live="polite"></div>
      <div class="kind-opts" role="group" aria-label="Your answer" data-opts></div>
      <div class="btn-row" data-next hidden><button class="btn" data-go>Next moment</button></div>
      <div class="btn-row" data-end hidden><button class="btn" data-again>Play again</button><a class="btn ghost" href="#/play/games">More games</a></div>
    </div>
  </section>`;
  const stage = $('.stage', root);
  const svg = $('.mate', stage);
  const show = () => {
    const sc = deck[i];
    picked = false;
    $('[data-n]', stage).textContent = `${i + 1} / ${KIND_ROUNDS}`;
    $('[data-q]', stage).innerHTML = `<span aria-hidden="true">${sc.e}</span><b>${esc(sc.q)}</b>`;
    $('[data-opts]', stage).innerHTML = shuffled(sc.a).map(([txt, sco, why]) =>
      `<button class="kind-opt" data-score="${sco}" data-why="${esc(why)}">${esc(txt)}</button>`).join('');
    $('[data-next]', stage).hidden = true;
    expr(svg, 'idle');
  };
  const finish = () => {
    const stars = hearts >= 9 ? 3 : hearts >= 6 ? 2 : 1;
    const isBest = store.setBest('kind', hearts);
    if (isBest) $('[data-b]', stage).textContent = hearts;
    gainXP(4 + hearts * 2);
    if (hearts >= 8) award('kind', 'Good mate');
    expr(svg, 'cheer'); burst(svg, 'heart', 5); react(svg, 'hop'); play('levelup');
    if (stars === 3) confetti();
    say(stage, `${hearts} of ${KIND_ROUNDS * 2} hearts! ${'⭐'.repeat(stars)} ${hearts >= 8 ? (partner ? 'She’s lucky to have you.' : 'You’re such a good mate — to yourself too.') : hearts >= 5 ? 'Nice! Play again to see a new mix of moments.' : 'Every pick teaches something — want another go?'} 💗`);
    $('[data-q]', stage).innerHTML = '';
    $('[data-opts]', stage).innerHTML = '';
    $('[data-next]', stage).hidden = true;
    $('[data-end]', stage).hidden = false;
  };
  stage.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-again]')) return kind(root);
    if (ev.target.closest('[data-go]')) { i++; return i < KIND_ROUNDS ? show() : finish(); }
    const b = ev.target.closest('.kind-opt');
    if (!b || picked) return;
    picked = true;
    const sco = Number(b.dataset.score);
    hearts += sco;
    $('[data-h]', stage).textContent = hearts;
    $$('.kind-opt', stage).forEach((o) => { o.disabled = true; o.classList.add(`s${o.dataset.score}`); });
    b.classList.add('picked');
    $$('.kind-opt', stage).forEach((o) => { if (o !== b && o.dataset.score !== '2') o.classList.add('gone'); });
    if (sco === 2) { expr(svg, 'love'); burst(svg, 'heart', 3); react(svg, 'hop'); play('sparkle'); setTimeout(() => play('voice', { species: t.species }), 160); }
    else if (sco === 1) { expr(svg, 'wink'); react(svg, 'yum'); play('ding'); }
    else { expr(svg, 'eep'); react(svg, 'flinch'); play('boing'); }
    say(stage, `${sco === 2 ? '💗 Kindest pick! ' : sco === 1 ? '🙂 Not bad! ' : '🙈 Oops! '}${b.dataset.why}`);
    $('[data-go]', stage).textContent = i + 1 < KIND_ROUNDS ? 'Next moment' : 'See my hearts';
    $('[data-next]', stage).hidden = false;
    $('[data-go]', stage).focus({ preventScroll: true });
  });
  show();
}

export const GAME_RUNNERS = { kind, snack, dressup, sprout, catch: catchGame, bubbles, simon, stack, hop };
export const GAME_BADGE = { kind: 'heart', snack: 'heart', dressup: 'sparkle', sprout: 'flower', catch: 'play', bubbles: 'smile', simon: 'music', stack: 'cup', hop: 'flower' };
