// Emergency numbers for every country on the Products page (owner, 26 Dec 2026).
//
// Where they come from: each country's "Getting help" page in the UK government's foreign travel advice (GOV.UK),
// read on 26 Dec 2026 and again on 31 Dec 2026. Extra lines have their own source, listed in URGENT.sources (guide-content.js).
// CHECK THEM AGAIN BEFORE EVERY RELEASE: a dead number is worse than none.
// Left out on purpose: Bangladesh's 16263 health line (Shastho Batayon), out of service since 12 Nov 2026.
import { COUNTRIES, REGIONS, guessCountry } from './products.js';
import { store } from './store.js';
import { esc } from './ui.js';
import { ICONS } from './icons.js';

const ALL = 'Ambulance, fire, police', A = 'Ambulance', F = 'Fire', P = 'Police', AF = 'Ambulance and fire';
const one = (n) => [[ALL, n]];
const three = (a, f, p) => [[A, a], [F, f], [P, p]];

export const EMERGENCY = {
  // South Asia
  bd: [[ALL, '999'], ['Violence against women and children', '109', 'free'], ['Child helpline', '1098', 'free, 24 hours'], ['Kaan Pete Roi: emotional support', '09612-119911', '3 pm to 3 am, every day']],
  in: one('112'), pk: [[AF, '1122'], [P, '15']], np: three('102', '101', '100'), lk: three('1990', '111', '119'),
  // East & Southeast Asia
  cn: three('120', '119', '110'), jp: [[AF, '119'], [P, '110']], kr: [[AF, '119'], [P, '112']], tw: [[AF, '119'], [P, '110'], ['Domestic abuse and sexual assault', '113']],
  id: three('118', '112', '110'), my: [['Ambulance and police', '999'], [F, '994']], sg: [[AF, '995'], [P, '999']], th: three('1669', '199', '191'),
  vn: three('115', '114', '113'), ph: one('911'), mm: three('192', '191', '199'),
  // Middle East & North Africa
  ae: three('998', '997', '999'), sa: one('911'), kw: one('112'), jo: one('911'), lb: three('140', '175', '112'), eg: three('123', '180', '122'),
  tr: one('112'), ma: [[AF, '150'], [P, '190']],
  // Sub-Saharan Africa
  ng: one('112'), ke: one('999'), za: [[AF, '10177'], [P, '10111']], gh: [[ALL, '112'], ['Same service', '999']], tz: one('112'), ug: one('999'),
  // Europe
  uk: [[ALL, '999'], ['Urgent health advice (NHS)', '111']], ie: [[ALL, '112'], ['Same service', '999']], fr: one('112'), be: one('112'), nl: one('112'),
  de: [[AF, '112'], [P, '110']], es: one('112'), it: three('118', '115', '112'), se: one('112'), no: three('113', '110', '112'), dk: one('112'), fi: one('112'),
  pl: three('999', '998', '997'), gr: one('112'), hu: one('112'), ro: one('112'), bg: one('112'), hr: one('112'), rs: three('194', '193', '192'), ua: three('103', '101', '102'),
  // Americas
  us: [[ALL, '911'], ['Suicide & Crisis Lifeline', '988']], ca: [[ALL, '911'], ['Suicide crisis helpline', '988']], mx: one('911'), gt: [[AF, '122'], [P, '110']], hn: one('911'), sv: one('911'),
  cr: one('911'), pa: one('911'), do: one('911'), co: [['Ambulance and police', '123'], [F, '119']], ec: one('911'), pe: three('106', '116', '105'), bo: three('118', '119', '110'),
  cl: three('131', '132', '133'), ar: three('107', '100', '911'), uy: one('911'), py: three('141', '132', '911'), br: three('192', '193', '190'),
  // Oceania
  au: [[ALL, '000'], ['Health advice (healthdirect)', '1800 022 222', '24 hours']], nz: one('111'),
};
const NOTES = {
  ng: 'There is no national ambulance service, so you may need to get to a hospital yourself.',
  do: 'Not every area is covered. Outside Santo Domingo, the tourist police answer on 809 200 3500.',
};

const PHONE = '<svg viewBox="0 0 32 32" width="20" height="20" aria-hidden="true"><path d="M10.5 5.5l4 6-2.6 2.8c1.3 2.7 3.1 4.5 5.8 5.8l2.8-2.6 6 4c-.4 3-2.3 5-5 5C13 26.5 5.5 19 5.5 10.5c0-2.7 2-4.6 5-5z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg>';
const call = (c, [what, n, when]) => `<a class="sos-call${what.length + (when || '').length > 20 ? ' wide' : ''}" href="tel:${n.replace(/\D/g, '')}" aria-label="Call ${esc(n)}: ${esc(what)}, ${esc(c.name)}">${PHONE}<span><b>${esc(n)}</b><small>${esc(what)}${when ? ` · ${esc(when)}` : ''}</small></span></a>`;
const calls = (c) => `<div class="sos-calls">${EMERGENCY[c.id].map((x) => call(c, x)).join('')}</div>${NOTES[c.id] ? `<p class="small muted sos-note">${esc(NOTES[c.id])}</p>` : ''}`;

/** Her own country first, one tap to call; every other country is folded away by region. */
export function emergencyHTML() {
  const mine = store.get().settings.country || guessCountry();
  const here = COUNTRIES.find((c) => c.id === mine && EMERGENCY[c.id]);
  const list = COUNTRIES.filter((c) => EMERGENCY[c.id]);
  return `
    <section class="sos" aria-labelledby="h-sos">
      <h3 id="h-sos">Emergency numbers</h3>
      ${here ? `<div class="sos-here"><h4><span aria-hidden="true">${here.flag}</span> ${esc(here.name)}</h4>${calls(here)}</div>` : '<p>Call the emergency number where you are. You can find it below.</p>'}
      <details class="sos-all"${here ? '' : ' open'}>
        <summary><span>${here ? 'Other countries' : 'Find your country'}<small>All ${list.length} countries, by region</small></span>${ICONS.right}</summary>
        <div class="sos-regions">
          ${REGIONS.map((r, i) => `<details class="sos-region"><summary><span>${esc(r)}</span>${ICONS.right}</summary><ul>
            ${list.filter((c) => c.region === i).map((c) => `<li><h4><span aria-hidden="true">${c.flag}</span> ${esc(c.name)}</h4>${calls(c)}</li>`).join('')}</ul></details>`).join('')}
        </div>
      </details>
      <p class="small muted">Tap a number to open it in your phone app; you press call. These numbers work inside each country. Puffkin can’t contact anyone for you.</p>
    </section>`;
}
