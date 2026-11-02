// Feedback page. There's no server: feedback is saved on this device and the
// person chooses to copy, download, or email it. See js/config.js.
import { store } from './store.js';
import { FEEDBACK } from './config.js';
import { ICONS } from './icons.js';
import { $, $$, esc, mate, expr, cheer, toast, currentTheme } from './ui.js';
import { IS_APP } from './platform.js';

const RATINGS = [
  { n: 1, e: 'care', label: 'Not great', emoji: '😞' },
  { n: 2, e: 'wow', label: 'Meh', emoji: '😕' },
  { n: 3, e: 'idle', label: 'Okay', emoji: '😐' },
  { n: 4, e: 'happy', label: 'Good', emoji: '🙂' },
  { n: 5, e: 'love', label: 'Love it', emoji: '😍' },
];
const KINDS = [['bug', '🐞 Something’s broken'], ['idea', '💡 Idea'], ['design', '🎨 Look & feel'], ['health', '📚 Health info'], ['games', '🎮 Games'], ['other', '💬 Other']];
const REPLY = { 1: 'Oh no, I’m sorry! Tell me what went wrong and we’ll fix it. 🥺', 2: 'Hmm, let’s make it better. What would help?', 3: 'Okay! What would make it great?', 4: 'Yay, thank you! Anything we can improve?', 5: 'Eeee! You love it?! *happy spin* 💖' };

function text(f) {
  return [`Puffkin feedback — ${new Date(f.at || Date.now()).toLocaleString()}`, `Rating: ${f.rating ? `${f.rating}/5` : 'not given'}`, `About: ${f.kinds.length ? f.kinds.join(', ') : 'not chosen'}`, `Page/area: ${f.area || '-'}`, '', f.message || '(no message)', f.contact ? `\nContact: ${f.contact}` : ''].join('\n');
}

function openMail(f) {
  // Some email apps reject very long mailto links, so keep it under ~1,800 characters.
  const subject = encodeURIComponent(`${FEEDBACK.subject}${f.rating ? ` (${f.rating}/5)` : ''}`);
  const head = `mailto:${FEEDBACK.email}?subject=${subject}&body=`;
  let body = text(f);
  let href = head + encodeURIComponent(body);
  if (href.length > 1800) {
    const note = '\n\n[Message shortened for email — the full text was copied to your clipboard. Please paste it here.]';
    while (href.length > 1800 && body.length > 200) { body = body.slice(0, Math.floor(body.length * 0.85)); href = head + encodeURIComponent(body + '…' + note); }
    const full = text(f);
    Promise.resolve().then(() => navigator.clipboard.writeText(full))
      .then(() => toast('Long message: the email has a shortened copy — the full text is on your clipboard to paste in.', { e: 'happy', ms: 6000 }))
      .catch(() => toast('Long message: the email has a shortened copy. Use “Copy text” below to grab the full message.', { e: 'happy', ms: 6000 }));
  }
  const a = Object.assign(document.createElement('a'), { href });
  a.style.display = 'none';
  document.body.appendChild(a); a.click(); a.remove();
}

export function feedbackView(main) {
  const t = currentTheme();
  const saved = store.get().feedback;
  main.innerHTML = `
  <section class="page">
    <div class="page-head"><div><p class="eyebrow">${ICONS.heart.replace('<svg ', '<svg width="18" height="18" ')}Feedback</p><h1>Tell ${esc(t.mate)} what you think</h1>
      <p>Bugs, ideas, things you love — it all helps make Puffkin better.</p></div></div>
    <div class="grid feedback-grid">
      <form class="card stitched" data-fb>
        <div class="fb-head"><div class="fb-mate">${mate({ expr: 'idle', idle: true })}</div><p class="bubble" aria-live="polite">How’s Puffkin so far?</p></div>
        <fieldset class="field"><legend>Your rating</legend>
          <div class="rating">${RATINGS.map((r) => `<label class="rate"><input type="radio" name="rating" value="${r.n}"><span aria-hidden="true">${r.emoji}</span><small>${r.label}</small></label>`).join('')}</div>
        </fieldset>
        <fieldset class="field"><legend>What’s it about? <span class="muted small">(pick any)</span></legend>
          <div class="chips">${KINDS.map(([v, l]) => `<label class="tog"><input type="checkbox" name="kind" value="${v}">${l}</label>`).join('')}</div>
        </fieldset>
        <div class="field"><label for="fb-area">Which part? <span class="muted small">(optional)</span></label>
          <select id="fb-area" name="area"><option value="">Choose…</option><option>Today</option><option>Tracker / logging</option><option>Calm corner</option><option>Game garden</option><option>Health guide</option><option>Settings / themes</option><option>Everything</option></select></div>
        <div class="field"><label for="fb-msg">Your message</label>
          <textarea id="fb-msg" name="message" maxlength="2000" placeholder="What happened, what you expected, or what you’d love to see…" required></textarea></div>
        <div class="field"><label for="fb-contact">Contact <span class="muted small">(optional — only if you want a reply)</span></label>
          <input type="text" id="fb-contact" name="contact" maxlength="120" placeholder="Email or handle" autocomplete="off"></div>
        <p class="small muted">When you press the button, your email app opens with this message ready to send to Simply Made Studio. Nothing is sent until you press send there. Please don’t include health details you wouldn’t want to share.</p>
        <div class="btn-row"><button class="btn big" type="submit">✉️ Email my feedback</button></div>
        <div class="fb-after" data-after hidden>
          <p><strong>Your email app should be opening.</strong> Didn’t open, or using webmail? Tap “Open email again”, or copy the message below.</p>
          <div class="btn-row">
            <button type="button" class="btn small" data-mail>Open email again</button>
            <button type="button" class="btn ghost small" data-copy>Copy text</button>
            ${IS_APP ? '' : `<button type="button" class="btn ghost small" data-dl>${ICONS.download}Download</button>`}
          </div>
        </div>
      </form>
      <div class="card">
        <h2>Saved on this device</h2>
        ${saved.length ? `<ul class="history">${saved.slice().reverse().slice(0, 6).map((f) => `<li><span class="h-dot" aria-hidden="true">${f.rating ? RATINGS[f.rating - 1].emoji : '💬'}</span><div class="h-main"><strong>${esc((f.message || '').slice(0, 60))}${(f.message || '').length > 60 ? '…' : ''}</strong><span>${new Date(f.at).toLocaleDateString()} · ${esc(f.kinds.join(', ') || 'general')}</span></div></li>`).join('')}</ul>` : '<p class="muted">Nothing yet. Your saved feedback will show here.</p>'}
        <p class="small muted" style="margin-top:12px">A copy of what you send is kept here on this device (included in backups, removed by “Delete all my data”).</p>
      </div>
    </div>
  </section>`;
  const form = $('[data-fb]', main);
  const svg = $('.fb-mate .mate', main);
  let last = null;
  form.addEventListener('change', (ev) => {
    if (ev.target.name === 'rating') {
      const r = RATINGS[ev.target.value - 1];
      $('.bubble', form).textContent = REPLY[r.n];
      cheer(svg, { e: r.e, kind: r.n >= 4 ? undefined : 'nod', fx: r.n >= 4 ? 'heart' : null, settle: null });
    }
  });
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const fd = new FormData(form);
    last = { rating: Number(fd.get('rating')) || null, kinds: fd.getAll('kind'), area: fd.get('area') || '', message: (fd.get('message') || '').trim(), contact: (fd.get('contact') || '').trim(), at: new Date().toISOString() };
    if (!last.message) return;
    store.addFeedback(last);
    $('[data-after]', form).hidden = false;
    $('.bubble', form).textContent = 'Thank you! That really helps. 💖';
    cheer(svg, { e: 'cheer', fx: 'heart', settle: 'happy' });
    openMail(last);
    toast('Opening your email app…', { e: 'happy' });
  });
  form.addEventListener('click', async (ev) => {
    if (!last) return;
    if (ev.target.closest('[data-copy]')) {
      try { await navigator.clipboard.writeText(text(last)); toast('Copied! Paste it wherever you share feedback.'); }
      catch { toast('Couldn’t copy automatically — try Download instead.', { e: 'care', kind: 'nod' }); }
    }
    if (ev.target.closest('[data-dl]')) {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text(last)], { type: 'text/plain' })), download: `puffkin-feedback-${last.at.slice(0, 10)}.txt` });
      document.body.appendChild(a); a.click(); a.remove();
    }
    if (ev.target.closest('[data-mail]')) openMail(last);
  });
}
