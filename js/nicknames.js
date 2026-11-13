// Cute nicknames for people who don't type a name.
// The style follows the answer to "Are you a girl or a guy?" during onboarding
// (Settings can change it). '' = neutral. Everything stays on the device.
const WORDS = {
  female: {
    a: ['Peachy', 'Rosy', 'Honey', 'Sugar', 'Cherry', 'Twinkle', 'Dreamy', 'Sparkly', 'Bubbly', 'Starry', 'Velvet', 'Sweetie', 'Lovely', 'Petal', 'Blush'],
    n: ['Bun', 'Blossom', 'Muffin', 'Pearl', 'Button', 'Cupcake', 'Daisy', 'Macaron', 'Bunny', 'Butterfly', 'Sprinkle', 'Cookie', 'Lily', 'Moonbeam', 'Mochi'],
  },
  male: {
    a: ['Sunny', 'Mighty', 'Cosmic', 'Chill', 'Brave', 'Jolly', 'Lucky', 'Fuzzy', 'Turbo', 'Snuggly', 'Rocket', 'Captain', 'Cheeky', 'Comfy', 'Zippy'],
    n: ['Bear', 'Biscuit', 'Dumpling', 'Champ', 'Waffle', 'Pancake', 'Tiger', 'Buddy', 'Nugget', 'Pickle', 'Noodle', 'Panda', 'Muffin', 'Taco', 'Bean'],
  },
  '': {
    a: ['Sunny', 'Cosy', 'Fluffy', 'Snuggly', 'Bouncy', 'Starry', 'Happy', 'Sleepy', 'Comfy', 'Honey', 'Twinkle', 'Jolly', 'Peachy', 'Cheeky', 'Dreamy'],
    n: ['Dumpling', 'Mochi', 'Muffin', 'Noodle', 'Pudding', 'Bean', 'Sprout', 'Cloud', 'Biscuit', 'Bubble', 'Button', 'Cookie', 'Waffle', 'Pebble', 'Marshmallow'],
  },
};
export const GENDERS = ['female', 'male'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/** e.g. randomNickname('female') → "Peachy Muffin". Never repeats `avoid`. */
export function randomNickname(gender = '', avoid = '') {
  const w = WORDS[GENDERS.includes(gender) ? gender : ''];
  for (let i = 0; i < 20; i++) {
    const a = pick(w.a), n = pick(w.n);
    const nick = `${a} ${n}`;
    if (a !== n && nick !== avoid && nick.length <= 30) return nick;
  }
  return `${w.a[0]} ${w.n[0]}`;
}
