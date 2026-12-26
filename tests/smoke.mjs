// Lightweight smoke check with Playwright + Chromium.
// Usage: python serve.py --port 8765   (in another terminal)
//        node tests/smoke.mjs [baseUrl]
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const pw = require('playwright');

// Usage: node tests/smoke.mjs [baseUrl] [chromium|firefox|webkit]
const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
const ENGINE = process.argv[3] || 'chromium';
const IS_FF = ENGINE === 'firefox';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'screens', ENGINE) + path.sep;
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const check = (name, ok, extra = '') => { results.push([ok, name]); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`); };

// 1.9.0: index.html asks for every module at once (modulepreload), so the loading screen isn't held up by a
// level-by-level import waterfall. Keep the list in step with js/.
{
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const listed = new Set([...html.matchAll(/<link rel="modulepreload" href="js\/([a-z-]+\.js)">/g)].map((m) => m[1]));
  const mods = fs.readdirSync(path.join(root, 'js')).filter((f) => f.endsWith('.js') && f !== 'preload.js');
  const missing = mods.filter((m) => !listed.has(m)), extra = [...listed].filter((m) => !mods.includes(m));
  check('Opening: every JS module is modulepreloaded (none missing, none stale)', !missing.length && !extra.length, JSON.stringify({ missing, extra }));
}

const browser = await pw[ENGINE].launch();
console.log(`Engine: ${ENGINE} ${browser.version()}`);
const errors = [];
const requests = [];
const KEY = 'puffkin.v1';

const MOBILE = IS_FF ? {} : { hasTouch: true, isMobile: true }; // Firefox doesn't support isMobile emulation
async function newPage(viewport, opts = {}, { onboarded = true, vibe = 'engaging' } = {}) {
  if (IS_FF) { delete opts.isMobile; }
  const ctx = await browser.newContext({ viewport, ...opts });
  await ctx.addInitScript(() => { try { sessionStorage.setItem('puffkin.splash', '1'); } catch (e) {} }); // splash has its own test
  if (onboarded) {
    await ctx.addInitScript(([k, v]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ settings: { onboarded: true, vibe: v } }));
    }, [KEY, vibe]);
  }
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('request', (r) => requests.push({ url: r.url(), method: r.method() }));
  return { ctx, page };
}
const data = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = iso(new Date());
const expectedTheme = ['yuzu', 'mochi', 'pudding', 'bingsu', 'macaron', 'dango', 'mallow'][new Date().getDay()];

/* ---------- first visit: onboarding ---------- */
{
  const { ctx, page } = await newPage({ width: 390, height: 844 }, MOBILE, { onboarded: false });
  await page.goto(BASE);
  await page.waitForSelector('dialog.onboard[open]');
  await page.waitForTimeout(600);
  check('Onboarding greets with today’s mate', (await page.textContent('#ob-title')).includes('I’m'));
  check('Daily theme matches weekday', (await page.evaluate(() => document.documentElement.dataset.theme)) === expectedTheme, expectedTheme);
  await page.screenshot({ path: OUT + 'm-onboard-1.png' });
  await page.click('[data-next]');
  await page.click('label.vibe-card:has-text("Funny")');
  await page.waitForTimeout(300);
  await page.screenshot({ path: OUT + 'm-onboard-2.png' });
  await page.click('[data-next]');
  check('Onboarding asks girl or guy before the name', (await page.textContent('#ob-title')).includes('girl or a guy'));
  await page.click('[data-gender="female"]');
  await page.waitForSelector('#ob-name');
  const suggested = await page.getAttribute('#ob-name', 'placeholder');
  check('Name step suggests a nickname in advance', !!suggested && (await page.textContent('.ob-suggest')) === suggested);
  await page.click('[data-reroll]');
  check('🎲 fills in another nickname', (await page.inputValue('#ob-name')).length > 2 && (await page.inputValue('#ob-name')) !== suggested);
  await page.fill('#ob-name', 'Sam');
  await page.click('[data-done]');
  await page.waitForTimeout(500);
  const d = await data(page);
  check('Onboarding saves vibe + gender + name', d.settings.vibe === 'funny' && d.settings.gender === 'female' && d.settings.name === 'Sam' && d.settings.onboarded);
  check('Vibe applied to page', (await page.evaluate(() => document.documentElement.dataset.vibe)) === 'funny');
  check('Greeting uses name', await page.isVisible('text=, Sam'));
  await ctx.close();
}
{
  // no name typed → the random cute nickname shown on the name step is used
  const { ctx, page } = await newPage({ width: 390, height: 844 }, MOBILE, { onboarded: false });
  await page.goto(BASE);
  await page.waitForSelector('dialog.onboard[open]');
  await page.click('[data-next]'); await page.click('[data-next]');
  await page.click('[data-next]'); // Skip the girl/guy question → neutral nickname
  await page.waitForSelector('#ob-name');
  const shown = await page.textContent('.ob-suggest');
  await page.click('[data-done]');
  await page.waitForTimeout(500);
  const d = await data(page);
  check('Empty name → the shown cute nickname is saved', d.settings.name === shown && /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(shown) && d.settings.gender === '');
  check('Greeting uses the nickname', await page.isVisible(`text=, ${shown}`));
  await ctx.close();
}

/* ---------- mobile: tracking ---------- */
{
  const { ctx, page } = await newPage({ width: 390, height: 844 }, MOBILE);
  await page.goto(BASE);
  await page.waitForSelector('.scene');
  await page.waitForTimeout(800);
  check('Today opens with the mate’s page and a pointer to Tracker', await page.isVisible('text=Let’s find your next period') && await page.isVisible('[data-ask-chips]'));
  check('No journey bar before first entry', !(await page.isVisible('.journey')));
  check('Corner buddy visible', await page.isVisible('#buddy .buddy-btn'));
  await page.click('#buddy .buddy-btn');
  check('Buddy panel opens', await page.isVisible('.buddy-panel'));
  await page.click('#buddy .buddy-btn');
  {
    // Notion 14 Nov: closing minimises the chat into the buddy (macOS-style), not an instant hide or a fade
    await page.waitForTimeout(150);
    const mid = await page.evaluate(() => { const p = document.querySelector('.buddy-panel'); return { shown: !p.hidden, closing: p.classList.contains('closing'), scaled: getComputedStyle(p).transform !== 'none' }; });
    await page.waitForTimeout(650);
    const end = await page.evaluate(() => document.querySelector('.buddy-panel').hidden);
    check('Buddy chat minimises into the buddy, then hides', mid.shown && mid.closing && mid.scaled && end);
  }
  await page.screenshot({ path: OUT + 'm-today-empty.png', fullPage: true });

  // bug fix: logging only a mood must not leave "Nothing logged yet" on Today
  await page.click('[data-log]');
  await page.waitForSelector('dialog.sheet[open]');
  await page.click('label.tog:has-text("Happy")');
  await page.click('dialog button[type=submit]');
  await page.waitForTimeout(500);
  await page.goto(BASE + '#/today'); await page.waitForTimeout(500); // 1.0.6: logging happens on Tracker
  check('Mood-only log shows on Today', await page.isVisible('.today-log:has-text("Happy")'));
  await page.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k)); d.days = {}; localStorage.setItem(k, JSON.stringify(d)); }, KEY);
  await page.reload(); await page.waitForTimeout(500);

  // expected date (1.0.6: set on the Tracker)
  await page.goto(BASE + '#/tracker'); await page.waitForTimeout(400);
  await page.fill('#expect-date', iso(new Date(Date.now() + 5 * 864e5)));
  await page.click('[data-expect-form] button[type=submit]');
  await page.waitForTimeout(400);
  check('Expected date saved', !!(await data(page)).expected);
  check('Today shows expected date', await page.isVisible('text=Expected around'));

  for (const [id, text] of [['tracker', 'Your calendar'], ['play', 'Calm corner'], ['more', 'Everything else'], ['today', 'Today with']]) {
    await page.click(`.tabbar [data-nav="${id}"]`);
    await page.waitForTimeout(250);
    check(`Bottom nav → ${id}`, await page.isVisible(`h1:has-text("${text}")`));
  }
  check('Bottom nav has 4 items (Today, Tracker, Play, More)', (await page.locator('.tabbar .navlink').count()) === 4);
  // Notion 16 Nov (1.8.0): the round buddy sits in the middle of the bottom bar (was far right in 1.7.0)
  {
    const bar = await page.evaluate(() => {
      const cx = [...document.querySelectorAll('.tabbar .navlink')].map((a) => { const r = a.getBoundingClientRect(); return r.left + r.width / 2; });
      const b = document.querySelector('#buddy .buddy-btn').getBoundingClientRect(), t = document.querySelector('.tabbar').getBoundingClientRect();
      cx.splice(2, 0, b.left + b.width / 2);
      const gaps = cx.slice(1).map((x, i) => x - cx[i]);
      return { even: Math.max(...gaps) - Math.min(...gaps) < 3, middle: Math.abs(cx[2] - innerWidth / 2) < 2, inBar: b.top >= t.top && b.bottom <= t.bottom };
    });
    check('Buddy sits in the middle of the bottom bar, evenly spaced (1.8.0)', bar.even && bar.middle && bar.inBar, JSON.stringify(bar));
    const faces = await page.evaluate(() => [...document.querySelectorAll('.topbar .mq-face')].map((f) => f.title));
    check('Top bar shows the next 6 mates, tomorrow first', faces.length === 6 && faces[0].startsWith('Tomorrow'), faces.join(' / '));
  }
  // Notion 15 Nov: Guide, Products and Settings live under More
  for (const [href, text] of [['#/guide', 'Gentle, honest info'], ['#/products', 'Period products near you'], ['#/howto', 'Everything, explained'], ['#/settings', 'Make it yours']]) {
    await page.click('.tabbar [data-nav="more"]');
    await page.waitForTimeout(250);
    await page.click(`.more-row[href="${href}"]`);
    await page.waitForTimeout(250);
    check(`More → ${href} (More stays highlighted)`, await page.isVisible(`h1:has-text("${text}")`) && (await page.getAttribute('.tabbar [data-nav="more"]', 'aria-current')) === 'page');
  }
  // Tracker's quick button matches Today: "Edit today's log" once today has an entry
  {
    const t = new Date(); const ti = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    await page.evaluate((ti) => { const s = JSON.parse(localStorage.getItem('puffkin.v1')); s.days = s.days || {}; s.days[ti] = { flow: 'light', symptoms: [], mood: null, note: '' }; localStorage.setItem('puffkin.v1', JSON.stringify(s)); }, ti);
    await page.goto(BASE + '#/tracker'); await page.reload(); await page.waitForTimeout(400);
    const lbl = (await page.textContent('.cal-quick [data-log]')).trim();
    check('Tracker: quick button says "Edit today" when today is logged', lbl.includes('Edit today'), lbl);
    await page.evaluate((ti) => { const s = JSON.parse(localStorage.getItem('puffkin.v1')); delete s.days[ti]; localStorage.setItem('puffkin.v1', JSON.stringify(s)); }, ti);
    await page.reload(); await page.waitForTimeout(300);
  }
  // 1.8.0 Notion: How Puffkin works explains every feature; the topic chips open and jump to a topic
  await page.goto(BASE + '#/howto'); await page.waitForTimeout(300);
  const ht = await page.evaluate(() => ({ n: document.querySelectorAll('.howto-topic').length, chips: document.querySelectorAll('[data-howto-jump]').length, ids: [...document.querySelectorAll('.howto-topic')].map((d) => d.id) }));
  check('How Puffkin works: one card per topic, with a chip each', ht.n >= 12 && ht.n === ht.chips && ['howto-start-day', 'howto-data', 'howto-play'].every((id) => ht.ids.includes(id)), JSON.stringify(ht));
  await page.click('[data-howto-jump="data"]'); await page.waitForTimeout(400);
  check('How Puffkin works: a chip opens its topic and stays on #/howto', (await page.evaluate(() => document.querySelector('#howto-data').open)) && (await page.evaluate(() => location.hash)) === '#/howto');
  check('Opening: the website does not use the app-only launch mint', !(await page.evaluate(() => document.documentElement.classList.contains('boot-ground'))));
  check('How Puffkin works: website copy has no app-only reminder topic', !(await page.isVisible('#howto-remind')));
  await page.click('.tabbar [data-nav="more"]');
  await page.click('.more-row[href="#/guide"]');
  await page.click('.ptab:has-text("Products")');
  await page.waitForTimeout(250);
  check('Guide → Products tab', await page.isVisible('h1:has-text("Period products near you")') && (await page.getAttribute('.tabbar [data-nav="more"]', 'aria-current')) === 'page');
  await page.click('.tabbar [data-nav="today"]');
  await page.waitForTimeout(250);

  // hero: one-tap mood saves today's mood, tap again clears it
  await page.click('[data-qmood="calm"]');
  await page.waitForTimeout(300);
  check('Hero mood tap saves mood', (await data(page)).days[today]?.mood === 'calm' && await page.isVisible('.today-log:has-text("Calm")'));
  check('Hero mood button shows as selected', (await page.getAttribute('[data-qmood="calm"]', 'aria-pressed')) === 'true');
  await page.click('[data-qmood="calm"]');
  await page.waitForTimeout(300);
  check('Hero mood tap again clears it', !(await data(page)).days[today]);
  const b0 = await page.textContent('[data-bubble]');
  await page.click('[data-bubble]'); await page.waitForTimeout(150);
  check('Tapping the bubble changes the line', (await page.textContent('[data-bubble]')) !== b0);

  // log today: medium + grumpy mood
  await page.click('[data-log]');
  await page.waitForSelector('dialog.sheet[open]');
  await page.waitForTimeout(600);
  check('Mood & symptom chips have emoji', (await page.textContent('dialog')).includes('😠') && (await page.textContent('dialog')).includes('😖'));
  await page.click('label.choice:has-text("Medium")');
  await page.click('label.tog:has-text("Grumpy")');
  await page.screenshot({ path: OUT + 'm-log-sheet.png' });
  await page.fill('#note', 'Test <b>note</b>');
  await page.click('dialog button[type=submit]');
  await page.waitForTimeout(500);
  check('Mate moment appears after save', await page.isVisible('.moment'));
  const l1 = await page.textContent('.moment-line');
  await page.screenshot({ path: OUT + 'm-moment.png' });
  await page.waitForTimeout(3000);
  const l2 = await page.textContent('.moment-line').catch(() => '');
  check('Mate reacts with several lines', l1 && l2 && l1 !== l2, `${l1} → ${l2}`);
  {
    // Notion 16 Nov (1.8.0): swipe right = the line before, swipe left past the last line = put it away
    const swipe = async (dir) => {
      const bx = await (await page.$('.moment')).boundingBox();
      const y = bx.y + bx.height / 2, a = bx.x + bx.width * (dir < 0 ? .75 : .25), z = a + dir * 140;
      await page.mouse.move(a, y); await page.mouse.down(); await page.mouse.move(z, y, { steps: 6 }); await page.mouse.up();
      await page.waitForTimeout(380);
    };
    await swipe(1);
    const back = await page.textContent('.moment-line').catch(() => '');
    check('Message card: swipe right shows the line before', back === l1, `${l2} → ${back}`);
    for (let k = 0; k < 6 && await page.$('.moment'); k++) await swipe(-1);
    check('Message card: swiping left past the last line puts it away', !(await page.$('.moment')));
  }
  await page.waitForTimeout(6000);
  check('Expected date resolved when period logged', (await data(page)).expectHistory.length === 1);
  check('Journey bar appears after first entry', await page.isVisible('.journey') && await page.isVisible('.j-head:has-text("Period day 1")'));
  check('Journey bar has the mate', await page.isVisible('.j-hopper .mate'));
  let d = await data(page);
  check('Entry saved in localStorage', d.days[today]?.flow === 'medium' && d.days[today].mood === 'angry');
  await page.screenshot({ path: OUT + 'm-today-logged.png', fullPage: true });

  await page.click('.tabbar [data-nav="tracker"]');
  await page.waitForTimeout(300);
  check('Tracker shows journey bar', await page.isVisible('.journey-card'));
  await page.click(`[data-day="${today}"]`);
  await page.waitForSelector('dialog.sheet[open]');
  check('Note escaped (no HTML injected)', (await page.inputValue('#note')) === 'Test <b>note</b>');
  await page.click('label.choice:has-text("Heavy")');
  await page.click('dialog button[type=submit]');
  await page.waitForTimeout(500);
  d = await data(page);
  check('Edit day → heavy', d.days[today].flow === 'heavy');

  await page.click('[data-range]');
  const d1 = new Date(); d1.setDate(d1.getDate() - 30);
  const d2 = new Date(); d2.setDate(d2.getDate() - 26);
  await page.fill('#r-start', iso(d1)); await page.fill('#r-end', iso(d2));
  await page.click('dialog button[type=submit]');
  await page.waitForTimeout(500);
  d = await data(page);
  check('Range logged 5 days (+ today)', Object.keys(d.days).length === 6);
  await page.goto(BASE + '#/tracker');
  await page.waitForSelector('.cal-grid');
  check('History lists periods', (await page.locator('.history li').count()) === 2);
  await page.screenshot({ path: OUT + 'm-tracker.png', fullPage: true });

  // after logging a past range the calendar shows that range's month (by design);
  // step forward to the current month so today's cell is on screen, whatever today's date is
  for (let i = 0; i < 3 && !(await page.$(`[data-day="${today}"]`)); i++) { await page.click('[data-month="1"]'); await page.waitForTimeout(150); }
  await page.click(`[data-day="${today}"]`);
  await page.click('dialog [data-del]');
  await page.waitForSelector('dialog.sheet[open]');
  await page.click('dialog [data-act="yes"]');
  await page.waitForTimeout(400);
  check('Delete day', !(await data(page)).days[today]);
  await page.click('[data-delp]');
  await page.click('dialog [data-act="yes"]');
  await page.waitForTimeout(300);
  check('Delete whole period', (await page.locator('.history li').count()) === 0);

  await page.goto(BASE + '#/today');
  await page.click('[data-demo]');
  await page.waitForTimeout(500);
  check('Sample data → estimate in journey bar', await page.isVisible('.j-head:has-text("might start")'));
  await page.screenshot({ path: OUT + 'm-today-demo.png', fullPage: true });

  // calm corner
  await page.goto(BASE + '#/play/cozy');
  await page.waitForSelector('[data-care]');
  for (const id of ['blanket', 'cup', 'pat']) { await page.click(`[data-care="${id}"]`); await page.waitForTimeout(250); }
  await page.waitForSelector('[data-end]:not([hidden])', { timeout: 6000 }).catch(() => {});
  check('Cozy Corner completes', await page.isVisible('[data-end]:not([hidden])'));
  check('Buddy hidden inside activities', !(await page.isVisible('#buddy')));
  await page.click('.activity-bar a:has-text("All activities")');
  await page.waitForTimeout(300);
  check('Exit activity back to list', await page.isVisible('h1:has-text("Calm corner")'));

  await page.goto(BASE + '#/play/mood');
  await page.click('[data-mood="angry"]');
  const m1 = await page.textContent('.stage .bubble');
  await page.waitForTimeout(2900);
  check('Check-in: multi-line grumpy reaction', m1 !== (await page.textContent('.stage .bubble')));
  await page.click('[data-save]');
  check('Mood optionally saved', (await data(page)).days[today]?.mood === 'angry');

  // game garden
  await page.goto(BASE + '#/play/games');
  await page.waitForTimeout(300);
  check('Game garden lists 9 games', (await page.locator('.ticket.game').count()) === 9);
  check('Play shows level, daily challenge and week', await page.isVisible('.pp-level') && await page.isVisible('.pp-daily') && (await page.locator('.week-dots span').count()) === 7);
  await page.screenshot({ path: OUT + 'm-games.png', fullPage: true });

  await page.goto(BASE + '#/play/snack');
  for (const f of ['strawberry', 'cookie', 'onigiri', 'cupcake', 'apple', 'carrot', 'honey', 'fish', 'bone', 'bamboo', 'berries']) {
    if (await page.isVisible('[data-end]:not([hidden])')) break;
    await page.click(`[data-food="${f}"]`); await page.waitForTimeout(800);
  }
  check('Snack Time: tummy fills & completes', await page.isVisible('[data-end]:not([hidden])'));
  await page.screenshot({ path: OUT + 'm-snack.png', fullPage: true });

  await page.goto(BASE + '#/play/dressup');
  await page.click('[data-item="crown"]');
  await page.click('[data-part="glasses"]');
  await page.click('[data-item="heart"]');
  await page.waitForTimeout(400);
  await page.screenshot({ path: OUT + 'm-dressup.png', fullPage: true });
  d = await data(page);
  check('Dress Up saves outfit', d.settings.outfit.hat === 'crown' && d.settings.outfit.glasses === 'heart');
  check('Dress Up has level-locked items', (await page.locator('.ward.locked').count()) >= 1);
  check('Playing earns hearts (XP)', d.play.xp > 0, `xp=${d.play.xp}`);
  await page.goto(BASE + '#/today');
  await page.waitForTimeout(300);
  check('Outfit worn on Today', await page.isVisible('.scene-mate .acc-hat'));

  await page.goto(BASE + '#/play/sprout');
  const g0 = (await data(page)).play.garden;
  for (let i = 0; i < 5; i++) { await page.click('[data-plot="0"]'); await page.waitForTimeout(250); }
  check('Sprout Garden: plant → water → pick', (await data(page)).play.garden === g0 + 1);
  for (let i = 0; i < 3; i++) { await page.click('[data-plot="2"]'); await page.waitForTimeout(150); }
  await page.screenshot({ path: OUT + 'm-sprout.png', fullPage: true });

  await page.goto(BASE + '#/play/catch');
  await page.click('[data-start]');
  await page.waitForTimeout(2500);
  check('Treat Catch: treats fall', (await page.locator('.treat').count()) > 0);
  await page.screenshot({ path: OUT + 'm-catch.png' });
  await page.click('[data-stop]');
  check('Treat Catch can be stopped', /Paused/.test(await page.textContent('.stage .bubble')));

  await page.goto(BASE + '#/play/bubbles');
  await page.click('[data-start]');
  await page.waitForTimeout(2600);
  const soaps = page.locator('.soap');
  check('Bubble Pop: bubbles appear', (await soaps.count()) > 0);
  if (await soaps.count()) { await soaps.first().dispatchEvent('pointerdown'); await page.waitForTimeout(150); }
  check('Bubble Pop: popping counts', parseInt(await page.textContent('[data-pop]'), 10) >= 1);
  await page.screenshot({ path: OUT + 'm-bubbles.png' });
  await page.click('[data-stop]');

  await page.goto(BASE + '#/play/stack');
  await page.click('[data-start]');
  for (let i = 0; i < 4; i++) { await page.waitForTimeout(450); await page.click('[data-drop]').catch(() => {}); }
  check('Snack Stack: blocks stack', (await page.locator('.sblock').count()) >= 2);
  check('Hidden buttons really are hidden', !(await page.isVisible('[data-start]')) || (await page.isVisible('[data-start]:not([hidden])')));
  check('Game mate stays small', (await page.$eval('.stack-mate .mate', (e) => e.getBoundingClientRect().width)) < 90);
  await page.screenshot({ path: OUT + 'm-stack.png' });

  await page.goto(BASE + '#/play/hop');
  await page.click('[data-start]');
  await page.waitForTimeout(1800);
  await page.click('[data-lane="-1"]');
  check('Garden Hop: path items appear', (await page.locator('.hop-item').count()) > 0 || /SPLASH/.test(await page.textContent('.stage .bubble')));
  await page.screenshot({ path: OUT + 'm-hop.png' });
  await page.goto(BASE + '#/play/games');

  await page.goto(BASE + '#/play/simon');
  await page.click('[data-start]');
  await page.waitForTimeout(1600);
  check('Mate Says: pads become playable', !(await page.isDisabled('[data-pad="0"]')));
  await page.screenshot({ path: OUT + 'm-simon.png' });

  await page.goto(BASE + '#/play');
  check('Stickers awarded', (await page.locator('.sticker').count()) >= 5);

  // guide
  await page.goto(BASE + '#/guide');
  await page.waitForTimeout(300);
  for (let i = 0; i < 7; i++) { await page.click('[data-quiz="myth"]'); if (i === 0) check('Quiz answer explained', await page.isVisible('[data-quiz-why]')); await page.click('[data-quiz-next]'); }
  check('Quiz round of 7 completes with best score', (await page.textContent('[data-quiz-box]')).includes('of 7'));
  await page.click('[data-read="expect"]');
  check('Mark topic as read', (await data(page)).play.read.includes('expect'));
  await page.screenshot({ path: OUT + 'm-guide.png', fullPage: true });
  const links = await page.$$eval('.sources a', (as) => [...new Set(as.map((a) => a.href))]);
  check('Guide has source links', links.length >= 10, `${links.length}`);
  await page.goto(BASE + '#/guide/urgent');
  await page.waitForTimeout(300);
  check('Urgent section present', await page.isVisible('#h-urgent'));

  // for guys & partners + academy
  await page.goto(BASE + '#/guide/partners');
  await page.waitForTimeout(300);
  check('Partners section opens', await page.isVisible('h1:has-text("For guys & partners")'));
  check('Level 2 locked at first', await page.isDisabled('[data-level="feelings"]'));
  const okIdx = [1, 1, 0, 1, 1];
  await page.click('[data-level="basics"]');
  for (const n of okIdx) { await page.click(`[data-ans="${n}"]`); await page.click('[data-ac-next]'); }
  check('Academy level passed', (await page.textContent('.ac-result h2')).includes('5/5'));
  await page.screenshot({ path: OUT + 'm-academy.png', fullPage: false });
  await page.click('.ac-result [data-ac-home]');
  check('Academy progress saved & level 2 unlocked', (await data(page)).play.academy.basics === 5 && !(await page.isDisabled('[data-level="feelings"]')));
  await page.goto(BASE + '#/guide/partners');
  await page.waitForTimeout(300);
  await page.screenshot({ path: OUT + 'm-partners.png', fullPage: true });

  // feedback
  await page.goto(BASE + '#/feedback');
  await page.click('label.rate:has-text("Love it")');
  await page.click('label.tog:has-text("Idea")');
  await page.fill('#fb-msg', 'More games please!');
  await page.evaluate(() => { window.__mail = null; const o = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.href.startsWith('mailto:')) { window.__mail = this.href; return; } return o.call(this); }; });
  await page.click('[data-fb] button[type=submit]');
  await page.waitForTimeout(300);
  const mail = await page.evaluate(() => window.__mail);
  check('Feedback opens email to the studio', !!mail && mail.startsWith('mailto:samiiiur@yahoo.com') && decodeURIComponent(mail).includes('More games please!'));
  d = await data(page);
  check('Feedback saved on device', d.feedback.length === 1 && d.feedback[0].rating === 5);
  check('Feedback share options shown', await page.isVisible('[data-after]:not([hidden])'));
  await page.screenshot({ path: OUT + 'm-feedback.png', fullPage: true });

  // products, about, legal
  await page.goto(BASE + '#/products');
  await page.selectOption('[data-country]', 'bd');
  await page.waitForTimeout(300);
  check('Products: Bangladesh brands with official links', (await page.isVisible('h3:has-text("Senora")')) && (await page.locator('.brandcard a[href^="https://"]').count()) >= 3);
  check('Products: country saved', (await data(page)).settings.country === 'bd');
  await page.screenshot({ path: OUT + 'm-products.png', fullPage: true });
  await page.goto(BASE + '#/about');
  check('About shows the four promises', (await page.locator('.promise').count()) === 4 && await page.isVisible('h1:has-text("Simply Made Studio")'));
  await page.goto(BASE + '#/terms');
  check('Terms page', await page.isVisible('h1:has-text("Terms of Use")') && await page.isVisible('text=New South Wales'));
  await page.goto(BASE + '#/privacy');
  check('Privacy page', await page.isVisible('h1:has-text("Privacy Policy")'));

  // insights with sample data
  await page.goto(BASE + '#/today');
  await page.waitForTimeout(300);
  if (await page.isVisible('[data-clear-demo]')) { /* already demo */ } else { await page.goto(BASE + '#/settings'); await page.click('[data-demo]'); }
  await page.goto(BASE + '#/tracker/insights');
  await page.waitForTimeout(400);
  check('Insights unlocked with 3+ periods', await page.isVisible('text=Full insights unlocked') && (await page.locator('.bar').count()) >= 4);
  check('Insights plan marks current phase', (await page.locator('.phase.now').count()) === 1);
  check('Insights shows patterns', (await page.locator('.patterns li').count()) >= 1);
  await page.screenshot({ path: OUT + 'm-insights.png', fullPage: true });

  // buddy 10-minute check-in (triggered directly)
  await page.goto(BASE + '#/today');
  await page.waitForTimeout(400);
  const pinged = await page.evaluate(() => import('./js/buddy.js').then((m) => m.buddyCheckIn()));
  check('Buddy check-in pops up', pinged && await page.isVisible('.buddy-quick'));
  await page.click('.buddy-quick [data-reply="0"]');
  check('Buddy check-in replies', (await page.textContent('.buddy-say')).includes('Yay'));
  await ctx.close();
}

/* ---------- desktop: themes, hover, vibes ---------- */
{
  const { ctx, page } = await newPage({ width: 1366, height: 900 });
  await page.goto(BASE + '#/today');
  await page.click('[data-demo]');
  await page.waitForTimeout(400);
  check('Desktop side rail visible', await page.isVisible('.rail'));
  check('Desktop bottom tabbar hidden', !(await page.isVisible('.tabbar')));
  // Notion 26 Nov: the website rail lists every page instead of "More"
  const railIds = await page.$$eval('.rail [data-rail]', (as) => as.map((a) => a.dataset.rail));
  check('Website rail lists every page (no More)', railIds.join() === 'today,tracker,play,guide,partners,products,howto,settings,feedback,about' && !(await page.$('.rail [data-nav="more"]')), railIds.join());
  const railFits = await page.evaluate(() => { const r = document.querySelector('.rail'); return r.scrollHeight <= r.clientHeight + 1; });
  check('Website rail fits a 1366×900 screen without scrolling', railFits);
  for (const [id, hash, h1] of [['partners', '#/guide/partners', null], ['products', '#/products', 'Period products near you'], ['settings', '#/settings', null], ['about', '#/about', null]]) {
    await page.click(`.rail [data-rail="${id}"]`);
    await page.waitForTimeout(500);
    const ok = (await page.evaluate(() => location.hash)) === hash && (await page.getAttribute(`.rail [data-rail="${id}"]`, 'aria-current')) === 'page' && (await page.locator('.rail [aria-current="page"]').count()) === 1 && (!h1 || await page.isVisible(`h1:has-text("${h1}")`));
    check(`Rail → ${id} (only that item lit)`, ok);
  }
  await page.click('.rail [data-rail="today"]');
  await page.waitForTimeout(600);
  // Notion 26 Nov: on the wide website the hero's words sit at the top (no empty band), the mate fills the rest
  const hero = await page.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return { gap: Math.round(r('.scene-copy').top - r('.scene').top), title: Math.round(r('.scene-copy h1').height), mateBelow: r('.scene-mate').top >= r('.scene-copy').bottom - 2 }; });
  check('Today hero uses the card: words at the top, mate below', hero.gap < 60 && hero.title < 70 && hero.mateBelow, JSON.stringify(hero));
  await page.hover('[data-log]');
  await page.waitForTimeout(450);
  const grown = await page.$eval('[data-log]', (e) => new DOMMatrix(getComputedStyle(e).transform).a);
  check('Hover pop on buttons (grows in place)', grown > 1.02 && grown < 1.1);
  // sample the way back inside the page, so test timing can't miss it
  const samples = await page.evaluate(async () => {
    const el = document.querySelector('[data-log]');
    el.dispatchEvent(new PointerEvent('pointerleave'));
    const out = [];
    const t0 = performance.now();
    await new Promise((res) => { const step = () => { out.push(new DOMMatrix(getComputedStyle(el).transform).a); performance.now() - t0 < 160 ? requestAnimationFrame(step) : res(); }; requestAnimationFrame(step); });
    return out;
  });
  await page.mouse.move(5, 5);
  const back = await page.evaluate(async () => {
    const el = document.querySelector('[data-log]'); const out = []; const t0 = performance.now();
    await new Promise((res) => { const step = () => { out.push(new DOMMatrix(getComputedStyle(el).transform).a); performance.now() - t0 < 160 ? requestAnimationFrame(step) : res(); }; requestAnimationFrame(step); });
    return out;
  });
  check('Hover eases back instead of snapping', samples.length > 0 && back.some((v) => v > 1.003 && v < grown));
  await page.waitForTimeout(500);
  check('Hover fully settles back', (await page.$eval('[data-log]', (e) => new DOMMatrix(getComputedStyle(e).transform).a)) < 1.005);
  // re-renders (saving, settings, other tabs) never replay the page entrance
  await page.evaluate(() => window.dispatchEvent(new StorageEvent('storage', { key: 'puffkin.v1', newValue: localStorage.getItem('puffkin.v1') })));
  await page.waitForTimeout(60);
  check('Re-render does not replay entrance animations', !(await page.$('main > .page.enter')) && (await page.evaluate(() => document.getAnimations().filter((a) => ['page-in', 'card-in', 'seg-in', 'mate-drop', 'pk-rise', 'pk-slide', 'pk-title'].includes(a.animationName)).length)) === 0);
  // after a refresh the focused main area must not draw a focus ring (it showed as two coloured side lines)
  await page.reload();
  await page.waitForTimeout(400);
  check('No focus-ring side lines around the page after refresh', await page.evaluate(() => getComputedStyle(document.querySelector('#main')).outlineStyle === 'none'));
  // touchable mate: tapping a body part makes that part react (mate's own sound + buzz)
  await page.evaluate(() => { window.__vib = []; navigator.vibrate = (p) => { window.__vib.push(p); return true; }; });
  for (const [part, vx, vy] of [['nose', 100, 113], ['belly', 100, 185], ['head', 100, 60]]) {
    const box = await page.locator('.scene-mate .mate').boundingBox();
    const before = await page.textContent('[data-bubble]');
    await page.mouse.click(box.x + (vx / 200) * box.width, box.y + (vy / 220) * box.height);
    await page.waitForTimeout(150);
    check(`Touching the mate's ${part} makes it react`, (await page.getAttribute('.scene-mate .mate', 'data-hit')) === part && (await page.textContent('[data-bubble]')) !== before);
    await page.waitForTimeout(700);
  }
  check('Touching the mate vibrates (default on)', (await page.evaluate(() => window.__vib.length)) >= 3);
  // QA 2026-11-13: the corner buddy must never cover the last text on a page (412×548, Guide → Partners)
  {
    const ctx2 = await browser.newContext({ viewport: { width: 412, height: 548 }, isMobile: true, hasTouch: true });
    const p2 = await ctx2.newPage();
    await p2.addInitScript(() => { sessionStorage.setItem('puffkin.splash', '1'); localStorage.setItem('puffkin.v1', JSON.stringify({ settings: { onboarded: true, vibe: 'balanced' } })); });
    const covered = [];
    for (const r of ['guide/partners', 'guide', 'products', 'tracker', 'about']) {
      await p2.goto(BASE + '#/' + r); await p2.waitForTimeout(900);
      await p2.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await p2.waitForTimeout(250);
      const hit = await p2.evaluate(() => {
        const bb = document.querySelector('.buddy-btn'); if (!bb) return false;
        const B = bb.getBoundingClientRect();
        const w = document.createTreeWalker(document.querySelector('#main'), NodeFilter.SHOW_TEXT);
        while (w.nextNode()) { if (!w.currentNode.textContent.trim() || w.currentNode.parentElement.checkVisibility?.() === false) continue; /* folded away */ const rg = document.createRange(); rg.selectNodeContents(w.currentNode);
          for (const R of rg.getClientRects()) if (R.right > B.left + 2 && R.left < B.right - 2 && R.bottom > B.top + 2 && R.top < B.bottom - 2) return true; }
        return false;
      });
      if (hit) covered.push(r);
    }
    check(`Corner buddy never covers page text at the end of a page (${covered.join(', ') || 'none covered'})`, covered.length === 0);
    await ctx2.close();
  }
  // the calendar's today cell shows the logged flow like any other day (not clipped by the today ring)
  {
    const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p3 = await ctx3.newPage();
    await p3.addInitScript((t) => { sessionStorage.setItem('puffkin.splash', '1'); localStorage.setItem('puffkin.v1', JSON.stringify({ settings: { onboarded: true }, days: { [t]: { flow: 'heavy', symptoms: [], mood: null, note: '' } } })); }, today);
    await p3.goto(BASE + '#/tracker'); await p3.waitForSelector('.day.today');
    const ok = await p3.evaluate(() => {
      const c = document.querySelector('.day.today'); const C = c.getBoundingClientRect();
      const F = c.querySelector('.fill')?.getBoundingClientRect();
      return c.classList.contains('period') && c.dataset.flow === 'heavy' && F && Math.abs(F.height - C.height) < 6 && getComputedStyle(c).alignItems === 'center';
    });
    check('Calendar today cell shows the logged flow (heavy = completely filled)', ok);
    // Notion 14 Nov: each day fills up to match its flow (heavy full, medium two thirds, light a third, spotting a sliver)
    await p3.addInitScript((t) => {
      const st = JSON.parse(localStorage.getItem('puffkin.v1'));
      const base = new Date(t + 'T12:00'); base.setDate(1);
      ['spotting', 'light', 'medium', 'heavy'].forEach((fl, i) => { const x = new Date(base); x.setDate(1 + i); const k = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; if (k !== t) st.days[k] = { flow: fl, symptoms: [], mood: null, note: '' }; });
      localStorage.setItem('puffkin.v1', JSON.stringify(st));
    }, today);
    await p3.reload(); await p3.waitForSelector('.day[data-flow]');
    const ratios = await p3.evaluate(() => Object.fromEntries(['spotting', 'light', 'medium', 'heavy'].map((fl) => {
      const c = document.querySelector(`.day:not(.out)[data-flow="${fl}"]`); if (!c) return [fl, null];
      return [fl, Math.round(c.querySelector('.fill').getBoundingClientRect().height / c.getBoundingClientRect().height * 100)];
    })));
    check(`Calendar fills by flow (${JSON.stringify(ratios)})`, ratios.heavy >= 88 && ratios.medium > 55 && ratios.medium < 75 && ratios.light > 25 && ratios.light < 42 && ratios.spotting > 5 && ratios.spotting < 22 && !(await p3.$('.day[data-flow] .marks svg')));
    // Notion 15 Nov: Today's Day 1 / Day 2 bar fills period days by flow too (no drop icons)
    await p3.goto(BASE + '#/today'); await p3.waitForTimeout(700);
    const jb = await p3.evaluate(() => { const seg = document.querySelector('.j-seg[data-flow]'); return { fill: !!seg?.querySelector('.fill'), drops: document.querySelectorAll('.j-drops, .j-seg svg').length }; });
    check('Today bar fills period days by flow (no drops)', jb.fill && jb.drops === 0, JSON.stringify(jb));
    await ctx3.close();
  }
  // real navigation does animate: a new section springs in, a tab switch slides in
  await page.click('.rail [data-rail="guide"]');
  await page.waitForTimeout(60);
  check('Section change plays the springy entrance', (await page.$('main > .page.enter')) && (await page.evaluate(() => document.getAnimations().some((a) => a.animationName === 'pk-rise'))));
  await page.waitForTimeout(900);
  await page.click('.ptab:has-text("Partners")');
  await page.waitForTimeout(60);
  check('Tab switch slides content in (header stays)', (await page.$('main > .page.enter-tab')) && (await page.evaluate(() => document.getAnimations().some((a) => a.animationName === 'pk-slide') && !document.getAnimations().some((a) => a.animationName === 'pk-rise' && a.effect.target.closest('.page-head')))));
  await page.waitForTimeout(900);
  await page.click('.rail [data-rail="today"]');
  await page.waitForTimeout(900);
  // hover-loop bug: put the cursor 1px inside the bottom edge and make sure the button never leaves it
  await page.mouse.move(5, 5); await page.waitForTimeout(400);
  const box = await page.locator('[data-log]').boundingBox(); // measured un-hovered
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 1);
  let stable = true;
  for (let i = 0; i < 8; i++) { await page.waitForTimeout(60); stable = stable && await page.$eval('[data-log]', (e) => e.matches(':hover')); }
  check('Hover at bottom edge stays stable (no jitter loop)', stable);
  await page.mouse.move(5, 5);
  await page.waitForTimeout(900);
  await page.screenshot({ path: OUT + 'd-today.png', fullPage: true });
  await page.goto(BASE + '#/settings');
  check('7 mates in the family, no dark themes', (await page.locator('.tcard').count()) === 7 && !(await page.isVisible('text=Dark')));
  const ids = ['mochi', 'pudding', 'bingsu', 'macaron', 'dango', 'mallow', 'yuzu'];
  for (const id of ids) {
    await page.goto(BASE + '#/settings');
    await page.waitForSelector('.tcard');
    await page.click(`.tcard[data-theme="${id}"]`);
    await page.waitForTimeout(1500);
    check(`Pin mate ${id}`, (await page.evaluate(() => document.documentElement.dataset.theme)) === id);
    await page.goto(BASE + '#/today');
    await page.waitForTimeout(900);
    await page.screenshot({ path: OUT + `d-today-${id}.png` });
  }
  await page.reload(); await page.waitForTimeout(300);
  check('Pinned mate persists after reload', (await page.evaluate(() => document.documentElement.dataset.theme)) === 'yuzu');
  await page.goto(BASE + '#/settings');
  await page.click('.switch:has(input[name="daily"])');
  await page.waitForTimeout(1200);
  check('Back to daily mates', (await page.evaluate(() => document.documentElement.dataset.theme)) === expectedTheme);
  await page.screenshot({ path: OUT + 'd-settings.png', fullPage: true });

  await page.click('label.vibe-card:has-text("Simple")');
  await page.waitForTimeout(400);
  check('Simple vibe: minimal motion', (await page.evaluate(() => document.documentElement.dataset.motionResolved)) === 'minimal');
  await page.goto(BASE + '#/today');
  await page.waitForTimeout(400);
  check('Simple vibe: no corner buddy', !(await page.isVisible('#buddy')));
  await page.screenshot({ path: OUT + 'd-today-simple.png', fullPage: true });
  await page.goto(BASE + '#/settings');
  await page.click('label.vibe-card:has-text("Balanced")');
  await page.goto(BASE + '#/today');
  await page.waitForTimeout(400);
  check('Balanced vibe: buddy stays, calm', (await page.isVisible('#buddy')) && (await page.evaluate(() => document.documentElement.dataset.vibe)) === 'hybrid');
  await page.goto(BASE + '#/play/games');
  await page.screenshot({ path: OUT + 'd-games.png', fullPage: true });
  await page.goto(BASE + '#/guide');
  await page.screenshot({ path: OUT + 'd-guide.png', fullPage: true });
  await page.goto(BASE + '#/settings');
  await page.click('label.tog:has-text("Minimal")');
  await page.waitForTimeout(200);
  const dur = await page.evaluate(() => getComputedStyle(document.querySelector('.mate .m-all')).animationDuration);
  check('Animations neutralised in minimal mode', parseFloat(dur) < 0.01, dur);
  await ctx.close();
}

/* ---------- responsive: hero text never overlaps the mate ---------- */
{
  for (const w of [320, 360, 390, 430, 600, 820, 1366]) {
    const { ctx, page } = await newPage({ width: w, height: 900 });
    await page.goto(BASE + '#/today');
    await page.waitForTimeout(700);
    const ov = await page.evaluate(() => {
      const a = document.querySelector('.scene-copy').getBoundingClientRect();
      const b = document.querySelector('.scene-art .scene-mate').getBoundingClientRect();
      const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
      const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      return { area: x * y, scroll: document.documentElement.scrollWidth > window.innerWidth + 1 };
    });
    check(`Hero no overlap @${w}px`, ov.area < 40, `overlap ${Math.round(ov.area)}px²`);
    check(`No horizontal scroll @${w}px`, !ov.scroll);
    if ([320, 390, 820].includes(w)) await page.screenshot({ path: OUT + `w${w}-today.png` });
    await ctx.close();
  }
}

/* ---------- device reduced motion ---------- */
{
  const { ctx, page } = await newPage({ width: 390, height: 844 }, { reducedMotion: 'reduce' });
  await page.goto(BASE);
  await page.waitForSelector('.scene');
  check('Device reduced-motion respected', (await page.evaluate(() => document.documentElement.dataset.motionResolved)) === 'minimal');
  await page.goto(BASE + '#/play/breathe');
  await page.click('[data-start]');
  await page.waitForTimeout(1500);
  check('Breathing works with reduced motion', /Breathe in/.test(await page.textContent('.breath-text')));
  await page.click('[data-stop]');
  await ctx.close();
}

/* ---------- privacy ---------- */
{
  const origin = new URL(BASE).origin;
  const external = requests.filter((r) => !r.url.startsWith(origin) && !r.url.startsWith('data:') && !r.url.startsWith('blob:'));
  check('No third-party requests', external.length === 0, external.map((r) => r.url).slice(0, 3).join(', '));
  check('No POST/PUT requests (entries never uploaded)', requests.every((r) => r.method === 'GET'));
}

check('No JS errors in console', errors.length === 0, errors.slice(0, 5).join(' | '));
/* ---------- 1.8.0: "When did this period start?" (Notion 16 Nov) ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { try { sessionStorage.setItem('puffkin.splash', '1'); } catch (e) {} if (!localStorage.getItem('puffkin.v1')) localStorage.setItem('puffkin.v1', JSON.stringify({ settings: { onboarded: true, sound: { on: false } } })); });
  const pg = await ctx.newPage();
  await pg.goto(BASE + '#/today');
  await pg.waitForTimeout(800);
  await pg.click('[data-log]');
  await pg.waitForTimeout(400);
  const hiddenFirst = await pg.$eval('[data-start-pick]', (f) => f.hidden);
  await pg.click('label.choice:has-text("Light")');
  const chips = await pg.$$eval('.sp-day input', (a) => a.map((i) => ({ v: i.value, on: i.checked, off: i.disabled })));
  check('Start picker: hidden until a period flow is picked, then 7 dates (3 before, 3 after)', hiddenFirst && chips.length === 7, JSON.stringify(chips.map((c) => c.v)));
  check('Start picker: today pre-picked (Day 1), later dates locked', chips[3].on && chips.slice(4).every((c) => c.off) && chips.slice(0, 4).every((c) => !c.off));
  await pg.click('.sp-day >> nth=1'); // two days ago
  const say = await pg.textContent('[data-start-say]');
  check('Start picker: says which day this is', /Day 3/.test(say), say);
  await pg.click('dialog button[type=submit]');
  await pg.waitForTimeout(700);
  const days = await pg.evaluate(() => JSON.parse(localStorage.getItem('puffkin.v1')).days);
  const keys = Object.keys(days).sort();
  check('Start picker: missed days filled as "flow not logged", Day 1 marked', keys.length === 3 && days[keys[0]].start === true && days[keys[0]].flow === 'unlogged' && days[keys[1]].flow === 'unlogged' && days[keys[2]].flow === 'light', JSON.stringify(days));
  check('Start picker: Today shows Period day 3', await pg.isVisible('.j-head:has-text("Period day 3")'));
  // edit an earlier day and move Day 1 later: it splits off cleanly
  await pg.goto(BASE + '#/tracker'); await pg.waitForTimeout(700);
  await pg.evaluate(() => document.querySelector('.moment')?.remove());
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r[0]).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
