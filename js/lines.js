// What the mates say. Lines change with the time of day, the period day,
// what was logged, and the chosen vibe (engaging / funny / hybrid / simple).
// Serious topics (pain, heavy bleeding, low mood) always stay kind and calm.

export function timeOfDay(d = new Date()) {
  const h = d.getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 21) return 'evening';
  return 'night';
}

export const TOD = {
  morning: { word: 'Good morning', emoji: '☀️', line: 'Morning! Fresh start — let’s go gently.', funny: 'Morning! I’m awake. Technically. ☕' },
  afternoon: { word: 'Good afternoon', emoji: '🌤️', line: 'Afternoon check-in — have you had some water?', funny: 'Afternoon! Snack o’clock, according to my tummy. 🍪' },
  evening: { word: 'Good evening', emoji: '🌇', line: 'Evening — time to slow down a little.', funny: 'Evening! Pyjamas are basically a lifestyle choice. 🌇' },
  night: { word: 'Hello, night owl', emoji: '🌙', line: 'It’s late — don’t forget to rest. 🌙', funny: 'Shhh… it’s sleepy time. I’m yawning on your behalf. 😴' },
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/** Period-day line — "is it day one, two, three?" */
export function periodDayLine(n, vibe) {
  if (vibe === 'simple') return `Period day ${n}.`;
  if (n === 1) return vibe === 'funny' ? 'Day 1! I’ve prepared snacks, blankets and my best supportive face. 🧸' : 'Day 1 — let’s take it easy today. I’m right here.';
  if (n === 2) return 'Day 2 — often one of the heavier days for many people. Warmth and water? 💧';
  if (n === 3) return vibe === 'funny' ? 'Day 3! We’re a great team. High paw! 🐾' : 'Day 3 — you’re doing great. Be kind to yourself.';
  if (n <= 7) return `Day ${n} — for lots of people things ease around now. Proud of you. 💛`;
  return `Day ${n} — that’s longer than usual for many people. If it keeps going, it’s worth checking in with a doctor.`;
}

/** The mate's main greeting on Today. */
export function greeting({ theme, st, vibe, logged, nudge }) {
  const tod = timeOfDay();
  if (vibe === 'simple') {
    if (st.kind === 'period' || st.kind === 'period-maybe') return periodDayLine(st.periodDay, vibe);
    return logged || !nudge ? `${TOD[tod].word}.` : `${TOD[tod].word}. Nothing logged today yet.`;
  }
  if (st.kind === 'empty') return `I’m ${theme.mate}, today’s mate! ${theme.hello[0]}`;
  if (st.kind === 'period' || st.kind === 'period-maybe') return periodDayLine(st.periodDay, vibe);
  if (st.kind === 'late') return 'No period logged yet — totally okay. Bodies aren’t clocks. 🕰️';
  if (st.kind === 'window') return 'Your period might show up soon — maybe pack a little kit? 🎒';
  const base = vibe === 'funny' ? pick([TOD[tod].funny, ...theme.funny]) : pick([TOD[tod].line, ...theme.hello]);
  return nudge && !logged ? `${base} Want to log today?` : base;
}

/* ---------------- reactions after logging ---------------- */
// Each script: lines[], expression per line, reaction kind, gentle (no bouncing).
const MOOD_SCRIPTS = {
  angry: {
    gentle: false, kind: 'flinch', exprs: ['eep', 'eep', 'wow', 'happy'],
    engaging: ['Eep! Please don’t bonk me! 🙈', 'Okay, okay… you’re allowed to be grumpy today.', 'Want me to hold the pillow while you punch it? 🥊', 'I’ll be right here when you’re ready. 💛'],
    funny: ['AAH! Not the face! Not the cute face! 🙈', 'I’m hiding behind this cushion. It’s a very brave cushion.', 'Okay, I’ll be your official punching pillow holder. Professionally. 🥊', 'Grumpy is valid. Want a snack peace treaty? 🍪'],
  },
  happy: {
    gentle: false, kind: 'hop', exprs: ['cheer', 'love', 'happy'], fx: 'heart',
    engaging: ['Yay! Happy dance! 💃', 'Your smile is contagious, you know.', 'Let’s keep this good feeling going! ✨'],
    funny: ['WOO! Happy dance! My moves are… questionable. 💃', 'Your good mood just gave me +10 fluff.', 'Quick, bottle this feeling for later! ✨'],
  },
  calm: {
    gentle: false, kind: 'sway', exprs: ['happy', 'sleepy'],
    engaging: ['Ahh, calm… like a cosy cloud. ☁️', 'Let’s keep today soft and easy.'],
    funny: ['Calm mode activated. I am a peaceful potato. 🥔', 'Let’s keep it chill, like a cucumber in a fridge.'],
  },
  tired: {
    gentle: false, kind: 'nod', exprs: ['sleepy', 'sleepy', 'happy'], fx: 'z',
    engaging: ['*yaaawn* …oh! Sorry, yawns are contagious. 😴', 'Rest counts as doing something, promise.', 'Maybe an early night? I’ll guard the blankets.'],
    funny: ['*yaaawn* …I wasn’t asleep, I was resting my eyes. 😴', 'Tired twins! Let’s nap professionally.', 'I’ll guard the blankets. Fiercely. Zzz.'],
  },
  low: {
    gentle: true, kind: 'nod', exprs: ['care', 'care', 'care'],
    engaging: ['Come here… a big soft hug. 🫂', 'You don’t have to be okay right now.', 'If it stays heavy, talking to someone you trust can really help. 💛'],
  },
  tense: {
    gentle: true, kind: 'nod', exprs: ['care', 'idle', 'care'],
    engaging: ['That on-edge feeling is hard. Breathe with me? 🌬️', 'In… and out. One small thing at a time.', '“Breathe with me” is in Play whenever you want it.'],
  },
  sore: {
    gentle: true, kind: 'nod', exprs: ['care', 'care', 'care'],
    engaging: ['Ouch, I’m sorry you’re hurting. 🥺', 'A warm hug for your tummy? 🧸', 'If pain is severe or not like your usual, please get it checked.'],
  },
};

export function reactionScript(entry, vibe, theme) {
  const v = vibe === 'funny' ? 'funny' : 'engaging';
  if (entry.mood && MOOD_SCRIPTS[entry.mood]) {
    const s = MOOD_SCRIPTS[entry.mood];
    return { lines: s[v] || s.engaging, exprs: s.exprs, kind: s.kind, gentle: s.gentle, fx: s.fx, e: s.exprs[0] };
  }
  if (entry.flow === 'heavy') {
    return { gentle: true, kind: 'nod', e: 'care', exprs: ['care', 'care', 'idle'], lines: ['Heavy day saved. Go easy on yourself. 💛', 'Water, rest and warmth — whatever helps.', 'If it feels like too much, the Guide has signs worth knowing.'] };
  }
  if (entry.symptoms && entry.symptoms.includes('cramps')) {
    return { gentle: true, kind: 'nod', e: 'care', exprs: ['care', 'care', 'happy'], lines: ['Cramps noted. I’m sorry, those are rough. 🥺', 'Want a warm hug for your tummy? 🧸', 'Comfort ideas are in the Guide if you want them.'] };
  }
  if (entry.flow && entry.flow !== 'spotting') {
    const lines = v === 'funny'
      ? [`Saved! ${theme.mate} the record-keeper strikes again. 📒`, pick(theme.funny)]
      : ['Saved! Thanks for checking in. ✨', `${theme.mate} has it noted for you.`];
    return { gentle: false, e: 'happy', exprs: ['happy', 'cheer'], fx: 'heart', lines };
  }
  return { gentle: false, e: 'happy', exprs: ['happy'], lines: ['Saved! ✨'] };
}

/* ---------------- corner buddy ---------------- */
export const BUDDY = {
  morning: { prop: 'cup', e: 'happy', doing: 'sipping a warm drink', fx: 'spark' },
  afternoon: { prop: 'can', e: 'happy', doing: 'watering the flowers', fx: 'spark' },
  evening: { prop: 'book', e: 'idle', doing: 'reading a cosy book', fx: 'heart' },
  night: { prop: '', e: 'sleepy', doing: 'snoozing', fx: 'z' },
};
export function buddyLine(theme, vibe) {
  const tod = timeOfDay();
  const b = BUDDY[tod];
  if (vibe === 'funny') return `I’m ${b.doing}. Very important business. ${pick(theme.funny)}`;
  return `${theme.mate} is ${b.doing}. ${TOD[tod].line}`;
}
