// Puffkin — the Sweet Burrow family.
// Seven light themes, one mate for each day of the week. By default the
// theme changes automatically every day; people can also pin a favourite.
// Plain data so it can be shared by the website, tests, and the later app.

const svg = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;

// day: 0 = Sunday … 6 = Saturday (JavaScript's getDay()).
export const THEMES = [
  {
    id: 'mochi', toy: '🎋', play: 'munching bamboo', day: 1, name: 'Bamboo Morning', mate: 'Mochi', species: 'panda', speciesName: 'panda', mode: 'light',
    personality: 'Calm, unhurried, a little sleepy. Mochi takes things one slow breath at a time.',
    motion: 'Slow, content blinks and a gentle sway, like bamboo in a breeze.',
    calendarDetail: 'Period days are round “dumpling” buttons; today wears a little ring.',
    signature: 'sway', food: 'bamboo',
    hello: ['Morning! Take it slow today.', 'Hi friend. No rush — I’m right here.', 'One small thing at a time, okay?'],
    funny: ['I had bamboo for breakfast. And second breakfast. 🎋', 'I’m not lazy, I’m in energy-saving mode. 🐼', 'Fun fact: I’m 80% fluff and 20% snacks.'],
    tokens: {
      bg: '#EEF6EC', bg2: '#DCECD6', surface: '#FFFFFF', surface2: '#F5FAF3',
      ink: '#1E2A23', inkSoft: '#46574C', line: '#C8DCC3', stitch: '#A9C8A2',
      primary: '#2E6A4E', onPrimary: '#FFFFFF', accent: '#F4A9B8', onAccent: '#3A1820',
      period: '#BF3C5C', onPeriod: '#FFFFFF', predicted: '#BF3C5C', today: '#2E6A4E',
      glass: 'rgba(255,255,255,0.84)', shadow: '30 70 50',
    },
    pattern: svg(`<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><g fill='none' stroke='#d6e8d1' stroke-width='3' stroke-linecap='round'><path d='M24 20v34M24 36h5'/><path d='M29 36c8-5 15-5 21-1'/><path d='M104 86v34M104 102h-5'/><path d='M99 102c-8-5-15-5-21-1'/></g></svg>`),
    char: { fur: '#FFFFFF', fur2: '#2C2C2E', inner: '#F4A9B8', blush: '#F7B3C2', eye: '#FFFFFF', line: '#2C2C2E', prop: '#7FB77E' },
  },
  {
    id: 'pudding', toy: '🧶', play: 'chasing a yarn ball', day: 2, name: 'Peach Parlour', mate: 'Taffy', species: 'cat', speciesName: 'cat', mode: 'light',
    personality: 'Curious and a bit cheeky. Taffy notices everything and loves a compliment.',
    motion: 'A quick tail flick and a head-tilt when you tap something new.',
    calendarDetail: 'Logged days get a soft “w” smile; buttons purr with a little tilt.',
    signature: 'tilt', food: 'fish',
    hello: ['Oh, you’re here! I was just thinking about you.', 'Hi hi! Shall we check in?', 'Psst… you’re doing great.'],
    funny: ['I knocked a cup off the table. Accidentally. On purpose. 😼', 'Pet me. No. Yes. Okay maybe.', 'I’d help, but I’m very busy being adorable.'],
    tokens: {
      bg: '#FFF1E8', bg2: '#FFE0CC', surface: '#FFFFFF', surface2: '#FFF7F2',
      ink: '#3A231F', inkSoft: '#6B463E', line: '#F2CDBC', stitch: '#EDB59C',
      primary: '#B83F4B', onPrimary: '#FFFFFF', accent: '#FFB48C', onAccent: '#3A1A0E',
      period: '#B03548', onPeriod: '#FFFFFF', predicted: '#B03548', today: '#B83F4B',
      glass: 'rgba(255,250,246,0.86)', shadow: '120 60 40',
    },
    pattern: svg(`<svg xmlns='http://www.w3.org/2000/svg' width='90' height='90'><g fill='#ffd9c4'><circle cx='15' cy='15' r='6'/><circle cx='60' cy='60' r='6'/></g><g fill='#ffe7da'><circle cx='60' cy='15' r='3'/><circle cx='15' cy='60' r='3'/></g></svg>`),
    char: { fur: '#F8CBA6', fur2: '#E39565', inner: '#F6A3B4', blush: '#F59AAE', eye: '#3A231F', line: '#5A3328', prop: '#FFB48C' },
  },
  {
    id: 'bingsu', toy: '🎾', play: 'fetching a ball', day: 3, name: 'Snow-Cone Sky', mate: 'Waffle', species: 'puppy', speciesName: 'puppy', mode: 'light',
    personality: 'Loyal, bouncy and endlessly encouraging. Waffle is just happy you showed up.',
    motion: 'Floppy-ear bounces and a happy wiggle when you save something.',
    calendarDetail: 'Selected days pop up like ice-cream scoops; buttons “wag” when pressed.',
    signature: 'wiggle', food: 'bone',
    hello: ['You’re back! Best part of my day!', 'Hiii! Want to log something together?', 'I saved you a sunny spot.'],
    funny: ['I chased my tail for 10 minutes. I won. 🐶', 'Is that a snack? Is it for me? Is everything for me?', 'I have one trick: being extremely happy to see you.'],
    tokens: {
      bg: '#EAF4FB', bg2: '#D3E8F6', surface: '#FFFFFF', surface2: '#F4F9FD',
      ink: '#1B2A38', inkSoft: '#465B6E', line: '#C9DDEC', stitch: '#A4C6E0',
      primary: '#25649A', onPrimary: '#FFFFFF', accent: '#FFD467', onAccent: '#2B2205',
      period: '#B23746', onPeriod: '#FFFFFF', predicted: '#B23746', today: '#25649A',
      glass: 'rgba(250,253,255,0.86)', shadow: '30 70 110',
    },
    pattern: svg(`<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><g fill='#d9ebf7'><ellipse cx='30' cy='34' rx='8' ry='7'/><circle cx='20' cy='22' r='3.6'/><circle cx='28' cy='18' r='3.6'/><circle cx='37' cy='20' r='3.6'/><circle cx='42' cy='28' r='3.4'/></g><g fill='#fdf1c8'><circle cx='90' cy='86' r='5'/><circle cx='84' cy='94' r='4'/></g></svg>`),
    char: { fur: '#EDBE7A', fur2: '#A86A3C', inner: '#FFF3DF', blush: '#F6A3A3', eye: '#2B291C', line: '#4A3420', prop: '#FFD467' },
  },
  {
    id: 'macaron', toy: '🦋', play: 'following a butterfly', day: 4, name: 'Rose Meadow', mate: 'Truffle', species: 'deer', speciesName: 'deer', mode: 'light',
    personality: 'Gentle and a little shy. Truffle speaks softly and always notices the small good things.',
    motion: 'The flowers on Truffle’s antlers open up when you log a day.',
    calendarDetail: 'Period days are petal-shaped; estimated days are traced with a dotted vine.',
    signature: 'bloom', food: 'apple',
    hello: ['Oh — hello. I’m glad you came by.', 'The meadow is quiet today. How are you?', 'I picked a little flower for you.'],
    funny: ['I tried to be brave and say hi to a butterfly. It said hi back! 🦋', 'My antlers are mostly a flower stand, honestly.', 'I’m shy, but I practised this joke all morning: …I forgot it.'],
    tokens: {
      bg: '#F8EEF5', bg2: '#EEDDEA', surface: '#FFFFFF', surface2: '#FCF6FA',
      ink: '#2E2430', inkSoft: '#5E4F5F', line: '#E6D2E1', stitch: '#D5B5CC',
      primary: '#863D74', onPrimary: '#FFFFFF', accent: '#BFE0A8', onAccent: '#1E2B18',
      period: '#A63F67', onPeriod: '#FFFFFF', predicted: '#A63F67', today: '#863D74',
      glass: 'rgba(253,249,252,0.86)', shadow: '100 50 90',
    },
    pattern: svg(`<svg xmlns='http://www.w3.org/2000/svg' width='130' height='130'><g fill='#f1e1ec'><circle cx='26' cy='20' r='7'/><circle cx='34' cy='28' r='7'/><circle cx='26' cy='36' r='7'/><circle cx='18' cy='28' r='7'/></g><g fill='#e4efdc'><circle cx='96' cy='96' r='5'/><circle cx='102' cy='102' r='5'/><circle cx='96' cy='108' r='5'/><circle cx='90' cy='102' r='5'/></g></svg>`),
    char: { fur: '#CF9866', fur2: '#8E5A37', inner: '#FBE8D5', blush: '#F2A1B0', eye: '#2A2832', line: '#5A3A24', prop: '#F2A1C4' },
  },
  {
    id: 'dango', toy: '🍯', play: 'sharing honey', day: 5, name: 'Honey Picnic', mate: 'Fudge', species: 'teddy', speciesName: 'teddy bear', mode: 'light',
    personality: 'Warm, steady, the best hugger in the family. Fudge makes any day feel like a picnic.',
    motion: 'A big squishy hug when you save something.',
    calendarDetail: 'Days are stitched like a picnic blanket; today glows like warm honey.',
    signature: 'hug', food: 'honey',
    hello: ['Come sit with me — picnic blanket’s out!', 'Long day? Let’s keep it gentle.', 'I packed snacks. And a hug. Mostly hugs.'],
    funny: ['I’m not chubby, I’m huggable in high resolution. 🧸', 'Bees and I have an agreement. I pay in compliments.', 'Free hugs! Limited time! (It’s always this time.)'],
    tokens: {
      bg: '#FFF6DF', bg2: '#FCE8B8', surface: '#FFFFFF', surface2: '#FFFAEE',
      ink: '#33241A', inkSoft: '#674F3C', line: '#F0DDB4', stitch: '#E2C285',
      primary: '#8A4B22', onPrimary: '#FFFFFF', accent: '#F6B7A8', onAccent: '#3A1A12',
      period: '#B23A48', onPeriod: '#FFFFFF', predicted: '#B23A48', today: '#8A4B22',
      glass: 'rgba(255,252,244,0.86)', shadow: '120 90 30',
    },
    pattern: svg(`<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64'><g fill='#fbe9c2'><rect width='16' height='16'/><rect x='32' y='32' width='16' height='16'/></g><g fill='#fdf1d6'><rect x='32' width='16' height='16'/><rect y='32' width='16' height='16'/></g></svg>`),
    char: { fur: '#B98158', fur2: '#8C5B3D', inner: '#ECCDA9', blush: '#F09C9C', eye: '#2A1A10', line: '#2A1A10', prop: '#F3B86E' },
  },
  {
    id: 'mallow', toy: '🥕', play: 'nibbling carrots', day: 6, name: 'Cloud Garden', mate: 'Sweetpea', species: 'bunny', speciesName: 'bunny', mode: 'light',
    personality: 'Dreamy and thoughtful. Sweetpea likes quiet questions and cloud-shaped answers.',
    motion: 'An ear twitch when you tap, and a soft hop when something good happens.',
    calendarDetail: 'Estimated days are dotted like little clouds; today is a fluffy ring.',
    signature: 'twitch', food: 'carrot',
    hello: ['Hello, cloud-friend. ☁️', 'It’s a soft kind of day. Want to check in?', 'I was daydreaming about you. Hi!'],
    funny: ['My ears pick up Wi-Fi. Just kidding. …Unless? 🐰', 'I hopped so high I saw tomorrow. It looks nice!', 'I eat carrots for my eyesight. I still walk into doors.'],
    tokens: {
      bg: '#F1EFFB', bg2: '#E1DDF6', surface: '#FFFFFF', surface2: '#F8F7FD',
      ink: '#221F3A', inkSoft: '#514D6E', line: '#DAD5F0', stitch: '#BDB5E4',
      primary: '#4B47A3', onPrimary: '#FFFFFF', accent: '#F7B6CC', onAccent: '#3A1422',
      period: '#B23A5C', onPeriod: '#FFFFFF', predicted: '#B23A5C', today: '#4B47A3',
      glass: 'rgba(252,251,255,0.86)', shadow: '70 60 140',
    },
    pattern: svg(`<svg xmlns='http://www.w3.org/2000/svg' width='150' height='150'><g fill='#e6e2f8'><path d='M20 40a10 10 0 0 1 18-6 9 9 0 0 1 16 6z'/><path d='M90 110a10 10 0 0 1 18-6 9 9 0 0 1 16 6z'/></g><g fill='#f9e0ea'><circle cx='110' cy='34' r='3'/><circle cx='40' cy='118' r='2.5'/></g></svg>`),
    char: { fur: '#FFFFFF', fur2: '#C9C3DE', inner: '#F6B4C8', blush: '#F6A9C0', eye: '#221F3A', line: '#221F3A', prop: '#F7B6CC' },
  },
  {
    id: 'yuzu', toy: '🍊', play: 'rolling an orange', day: 0, name: 'Citrus Grove', mate: 'Sunny', species: 'fox', speciesName: 'fox', mode: 'light',
    personality: 'Clever, brave and warm-hearted. Sunny is the friend who walks you home.',
    motion: 'A swish of the big fluffy tail when you save something.',
    calendarDetail: 'Today is ringed with citrus light; period days have a leaf-tip corner.',
    signature: 'swish', food: 'berries',
    hello: ['Hey you. Sunday strolls are the best.', 'I’ve got your back. What’s up?', 'Fresh week tomorrow — let’s check in today.'],
    funny: ['I’m sly. I slyly made you a cup of tea. 🦊', 'My tail is 50% of my personality.', 'What does the fox say? “Have you had water today?”'],
    tokens: {
      bg: '#E9F6F5', bg2: '#D1ECE9', surface: '#FFFFFF', surface2: '#F3FAF9',
      ink: '#152E2B', inkSoft: '#3D5B57', line: '#C4E2DE', stitch: '#9CCDC6',
      primary: '#AF430E', onPrimary: '#FFFFFF', accent: '#FFD27A', onAccent: '#2E2205',
      period: '#B0304A', onPeriod: '#FFFFFF', predicted: '#B0304A', today: '#AF430E',
      glass: 'rgba(249,253,252,0.86)', shadow: '30 90 80',
    },
    pattern: svg(`<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><g fill='#d6eeea'><path d='M30 40c10-14 26-14 30 0-12 6-22 6-30 0z'/><path d='M96 104c10-14 26-14 30 0-12 6-22 6-30 0z'/></g><g fill='#fdecc6'><circle cx='112' cy='30' r='6'/><circle cx='36' cy='112' r='5'/></g></svg>`),
    char: { fur: '#F08B3E', fur2: '#3A2826', inner: '#FFF4E6', blush: '#F79A8F', eye: '#22140F', line: '#22140F', prop: '#FFD27A' },
  },
];

export const WEEK = [1, 2, 3, 4, 5, 6, 0].map((d) => THEMES.find((t) => t.day === d));
export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const themeById = (id) => THEMES.find((t) => t.id === id) || THEMES[0];
export const themeForDate = (d = new Date()) => THEMES.find((t) => t.day === d.getDay()) || THEMES[0];

/** Which theme is active: today's mate (default) or the pinned one. */
export function activeThemeId(settings, d = new Date()) {
  if (settings && settings.themeMode === 'pinned' && THEMES.some((t) => t.id === settings.theme)) return settings.theme;
  return themeForDate(d).id;
}

/** Apply a theme's tokens as CSS custom properties on <html>. */
export function applyThemeTokens(theme, root = document.documentElement) {
  const t = theme.tokens;
  const map = {
    '--bg': t.bg, '--bg2': t.bg2, '--surface': t.surface, '--surface2': t.surface2,
    '--ink': t.ink, '--ink-soft': t.inkSoft, '--line': t.line, '--stitch': t.stitch,
    '--primary': t.primary, '--on-primary': t.onPrimary, '--accent': t.accent, '--on-accent': t.onAccent,
    '--period': t.period, '--on-period': t.onPeriod, '--predicted': t.predicted, '--today': t.today,
    '--glass': t.glass, '--shadow-rgb': t.shadow, '--pattern': theme.pattern,
  };
  for (const [k, v] of Object.entries(map)) root.style.setProperty(k, v);
  try {
    localStorage.setItem('puffkin.paint', JSON.stringify({ id: theme.id, mode: theme.mode, day: new Date().toDateString(), vars: map }));
    // remember every mate's colours so tomorrow's loading screen is themed from the very first frame
    const all = JSON.parse(localStorage.getItem('puffkin.paints') || '{}');
    if (!all[theme.id]) { all[theme.id] = map; localStorage.setItem('puffkin.paints', JSON.stringify(all)); }
  } catch { /* ignore */ }
  root.classList.remove('paint-pending');
  root.dataset.theme = theme.id;
  root.dataset.mode = theme.mode;
  root.style.colorScheme = `only ${theme.mode}`; // "only": a phone in dark mode must not recolour Puffkin
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t.bg);
}
