// Period products by country — a list of widely available brands.
// No prices (they change often). Official links are included only where we
// confirmed the company's own website (checked 1 November 2026).
// Puffkin and Simply Made Studio are not affiliated with any brand.
import { store } from './store.js';
import { ICONS } from './icons.js';
import { esc, mate, toast, cheer, currentTheme } from './ui.js';

// Makers (parent companies) — all large, established manufacturers.
const PG = 'Procter & Gamble', KC = 'Kimberly-Clark', ESS = 'Essity', UC = 'Unicharm', KAO = 'Kao', KV = 'Kenvue';
// Only links confirmed on the brand's or parent company's own official website (checked 1 Nov 2026).
const L = {
  sofyIN: 'https://www.sofy.in/', sofyJP: 'https://www.sofy.jp/en/home.html', sofyCN: 'https://www.unicharm.com.cn/products/', sofyTW: 'https://www.sofy.com.tw/zh-tw/home.html',
  sofyMY: 'https://my.sofyclub.com/en/home.html', sofySG: 'https://sg.sofyclub.com/en/home.html', sofyTH: 'https://th.sofyclub.com/th/home.html', sofyMM: 'https://mm.sofyclub.com/my/home.html',
  sofyEG: 'https://eg.sofyclub.com/en/home.html', sofySA: 'https://sa.sofyclub.com/en/home.html', charmID: 'https://www.charm.co.id/id/home.html', dianaVN: 'https://www.diana.com.vn/vi/home.html',
  laurierTH: 'https://www.kao.com/th/en/products/laurier/', modessPH: 'https://www.kenvuebrands.com/ph/modess', whisperIN: 'https://in.pg.com/brands/',
  stayfreeIN: 'https://www.kenvue.com/en-in/locations/india/with-stayfree-tampons-more-options-more-comfort', stayfreeUS: 'https://stayfree.com/',
  alwaysUS: 'https://www.always.com/en-us', alwaysUK: 'https://www.always.co.uk/en-gb/', alwaysKE: 'https://always-africa.com/en-ke',
  kotexUS: 'https://www.kotex.com/en-us/', kotexAU: 'https://www.ubykotex.com.au/', kcCA: 'https://www.kimberly-clark.com/fr-ca/brands/feminine-care', kcBR: 'https://www.kimberly-clark.com/pt-br/brands/feminine-care',
  libraAU: 'https://lovelibra.com/au/', libra: 'https://lovelibra.com/', bodyform: 'https://www.bodyform.co.uk/', lilletsUK: 'https://www.lil-lets.com/uk/', natracare: 'https://www.natracare.com/',
  nanaFR: 'https://www.nana.fr/', nanaBE: 'https://www.nana.be/', ob: 'https://www.ob-tampons.com/', evax: 'https://www.evaxtampax.es/es-es/', ausonia: 'https://www.ausonia.es/es-es', nuvenia: 'https://www.nuvenia.it/',
  bella: 'https://bella-global.com/', molped: 'https://www.molped.com/en/about-us', libresseZA: 'https://www.libresse.co.za/', libresseMY: 'https://www.libresse.com.my/', libresseTW: 'https://www.vinda.com/tw/product/p3/libresse/index.html', libresseBR: 'https://www.libresse.com.br/',
  saba: 'https://www.saba.com.mx/', sabaUS: 'https://www.mysaba.com/', sabaCA: (c) => `https://www.saba-centroamerica.com/${c}/`, nos: (tld) => `https://www.nosotrasonline.${tld}/`, libresse: (tld) => `https://www.libresse.${tld}/`, nanaME: (c) => `https://www.nana-me.com/en-${c}/`,
};
const b = (name, maker, url, extra = {}) => ({ name, maker, url, ...extra });

export const REGIONS = ['South Asia', 'East & Southeast Asia', 'Middle East & North Africa', 'Sub-Saharan Africa', 'Europe', 'Americas', 'Oceania'];

export const COUNTRIES = [
  // ---------------- South Asia ----------------
  { id: 'bd', region: 0, name: 'Bangladesh', flag: '🇧🇩', tz: ['Asia/Dhaka'], note: 'Local brands make up most of the market in Bangladesh.', brands: [
    b('Senora', 'Square Toiletries', 'https://squaretoiletries.com/verificationinfo/senora-sanitary-napkin/', { local: true }),
    b('Freedom', 'ACI', 'https://www.aci-bd.com/freedom.html', { local: true }),
    b('Joya', 'SMC Enterprise', 'https://www.smc-bd.org/joya-promises-extra-protection', { local: true }),
    b('Whisper & Sofy', `Imported (${PG}, ${UC})`) ] },
  { id: 'in', region: 0, name: 'India', flag: '🇮🇳', tz: ['Asia/Kolkata', 'Asia/Calcutta'], note: 'National brands sit alongside newer brands focused on organic cotton or biodegradable pads.', brands: [
    b('Whisper', PG, L.whisperIN), b('Stayfree', KV, L.stayfreeIN), b('Sofy', UC, L.sofyIN),
    b('Pee Safe', 'Indian brand', 'https://www.peesafe.com/', { local: true }), b('Nua', 'Indian brand', 'https://nuawoman.com/', { local: true }) ] },
  { id: 'pk', region: 0, name: 'Pakistan', flag: '🇵🇰', tz: ['Asia/Karachi'], note: 'A long-standing local brand competes with international names.', brands: [
    b('Butterfly', 'Santex Products', 'https://butterfly.com.pk/', { local: true }), b('Always', PG), b('Sofy', UC) ] },
  { id: 'np', region: 0, name: 'Nepal', flag: '🇳🇵', tz: ['Asia/Kathmandu', 'Asia/Katmandu'], note: 'Many pads in Nepal are brands also sold in India.', brands: [
    b('Whisper', PG, L.whisperIN), b('Stayfree', KV, L.stayfreeIN), b('Sofy', UC, L.sofyIN) ] },
  { id: 'lk', region: 0, name: 'Sri Lanka', flag: '🇱🇰', tz: ['Asia/Colombo'], note: 'Two well-known local brands lead.', brands: [
    b('Eva', 'ICL Brands', 'https://www.iclbrands.lk/eva/about', { local: true }), b('Fems', 'Hemas', 'https://hemas.com/brands/fems.html', { local: true }), b('Whisper', PG) ] },

  // ---------------- East & Southeast Asia ----------------
  { id: 'cn', region: 1, name: 'China', flag: '🇨🇳', tz: ['Asia/Shanghai', 'Asia/Urumqi'], brands: [b('Sofy', UC, L.sofyCN), b('Whisper', PG), b('Kotex', KC)] },
  { id: 'jp', region: 1, name: 'Japan', flag: '🇯🇵', tz: ['Asia/Tokyo'], brands: [b('Sofy', UC, L.sofyJP), b('Laurier', KAO), b('Elis', 'Daio Paper'), b('Whisper', PG)] },
  { id: 'kr', region: 1, name: 'South Korea', flag: '🇰🇷', tz: ['Asia/Seoul'], brands: [b('Kotex', `${KC} (Yuhan-Kimberly)`), b('Whisper', PG)] },
  { id: 'tw', region: 1, name: 'Taiwan', flag: '🇹🇼', tz: ['Asia/Taipei'], brands: [b('Sofy', UC, L.sofyTW), b('Libresse', `${ESS} (Vinda)`, L.libresseTW), b('Kotex', KC), b('Laurier', KAO)] },
  { id: 'id', region: 1, name: 'Indonesia', flag: '🇮🇩', tz: ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura', 'Asia/Pontianak'], brands: [b('Charm', UC, L.charmID), b('Laurier', KAO), b('Kotex', KC)] },
  { id: 'my', region: 1, name: 'Malaysia', flag: '🇲🇾', tz: ['Asia/Kuala_Lumpur', 'Asia/Kuching'], brands: [b('Sofy', UC, L.sofyMY), b('Libresse', `${ESS} (Vinda)`, L.libresseMY), b('Kotex', KC), b('Laurier', KAO)] },
  { id: 'sg', region: 1, name: 'Singapore', flag: '🇸🇬', tz: ['Asia/Singapore'], brands: [b('Sofy', UC, L.sofySG), b('Kotex', KC), b('Laurier', KAO)] },
  { id: 'th', region: 1, name: 'Thailand', flag: '🇹🇭', tz: ['Asia/Bangkok'], brands: [b('Sofy', UC, L.sofyTH), b('Laurier', KAO, L.laurierTH), b('Kotex', KC)] },
  { id: 'vn', region: 1, name: 'Vietnam', flag: '🇻🇳', tz: ['Asia/Ho_Chi_Minh', 'Asia/Saigon'], brands: [b('Diana', UC, L.dianaVN, { local: true }), b('Kotex', KC), b('Laurier', KAO)] },
  { id: 'ph', region: 1, name: 'Philippines', flag: '🇵🇭', tz: ['Asia/Manila'], brands: [b('Modess', KV, L.modessPH), b('Whisper', PG), b('Kotex', KC)] },
  { id: 'mm', region: 1, name: 'Myanmar', flag: '🇲🇲', tz: ['Asia/Yangon', 'Asia/Rangoon'], brands: [b('Sofy', UC, L.sofyMM)] },

  // ---------------- Middle East & North Africa ----------------
  { id: 'ae', region: 2, name: 'United Arab Emirates', flag: '🇦🇪', tz: ['Asia/Dubai'], brands: [b('Always', PG), b('Nana', ESS, L.nanaME('ae')), b('Sofy', UC)] },
  { id: 'sa', region: 2, name: 'Saudi Arabia', flag: '🇸🇦', tz: ['Asia/Riyadh'], brands: [b('Always', PG), b('Sofy', UC, L.sofySA)] },
  { id: 'kw', region: 2, name: 'Kuwait', flag: '🇰🇼', tz: ['Asia/Kuwait'], brands: [b('Always', PG), b('Nana', ESS, L.nanaME('kw'))] },
  { id: 'jo', region: 2, name: 'Jordan', flag: '🇯🇴', tz: ['Asia/Amman'], brands: [b('Always', PG), b('Nana', ESS, L.nanaME('jo'))] },
  { id: 'lb', region: 2, name: 'Lebanon', flag: '🇱🇧', tz: ['Asia/Beirut'], brands: [b('Always', PG), b('Nana', ESS, L.nanaME('lb'))] },
  { id: 'eg', region: 2, name: 'Egypt', flag: '🇪🇬', tz: ['Africa/Cairo', 'Egypt'], brands: [b('Always', PG), b('Sofy', UC, L.sofyEG)] },
  { id: 'tr', region: 2, name: 'Türkiye', flag: '🇹🇷', tz: ['Europe/Istanbul', 'Asia/Istanbul'], brands: [b('Orkid', `${PG} (Always in Türkiye)`), b('Molped', 'Hayat Kimya', L.molped, { local: true })] },
  { id: 'ma', region: 2, name: 'Morocco', flag: '🇲🇦', tz: ['Africa/Casablanca'], brands: [b('Always', PG)] },

  // ---------------- Sub-Saharan Africa ----------------
  { id: 'ng', region: 3, name: 'Nigeria', flag: '🇳🇬', tz: ['Africa/Lagos'], brands: [b('Always', PG), b('Molped', 'Hayat Kimya', L.molped)] },
  { id: 'ke', region: 3, name: 'Kenya', flag: '🇰🇪', tz: ['Africa/Nairobi'], brands: [b('Always', PG, L.alwaysKE)] },
  { id: 'za', region: 3, name: 'South Africa', flag: '🇿🇦', tz: ['Africa/Johannesburg'], brands: [b('Libresse', ESS, L.libresseZA), b('Always', PG), b('Kotex', KC), b('Lil-Lets', 'Lil-Lets Group')] },
  { id: 'gh', region: 3, name: 'Ghana', flag: '🇬🇭', tz: ['Africa/Accra'], brands: [b('Always', PG)] },
  { id: 'tz', region: 3, name: 'Tanzania', flag: '🇹🇿', tz: ['Africa/Dar_es_Salaam'], brands: [b('Always', PG)] },
  { id: 'ug', region: 3, name: 'Uganda', flag: '🇺🇬', tz: ['Africa/Kampala'], brands: [b('Always', PG)] },

  // ---------------- Europe ----------------
  { id: 'uk', region: 4, name: 'United Kingdom', flag: '🇬🇧', tz: ['Europe/London'], brands: [b('Always', PG, L.alwaysUK), b('Bodyform', ESS, L.bodyform), b('Lil-Lets', 'Lil-Lets Group', L.lilletsUK), b('Natracare', 'Natracare (organic)', L.natracare)] },
  { id: 'ie', region: 4, name: 'Ireland', flag: '🇮🇪', tz: ['Europe/Dublin'], brands: [b('Always', PG), b('Bodyform', ESS), b('Lil-Lets', 'Lil-Lets Group')] },
  { id: 'fr', region: 4, name: 'France', flag: '🇫🇷', tz: ['Europe/Paris'], brands: [b('Nana', ESS, L.nanaFR), b('Always', PG), b('Natracare', 'Natracare (organic)', L.natracare)] },
  { id: 'be', region: 4, name: 'Belgium', flag: '🇧🇪', tz: ['Europe/Brussels'], brands: [b('Nana', ESS, L.nanaBE), b('Always', PG)] },
  { id: 'nl', region: 4, name: 'Netherlands', flag: '🇳🇱', tz: ['Europe/Amsterdam'], brands: [b('Libresse', ESS, L.libresse('nl')), b('Always', PG)] },
  { id: 'de', region: 4, name: 'Germany', flag: '🇩🇪', tz: ['Europe/Berlin', 'Europe/Busingen'], brands: [b('Always', PG), b('o.b.', `${ESS} (tampons)`, L.ob), b('Facelle', 'dm-drogerie markt')] },
  { id: 'es', region: 4, name: 'Spain', flag: '🇪🇸', tz: ['Europe/Madrid', 'Atlantic/Canary'], brands: [b('Evax & Tampax', PG, L.evax), b('Ausonia', PG, L.ausonia)] },
  { id: 'it', region: 4, name: 'Italy', flag: '🇮🇹', tz: ['Europe/Rome'], brands: [b('Nuvenia', ESS, L.nuvenia), b('Lines', 'Fater (P&G and Angelini)'), b('Always', PG)] },
  { id: 'se', region: 4, name: 'Sweden', flag: '🇸🇪', tz: ['Europe/Stockholm'], brands: [b('Libresse', ESS, L.libresse('se'), { local: true })] },
  { id: 'no', region: 4, name: 'Norway', flag: '🇳🇴', tz: ['Europe/Oslo'], brands: [b('Libresse', ESS, L.libresse('no'))] },
  { id: 'dk', region: 4, name: 'Denmark', flag: '🇩🇰', tz: ['Europe/Copenhagen'], brands: [b('Libresse', ESS, L.libresse('dk'))] },
  { id: 'fi', region: 4, name: 'Finland', flag: '🇫🇮', tz: ['Europe/Helsinki'], brands: [b('Libresse', ESS, L.libresse('fi'))] },
  { id: 'pl', region: 4, name: 'Poland', flag: '🇵🇱', tz: ['Europe/Warsaw'], brands: [b('Bella', 'TZMO', L.bella, { local: true }), b('Always', PG)] },
  { id: 'gr', region: 4, name: 'Greece', flag: '🇬🇷', tz: ['Europe/Athens'], brands: [b('Libresse', ESS, L.libresse('gr')), b('Always', PG)] },
  { id: 'hu', region: 4, name: 'Hungary', flag: '🇭🇺', tz: ['Europe/Budapest'], brands: [b('Libresse', ESS, L.libresse('hu')), b('Always', PG)] },
  { id: 'ro', region: 4, name: 'Romania', flag: '🇷🇴', tz: ['Europe/Bucharest'], brands: [b('Libresse', ESS, L.libresse('ro')), b('Always', PG)] },
  { id: 'bg', region: 4, name: 'Bulgaria', flag: '🇧🇬', tz: ['Europe/Sofia'], brands: [b('Libresse', ESS, L.libresse('bg')), b('Always', PG)] },
  { id: 'hr', region: 4, name: 'Croatia', flag: '🇭🇷', tz: ['Europe/Zagreb'], brands: [b('Libresse', ESS, L.libresse('hr')), b('Always', PG)] },
  { id: 'rs', region: 4, name: 'Serbia', flag: '🇷🇸', tz: ['Europe/Belgrade'], brands: [b('Libresse', ESS, L.libresse('rs')), b('Always', PG)] },
  { id: 'ua', region: 4, name: 'Ukraine', flag: '🇺🇦', tz: ['Europe/Kyiv', 'Europe/Kiev'], brands: [b('Libresse', ESS, L.libresse('ua')), b('Always', PG)] },

  // ---------------- Americas ----------------
  { id: 'us', region: 5, name: 'United States', flag: '🇺🇸', tz: ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Phoenix', 'America/Anchorage', 'Pacific/Honolulu', 'America/Detroit', 'America/Boise', 'America/Indiana/Indianapolis'], brands: [
    b('Always', PG, L.alwaysUS), b('Kotex', KC, L.kotexUS), b('Stayfree', 'Stayfree US', L.stayfreeUS), b('Saba', ESS, L.sabaUS), b('Natracare', 'Natracare (organic)', L.natracare)] },
  { id: 'ca', region: 5, name: 'Canada', flag: '🇨🇦', tz: ['America/Toronto', 'America/Vancouver', 'America/Edmonton', 'America/Winnipeg', 'America/Halifax', 'America/St_Johns', 'America/Regina'], brands: [b('Always', PG), b('Kotex', KC, L.kcCA), b('Stayfree', 'International brand')] },
  { id: 'mx', region: 5, name: 'Mexico', flag: '🇲🇽', tz: ['America/Mexico_City', 'America/Monterrey', 'America/Tijuana', 'America/Cancun', 'America/Merida', 'America/Chihuahua', 'America/Hermosillo', 'America/Mazatlan'], brands: [b('Saba', ESS, L.saba, { local: true }), b('Kotex', KC), b('Always', PG)] },
  { id: 'gt', region: 5, name: 'Guatemala', flag: '🇬🇹', tz: ['America/Guatemala'], brands: [b('Saba', ESS, L.sabaCA('gt')), b('Kotex', KC)] },
  { id: 'hn', region: 5, name: 'Honduras', flag: '🇭🇳', tz: ['America/Tegucigalpa'], brands: [b('Saba', ESS, L.sabaCA('hn')), b('Kotex', KC)] },
  { id: 'sv', region: 5, name: 'El Salvador', flag: '🇸🇻', tz: ['America/El_Salvador'], brands: [b('Saba', ESS, L.sabaCA('sv')), b('Kotex', KC)] },
  { id: 'cr', region: 5, name: 'Costa Rica', flag: '🇨🇷', tz: ['America/Costa_Rica'], brands: [b('Saba', ESS, L.sabaCA('cr')), b('Kotex', KC)] },
  { id: 'pa', region: 5, name: 'Panama', flag: '🇵🇦', tz: ['America/Panama'], brands: [b('Saba', ESS, L.sabaCA('pa')), b('Kotex', KC)] },
  { id: 'do', region: 5, name: 'Dominican Republic', flag: '🇩🇴', tz: ['America/Santo_Domingo'], brands: [b('Nosotras', ESS, L.nos('com.do'))] },
  { id: 'co', region: 5, name: 'Colombia', flag: '🇨🇴', tz: ['America/Bogota'], brands: [b('Nosotras', ESS, L.nos('com.co'), { local: true }), b('Kotex', KC)] },
  { id: 'ec', region: 5, name: 'Ecuador', flag: '🇪🇨', tz: ['America/Guayaquil'], brands: [b('Nosotras', ESS, L.nos('com.ec')), b('Kotex', KC)] },
  { id: 'pe', region: 5, name: 'Peru', flag: '🇵🇪', tz: ['America/Lima'], brands: [b('Nosotras', ESS, L.nos('com.pe')), b('Ladysoft', 'Softys (CMPC)'), b('Kotex', KC)] },
  { id: 'bo', region: 5, name: 'Bolivia', flag: '🇧🇴', tz: ['America/La_Paz'], brands: [b('Nosotras', ESS, L.nos('com.bo'))] },
  { id: 'cl', region: 5, name: 'Chile', flag: '🇨🇱', tz: ['America/Santiago'], brands: [b('Nosotras', ESS, L.nos('cl')), b('Ladysoft', 'Softys (CMPC)', null, { local: true })] },
  { id: 'ar', region: 5, name: 'Argentina', flag: '🇦🇷', tz: ['America/Argentina/Buenos_Aires', 'America/Buenos_Aires', 'America/Argentina/Cordoba'], brands: [b('Nosotras', ESS, L.nos('com.ar')), b('Ladysoft', 'Softys (CMPC)'), b('Always', PG)] },
  { id: 'uy', region: 5, name: 'Uruguay', flag: '🇺🇾', tz: ['America/Montevideo'], brands: [b('Nosotras', ESS, L.nos('com.uy'))] },
  { id: 'py', region: 5, name: 'Paraguay', flag: '🇵🇾', tz: ['America/Asuncion'], brands: [b('Nosotras', ESS, L.nos('com.py'))] },
  { id: 'br', region: 5, name: 'Brazil', flag: '🇧🇷', tz: ['America/Sao_Paulo', 'America/Fortaleza', 'America/Recife', 'America/Manaus', 'America/Bahia', 'America/Belem'], brands: [b('Intimus', KC, L.kcBR), b('Libresse', ESS, L.libresseBR), b('Always', PG)] },

  // ---------------- Oceania ----------------
  { id: 'au', region: 6, name: 'Australia', flag: '🇦🇺', tz: ['Australia/'], note: 'Supermarkets and pharmacies stock a wide range, including period underwear.', brands: [
    b('Libra', ESS, L.libraAU, { local: true }), b('U by Kotex', KC, L.kotexAU), b('Stayfree', 'International brand')] },
  { id: 'nz', region: 6, name: 'New Zealand', flag: '🇳🇿', tz: ['Pacific/Auckland', 'Pacific/Chatham'], brands: [b('Libra', ESS, L.libra), b('U by Kotex', KC), b('Stayfree', 'International brand')] },

  { id: 'other', region: -1, name: 'Somewhere else', flag: '🌍', tz: [], note: 'We’re adding more countries. Big international brands such as Always / Whisper, Kotex, Sofy and Libresse / Bodyform are sold in many places — check your local pharmacy or supermarket.', brands: [] },
];

/** Guess the country from the device's time zone — no location permission, nothing sent anywhere. */
export function guessCountry() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const c = COUNTRIES.find((x) => x.tz.some((z) => (z.endsWith('/') ? tz.startsWith(z) : tz === z)));
    return c ? c.id : '';
  } catch { return ''; }
}

export function productsView(main, tabs = '') {
  const s = store.get().settings;
  const guess = guessCountry();
  const cid = s.country || guess || 'bd';
  const c = COUNTRIES.find((x) => x.id === cid) || COUNTRIES[0];
  main.innerHTML = `
  <section class="page">
    <div class="page-head"><div><p class="eyebrow">${ICONS.drop.replace('<svg ', '<svg width="18" height="18" ')}Products</p><h1>Period products near you</h1>
      <p>Popular brands people can find in each country. No prices here — they change too often.</p></div></div>
    ${tabs}
    <div class="card prod-picker">
      <div class="pp-mate">${mate({ expr: 'happy', idle: true })}</div>
      <div>
        <label for="country" class="pp-label">Where are you?</label>
        <select id="country" data-country>
          ${REGIONS.map((r, i) => `<optgroup label="${esc(r)}">${COUNTRIES.filter((x) => x.region === i).map((x) => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${x.flag} ${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}
          <option value="other" ${c.id === 'other' ? 'selected' : ''}>🌍 Somewhere else</option>
        </select>
        <p class="small muted">${COUNTRIES.length - 1} countries so far.</p>
        <p class="small muted">${!s.country && guess ? 'Guessed from your device’s time zone — change it if that’s wrong. ' : ''}Your choice is saved on this device only. We never ask for your location.</p>
      </div>
    </div>
    <h2 class="prod-title">${c.flag} ${esc(c.name)}</h2>
    ${c.note ? `<p class="muted">${esc(c.note)}</p>` : ''}
    <div class="brands">
      ${c.brands.map((b) => `
        <article class="card brandcard">
          <div class="b-head"><span class="b-mono" aria-hidden="true">${esc(b.name[0])}</span><div><h3>${esc(b.name)}</h3><p class="small muted">${esc(b.maker)}</p></div>${b.local ? '<span class="chip">Local favourite</span>' : ''}</div>
          ${b.types ? `<p class="small"><strong>Types:</strong> ${esc(b.types)}</p>` : ''}
          ${b.url ? `<a class="btn ghost small" href="${b.url}" target="_blank" rel="noopener noreferrer">Official site ↗<span class="sr-only"> (opens in a new tab)</span></a>` : '<p class="small muted">No official website confirmed for this country — widely sold in shops and pharmacies.</p>'}
        </article>`).join('') || '<p class="muted">Tell us which brands you use where you live — tap Feedback and we’ll add your country.</p>'}
    </div>
    <div class="card soft" style="margin-top:18px">
      <h2>Choosing what suits you</h2>
      <ul>
        <li>Pads, tampons, menstrual cups and period underwear are all options — pick what feels comfortable for you.</li>
        <li>Pads come in different sizes and absorbencies, so you can match them to light or heavy days.</li>
        <li>If you use tampons or a cup, follow the instructions and don’t leave them in longer than recommended.</li>
      </ul>
      <p class="small muted">Based on the NHS pages on <a href="https://www.nhs.uk/conditions/periods/" target="_blank" rel="noopener noreferrer">periods</a> and <a href="https://www.nhs.uk/conditions/toxic-shock-syndrome/" target="_blank" rel="noopener noreferrer">toxic shock syndrome</a>.</p>
    </div>
    <p class="small muted" style="margin-top:14px">Brands are well-established manufacturers, listed from public market information checked on 1 November 2026. “Official site” links were each confirmed on the brand’s or parent company’s own website; where we couldn’t confirm one, we say so. Puffkin and Simply Made Studio aren’t sponsored by or affiliated with any brand. Availability varies by area. Know a brand we missed? <a href="#/feedback">Send feedback</a>.</p>
  </section>`;
  main.querySelector('[data-country]').addEventListener('change', (ev) => {
    store.setSetting('country', ev.target.value);
    productsView(main, tabs);
    const svg = main.querySelector('.pp-mate .mate');
    cheer(svg, { e: 'happy', fx: 'spark', settle: 'idle' });
    toast(`Showing brands for ${COUNTRIES.find((x) => x.id === ev.target.value).name}.`, { e: 'happy' });
  });
}
