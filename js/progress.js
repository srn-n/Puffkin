// Long-term play: hearts (XP) → Puffkin level → unlocks, plus a gentle daily
// challenge and "days played this week". No streaks to lose, no guilt.
import { store, todayIso, parse, addDays, fmt } from './store.js';
import { toast, confetti, currentTheme } from './ui.js';
import { play } from './sound.js';

/* ---------- levels ---------- */
export const levelFromXP = (xp) => Math.min(20, Math.floor(Math.sqrt(xp / 25)) + 1);
export const xpForLevel = (lv) => (lv - 1) ** 2 * 25;

// What each level unlocks (dress-up items live in characters.js OUTFIT with a `lv`).
export const UNLOCKS = {
  2: 'Chef hat in Dress Up',
  3: 'Starry glasses in Dress Up',
  4: 'Rare golden blooms in Sprout Garden',
  5: 'Superhero cape in Dress Up',
  6: 'Glitter glam in Dress Up',
  8: 'Crown of stars in Dress Up',
  10: 'Rainbow scarf in Dress Up',
};

function p() {
  const pl = store.get().play;
  pl.xp ||= 0; pl.days ||= []; pl.daily ||= null; pl.album ||= {};
  return pl;
}

export function progress() {
  const pl = p();
  const lv = levelFromXP(pl.xp);
  const cur = xpForLevel(lv), next = xpForLevel(lv + 1);
  return { xp: pl.xp, level: lv, into: pl.xp - cur, need: next - cur, pct: lv >= 20 ? 100 : Math.round(((pl.xp - cur) / (next - cur)) * 100) };
}

/** Give hearts for playing. Returns the new level if it went up. */
export function gainXP(n, why = '') {
  const pl = p();
  const before = levelFromXP(pl.xp);
  pl.xp += Math.max(1, Math.round(n));
  const today = todayIso();
  if (!pl.days.includes(today)) pl.days = [...pl.days, today].slice(-60);
  store.touch();
  const after = levelFromXP(pl.xp);
  if (after > before) {
    setTimeout(() => {
      play('levelup');
      confetti();
      toast(`Level ${after}! ${UNLOCKS[after] ? `Unlocked: ${UNLOCKS[after]} 🎁` : `${currentTheme().mate} is so proud of you!`}`, { e: 'cheer', ms: 5200 });
    }, 700);
    return after;
  }
  if (why) setTimeout(() => toast(`+${Math.round(n)} 💗 ${why}`, { e: 'happy', ms: 2200 }), 300);
  return null;
}

export const levelOK = (lv) => !lv || progress().level >= lv;

/* ---------- days played this week ---------- */
export function weekDots() {
  const today = parse(todayIso());
  const pl = p();
  return Array.from({ length: 7 }, (_, i) => {
    const d = fmt(addDays(today, i - 6));
    return { d, on: pl.days.includes(d), today: i === 6 };
  });
}

/* ---------- daily challenge ---------- */
export const CHALLENGES = [
  { id: 'catch20', game: 'catch', text: 'Catch 20 treats in one round of Treat Catch', goal: 20 },
  { id: 'bubble3', game: 'bubbles', text: 'Reach level 3 in Bubble Pop', goal: 3 },
  { id: 'simon6', game: 'simon', text: 'Copy a pattern of 6 in Mate Says', goal: 6 },
  { id: 'stack8', game: 'stack', text: 'Stack 8 snacks in Snack Stack', goal: 8 },
  { id: 'hop40', game: 'hop', text: 'Collect 40 petals in Garden Hop', goal: 40 },
  { id: 'orders4', game: 'snack', text: 'Serve 4 orders right in Snack Time', goal: 4 },
  { id: 'pick2', game: 'sprout', text: 'Pick 2 flowers in Sprout Garden', goal: 2 },
  { id: 'petals', game: 'petals', text: 'Finish a round of Petal Match', goal: 1 },
];
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export function todaysChallenge() {
  const pl = p();
  const today = todayIso();
  if (!pl.daily || pl.daily.date !== today) {
    pl.daily = { date: today, id: CHALLENGES[hash(today) % CHALLENGES.length].id, best: 0, done: false };
    store.touch();
  }
  return { ...CHALLENGES.find((c) => c.id === pl.daily.id), ...pl.daily };
}

/** Games report results here; completes the daily challenge when the goal is met. */
export function report(game, value) {
  const ch = todaysChallenge();
  if (ch.game !== game || ch.done) return;
  const pl = p();
  pl.daily.best = Math.max(pl.daily.best, value);
  if (pl.daily.best >= ch.goal) {
    pl.daily.done = true;
    store.touch();
    setTimeout(() => { toast('Daily challenge complete! +40 💗', { e: 'cheer', ms: 4200 }); }, 900);
    gainXP(40);
    const t = currentTheme();
    const sid = `daily:${t.id}`;
    if (!store.get().play.stickers.includes(sid)) store.addSticker(sid);
  } else store.touch();
}

/* ---------- flower album (Sprout Garden) ---------- */
export function addToAlbum(kind, golden) {
  const pl = p();
  const k = golden ? `${kind}*` : kind;
  pl.album[k] = (pl.album[k] || 0) + 1;
  store.touch();
}
export const album = () => p().album;
