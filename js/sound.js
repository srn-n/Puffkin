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

export const SOUND_DEFAULTS = { on: true, volume: 60, ui: true, mates: true, games: true, celebrate: true };
const cfg = () => ({ ...SOUND_DEFAULTS, ...(store.get().settings.sound || {}) });

// which category each sound belongs to
const CAT = {
  tap: 'ui', nav: 'ui', open: 'ui', close: 'ui', toggleOn: 'ui', toggleOff: 'ui', save: 'ui', warn: 'ui',
  voice: 'mates', gentle: 'mates',
  blip: 'games', pop: 'games', thud: 'games', ding: 'games', boing: 'games', splash: 'games', crunch: 'games', powerup: 'games', hop: 'games',
  note0: 'games', note1: 'games', note2: 'games', note3: 'games', flip: 'games', breatheIn: 'games', breatheOut: 'games',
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
function noise(t0, { d = 0.12, g = 0.2, freq = 1200, q = 1, delay = 0, type = 'bandpass' }) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * d));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), a = ctx.createGain();
  src.buffer = buf; flt.type = type; flt.frequency.value = freq; flt.Q.value = q;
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
    else SOUNDS[name](t);
    log(name, 'played');
    return true;
  } catch { return false; }
}

function log(name, state) {
  try { if (localStorage.getItem('puffkin.debug') === '1') (window.__pmSounds ||= []).push(`${name}:${state}`); } catch { /* ignore */ }
}
