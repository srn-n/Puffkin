// First-visit welcome: today's mate says hello, explains the daily mates,
// asks how the person likes to hang out (the "vibe", which changes the whole
// interface), whether they're a girl (logs her own period) or a guy (logs his partner's
// period; Puffkin then talks about "her" and the mate coaches him; skippable), then what to call them. Leaving the name empty gives them a
// random cute nickname, which the name step shows in advance. Everything can be
// changed later in Settings.
import { store } from './store.js';
import { WEEK, DAY_NAMES } from './themes.js';
import { mateSVG } from './characters.js';
import { $, $$, esc, mate, expr, currentTheme, confetti, announce, toast } from './ui.js';
import { react, burst } from './characters.js';
import { randomNickname } from './nicknames.js';

export const VIBES = [
  { id: 'engaging', label: 'Bubbly', emoji: '🎉', blurb: 'Lots of bounce, cheering and chatty mates. Full Puffkin experience.', e: 'cheer' },
  { id: 'funny', label: 'Funny', emoji: '🤪', blurb: 'Silly jokes and dramatic reactions. Mates are total goofballs.', e: 'wink' },
  { id: 'hybrid', label: 'Balanced', emoji: '🌷', blurb: 'Still cute, but calmer: gentle motion, shorter chats, no confetti.', e: 'happy' },
  { id: 'simple', label: 'Simple', emoji: '🧾', blurb: 'Clean and straightforward. Little sticker mates, no extra motion or chatter.', e: 'idle' },
];

export function startOnboarding(onDone) {
  const t = currentTheme();
  const today = DAY_NAMES[new Date().getDay()];
  let step = 0;
  let suggestion = randomNickname(store.get().settings.gender);
  const dlg = document.createElement('dialog');
  dlg.className = 'sheet onboard';
  dlg.setAttribute('aria-labelledby', 'ob-title');
  document.body.appendChild(dlg);

  const steps = [
    () => `
      <div class="ob-mate">${mate({ expr: 'cheer', idle: true })}</div>
      <h2 id="ob-title">Hi! I’m ${esc(t.mate)} 👋</h2>
      <p>I’m <strong>${today}’s mate</strong>. Every day a different friend from the Puffkin family comes to keep you company — each with their own colours and personality.</p>
      <ul class="ob-week" aria-label="This week's mates">
        ${WEEK.map((w) => `<li class="${w.id === t.id ? 'on' : ''}">${mateSVG({ species: w.species, colors: w.char, expr: w.id === t.id ? 'happy' : 'idle', tid: w.id, label: '' })}<span>${DAY_NAMES[w.day].slice(0, 3)}</span><b>${esc(w.mate)}</b></li>`).join('')}
      </ul>
      <p class="small muted">Puffkin helps you log your period, play little games, and read kind, source-backed health info. Your entries stay on this device. By continuing you agree to the <a href="#/terms" target="_blank">Terms of Use</a> and <a href="#/privacy" target="_blank">Privacy Policy</a>.</p>
      <div class="sheet-actions"><span></span><button class="btn big" data-next>Nice to meet you!</button></div>`,
    () => `
      <div class="ob-mate small">${mate({ expr: 'wow', idle: true })}</div>
      <h2 id="ob-title">How should we hang out?</h2>
      <p class="muted">Pick what feels right. You can change it any time in Settings.</p>
      <div class="vibes" role="radiogroup" aria-label="Choose your vibe">
        ${VIBES.map((v) => `<label class="vibe-card"><input type="radio" name="vibe" value="${v.id}" ${store.get().settings.vibe === v.id ? 'checked' : ''}><span class="v-emoji" aria-hidden="true">${v.emoji}</span><strong>${v.label}</strong><small>${v.blurb}</small></label>`).join('')}
      </div>
      <div class="sheet-actions"><button class="btn ghost" data-back>Back</button><button class="btn big" data-next>Next</button></div>`,
    () => {
      const g = store.get().settings.gender;
      return `
      <div class="ob-mate small">${mate({ expr: 'wink', idle: true })}</div>
      <h2 id="ob-title">Are you a girl or a guy?</h2>
      <p class="muted">Girls log their own period. Guys log their partner’s, and I’ll coach you on how to look after her. 💛 It stays on this device; change it any time in Settings.</p>
      <div class="gender-pick" role="group" aria-label="Are you a girl or a guy?">
        <button type="button" class="gender-card ${g === 'female' ? 'on' : ''}" data-gender="female" aria-pressed="${g === 'female'}"><span aria-hidden="true">👧</span><strong>Girl</strong><small>My own period</small></button>
        <button type="button" class="gender-card ${g === 'male' ? 'on' : ''}" data-gender="male" aria-pressed="${g === 'male'}"><span aria-hidden="true">👦</span><strong>Guy</strong><small>My partner’s period</small></button>
      </div>
      <div class="sheet-actions"><button class="btn ghost" data-back>Back</button><button class="btn ghost" data-next>Skip</button></div>`;
    },
    () => `
      <div class="ob-mate small">${mate({ expr: 'happy', idle: true })}</div>
      <h2 id="ob-title">What should we call you?</h2>
      <p class="muted">Type your name or a nickname — or leave it empty and I’ll call you <strong class="ob-suggest">${esc(suggestion)}</strong>. Only used for greetings, and it stays on this device.</p>
      <div class="field ob-name-row"><label class="sr-only" for="ob-name">Your name</label><input type="text" id="ob-name" maxlength="30" placeholder="${esc(suggestion)}" value="${esc(store.get().settings.name)}" autocomplete="off">
        <button type="button" class="btn ghost" data-reroll aria-label="Pick another nickname">🎲</button></div>
      <div class="sheet-actions"><button class="btn ghost" data-back>Back</button><button class="btn big" data-done>Let’s go! ✨</button></div>`,
  ];

  const render = () => {
    dlg.innerHTML = `<div class="sheet-body"><div class="ob-steps" aria-hidden="true">${steps.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>${steps[step]()}</div>`;
    const svg = $('.ob-mate .mate', dlg);
    react(svg, step === 0 ? 'hop' : t.signature);
    if (step === 0) burst(svg, 'heart', 3);
    // Don't pop the keyboard open on phones (it covered "Let's go"); focus the first button there instead.
    const touch = matchMedia('(pointer: coarse)').matches;
    $(touch ? 'button' : 'input, button', dlg)?.focus({ preventScroll: true });
  };

  dlg.addEventListener('change', (ev) => {
    if (ev.target.name !== 'vibe') return;
    store.setSetting('vibe', ev.target.value);
    document.documentElement.dataset.vibe = ev.target.value;
    const v = VIBES.find((x) => x.id === ev.target.value);
    const svg = $('.ob-mate .mate', dlg);
    expr(svg, v.e);
    react(svg, v.id === 'funny' ? 'wiggle' : t.signature);
    announce(`${v.label} selected.`);
  });
  dlg.addEventListener('click', (ev) => {
    const gb = ev.target.closest('[data-gender]');
    if (gb) {
      store.setSetting('gender', gb.dataset.gender);
      suggestion = randomNickname(gb.dataset.gender);
      $$('[data-gender]', dlg).forEach((b) => { const on = b === gb; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      const svg = $('.ob-mate .mate', dlg);
      expr(svg, 'happy'); react(svg, t.signature);
      announce(`${gb.textContent.trim()} selected.`);
      setTimeout(() => { if (step === 2) { step++; render(); } }, 380);
      return;
    }
    if (ev.target.closest('[data-reroll]')) {
      suggestion = randomNickname(store.get().settings.gender, suggestion);
      const input = $('#ob-name', dlg);
      input.value = suggestion;
      input.placeholder = suggestion;
      $('.ob-suggest', dlg).textContent = suggestion;
      react($('.ob-mate .mate', dlg), 'hop');
      input.focus();
      return;
    }
    if (ev.target.closest('[data-next]')) { step++; render(); }
    if (ev.target.closest('[data-back]')) { step--; render(); }
    if (ev.target.closest('[data-done]')) finish();
  });
  dlg.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.id === 'ob-name') finish(); });
  dlg.addEventListener('cancel', (ev) => ev.preventDefault()); // finish the 4 quick steps (or tap “Let’s go”)

  function finish() {
    const typed = ($('#ob-name', dlg)?.value || '').trim().slice(0, 30);
    const name = typed || suggestion; // no name typed → the cute nickname shown on this step
    store.setSetting('name', name);
    if (!typed) setTimeout(() => toast(`Hi, ${name}! 💗 You can change your nickname any time in Settings.`, { e: 'happy', ms: 4200 }), 600);
    store.setSetting('onboarded', true);
    dlg.close();
    dlg.remove();
    confetti();
    onDone && onDone();
  }

  dlg.showModal();
  render();
}
