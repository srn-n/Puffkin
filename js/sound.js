// Puffkin sounds — tiny, cute effects synthesised with the Web Audio API.
// No audio files, nothing downloaded, works offline. Everything is controlled
// in Settings → Sounds (master switch, volume and four categories).
import { store } from './store.js';

let ctx = null, master = null;
const last = {};

/** Browsers only allow audio after a tap/click/key — start it lazily then. */
function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try { ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination); } catch { ctx = null; }
  return ctx;
}
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, ensure, { capture: true, passive: true }));

export const SOUND_DEFAULTS = { on: true, volume: 60, ui: true, mates: true, games: true, celebrate: true, vibrate: true };
const cfg = () => ({ ...SOUND_DEFAULTS, ...(store.get().settings.sound || {}) });

// which category each sound belongs to
const CAT = {
  tap: 'ui', nav: 'ui', open: 'ui', close: 'ui', toggleOn: 'ui', toggleOff: 'ui', save: 'ui', warn: 'ui',
  voice: 'mates', gentle: 'mates', part: 'mates',
  blip: 'games', pop: 'games', thud: 'games', ding: 'games', boing: 'games', splash: 'games', crunch: 'games', powerup: 'games', hop: 'games',
  note0: 'games', note1: 'games', note2: 'games', note3: 'games', flip: 'games', breatheIn: 'games', breatheOut: 'games',
  munch: 'games', sizzle: 'games', swish: 'games', sip: 'games', tune: 'games', shutter: 'games', twirl: 'games', purr: 'mates',
  celebrate: 'celebrate', levelup: 'celebrate', sparkle: 'celebrate',
};

function tone(t0, { f = 440, f2, d = 0.12, type = 'sine', g = 0.3, attack = 0.005, delay = 0 }) {
  const o = ctx.createOscillator(), a = ctx.createGain();
  const s = t0 + delay;
  o.type = type;
  o.frequency.setValueAtTime(f, s);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + d);
  a.gain.setValueAtTime(0.0001, s);
  a.gain.exponentialRampToValueAtTime(g, s + attack);
  a.gain.exponentialRampToValueAtTime(0.0001, s + d);
  o.connect(a); a.connect(master);
  o.start(s); o.stop(s + d + 0.02);
}
function noise(t0, { d = 0.12, g = 0.2, freq = 1200, freq2, q = 1, delay = 0, type = 'bandpass' }) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * d));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), a = ctx.createGain();
  src.buffer = buf; flt.type = type; flt.frequency.setValueAtTime(freq, t0 + delay); flt.Q.value = q;
  if (freq2) flt.frequency.exponentialRampToValueAtTime(freq2, t0 + delay + d);
  a.gain.value = g;
  src.connect(flt); flt.connect(a); a.connect(master);
  src.start(t0 + delay);
}

// Each mate has their own little voice.
const VOICES = {
  panda: (t) => { tone(t, { f: 260, f2: 200, d: 0.22, type: 'triangle', g: 0.32 }); tone(t, { f: 330, f2: 300, d: 0.18, type: 'sine', g: 0.16, delay: 0.16 }); },
  cat: (t) => { tone(t, { f: 720, f2: 520, d: 0.16, type: 'triangle', g: 0.22 }); tone(t, { f: 560, f2: 820, d: 0.2, type: 'triangle', g: 0.2, delay: 0.14 }); },
  puppy: (t) => { tone(t, { f: 900, f2: 700, d: 0.07, type: 'square', g: 0.09 }); tone(t, { f: 980, f2: 760, d: 0.07, type: 'square', g: 0.09, delay: 0.11 }); },
  deer: (t) => { tone(t, { f: 1250, f2: 1500, d: 0.09, type: 'sine', g: 0.2 }); tone(t, { f: 1400, f2: 1100, d: 0.12, type: 'sine', g: 0.16, delay: 0.1 }); },
  teddy: (t) => { tone(t, { f: 180, f2: 230, d: 0.26, type: 'triangle', g: 0.36 }); },
  bunny: (t) => { tone(t, { f: 1500, f2: 1800, d: 0.06, type: 'sine', g: 0.18 }); tone(t, { f: 1700, f2: 2000, d: 0.06, type: 'sine', g: 0.16, delay: 0.08 }); },
  fox: (t) => { tone(t, { f: 950, f2: 1350, d: 0.12, type: 'triangle', g: 0.2 }); tone(t, { f: 1300, f2: 1000, d: 0.1, type: 'triangle', g: 0.15, delay: 0.12 }); },
};
const C = [523.25, 659.25, 783.99, 1046.5, 1318.5]; // C major sparkle

/* ---------- touch sounds: one sound family per mate ----------
   Every body part has its own sound shape (boop, giggle, pat…). Each mate plays
   it in their own voice: pitch, waveform, tempo and a signature layer.        */
export const MATE_SOUND = {
  panda: { base: 220, wave: 'triangle', rate: 1.25, layer: 'hum' },   // Mochi: deep, slow and soft
  cat:   { base: 620, wave: 'triangle', rate: 1,    layer: 'meow' },  // Taffy: curious mews
  puppy: { base: 700, wave: 'square',   rate: 0.85, layer: 'arf', g: 0.45 }, // Waffle: bouncy yaps
  deer:  { base: 1180, wave: 'sine',    rate: 1.1,  layer: 'bell' },  // Truffle: gentle chimes
  teddy: { base: 165, wave: 'triangle', rate: 1.3,  layer: 'sub' },   // Fudge: big warm rumbles
  bunny: { base: 1400, wave: 'sine',    rate: 0.7,  layer: 'squeak' },// Sweetpea: tiny quick squeaks
  fox:   { base: 880, wave: 'triangle', rate: 0.95, layer: 'yip' },   // Sunny: bright yips
};
const layer = (t, p, at = 0) => {
  const b = p.base;
  switch (p.layer) {
    case 'hum': tone(t, { f: b * 0.5, f2: b * 0.45, d: 0.3, type: 'sine', g: 0.16, delay: at }); break;
    case 'meow': tone(t, { f: b * 1.1, f2: b * 1.5, d: 0.12, type: 'triangle', g: 0.14, delay: at }); tone(t, { f: b * 1.5, f2: b * 0.9, d: 0.18, type: 'triangle', g: 0.12, delay: at + 0.12 }); break;
    case 'arf': tone(t, { f: b * 1.2, f2: b * 0.9, d: 0.06, type: 'square', g: 0.06, delay: at }); tone(t, { f: b * 1.25, f2: b * 0.95, d: 0.06, type: 'square', g: 0.06, delay: at + 0.1 }); break;
    case 'bell': tone(t, { f: b * 2, d: 0.45, type: 'sine', g: 0.08, delay: at }); tone(t, { f: b * 3, d: 0.3, type: 'sine', g: 0.04, delay: at }); break;
    case 'sub': tone(t, { f: b * 0.5, f2: b * 0.55, d: 0.32, type: 'sine', g: 0.22, delay: at }); break;
    case 'squeak': tone(t, { f: b * 1.6, f2: b * 2, d: 0.05, type: 'sine', g: 0.12, delay: at }); break;
    case 'yip': tone(t, { f: b * 1.1, f2: b * 1.7, d: 0.09, type: 'triangle', g: 0.14, delay: at }); break;
    default:
  }
};
const PART_SOUND = {
  nose: (t, p, k) => { tone(t, { f: p.base * 1.6, f2: p.base * 2.5, d: 0.07 * k, type: p.wave, g: 0.22 * (p.g || 1) }); layer(t, p, 0.08 * k); },
  mouth: (t, p, k) => { tone(t, { f: p.base * 0.9, f2: p.base * 1.3, d: 0.1 * k, type: p.wave, g: 0.2 * (p.g || 1) }); tone(t, { f: p.base * 1.3, f2: p.base, d: 0.1 * k, type: p.wave, g: 0.16 * (p.g || 1), delay: 0.12 * k }); },
  eyes: (t, p, k) => { tone(t, { f: p.base * 2.2, f2: p.base * 2.9, d: 0.06 * k, type: p.wave, g: 0.18 * (p.g || 1) }); tone(t, { f: p.base * 2.6, f2: p.base * 3.2, d: 0.06 * k, type: p.wave, g: 0.15 * (p.g || 1), delay: 0.08 * k }); },
  head: (t, p, k) => { tone(t, { f: 150, f2: 90, d: 0.12, type: 'sine', g: 0.28 }); tone(t, { f: p.base, f2: p.base * 0.92, d: 0.28 * k, type: p.wave, g: 0.18 * (p.g || 1), attack: 0.03, delay: 0.05 }); layer(t, p, 0.1); },
  cheeks: (t, p, k) => { noise(t, { d: 0.12, g: 0.14, freq: 700, q: 0.8, type: 'lowpass' }); tone(t, { f: p.base * 1.1, f2: p.base * 1.8, d: 0.16 * k, type: p.wave, g: 0.18 * (p.g || 1), delay: 0.06 }); },
  ears: (t, p, k) => { noise(t, { d: 0.05, g: 0.12, freq: 3200, freq2: 5200, q: 2 }); tone(t, { f: p.base * 2, f2: p.base * 2.6, d: 0.06 * k, type: p.wave, g: 0.14 * (p.g || 1), delay: 0.04 }); tone(t, { f: p.base * 2.6, f2: p.base * 2, d: 0.06 * k, type: p.wave, g: 0.12 * (p.g || 1), delay: 0.12 * k }); },
  arms: (t, p, k) => { tone(t, { f: p.base * 1.5, d: 0.12 * k, type: p.wave, g: 0.18 * (p.g || 1) }); tone(t, { f: p.base * 2, d: 0.16 * k, type: p.wave, g: 0.18 * (p.g || 1), delay: 0.11 * k }); layer(t, p, 0.24 * k); },
  feet: (t, p, k) => { tone(t, { f: 140, f2: 70, d: 0.14, type: 'sine', g: 0.4 }); noise(t, { d: 0.05, g: 0.08, freq: 380 }); tone(t, { f: p.base * 0.7, f2: p.base * 1.5, d: 0.12 * k, type: p.wave, g: 0.14 * (p.g || 1), delay: 0.08 }); },
  belly: (t, p, k) => { [1, 1.12, 1, 1.19, 1.26].forEach((m, i) => tone(t, { f: p.base * 1.4 * m, f2: p.base * 1.3 * m, d: 0.06 * k, type: p.wave, g: 0.17 * (p.g || 1), delay: i * 0.08 * k })); layer(t, p, 0.42 * k); },
  tail: (t, p, k) => { noise(t, { d: 0.22, g: 0.14, freq: 700, freq2: 2600, q: 1.2 }); tone(t, { f: p.base * 1.6, f2: p.base * 2.1, d: 0.08 * k, type: p.wave, g: 0.13 * (p.g || 1), delay: 0.16 }); },
  pet: (t, p, k) => { for (let i = 0; i < 6; i++) tone(t, { f: p.base * 0.7, f2: p.base * 0.66, d: 0.05 * k, type: p.wave === 'square' ? 'triangle' : p.wave, g: 0.1, delay: i * 0.065 * k }); layer(t, p, 0.4 * k); },
  dizzy: (t, p, k) => { [1.8, 1.5, 1.2, 0.9].forEach((m, i) => tone(t, { f: p.base * m * 1.04, f2: p.base * m * 0.94, d: 0.12 * k, type: p.wave, g: 0.15 * (p.g || 1), delay: i * 0.11 * k })); noise(t, { d: 0.3, g: 0.05, freq: 5000, q: 0.7, delay: 0.1 }); },
};

/* ---------- vibration: each mate has their own rhythm ---------- */
// [buzz ms, gap ms] — Mochi slow & soft, Taffy purry, Waffle bouncy, Truffle delicate,
// Fudge big hugs, Sweetpea quick taps, Sunny swishy.
export const MATE_BUZZ = {
  panda: [35, 70], cat: [12, 18], puppy: [25, 35], deer: [10, 60], teddy: [60, 60], bunny: [8, 25], fox: [20, 30],
};
const PART_BUZZ = { nose: [1, 1], mouth: [2, 1], eyes: [1, 0.6], head: [1, 1.6], cheeks: [2, 1], ears: [2, 0.7], arms: [2, 1], feet: [1, 2.2], belly: [5, 1], tail: [3, 1], pet: [6, 0.8], dizzy: [3, 2.5], mood: [1, 0.8], test: [3, 1] };


const SOUNDS = {
  tap: (t) => tone(t, { f: 620, f2: 880, d: 0.06, g: 0.16 }),
  nav: (t) => { tone(t, { f: 523, d: 0.07, type: 'triangle', g: 0.14 }); tone(t, { f: 784, d: 0.09, type: 'triangle', g: 0.12, delay: 0.05 }); },
  open: (t) => tone(t, { f: 392, f2: 587, d: 0.12, type: 'triangle', g: 0.18 }),
  close: (t) => tone(t, { f: 587, f2: 392, d: 0.1, type: 'triangle', g: 0.14 }),
  toggleOn: (t) => tone(t, { f: 440, f2: 700, d: 0.1, g: 0.18 }),
  toggleOff: (t) => tone(t, { f: 700, f2: 440, d: 0.1, g: 0.14 }),
  save: (t) => [C[0], C[1], C[2]].forEach((f, i) => tone(t, { f, d: 0.22, type: 'triangle', g: 0.2, delay: i * 0.07 })),
  warn: (t) => { tone(t, { f: 330, d: 0.14, type: 'triangle', g: 0.16 }); tone(t, { f: 262, d: 0.2, type: 'triangle', g: 0.14, delay: 0.12 }); },
  gentle: (t) => tone(t, { f: 392, d: 0.6, type: 'sine', g: 0.12, attack: 0.03 }),
  blip: (t) => tone(t, { f: 880, f2: 1320, d: 0.06, type: 'square', g: 0.07 }),
  pop: (t) => { noise(t, { d: 0.05, g: 0.25, freq: 2500, q: 2 }); tone(t, { f: 900, f2: 300, d: 0.06, g: 0.12 }); },
  thud: (t) => { tone(t, { f: 160, f2: 90, d: 0.12, type: 'sine', g: 0.4 }); noise(t, { d: 0.05, g: 0.08, freq: 400 }); },
  ding: (t) => { tone(t, { f: 1318, d: 0.3, g: 0.16 }); tone(t, { f: 1976, d: 0.25, g: 0.07 }); },
  boing: (t) => tone(t, { f: 300, f2: 120, d: 0.25, type: 'triangle', g: 0.2 }),
  splash: (t) => noise(t, { d: 0.35, g: 0.3, freq: 900, q: 0.6, type: 'lowpass' }),
  crunch: (t) => { noise(t, { d: 0.04, g: 0.2, freq: 3000, q: 1 }); noise(t, { d: 0.04, g: 0.18, freq: 2500, q: 1, delay: 0.07 }); },
  powerup: (t) => [440, 554, 659, 880].forEach((f, i) => tone(t, { f, d: 0.09, type: 'square', g: 0.06, delay: i * 0.05 })),
  hop: (t) => tone(t, { f: 400, f2: 640, d: 0.07, g: 0.12 }),
  flip: (t) => noise(t, { d: 0.05, g: 0.12, freq: 1800, q: 3 }),
  note0: (t) => tone(t, { f: 523, d: 0.28, type: 'triangle', g: 0.22 }),
  note1: (t) => tone(t, { f: 659, d: 0.28, type: 'triangle', g: 0.22 }),
  note2: (t) => tone(t, { f: 784, d: 0.28, type: 'triangle', g: 0.22 }),
  note3: (t) => tone(t, { f: 1046, d: 0.28, type: 'triangle', g: 0.22 }),
  // feeding: three soft nibbles (Snack Time)
  munch: (t) => [0, 0.11, 0.22].forEach((dl, i) => { noise(t, { d: 0.06, g: 0.22 - i * 0.04, freq: 1500 - i * 200, q: 1.2, delay: dl, type: 'lowpass' }); tone(t, { f: 220 - i * 20, f2: 160, d: 0.05, type: 'sine', g: 0.08, delay: dl }); }),
  sizzle: (t) => { noise(t, { d: 0.5, g: 0.12, freq: 4000, q: 0.7, type: 'highpass' }); tone(t, { f: 700, f2: 300, d: 0.3, type: 'triangle', g: 0.1, delay: 0.05 }); },
  // Cozy Corner and Dress Up
  swish: (t) => noise(t, { d: 0.32, g: 0.16, freq: 400, freq2: 2400, q: 0.8 }),
  sip: (t) => { tone(t, { f: 520, f2: 380, d: 0.09, type: 'sine', g: 0.12 }); tone(t, { f: 540, f2: 390, d: 0.09, type: 'sine', g: 0.1, delay: 0.16 }); noise(t, { d: 0.05, g: 0.05, freq: 1200, delay: 0.3, type: 'lowpass' }); },
  tune: (t) => [523, 659, 784, 659, 1046].forEach((f, i) => tone(t, { f, d: 0.22, type: 'sine', g: 0.12, delay: i * 0.16 })),
  shutter: (t) => { noise(t, { d: 0.03, g: 0.3, freq: 3000, q: 1 }); noise(t, { d: 0.04, g: 0.22, freq: 2000, q: 1, delay: 0.07 }); },
  twirl: (t) => [784, 988, 1175, 1568].forEach((f, i) => tone(t, { f, d: 0.12, type: 'triangle', g: 0.1, delay: i * 0.045 })),
  purr: (t) => { for (let i = 0; i < 8; i++) tone(t, { f: 70, f2: 60, d: 0.05, type: 'triangle', g: 0.14, delay: i * 0.06 }); },
  breatheIn: (t) => tone(t, { f: 262, f2: 392, d: 1.2, type: 'sine', g: 0.07, attack: 0.4 }),
  breatheOut: (t) => tone(t, { f: 392, f2: 262, d: 1.6, type: 'sine', g: 0.06, attack: 0.3 }),
  sparkle: (t) => C.forEach((f, i) => tone(t, { f, d: 0.16, g: 0.12, delay: i * 0.05 })),
  celebrate: (t) => { C.forEach((f, i) => tone(t, { f, d: 0.2, type: 'triangle', g: 0.14, delay: i * 0.06 })); noise(t, { d: 0.25, g: 0.05, freq: 6000, q: 0.7, delay: 0.3 }); },
  levelup: (t) => [[523, 0], [659, 0.1], [784, 0.2], [1046, 0.32]].forEach(([f, dl]) => tone(t, { f, d: 0.3, type: 'square', g: 0.06, delay: dl })),
};

/**
 * play('save') · play('voice', { species: 'cat' })
 * Silently does nothing if sound is off, the category is off, the tab is
 * hidden, or the browser has no Web Audio.
 */
export function play(name, opts = {}) {
  try {
    const c = cfg();
    const cat = CAT[name];
    if (!c.on || !cat || !c[cat] || !(c.volume > 0) || document.hidden) return false;
    if (!ensure() || ctx.state !== 'running') { log(name, 'blocked'); return false; }
    const now = performance.now();
    if (now - (last[name] || 0) < 45) return false; // no machine-gun repeats
    last[name] = now;
    master.gain.value = Math.max(0, Math.min(1, c.volume / 100)) * 0.9;
    const t = ctx.currentTime + 0.005;
    if (name === 'voice') (VOICES[opts.species] || VOICES.panda)(t);
    else if (name === 'part') { const p = MATE_SOUND[opts.species] || MATE_SOUND.panda; (PART_SOUND[opts.part] || PART_SOUND.nose)(t, p, p.rate); }
    else SOUNDS[name](t);
    log(opts.part ? `${name}-${opts.part}-${opts.species}` : name, 'played');
    return true;
  } catch { return false; }
}

function log(name, state) {
  try { if (localStorage.getItem('puffkin.debug') === '1') (window.__pmSounds ||= []).push(`${name}:${state}`); } catch { /* ignore */ }
}

/**
 * buzz('belly', 'cat') — a short vibration in the mate's own rhythm.
 * Only on devices that can vibrate (Android phones; iPhones don't allow it for websites),
 * only if Settings → Vibration is on, and never while the tab is hidden.
 */
export function buzz(part, species) {
  try {
    if (cfg().vibrate === false || document.hidden || typeof navigator.vibrate !== 'function') return false;
    const [on, gap] = MATE_BUZZ[species] || MATE_BUZZ.panda;
    const [n, mul] = PART_BUZZ[part] || PART_BUZZ.nose;
    const pattern = [];
    for (let i = 0; i < n; i++) { if (i) pattern.push(gap); pattern.push(Math.max(5, Math.round(on * mul))); }
    while (pattern.reduce((a, b) => a + b, 0) > 600) pattern.splice(-2, 2);
    const ok = navigator.vibrate(pattern);
    log(`buzz-${part}-${species}`, ok ? 'played' : 'blocked');
    return ok;
  } catch { return false; }
}
