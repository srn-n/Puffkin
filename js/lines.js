// What the mates say. Lines change with the time of day, the period day,
// what was logged, and the chosen vibe (engaging / funny / hybrid / simple).
// Serious topics (pain, heavy bleeding, low mood) always stay kind and calm.
// A guy logging his partner's period gets the PARTNER lines (Notion, 27 Nov 2026): the mate doesn't
// sympathise with him as if it were his period; it tells him how she may be feeling and how to support her.
import { forHer } from './voice.js';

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

/** Partner coaching for each period day. */
function partnerDayLine(n, vibe) {
  if (vibe === 'simple') return `Her period: day ${n}.`;
  if (n === 1) return 'Day 1 for her. Cramps are often strongest now: offer a heat pack, her favourite snack, and take a chore off her plate. 💛';
  if (n === 2) return 'Day 2 is often one of the heavier days. Keep water and pads within reach, and let her rest without asking twice. 💧';
  if (n === 3) return 'Day 3. Ask her “Do you need anything?”, then really listen. 🐾';
  if (n <= 7) return `Day ${n} for her. Things often ease around now. A little “you’re doing amazing” goes a long way. 💛`;
  return `Day ${n} is longer than usual for many people. If it keeps going, gently encourage her to check in with a doctor.`;
}
const PARTNER_TIPS = [
  'Ask her how her day was, and listen without fixing. 💛',
  'Small things count: a warm drink, a hug, doing the dishes.',
  'Cramps and mood changes are real, not “drama”. Being on her side means a lot.',
  'Notice what she needs before she has to ask. That’s the superpower. ✨',
  'A kind message in the middle of her day can brighten all of it. 💌',
];

/** Period-day line — "is it day one, two, three?" */
export function periodDayLine(n, vibe) {
  if (forHer()) return partnerDayLine(n, vibe);
  if (vibe === 'simple') return `Period day ${n}.`;
  if (n === 1) return vibe === 'funny' ? 'Day 1! I’ve prepared snacks, blankets and my best supportive face. 🧸' : 'Day 1 — let’s take it easy today. I’m right here.';
  if (n === 2) return 'Day 2 — often one of the heavier days for many people. Warmth and water? 💧';
  if (n === 3) return vibe === 'funny' ? 'Day 3! We’re a great team. High paw! 🐾' : 'Day 3 — you’re doing great. Be kind to yourself.';
  if (n <= 7) return `Day ${n} — for lots of people things ease around now. Proud of you. 💛`;
  return `Day ${n} — that’s longer than usual for many people. If it keeps going, it’s worth checking in with a doctor.`;
}

/** The mate's main greeting on Today. */
/** Aftercare, the first 3 days after a period ends (owner, Dec 2026): what to do and what to notice. */
export const AFTERCARE = {
  her: [
    ['🥤', 'Rest and refuel', 'Drink water and eat well. Iron-rich food (leafy greens, beans, eggs or meat) can help you bounce back, especially after a heavy period.'],
    ['👀', 'What to notice', 'A little brown spotting for a day or two is common. Many people feel their energy and mood lift this week.'],
    ['📝', 'Remember for next time', 'How long it lasted, how heavy it was, and what helped. It makes the next one easier.'],
    ['🩺', 'When to check with a doctor', 'If heavy bleeding comes back, you bleed between periods, or periods often last more than 7 days.'],
  ],
  partner: [
    ['⚡', 'Her energy often comes back', 'Many people feel better this week. Plan something nice together.'],
    ['🛍️', 'Help restock', 'Pads, tampons or whatever she uses, plus her comfort things, so she’s ready next time.'],
    ['📝', 'Remember what helped', 'Heat pack, a favourite snack, a quiet night? Note it so you’re ready next time.'],
    ['🩺', 'If something seems off', 'Bleeding between periods or very heavy, long periods are worth a doctor’s visit. Gently encourage her.'],
  ],
};
export function afterLine(days, vibe) {
  if (forHer()) return vibe === 'simple' ? 'Her period has ended.' : pick(['Her period’s done! Ask how she’s feeling, and help restock her kit. 💛', 'Her period’s over. Her energy often comes back now, so plan something nice together. ✨']);
  if (vibe === 'simple') return 'Your period has ended.';
  return days <= 1 ? 'Period done! 🎉 Rest up, drink some water, and be proud of yourself.' : pick(['A little spotting after a period is common. Your energy might lift this week! ✨', 'After-period glow! Notice how you feel this week, and drink some water. 💧']);
}

export function greeting({ theme, st, vibe, logged, nudge }) {
  const tod = timeOfDay();
  if (st.kind === 'cycle' && st.afterDays) return afterLine(st.afterDays, vibe);
  if (forHer()) {
    if (st.kind === 'period' || st.kind === 'period-maybe') return partnerDayLine(st.periodDay, vibe);
    if (vibe === 'simple') return `${TOD[tod].word}.`;
    if (st.kind === 'empty') return `I’m ${theme.mate}, today’s mate! Let’s learn how to look after her together. 💛`;
    if (st.kind === 'late') return 'No period logged for her yet. That’s common: bodies aren’t clocks. Stay calm and on her side. 🕰️';
    if (st.kind === 'window') return 'Her period might show up soon. Stock up on pads, snacks and her comfort things. 🎒';
    return pick(PARTNER_TIPS);
  }
  if (vibe === 'simple') {
    if (st.kind === 'period' || st.kind === 'period-maybe') return periodDayLine(st.periodDay, vibe);
    return `${TOD[tod].word}.`;
  }
  if (st.kind === 'empty') return `I’m ${theme.mate}, today’s mate! ${theme.hello[0]}`;
  if (st.kind === 'period' || st.kind === 'period-maybe') return periodDayLine(st.periodDay, vibe);
  if (st.kind === 'late') return 'No period logged yet — totally okay. Bodies aren’t clocks. 🕰️';
  if (st.kind === 'window') return 'Your period might show up soon — maybe pack a little kit? 🎒';
  const base = vibe === 'funny' ? pick([TOD[tod].funny, ...theme.funny]) : pick([TOD[tod].line, ...theme.hello]);
  return base;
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

// What the mate tells a partner after he logs how she's feeling: understand, then help.
const PARTNER_SCRIPTS = {
  angry: { exprs: ['care', 'idle', 'happy'], lines: ['She’s feeling angry. Try not to take it personally. 🫶', 'Ask: “Do you want space, or a hug?” and respect the answer.', 'Skip the arguing today, stay calm, and maybe bring her favourite snack. 🍫'] },
  happy: { exprs: ['cheer', 'love', 'happy'], fx: 'heart', lines: ['She’s happy! Yay! 💃', 'Tell her something you love about her. 🌷', 'Plan something small and fun together. ✨'] },
  calm: { exprs: ['happy', 'sleepy'], lines: ['She’s feeling calm. ☁️', 'Keep it soft: tea, a show, cosy blankets.'] },
  tired: { exprs: ['sleepy', 'care', 'happy'], fx: 'z', lines: ['She’s tired. 😴', 'Take a chore off her list tonight.', 'Encourage rest, and never make her feel bad for it.'] },
  low: { exprs: ['care', 'care', 'care'], lines: ['She’s feeling low. Be extra gentle with her. 🫂', 'You don’t need to fix it. Sit with her and listen.', 'If it stays heavy for a while, gently encourage her to talk to someone she trusts or a doctor. 💛'] },
  tense: { exprs: ['care', 'idle', 'care'], lines: ['She’s on edge. Keep your voice calm. 🌬️', 'Ask what would help, and take things off her plate.', '“Breathe with me” in Play can help you both.'] },
  sore: { exprs: ['care', 'care', 'care'], lines: ['She’s hurting. 🥺', 'A heat pack, water, rest, and the pain relief she usually uses.', 'If pain is severe or not like her usual, help her get it checked.'] },
};
function partnerScript(entry, theme) {
  if (entry.mood && PARTNER_SCRIPTS[entry.mood]) {
    const s = PARTNER_SCRIPTS[entry.mood];
    return { lines: s.lines, exprs: s.exprs, kind: 'nod', gentle: true, fx: s.fx, e: s.exprs[0] };
  }
  if (entry.flow === 'heavy') return { gentle: true, kind: 'nod', e: 'care', exprs: ['care', 'care', 'idle'], lines: ['Heavy day for her. 💛', 'Keep pads, water and snacks close by, and let her rest.', 'If it seems like too much, the Guide has signs worth knowing.'] };
  if (entry.symptoms && entry.symptoms.includes('cramps')) return { gentle: true, kind: 'nod', e: 'care', exprs: ['care', 'care', 'happy'], lines: ['Cramps noted. Those can really hurt. 🥺', 'Bring her a heat pack or a warm drink without being asked.', 'More ideas are in “For you: how to help”.'] };
  if (entry.flow && entry.flow !== 'spotting') return { gentle: false, e: 'happy', exprs: ['happy', 'cheer'], fx: 'heart', lines: ['Saved! Thanks for looking out for her. ✨', `${theme.mate} has it noted.`] };
  return { gentle: false, e: 'happy', exprs: ['happy'], lines: ['Saved! ✨'] };
}

export function reactionScript(entry, vibe, theme) {
  if (forHer()) return partnerScript(entry, theme);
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
/** The mate's three suggestions, one per tap (a tapped reminder comes after them, as the last one). */
export function buddyLines(theme, vibe, round = 0) {
  const tod = timeOfDay();
  const b = BUDDY[tod];
  const doing = `${theme.mate} is ${b.doing}.`;
  if (forHer()) {
    const from = new Date().getDate() + round * 3;
    return [0, 1, 2].map((i) => `${i ? '' : `${doing} `}${PARTNER_TIPS[(from + i) % PARTNER_TIPS.length]}`);
  }
  if (vibe === 'funny') return [`I’m ${b.doing}. Very important business. ${theme.funny[0]}`, theme.funny[1], theme.funny[2]];
  return [`${doing} ${TOD[tod].line}`, theme.hello[1], theme.hello[2]];
}

/* ---------------- daily questions (1.0.6, owner: "a daily companion, not only a period tracker") ----------------
   When nobody is on a period, Today's mate asks a little question instead of nudging to log. Questions fit the time
   of day (no "how was breakfast?" at midnight). Each refresh of the app asks a different one; nothing repeats until
   every question for that time of day has been asked, and the whole list starts over every 48 hours.
   Each question has three one-tap answers; the mate answers back with [line, expression]. */
const A = (q, replies) => ({ q, replies });
export const DAILY_ASKS = {
  morning: [
    A('Good morning! How did you sleep?', [['😴 Like a log', 'Yay! A rested you is my favourite you. ☀️', 'love'], ['🙂 Okay-ish', 'Okay-ish is a fine start. Slow and steady today. 🍵', 'happy'], ['🥱 Not great', 'Aw. Go gentle on yourself today — maybe an early night? 🌙', 'care']]),
    A('Had some breakfast yet?', [['🥞 Yes!', 'Yum! Fuel for a good day. 💪', 'happy'], ['☕ Just a drink', 'A sip counts! Maybe grab a snack later? 🍌', 'wink'], ['⏳ Not yet', 'Little reminder from me: something small, when you can. 🥐', 'care']]),
    A('What’s one thing you’re looking forward to today?', [['🎉 Something fun', 'Ooh, I love that for you! 🥳', 'love'], ['📚 Getting stuff done', 'Go get it! I’m cheering from here. 📣', 'happy'], ['🤷 Not sure yet', 'Then let’s find a tiny nice thing on the way. 🌼', 'wink']]),
    A('Big glass of water to start the day?', [['💧 Done!', 'Hydration hero! 🏆', 'love'], ['👍 On it', 'I’ll wait… *sip sip* 💦', 'happy'], ['🙈 Later', 'Deal — but I’ll remind you with my eyes. 👀', 'wink']]),
    A('Morning stretch with me? Reach up high!', [['🙆 Did it!', 'Ahh, that felt good, right? 🌤️', 'love'], ['🙂 A tiny one', 'Tiny stretches still count! 🐾', 'happy'], ['😅 Too sleepy', 'Fair. Yawning is a stretch too. 🥱', 'sleepy']]),
    A('How’s your mood this morning?', [['🌞 Sunny', 'Sunny you, sunny me! ☀️', 'love'], ['⛅ A bit cloudy', 'Clouds pass. I’m here either way. 💛', 'care'], ['🌧️ Rainy', 'Rainy mornings are allowed. Want to breathe with me later? 🫶', 'care']]),
  ],
  afternoon: [
    A('How’s your day going so far?', [['😄 Great!', 'Yesss! Tell me your secret! ✨', 'love'], ['😐 It’s okay', 'Okay is perfectly fine. Halfway there! 🌗', 'happy'], ['😮‍💨 Long one', 'Sending you a big squishy hug. 🤗', 'care']]),
    A('Did you eat something yummy for lunch?', [['🍜 So yummy', 'Now I’m hungry too! 😋', 'love'], ['🥪 Just okay', 'Food is food — good job looking after you. 👍', 'happy'], ['⏳ Not yet', 'Little nudge: snack o’clock! 🍎', 'care']]),
    A('Quick check: drunk some water today?', [['💧 Lots', 'Look at you, glowing! ✨', 'love'], ['🙂 A bit', 'One more glass and you’re a legend. 🥤', 'happy'], ['🙈 Oops', 'No stress — grab one now, I’ll wait! ⏳', 'wink']]),
    A('Want a one-minute breathing break with me?', [['🫶 Yes please', 'In… and out… you can find me in Play → Breathe. 🌬️', 'love'], ['👀 Maybe later', 'I’ll be here when you need it. 💛', 'happy'], ['💪 I’m good', 'Love that energy! ⚡', 'wow']]),
    A('Did something make you smile today?', [['😊 Yes!', 'Yay! Hold onto that one. 💛', 'love'], ['🤔 Let me think', 'Take your time — even a nice cloud counts. ☁️', 'happy'], ['😶 Not yet', 'Then here’s one from me: you’re doing great. 🌷', 'care']]),
    A('Energy check — sparkly or sleepy?', [['✨ Sparkly', 'Zoom zoom! Let’s go! 🚀', 'wow'], ['😌 In between', 'Steady wins the day. 🐢', 'happy'], ['😴 Sleepy', 'A short walk or some fresh air might help. 🍃', 'sleepy']]),
  ],
  evening: [
    A('How was your day?', [['🌟 Lovely', 'I’m so happy to hear that! 💛', 'love'], ['🙂 Fine', 'Fine days are the backbone of good weeks. 🧱', 'happy'], ['😣 Tough', 'Tough days end too. You made it through. 🫂', 'care']]),
    A('What’s for dinner tonight?', [['🍝 Something cosy', 'Cosy dinners are the best dinners. 🕯️', 'love'], ['🍕 Treat night!', 'Ooh, save me a bite! 😋', 'wink'], ['🤷 No idea yet', 'Something warm and easy sounds perfect. 🍲', 'happy']]),
    A('Got a little win from today to celebrate?', [['🏆 Yes!', 'Woohoo! Confetti for you! 🎉', 'love'], ['🙂 A small one', 'Small wins are still wins! 🌱', 'happy'], ['😕 Not really', 'Getting through the day IS a win. I mean it. 💛', 'care']]),
    A('Time to unwind — what sounds nice?', [['📺 A show', 'Snacks and a show, perfect plan. 🍿', 'happy'], ['🛁 Bath or shower', 'Warm water fixes a lot. 🫧', 'love'], ['🎮 A game with me', 'Yay! Find me in Play. 🎮', 'wow']]),
    A('Anything on your mind you want to let go of?', [['🎈 Letting it go', 'Bye-bye, worry! Off it floats. 🎈', 'love'], ['💭 A little', 'Want to write it in today’s note? It stays on your phone. 📝', 'care'], ['😌 All good', 'Love a calm mind. 🍃', 'happy']]),
    A('Who made you smile today?', [['💞 Someone special', 'Aww, that’s the best feeling. 💛', 'love'], ['🐾 A furry friend', 'A fellow fluffball! 🐶', 'wow'], ['🤳 Myself', 'Proud of you! 🌟', 'happy']]),
  ],
  night: [
    A('Still awake? How are you feeling?', [['😌 Calm', 'Calm is lovely. Sleep will find you soon. 🌙', 'happy'], ['🌀 Busy mind', 'Try breathing slowly with me: in 4, out 6. 🌬️', 'care'], ['🥱 Sleepy', 'Then off to bed, sleepyhead! 💤', 'sleepy']]),
    A('What would make tomorrow lovely?', [['☀️ Sleeping in', 'Fingers crossed! 🤞', 'happy'], ['🎯 A good plan', 'Future you says thank you. 📋', 'love'], ['🧁 A treat', 'Noted! A treat it is. 🍰', 'wink']]),
    A('Phone down soon? Your eyes deserve a rest.', [['📵 Okay!', 'Good night-night! I’ll be right here. 🌙', 'sleepy'], ['🙂 Five more minutes', 'Five. I’m counting. 😴', 'wink'], ['📖 Reading first', 'Ooh, a bedtime story. Cosy! 📚', 'happy']]),
    A('One kind thing you did for yourself today?', [['💛 Got one', 'Love that. Do it again tomorrow! 🌷', 'love'], ['🤔 Hmm…', 'Resting right now counts. 🛌', 'care'], ['😅 Not today', 'Then here’s a kind thing: you showed up. 💛', 'care']]),
    A('Night-time snack or straight to sleep?', [['🍪 A little snack', 'A tiny bedtime treat — I approve. 🍪', 'wink'], ['💤 Straight to sleep', 'Sweet dreams! 🌙', 'sleepy'], ['🍵 Warm drink', 'Something warm and cosy, perfect. ☕', 'happy']]),
    A('Thank you for spending today with me. Was it a good one?', [['💛 It was', 'Then I’m the happiest mate ever. 🥰', 'love'], ['🙂 It was okay', 'Okay days still deserve a good night. 🌙', 'happy'], ['😔 Not really', 'Tomorrow’s a fresh page. I’ll be here. 🫂', 'care']]),
  ],
};
// Guys get a few questions about looking after her mixed in (still kind, still daily-life).
const PARTNER_ASKS = {
  morning: A('Sent her a good-morning message yet?', [['💌 Yep', 'Smooth! That’s how you start a day right. 😎', 'love'], ['⏳ About to', 'Go on, I’ll wait. 💛', 'happy'], ['🤔 Should I?', 'Always yes. Short and sweet works. ☀️', 'wink']]),
  afternoon: A('Checked in on her today?', [['👍 Yes', 'Great partner energy! 💪', 'love'], ['📱 Will do', 'A quick “how’s your day?” goes far. 💛', 'happy'], ['🙈 Forgot', 'No stress — now’s a perfect time. 📲', 'wink']]),
  evening: A('Anything nice you could do for her tonight?', [['🍫 A treat', 'Snack delivery! You legend. 🍫', 'love'], ['🛋️ Cosy time', 'Blanket and a film — perfect. 🎬', 'happy'], ['🤔 Ideas?', 'Ask what she’d like. Listening is the best gift. 💛', 'care']]),
  night: A('Said good night to her?', [['🌙 Yes', 'Sweet! Now get some sleep too. 💤', 'sleepy'], ['📱 Doing it now', 'Aww. 🥰', 'love'], ['😴 She’s asleep', 'Then tomorrow’s good-morning is yours. ☀️', 'happy']]),
};

const ASK_KEY = 'puffkin.ask';
const ASK_RESET = 48 * 3600e3;
let asked = null; // one question per app load (each refresh asks a new one)
/** The question for this app load, for the time of day. Pass `next` for another one (tap on the bubble). */
export function dailyAsk({ next = false, now = Date.now() } = {}) {
  const slot = timeOfDay(new Date(now));
  if (asked && asked.slot === slot && !next) return asked;
  const pool = [...DAILY_ASKS[slot], ...(forHer() ? [PARTNER_ASKS[slot]] : [])];
  let mem = {};
  try { mem = JSON.parse(localStorage.getItem(ASK_KEY) || '{}') || {}; } catch (e) { mem = {}; }
  const fresh = typeof mem.t !== 'number' || !(now - mem.t < ASK_RESET) || now < mem.t;
  if (fresh) mem = { t: now, seen: {} };
  if (typeof mem.seen !== 'object' || !mem.seen || Array.isArray(mem.seen)) mem.seen = {};
  const seen = (Array.isArray(mem.seen[slot]) ? mem.seen[slot] : []).filter((i) => Number.isInteger(i) && i >= 0 && i < pool.length);
  let left = pool.map((_, i) => i).filter((i) => !seen.includes(i));
  if (!left.length) { seen.length = 0; left = pool.map((_, i) => i).filter((i) => i !== asked?.i); }
  const i = left[0];
  seen.push(i);
  mem.seen[slot] = seen;
  try { localStorage.setItem(ASK_KEY, JSON.stringify(mem)); } catch (e) { /* private mode: still works for this visit */ }
  asked = { slot, i, ...pool[i] };
  return asked;
}
