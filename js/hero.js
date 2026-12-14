// The Today hero: a little room you can play in.
// - the mate's eyes (and the room, a tiny bit) follow your pointer
// - touch any body part (nose, eyes, ears, cheeks, head, arms, belly, feet, tail):
//   that part reacts on its own, the mate answers, and you hear and feel it in the
//   mate's own voice and vibration rhythm — like a Talking Tom-style pet.
//   Poke too fast and the mate gets dizzy. Stroke side to side to pet it.
// - tap the speech bubble for another line, the window for a sky surprise,
//   the critters to make them hop
// - one-tap mood buttons save today's mood and the mate answers
// Everything decorative switches off with Minimal motion or the Simple vibe;
// the mood buttons always work.
import { store } from './store.js';
import { $, $$, esc, cheer, expr, vibe, motionOn } from './ui.js';
import { react, burst, partAt } from './characters.js';
import { MOODS } from './activities.js';
import { reactionScript } from './lines.js';
import { play as sfx, buzz } from './sound.js';

const PET_LINES = {
  engaging: ['Ooh, that’s nice. 🥰', 'Hehe — more please!', 'You give the best pats. 💗', 'I could stay like this all day.'],
  funny: ['Pat detected. Happiness levels: critical. 🚨', 'Keep going, I’m charging up. 🔋', 'This is my favourite part of the job.', 'Five stars. Would get patted again. ⭐'],
};

/* What each body part does: expression, a burst, and the mate's lines. */
const PARTS = {
  nose:   { e: 'eep',   fx: 'spark', settle: 'happy' },
  mouth:  { e: 'yum',   fx: 'heart', settle: 'idle' },
  eyes:   { e: 'eep',   fx: null,    settle: 'idle' },
  head:   { e: 'happy', fx: 'heart', settle: 'idle' },
  cheeks: { e: 'love',  fx: 'heart', settle: 'happy' },
  ears:   { e: 'wink',  fx: 'note',  settle: 'idle' },
  arms:   { e: 'cheer', fx: 'spark', settle: 'happy' },
  feet:   { e: 'wow',   fx: 'spark', settle: 'happy' },
  belly:  { e: 'happy', fx: 'note',  settle: 'happy' },
  tail:   { e: 'happy', fx: 'spark', settle: 'idle' },
  dizzy:  { e: 'eep',   fx: 'spark', settle: 'idle' },
};
const LINES = {
  engaging: {
    nose: ['Boop! 👃', 'Hehe, you booped my nose!', 'A-a-achoo! …sorry. 🤧'],
    mouth: ['Is it snack time? 😋', 'Nom? No snack? Aww.', 'Hehe, that tickles my chin!'],
    eyes: ['Eep! Careful, those are my eyes! 🙈', 'Hey! I was looking at you!', 'Blink blink… 😵'],
    head: ['Pat pat! That feels nice. 🥰', 'Gentle head pats are the best.', 'Mmm… do that again?'],
    cheeks: ['Squish! My cheeks! 🥹', 'Aww, now I’m all blushy. 💗', 'Cheek squeeze! Best feeling.'],
    ears: ['My ears! Hehe, that tickles. 👂', 'Wiggle wiggle! 🎶', 'Ooh, now I can hear you better.'],
    arms: ['High five! ✋', 'Hello, hello! 👋', 'Yay! Let’s celebrate! 🎉'],
    feet: ['Stomp stomp! 🐾', 'Hey, those are my toesies!', 'Ready to dance? 💃'],
    belly: ['Hahaha! That tickles! 🤭', 'Not the belly! Hehehe!', 'Tickle attack! Stop, stop! 😆'],
    tail: ['My tail! 💫', 'Hehe, you found my tail!', 'Swish swish! ✨'],
    dizzy: ['Woah… too many pokes! 😵‍💫', 'Everything’s spinning… hehe.', 'Okay, okay, I give up! 🏳️'],
  },
  funny: {
    nose: ['BOOP. Critical hit. 💥', 'Nose button pressed. Nothing happens. Try again?', 'Achoo! You’re now 3% sneezier. 🤧'],
    mouth: ['Is that… a snack? It’s not a snack. 😩', 'Om nom n— oh. Nothing.', 'Feed me and I’ll love you forever. (I already do.)'],
    eyes: ['MY EYES! …oh wait, I’m fine. 😎', 'Rude! I was mid-blink. 🙄', 'I’ll pretend I didn’t see that. Literally.'],
    head: ['Head pat accepted. +10 happiness. 📈', 'I’m basically a very soft drum now. 🥁', 'Careful, my brain is in there. Allegedly.'],
    cheeks: ['Cheek squish level: maximum. 🍡', 'I’m 80% cheek and proud of it.', 'Squish me again, I dare you. 😤'],
    ears: ['Ear detected. Wiggle mode on. 📡', 'Can you hear me now? Good. 📞', 'These ears hear snack wrappers from 3 rooms away.'],
    arms: ['Up top! ✋ …you missed. Again!', 'I’m waving at you. Wave back. Now.', 'Jazz hands! 🙌'],
    feet: ['Stomp! The floor deserved it. 😤', 'Toes are ticklish. Don’t tell anyone.', 'I’m tap dancing. You can’t tell, but I am. 🩰'],
    belly: ['HAHA NO STOP— hehe— okay one more. 🤣', 'The belly is off-limits! (It is not.)', 'Squishy belly, squishy laughs! 🤭'],
    tail: ['You touched the floof. No going back. ✨', 'Tail speed: 300 wags per minute! 🌀', 'That’s my tail, not a toy! …okay, it’s a toy.'],
    dizzy: ['I see stars… and they’re all you. 😵‍💫', 'Too. Many. Pokes. Rebooting… 🔄', 'The room is doing a spin class! 🌀'],
  },
};
// each mate has a few lines of their own
const MATE_LINES = {
  panda: { belly: ['My bamboo belly! Hehe. 🎋'], ears: ['My round ears are extra soft!'], head: ['Mmm… slow pats. Perfect. 🐼'] },
  cat: { tail: ['Hey, not the tail! …okay, gently is fine. 🐱'], belly: ['Mrrrow! The belly is a trap! 😼'], head: ['Purrrrr… 🐾'] },
  puppy: { tail: ['Wag wag wag! I love you! 🐶'], ears: ['My floppy ears go flap flap!'], nose: ['Sniff sniff! You smell nice.'] },
  deer: { ears: ['Oh! You made my flowers bloom! 🌸'], feet: ['Tippy-tap, little hooves!'], cheeks: ['Oh my, I’m blushing. ☺️'] },
  teddy: { belly: ['Big squishy hug belly! 🧸'], arms: ['Hug time! Come here! 🤗'], head: ['Honey-sweet head pats. 🍯'] },
  bunny: { ears: ['My long ears! Boing boing! 🐰'], feet: ['Thump thump! Bunny stomp!'], nose: ['Twitch twitch! 👃'] },
  fox: { tail: ['My floofy tail! Isn’t it the best? 🦊'], ears: ['Pointy ears on alert! 👂'], feet: ['Pounce! Got you! 🍊'] },
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const decorative = () => motionOn() && vibe() !== 'simple';

let unbind = null;

export function bindHero(scene, { iso, theme, onMood }) {
  if (unbind) unbind();
  if (!scene) return;
  const ac = new AbortController();
  const on = (el, type, fn, opts = {}) => el && el.addEventListener(type, fn, { signal: ac.signal, ...opts });
  unbind = () => ac.abort();

  const mateBtn = $('.scene-mate', scene);
  const svg = $('.mate', mateBtn);
  const bubble = $('[data-bubble]', scene);
  const say = (text) => {
    if (!bubble) return;
    bubble.textContent = text;
    bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
  };

  /* ---------- look at the pointer ---------- */
  let raf = 0, lx = 0, ly = 0;
  const paint = () => { raf = 0; scene.style.setProperty('--lx', lx.toFixed(3)); scene.style.setProperty('--ly', ly.toFixed(3)); };
  on(scene, 'pointermove', (e) => {
    if (!decorative() || e.pointerType === 'touch') return;
    const r = (mateBtn || scene).getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height * 0.4;
    lx = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth / 3)));
    ly = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight / 3)));
    scene.classList.add('looking');
    if (!raf) raf = requestAnimationFrame(paint);
  });
  on(scene, 'pointerleave', () => { lx = 0; ly = 0; scene.classList.remove('looking'); if (!raf) raf = requestAnimationFrame(paint); });

  let settleT = 0;

  /* ---------- touch a body part ---------- */
  let taps = [];
  const touch = (part, side) => {
    // poking a lot in a short time makes the mate dizzy (like a Talking Tom-style pet)
    const now = Date.now();
    taps = taps.filter((t) => now - t < 2200);
    taps.push(now);
    if (taps.length >= 7) { taps = []; part = 'dizzy'; side = ''; }
    const how = PARTS[part];
    const own = MATE_LINES[theme.species]?.[part];
    const pool = LINES[vibe() === 'funny' ? 'funny' : 'engaging'][part];
    say(own && Math.random() < 0.5 ? pick(own) : pick(pool));
    if (vibe() !== 'simple') sfx('part', { part, species: theme.species });
    buzz(part, theme.species);
    expr(svg, how.e);
    if (decorative()) {
      // restart the part's own animation
      svg.removeAttribute('data-hit');
      void svg.getBoundingClientRect();
      svg.dataset.hit = part;
      svg.dataset.side = side || '';
      if (how.fx) burst(svg, how.fx, part === 'belly' || part === 'dizzy' ? 4 : 2);
    }
    clearTimeout(settleT);
    settleT = setTimeout(() => {
      expr(svg, how.settle);
      if (svg.dataset.hit === part) svg.removeAttribute('data-hit');
      settleT = setTimeout(() => expr(svg, 'idle'), 1200);
    }, part === 'dizzy' ? 1800 : 1100);
  };

  /* ---------- stroke to pet ---------- */
  let lastX = null, dir = 0, flips = 0, dist = 0, since = 0, down = false, moved = 0, petCool = 0, suppress = false;
  const resetStroke = () => { lastX = null; dir = 0; flips = 0; dist = 0; };
  const pet = () => {
    if (Date.now() < petCool) return;
    petCool = Date.now() + 1600;
    scene.classList.add('petted');
    setTimeout(() => scene.classList.remove('petted'), 900);
    say(pick(PET_LINES[vibe() === 'funny' ? 'funny' : 'engaging']));
    if (decorative()) burst(svg, 'heart', 4);
    expr(svg, 'happy');
    if (vibe() !== 'simple') sfx('part', { part: 'pet', species: theme.species });
    buzz('pet', theme.species);
    react(svg, 'purr');
    clearTimeout(settleT);
    settleT = setTimeout(() => expr(svg, 'idle'), 1400);
  };
  on(mateBtn, 'pointerdown', (e) => { down = true; moved = 0; resetStroke(); lastX = e.clientX; since = Date.now(); });
  on(window, 'pointerup', () => { down = false; });
  on(mateBtn, 'pointermove', (e) => {
    // mouse can stroke just by hovering; touch/pen while pressed
    if (e.pointerType !== 'mouse' && !down) return;
    if (lastX === null) { lastX = e.clientX; since = Date.now(); return; }
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    if (down) moved += Math.abs(dx);
    if (Math.abs(dx) < 2) return;
    const d = Math.sign(dx);
    if (dir && d !== dir) flips++;
    dir = d; dist += Math.abs(dx);
    if (Date.now() - since > 1600) { flips = 0; dist = 0; since = Date.now(); }
    if (flips >= 3 && dist > 90) { pet(); resetStroke(); if (down) suppress = true; }
  });
  on(mateBtn, 'pointerleave', resetStroke);
  // a drag that turned into petting shouldn't also count as a tap
  on(mateBtn, 'click', (e) => {
    if (suppress || moved > 24) { e.stopPropagation(); e.preventDefault(); suppress = false; moved = 0; return; }
    suppress = false; moved = 0;
    // a pointer tap on a body part gets that part's reaction; keyboard (Enter/Space) keeps the random move
    if (e.detail === 0) return;
    const hit = partAt(svg, e.clientX, e.clientY);
    if (!hit) return;
    e.stopPropagation();
    touch(hit.part, hit.side);
  }, { capture: true });

  /* ---------- bubble: tap for another line ---------- */
  on(bubble, 'click', () => {
    if (bubble.dataset.ask) return; // 1.0.6: a daily question is showing; app.js asks the next one
    const pool = vibe() === 'funny' ? theme.funny : theme.hello;
    let next = pick(pool);
    if (pool.length > 1) while (next === bubble.textContent) next = pick(pool);
    say(next);
    react(svg, 'nod');
  });

  /* ---------- window: a little sky surprise ---------- */
  on($('[data-window]', scene), 'click', (e) => {
    const w = e.currentTarget;
    w.classList.remove('wink'); void w.offsetWidth; w.classList.add('wink');
    setTimeout(() => w.classList.remove('wink'), 1600);
    sfx('sparkle');
    expr(svg, 'wow'); setTimeout(() => expr(svg, 'idle'), 1200);
  });

  /* ---------- critters hop when tapped ---------- */
  $$('[data-critter]', scene).forEach((c) => on(c, 'click', () => {
    if (!decorative()) return;
    c.classList.remove('hop'); void c.offsetWidth; c.classList.add('hop');
    setTimeout(() => c.classList.remove('hop'), 800);
    sfx('hop');
  }));

  /* ---------- one-tap mood ---------- */
  on(scene, 'click', (e) => {
    const b = e.target.closest('[data-qmood]');
    if (!b) return;
    const prev = store.getDay(iso) || { flow: null, symptoms: [], note: '', mood: null };
    const mood = prev.mood === b.dataset.qmood ? null : b.dataset.qmood; // tap again to clear
    store.saveDay(iso, { ...prev, mood });
    if (!store.lastSaveOk) return;
    $$('[data-qmood]', scene).forEach((x) => { const sel = x.dataset.qmood === mood; x.classList.toggle('on', sel); x.setAttribute('aria-pressed', String(sel)); });
    const linkSlot = $('[data-mood-link]', scene);
    if (!mood) {
      say('Mood cleared. That’s okay too.');
      if (linkSlot) linkSlot.innerHTML = '';
      onMood?.();
      return;
    }
    const m = MOODS.find((x) => x.id === mood);
    const script = reactionScript({ mood }, vibe(), theme);
    say(script.lines[0]);
    if (linkSlot) linkSlot.innerHTML = m.link ? `<a href="${m.link[0]}">${esc(m.link[1])} →</a>` : '';
    sfx(script.gentle ? 'gentle' : 'save');
    buzz('mood', theme.species);
    if (decorative()) { b.classList.remove('picked'); void b.offsetWidth; b.classList.add('picked'); }
    cheer(svg, script.gentle ? { e: m.e, kind: 'nod', settle: 'idle', hold: 2200 } : { e: m.e, kind: script.kind, fx: script.fx || 'heart' });
    onMood?.();
  });
}
