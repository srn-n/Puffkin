// Checks WCAG contrast for the key colour pairs in every theme.
// Run: node tests/contrast-check.mjs
import { THEMES } from '../js/themes.js';

const hex = (h) => h.replace('#', '').match(/.{2}/g).map((x) => parseInt(x, 16) / 255);
const lum = (h) => {
  const [r, g, b] = hex(h).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

// [foreground, background, minimum] — 4.5 for body text, 3 for large text / UI shapes.
const PAIRS = [
  ['ink', 'bg', 4.5], ['ink', 'surface', 4.5], ['ink', 'surface2', 4.5],
  ['inkSoft', 'bg', 4.5], ['inkSoft', 'surface', 4.5], ['inkSoft', 'surface2', 4.5],
  ['onPrimary', 'primary', 4.5], ['onPeriod', 'period', 4.5], ['onAccent', 'accent', 4.5],
  ['primary', 'surface', 3], ['primary', 'bg', 3], ['period', 'surface', 3], ['predicted', 'surface', 3],
  ['today', 'surface', 3],
];

let fails = 0;
for (const t of THEMES) {
  const rows = PAIRS.map(([f, b, min]) => {
    const r = ratio(t.tokens[f], t.tokens[b]);
    const ok = r >= min;
    if (!ok) fails++;
    return `${ok ? '  ok ' : ' FAIL'} ${f.padEnd(9)} on ${b.padEnd(8)} ${r.toFixed(2).padStart(5)} (min ${min})`;
  });
  console.log(`\n${t.mate} — ${t.name} [${t.mode}]\n${rows.join('\n')}`);
}
console.log(`\n${fails === 0 ? 'All theme colour pairs pass.' : `${fails} pair(s) below target.`}`);
process.exit(fails ? 1 : 0);
