// "How Puffkin works": every feature in one place, so nothing is a mystery (More → How Puffkin works, #/howto).
// Plain words, short steps. Keep it in step with the app: when a feature changes, change its card here too.
import { esc, mate } from './ui.js';
import { IS_APP } from './platform.js';

const where = IS_APP ? 'inside the app on this phone' : 'in this browser on this device';

// [id, emoji, title, one-line summary, steps[], extra note?]
const TOPICS = [
  ['start', '👋', 'Getting started', 'No account, no sign-up. Open it and it works.', [
    'The welcome asks for a vibe and a name (optional). Then Puffkin asks when your <strong>last two periods</strong> started, so it can guess the next one straight away. <strong>Skip</strong> asks only for the latest one; <strong>Not sure</strong> skips it completely.',
    `Everything you enter is saved ${where}. Nothing is sent to a server.`,
    'Want to look around first? Settings → <strong>Load sample data</strong> fills the app with pretend entries. A banner reminds you, and <strong>Clear sample data</strong> removes them.',
    'Settings → <strong>Replay welcome</strong> shows the welcome again at any time.',
  ]],
  ['today', '☀️', 'Today', 'Your mate’s page: a little chat every day, and your period when it’s here.', [
    'When you’re not on your period, your mate asks a little question that fits the time of day — tap an answer and it replies. Each time you open Puffkin it asks something new.',
    'Period here or on its way? Tap <strong>Log it</strong> and the Tracker opens with the log ready.',
    'The big card says what today is: a period day, a quiet day, or when your next period might come.',
    'During a period, the <strong>journey bar</strong> shows Day 1, Day 2, Day 3… with your mate hopping along.',
    'Tap a mood face to save how you feel in one tap. During a period, <strong>Log today</strong> opens the full form.',
    '<strong>Today’s log</strong> shows what you saved. Tap it to change it.',
  ]],
  ['log', '📝', 'Logging a day', 'Bleeding, symptoms, mood and a private note.', [
    '<strong>Bleeding</strong>: spotting, light, medium or heavy. Light, medium and heavy are period days. Spotting is saved, but doesn’t start a period. Nothing ticked means no bleeding; tap a ticked one again to untick it.',
    'On a period day (or the days just after), <strong>Period ended</strong> makes that day the last day of the period.',
    '<strong>Anything else</strong>: cramps, headache, tiredness and other symptoms. Pick as many as fit.',
    '<strong>Mood</strong> and a <strong>note</strong> are optional. Notes stay on your device like everything else.',
    'Press <strong>Save</strong>. To remove a day, open it and press <strong>Delete</strong>.',
  ]],
  ['start-day', '🗓️', '“When did this period start?”', 'Puffkin counts Day 1 from the day you pick.', [
    'When you log bleeding, a row of dates appears: three days before, the day itself, and three days after (never later than today).',
    'Puffkin picks the most likely start for you. If that’s right, just save.',
    'Started more than three days ago? Use <strong>Started earlier than these?</strong> to pick a date up to two weeks back.',
    'Pick an earlier date if your period began before you started logging. The days in between are filled in as <strong>“Period day (flow not logged)”</strong>, shown with stripes on the calendar, so the day count stays right.',
    'You can open any of those striped days later and add the real flow.',
  ]],
  ...(IS_APP ? [['remind', '🔔', 'Gentle notifications', 'Little nudges from your mate, made on this phone.', [
    '<strong>During your period:</strong> 16 hours after you log a day, your mate asks about the next one, up to Day 7. From Day 5 it asks whether your period has ended; tap <strong>It’s ended</strong> and it stops.',
    '<strong>Self-care:</strong> 12 hours after you log a period day, one kind tip that fits what you logged (cramps, headache, a low mood…).',
    '<strong>Before your next period:</strong> once there’s a date (yours, or Puffkin’s guess after two periods), a heads-up each day for the week before.',
    '<strong>Been away?</strong> If you haven’t opened Puffkin for a month, your mate checks you’re okay, once a month and 6 times at most.',
    'Guys get a monthly note about the Partner Academy instead of nothing at all.',
    '<strong>Tap a reminder</strong> and your mate says it again inside Puffkin, with the buttons to answer it. Close it and it waits as your mate’s last suggestion for a day.',
    'Nothing arrives between 9 pm and 9 am, and the text is hidden on a locked screen. Everything is made on this phone; nothing is sent anywhere. Turn them off in Settings → <strong>Gentle notifications</strong>.',
  ]]] : []),
  ['tracker', '📅', 'Tracker: calendar', 'Every day you’ve logged, at a glance.', [
    'Tap a past day to log it, or tap <strong>My period started this day</strong> to add a whole period from there (your usual length). Tap a future day to make it the date you expect your period. Arrows move between months; <strong>Jump to this month</strong> brings you back.',
    '<strong>Log past dates</strong> adds a whole period at once, from its first to its last day.',
    '<strong>My period has ended</strong> appears during a period, so the next days aren’t counted.',
    '<strong>Logged periods</strong> lists each period with its length and the gap to the next one. Use the pencil to edit or the bin to delete a whole period.',
  ]],
  ['estimate', '🔮', 'Estimates and insights', 'Rough guesses from your own entries, never a promise.', [
    'New here? The <strong>Next period</strong> card asks once for the start of your last two periods. That’s all Puffkin needs for a first guess.',
    'On the calendar everything about periods is red: logged days fill up by flow, a soft pink shows when it could start, an <strong>outlined drop</strong> marks Puffkin’s guess and a <strong>filled drop</strong> marks your own expected date. Tap <strong>Yes, that looks right</strong> to turn the guess into your date; you won’t be asked again. Prefer your own date? Pick another.',
    'After two logged periods, <strong>Looking ahead</strong> shows your average cycle, average period length and the “wiggle room” between them.',
    'Expected dates are shown as a window, not a single day, because cycles naturally vary.',
    'Tracker → <strong>Insights</strong> tells <strong>your cycle story</strong> (charts, and symptom and mood patterns around your periods) and <strong>your plan, phase by phase</strong>. Patterns appear after a few cycles of logging.',
    '<strong>Estimates can be wrong and must not be used as contraception</strong> or to plan or avoid pregnancy.',
  ]],
  ['mates', '🐾', 'Mates, vibe and the buddy', 'Your little friends, and how lively they are.', [
    'A different mate (and colour theme) visits each day of the week. Turn off <strong>New mate every day</strong> in Settings to keep a favourite.',
    'Your <strong>vibe</strong> sets how chatty and bouncy the app is: Bubbly, Funny, Balanced or Simple.',
    'The <strong>buddy</strong> is your mate in its own round button (in the middle of the bottom bar on phones). Tap it to chat. Turn it off in Settings → <strong>Corner buddy</strong>.',
    'When your mate has something to say, a message card grows out of the buddy. Tap or swipe left for the next line, swipe right to go back, and swipe past the end (or press ✕) to close it.',
  ]],
  ['play', '🎮', 'Play', 'Calm activities and little games, just for fun.', [
    '<strong>Calm corner</strong>: Cozy Corner, Breathe with me, Petal Match and Heart check-in.',
    '<strong>Game garden</strong>: Treat Catch, Garden Hop, Snack Stack, Bubble Pop, Mate Says, Snack Time, Sprout Garden and Dress Up.',
    'Finishing things earns stars that raise your <strong>Puffkin level</strong> and unlock outfits and surprises. There’s a small daily challenge too.',
    'Each finish also earns a <strong>sticker</strong> of the mate you’re with. Collect the whole family on the sticker shelf.',
    'Missing a day costs nothing. There are no streaks to lose.',
  ]],
  ['guide', '🌸', 'For you: the health guide', 'Periods, pain, PMS and when to see someone.', [
    'Short topics in plain words, each with a “More detail” section and links to the health sources it comes from.',
    '<strong>Need help now?</strong> lists the signs that mean you should get medical help soon.',
    '<strong>Myth or fact?</strong> is a quick quiz with a new mix of questions every time.',
    'It is general information, not personal medical advice. <strong>In an emergency, call your local emergency number.</strong> <a href="#/guide/urgent">Get help now</a> in the guide has the numbers for 70 countries.',
  ]],
  ['partners', '👋', 'For guys & partners', 'Understanding periods and how to help.', [
    'A plain-words explainer for partners, friends and family.',
    '<strong>Partner Academy</strong> is a quiz in levels (The Basics, Feelings & Bodies and more). Each level finished earns a sticker too.',
  ]],
  ['products', '🛍️', 'Period products', 'Pads, tampons, cups and period underwear.', [
    'Pick your country to see widely available brands, with links to their official sites where we could confirm them.',
    'No brand pays to be listed, and there are no prices or shop links.',
  ]],
  ['settings', '⚙️', 'Settings and comfort', 'Make it feel right for you.', [
    '<strong>Motion</strong>: follow your device, Playful, or Minimal (things stay still).',
    '<strong>Sounds & vibration</strong>: turn each kind on or off and set the volume. “Test sounds” lets you hear them.',
    '<strong>Solid surfaces</strong> removes the see-through blur for easier reading.',
    'Your name, the nickname style for 🎲 random nicknames, and the day your week starts.',
  ]],
  ['data', '🔒', 'Your data and backups', `Saved only ${where}.`, [
    'There is no account and no cloud copy, so <strong>Export backup</strong> is how you keep your entries safe. It saves one file you can keep anywhere.',
    '<strong>Import backup</strong> brings that file back, on this device or a new one.',
    IS_APP ? 'Uninstalling the app or clearing its storage removes your entries. Export a backup first.' : 'Clearing browsing data, private windows, or switching browser removes or hides your entries. Export a backup first.',
    '<strong>Delete all my data</strong> wipes everything here, after asking you to confirm.',
    'There is no passcode yet. Anyone who can open this ' + (IS_APP ? 'phone' : 'browser profile') + ' can open Puffkin.',
  ]],
  ['offline', '📴', 'Offline and help', 'It works without internet.', [
    IS_APP ? 'The app has everything built in, so it works with no internet at all.' : 'After your first visit the website opens without internet. On a phone you can add it to your home screen.',
    'Found a bug or have an idea? <a href="#/feedback">Send feedback</a> opens your email app with a message ready to send.',
  ]],
];

export function howtoView(main) {
  main.innerHTML = `
  <section class="page legal howto">
    <div class="page-head"><div><p class="eyebrow">🧭 How Puffkin works</p><h1>Everything, explained</h1>
      <p>Every feature in plain words. Tap a topic to open it.</p></div>
      <div style="width:84px">${mate({ expr: 'happy', idle: true })}</div></div>
    <nav class="card howto-index" aria-label="Topics">
      ${TOPICS.map(([id, e, t]) => `<a href="#/howto" data-howto-jump="${id}"><span aria-hidden="true">${e}</span>${esc(t)}</a>`).join('')}
    </nav>
    <div class="howto-list">
      ${TOPICS.map(([id, e, t, sum, steps], i) => `
      <details class="card howto-topic" id="howto-${id}" style="--i:${Math.min(i, 6)}">
        <summary><span class="ht-emoji" aria-hidden="true">${e}</span><span><strong>${esc(t)}</strong><small>${sum}</small></span></summary>
        <ol>${steps.map((s) => `<li>${s}</li>`).join('')}</ol>
      </details>`).join('')}
    </div>
    <p class="small muted" style="margin-top:16px">Still stuck? <a href="#/feedback">Tell us</a> and we’ll make this page clearer.</p>
  </section>`;
  main.querySelectorAll('[data-howto-jump]').forEach((a) => a.addEventListener('click', (ev) => {
    ev.preventDefault();                        // stay on #/howto: just open the topic and scroll to it
    const d = main.querySelector(`#howto-${a.dataset.howtoJump}`);
    if (!d) return;
    d.open = true;
    d.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    d.querySelector('summary')?.focus({ preventScroll: true });
  }));
}
