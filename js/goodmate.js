// Be a Good Mate — everyday period situations with three answers (Notion games task, Dec 2026).
// The idea came from a brainstorm with ChatGPT; the scenes are written in Puffkin's voice.
// Two sets, like the rest of the app (see voice.js): a girl practises looking after herself and
// her friends; a guy practises supporting his partner. Each answer is scored 2 (kindest),
// 1 (okay) or 0 (oops), and the mate explains why. Health honesty: the "see a doctor" scenes say
// when pain or bleeding is worth checking, and nothing here diagnoses anything.
// Every option: [text, score, why].

export const SCENES = {
  her: [
    { e: '🌀', q: 'Cramps kick in halfway through class or work.', a: [
      ['Warm pack or hot drink, a gentle stretch, and some water', 2, 'Warmth and gentle movement help lots of people. Be kind to that tummy!'],
      ['Grit your teeth and pretend nothing’s happening', 1, 'You can push through — but you don’t have to suffer in silence. A little comfort goes a long way.'],
      ['Skip lunch so you feel “lighter”', 0, 'Skipping food usually makes you feel worse. A snack and water are your friends today.'],
    ] },
    { e: '🙋‍♀️', q: 'Your period arrives early and you have nothing with you.', a: [
      ['Ask a friend, the school nurse or reception — it happens to everyone', 2, 'Totally normal to ask! Most people are happy to help. Maybe pack a spare for next time too.'],
      ['Make do with tissue and hope for the best', 1, 'It works in a pinch — then grab proper supplies when you can.'],
      ['Hide in the bathroom until the day ends', 0, 'Nothing to be embarrassed about. Asking for help is the brave, kind move.'],
    ] },
    { e: '😴', q: 'Day 2 and you feel totally drained.', a: [
      ['Take it slow, eat something nourishing and get an early night', 2, 'Listening to your body is a superpower. Rest is productive too!'],
      ['Do your usual hard workout anyway', 1, 'Gentle movement can help — but on a tired day, softer is fine. You choose!'],
      ['Tell yourself you’re lazy', 0, 'Tired isn’t lazy. Talk to yourself like you’d talk to your best friend. 💗'],
    ] },
    { e: '🤗', q: 'Your friend says she’s on her period and feeling grumpy.', a: [
      ['Offer a snack and ask what usually helps her', 2, 'Asking is the best gift — everyone’s period is different.'],
      ['Change the subject to cheer her up', 1, 'Kind idea! But sometimes people just want to be heard first.'],
      ['Tell her it’s “just hormones”', 0, 'Her feelings are real, hormones or not. A little sympathy goes far.'],
    ] },
    { e: '🩺', q: 'The pain is so bad you can’t do normal things, and painkillers don’t help.', a: [
      ['Tell a doctor or nurse — that’s worth checking', 2, 'Yes! Pain that stops your day, or very heavy bleeding, is worth a doctor’s visit. You deserve to feel okay.'],
      ['Search online and wait to see', 1, 'Reading up is fine, but a real doctor can actually help. Don’t wait too long.'],
      ['Decide it’s just normal and put up with it', 0, 'Some discomfort is common — pain that stops your life isn’t something you have to accept.'],
    ] },
    { e: '😶', q: 'Someone jokes that periods are “gross”.', a: [
      ['Calmly say periods are normal and healthy', 2, 'Love that! Normal body stuff deserves zero shame.'],
      ['Ignore it and move on', 1, 'Fair — you don’t owe anyone a lesson. Just don’t let it get under your skin.'],
      ['Laugh along so it’s not awkward', 0, 'Easy to do, but it can make you (and others) feel worse. You’re allowed to not laugh.'],
    ] },
    { e: '🥺', q: 'You feel teary for no clear reason a few days before your period.', a: [
      ['Be gentle with yourself and jot the mood in your log', 2, 'Kind and smart! Logging moods helps you spot your own patterns.'],
      ['Keep busy so you don’t think about it', 1, 'Distraction can help — just let yourself feel things too.'],
      ['Tell yourself you’re overreacting', 0, 'Feelings before a period are really common. You’re not “too much”. 💗'],
    ] },
    { e: '📅', q: 'Your period is a few days later than usual.', a: [
      ['Log it and remember a few days’ difference is common', 2, 'Stress, sleep and travel can shift things. If it’s very late or you could be pregnant, a test or a doctor can tell you more.'],
      ['Worry about it all day', 1, 'Totally understandable! A few days late is usually nothing — and you can always check with a doctor.'],
      ['Stop logging because the app “got it wrong”', 0, 'Estimates get better with more logs — keep going and it learns your rhythm.'],
    ] },
  ],
  partner: [
    { e: '🛋️', q: 'She’s curled up on the sofa with cramps.', a: [
      ['Bring a warm pack and water, and ask what would help', 2, 'Perfect. Asking shows you care — and she knows what she needs best.'],
      ['Leave her alone so she can rest', 1, 'Space can be kind — but check in first. She might want company.'],
      ['Ask if it really hurts that much', 0, 'Ouch. Period pain is real and can be strong. Believe her.'],
    ] },
    { e: '😤', q: 'She snaps at you over something small.', a: [
      ['Stay calm, don’t take it personally, and talk later if needed', 2, 'Steady and kind. She’ll likely appreciate that you didn’t escalate.'],
      ['Go quiet and sulk', 1, 'Understandable, but a calm “you okay?” is better than the silent treatment.'],
      ['Ask if it’s “that time of the month”', 0, 'Classic mistake! It brushes off her feelings — even if her period is on.'],
    ] },
    { e: '🛒', q: 'She asks you to grab period products from the shop.', a: [
      ['Ask which ones she likes, and grab her favourite snack too', 2, 'Gold star! Brands and sizes matter — and the snack is a bonus. 💗'],
      ['Grab whatever’s on the shelf', 1, 'Nice effort, but products differ a lot. A quick text to check saves a second trip.'],
      ['Say it’s too awkward to buy', 0, 'It’s just shopping! Buying pads or tampons is completely normal.'],
    ] },
    { e: '🏠', q: 'She cancels your plans because she feels rough.', a: [
      ['Suggest a cozy night in with her favourite film', 2, 'That’s being a great mate. Plans can wait; comfort can’t.'],
      ['Go out without her and check in later', 1, 'Fair enough — just make sure she knows you’re not annoyed.'],
      ['Make her feel guilty for cancelling', 0, 'Guilt makes a rough day rougher. She didn’t choose to feel bad.'],
    ] },
    { e: '🩺', q: 'Her pain stops her normal day and painkillers don’t help.', a: [
      ['Encourage her to see a doctor, and offer to go with her', 2, 'Yes! Pain that stops her life, or very heavy bleeding, is worth checking. Going together helps.'],
      ['Look it up online and send her links', 1, 'Caring, but a real doctor can actually help. Gently suggest an appointment.'],
      ['Tell her it’s normal and to tough it out', 0, 'Strong pain isn’t something she has to accept. Back her up in getting help.'],
    ] },
    { e: '🍻', q: 'Your friends start joking that periods are gross.', a: [
      ['Say it’s normal and move the chat on', 2, 'Respect. A calm word from a guy changes the room.'],
      ['Stay quiet', 1, 'Not the worst — but a quick “it’s normal, mate” goes a long way.'],
      ['Join in with a joke', 0, 'Easy laugh, but it adds to the shame lots of girls feel. Not a good-mate move.'],
    ] },
    { e: '🌙', q: 'On Day 1 she says she wants some alone time.', a: [
      ['Respect it, leave water and snacks nearby, check in later', 2, 'Spot on. Space plus small care = she feels looked after.'],
      ['Keep asking if she’s sure', 1, 'Coming from love, but she said what she needs. Trust her.'],
      ['Take it personally and get upset', 0, 'It’s not about you — she just needs to recharge.'],
    ] },
    { e: '📅', q: 'Her period is a few days late after a stressful month.', a: [
      ['Stay calm and supportive — cycles can shift with stress', 2, 'Great. If it’s very late or a pregnancy is possible, a test or a doctor can help — and you can do it together.'],
      ['Keep asking whether it’s started yet', 1, 'You care, but constant checking can add stress. Let her bring it up.'],
      ['Blame her for not “keeping track”', 0, 'Cycles vary for lots of reasons. Blame never helps.'],
    ] },
  ],
};

/** Shuffle a copy (Fisher–Yates). */
export function shuffled(list, rnd = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
