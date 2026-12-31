// Health guide content. Plain-language summaries written for Puffkin,
// each tied to the public-health / clinical sources it is based on.
// Dates are the review/update dates shown on each source page when checked
// on 1 Nov 2026. Re-check sources before each release.

export const SOURCES = {
  nhsPeriods: { org: 'NHS (UK)', title: 'Periods', url: 'https://www.nhs.uk/conditions/periods/', date: 'Page last reviewed 5 Jan 2023' },
  nhsPain: { org: 'NHS (UK)', title: 'Period pain', url: 'https://www.nhs.uk/symptoms/period-pain/', date: 'Page last reviewed 18 Mar 2026' },
  nhsHeavy: { org: 'NHS (UK)', title: 'Heavy periods', url: 'https://www.nhs.uk/conditions/heavy-periods/', date: 'Page last reviewed 19 Sep 2024' },
  nhsMissed: { org: 'NHS (UK)', title: 'Missed or late periods', url: 'https://www.nhs.uk/symptoms/missed-or-late-periods/', date: 'Page last reviewed 12 Jun 2026' },
  nhsTSS: { org: 'NHS (UK)', title: 'Toxic shock syndrome', url: 'https://www.nhs.uk/conditions/toxic-shock-syndrome/', date: 'Page last reviewed 6 Jun 2023' },
  nhsEctopic: { org: 'NHS (UK)', title: 'Ectopic pregnancy – symptoms', url: 'https://www.nhs.uk/conditions/ectopic-pregnancy/symptoms/', date: 'Page last reviewed 23 Aug 2022' },
  acogPain: { org: 'ACOG (US)', title: 'Painful Periods (FAQ)', url: 'https://www.acog.org/womens-health/faqs/painful-periods', date: 'Last reviewed May 2026' },
  acogHeavy: { org: 'ACOG (US)', title: 'Heavy Menstrual Bleeding (FAQ)', url: 'https://www.acog.org/womens-health/faqs/heavy-menstrual-bleeding', date: 'Last reviewed May 2026' },
  owhPMS: { org: 'Office on Women’s Health, HHS (US)', title: 'Premenstrual syndrome (PMS)', url: 'https://womenshealth.gov/menstrual-cycle/premenstrual-syndrome', date: 'Page last updated 26 Sep 2025' },
  owhPMDD: { org: 'Office on Women’s Health, HHS (US)', title: 'Premenstrual dysphoric disorder (PMDD)', url: 'https://womenshealth.gov/menstrual-cycle/premenstrual-syndrome/premenstrual-dysphoric-disorder-pmdd', date: 'Page last updated 26 Sep 2025' },
  hdPain: { org: 'healthdirect (Australia)', title: 'Painful periods (dysmenorrhoea)', url: 'https://www.healthdirect.gov.au/conditions/female-health/painful-periods', date: 'Last reviewed Mar 2026' },
  hdHeavy: { org: 'healthdirect (Australia)', title: 'Heavy periods', url: 'https://www.healthdirect.gov.au/symptoms/heavy-periods', date: 'Last reviewed Mar 2026' },
  // emergency numbers (emergency.js)
  fcdo: { org: 'GOV.UK (FCDO)', title: 'Foreign travel advice: emergency services, country by country', url: 'https://www.gov.uk/foreign-travel-advice', date: 'All country pages checked 31 Dec 2026' },
  suwaSeriya: { org: '1990 Suwa Seriya Foundation (Sri Lanka)', title: 'Free ambulance service', url: 'https://www.1990.lk/about-us/', date: 'Checked 26 Dec 2026' },
  bdChild: { org: 'The Daily Star (Bangladesh)', title: 'Child Helpline 1098, run by the Department of Social Services', url: 'https://www.thedailystar.net/news/bangladesh/news/1098-helpline-godsend-children-distress-3191081', date: 'Checked 26 Dec 2026' },
  bd109: { org: 'Prothom Alo (Bangladesh)', title: 'National helpline 109 for women and children', url: 'https://en.prothomalo.com/bangladesh/coronavirus-where-to-call-if-you-need-emergency-services', date: 'Checked 26 Dec 2026' },
  bdKPR: { org: 'LifeLine International', title: 'Kaan Pete Roi, Bangladesh', url: 'https://lifeline-international.com/member/bangladesh/', date: 'Checked 26 Dec 2026' },
};

// icon keys map to small illustrations drawn in app.js
export const TOPICS = [
  {
    id: 'expect',
    icon: 'drop',
    title: 'What a period can be like',
    tag: 'Basics',
    short: 'Cycle and period lengths vary a lot from person to person — and month to month.',
    points: [
      'A period is the part of the menstrual cycle when blood and tissue from the womb (uterus) lining leave the body through the vagina.',
      'Many people bleed about every 28 days, but anywhere from roughly every 21 to 35 days is common.',
      'Bleeding often lasts 2 to 7 days — about 5 on average — and is usually heaviest in the first 2 days.',
      'Blood can look bright red on heavier days and pink or brown on lighter days.',
    ],
    more: [
      'Over a whole period, people typically lose around 20–90 ml of blood (about 1 to 5 tablespoons), though some bleed more.',
      'Periods usually start around age 12, but earlier or later is common. It can take a few years for cycles to settle, and most people have more regular periods by their late teens.',
      'Pads, tampons, menstrual cups and period underwear are all options. Choosing what feels comfortable is a personal decision.',
      'Periods can change over time. A change doesn’t always mean something is wrong, but it’s worth mentioning to a doctor or nurse.',
    ],
    advice: [
      'Bleeding between periods, after sex, or after menopause should be checked by a doctor.',
    ],
    sources: ['nhsPeriods', 'nhsMissed'],
  },
  {
    id: 'cramps',
    icon: 'cramp',
    title: 'Cramps & tummy aches',
    tag: 'Pain',
    quiet: true,
    short: 'Period pain is common, but pain that stops your normal life deserves attention.',
    points: [
      'Period pain often happens just before or at the start of a period, when the muscles of the womb tighten.',
      'It can feel like a sharp pain or a dull ache in the tummy, and may spread to the lower back and thighs.',
      'It commonly lasts up to about 3 days. Some people also have nausea, headaches or loose stools.',
    ],
    more: [
      'Sometimes painful periods are linked to a condition such as endometriosis, adenomyosis, fibroids or a pelvic infection. Pain caused by a condition may get worse over time.',
      'An IUD (coil) can also cause period pain, especially in the first months after it’s fitted.',
      'You deserve to be listened to. If you don’t feel your concerns are taken seriously, it’s okay to ask for a second opinion or see a different doctor.',
    ],
    advice: [
      'Pain that stops you going to school, work or your usual activities.',
      'Periods that become more painful, heavier or irregular, or pain that feels different or lasts longer than it used to.',
      'Pain between periods, during sex, or when peeing or pooing.',
    ],
    sources: ['nhsPain', 'acogPain', 'hdPain'],
  },
  {
    id: 'comfort',
    icon: 'warm',
    title: 'Comfort ideas some people try',
    tag: 'Comfort',
    quiet: true,
    short: 'Different things help different people. None of these is guaranteed to work.',
    points: [
      'Warmth: a warm bath or shower, or a heat pad or hot-water bottle wrapped in a towel on the tummy or lower back.',
      'Gentle movement such as walking, yoga, swimming or cycling — and regular activity across the month.',
      'Gently massaging the tummy and lower back.',
      'Extra rest and sleep, especially just before and during a period.',
    ],
    more: [
      'Over-the-counter pain relief such as ibuprofen or paracetamol is commonly used. Always follow the label, and ask a pharmacist or doctor which medicine and dose are right for your age, your health, and any other medicines you take. Medicine names and rules differ between countries.',
      'Cutting down on alcohol and not smoking may also help with period pain.',
      'If these don’t help enough, a doctor can talk through other options. There are treatments that need a prescription.',
    ],
    advice: [
      'If pain is severe or worse than usual and pain relief hasn’t helped, get urgent advice (see “Get help now”).',
    ],
    sources: ['nhsPain', 'acogPain'],
  },
  {
    id: 'mood',
    icon: 'heart',
    title: 'Mood & feelings',
    tag: 'Feelings',
    short: 'Feeling different before a period is common. Feeling very low is not something to push through alone.',
    points: [
      'In the week or two before a period, hormone changes can bring premenstrual symptoms (PMS).',
      'These can include feeling irritable, tense or anxious, sad or teary, mood swings, tiredness, sleep or appetite changes, and trouble concentrating.',
      'Symptoms often ease once a period starts or within a few days.',
    ],
    more: [
      'Some people find regular physical activity, enough sleep, and healthy ways to handle stress — talking with friends, journaling, yoga or meditation — make PMS easier.',
      'Premenstrual dysphoric disorder (PMDD) is a more severe condition. It can cause severe depression, irritability, anxiety or panic attacks before a period. It is treatable, and a doctor can help.',
      'Not everyone gets PMS, and what you feel is valid either way.',
    ],
    advice: [
      'Talk to a doctor or nurse if mood symptoms bother you or affect your daily life, school, work or relationships.',
      'If you have thoughts of harming yourself or that life isn’t worth living, please reach out right now — contact your local emergency number or a crisis line where you live.',
    ],
    sources: ['owhPMS', 'owhPMDD', 'nhsPeriods'],
  },
  {
    id: 'heavy',
    icon: 'drops',
    title: 'Is my bleeding heavy?',
    tag: 'Bleeding',
    quiet: true,
    short: 'Heavy periods are common — and treatable. They’re worth talking about.',
    points: [
      'Needing to change a pad or tampon every 1–2 hours, or soaking through one or more every hour for several hours.',
      'Needing two products at once (like a pad and a tampon), or changing during the night.',
      'Bleeding that lasts more than about 7 days.',
      'Passing clots larger than about 2.5 cm (roughly the size of a large coin), or bleeding through clothes or bedding.',
    ],
    more: [
      'Heavy periods can make you feel very tired or short of breath, and can lead to low iron (iron-deficiency anaemia).',
      'There are many possible causes, including hormone changes, fibroids, polyps, endometriosis, adenomyosis, bleeding disorders and some medicines. Often no cause is found — treatment can still help.',
      'Definitions vary slightly by country: for example, some Australian guidance uses more than 8 days.',
      'Keeping a record of dates, how long bleeding lasts and how heavy it is can be helpful to bring to an appointment.',
    ],
    advice: [
      'See a doctor if heavy periods affect your life, you’ve had them for some time, or you feel tired, dizzy or short of breath.',
      'Bleeding that is suddenly much heavier than usual, or heavy bleeding with dizziness or weakness, needs urgent care.',
    ],
    sources: ['nhsHeavy', 'acogHeavy', 'hdHeavy'],
  },
  {
    id: 'late',
    icon: 'moon',
    title: 'Late, early or missed periods',
    tag: 'Timing',
    short: 'Periods can arrive early or late. Puffkin can’t tell why — but here’s what’s known.',
    points: [
      'The gap between periods can vary each time. Coming a few days early or late happens to many people.',
      'Common causes of a late or missed period include pregnancy, stress, sudden weight loss, being overweight, doing a lot of exercise, some hormonal contraception, and breastfeeding.',
      'Perimenopause (usually between 45 and 55) and conditions such as PCOS can also change timing.',
    ],
    more: [
      'If there’s any chance you could be pregnant, a pregnancy test can help you find out.',
      'Some medical conditions, such as thyroid problems or diabetes, can affect periods too.',
      'Puffkin’s estimates are based only on dates you log. They can’t detect pregnancy or a health condition, and they can’t be used as contraception.',
    ],
    advice: [
      'You’ve missed 3 periods in a row, or your periods have become irregular.',
      'Your periods haven’t started by age 15.',
      'You’ve missed a period and have other changes such as weight change, tiredness, new facial hair growth, or very dry or oily skin.',
    ],
    sources: ['nhsMissed', 'nhsPeriods'],
  },
];

export const URGENT = {
  emergency: [
    'Sudden, sharp and intense pain in your tummy — especially if you could be pregnant — or feeling very dizzy or fainting.',
    'You use tampons or a menstrual cup and feel suddenly very unwell: a high temperature, flu-like aches, a rash that feels like sandpaper, vomiting or diarrhoea, dizziness or confusion. Remove the tampon or cup and get help straight away. Confusion, trouble breathing, or blue, grey, pale or blotchy skin is an emergency.',
    'Very heavy bleeding with dizziness or weakness, or bleeding that is suddenly much heavier than usual.',
  ],
  sameDay: [
    'Period or pelvic pain that is severe or worse than usual, and pain relief hasn’t helped.',
    'Thoughts of harming yourself — please contact a crisis line or emergency services now. You don’t have to wait for things to get worse.',
  ],
  // the numbers themselves live in emergency.js
  sources: ['nhsEctopic', 'nhsTSS', 'hdHeavy', 'nhsPain', 'owhPMDD', 'fcdo', 'suwaSeriya', 'bdChild', 'bd109', 'bdKPR'],
};

// "Myth or fact?" quiz — each answer is based on the sources above.
export const QUIZ = [
  { q: 'Every menstrual cycle is exactly 28 days.', fact: false, why: 'Anywhere from about 21 to 35 days is common, and cycles can vary month to month.', src: 'nhsPeriods' },
  { q: 'A tampon can get lost inside your body.', fact: false, why: 'It can’t — the vagina holds it in place, and the string lets you remove it.', src: 'nhsPeriods' },
  { q: 'Warmth, like a wrapped hot-water bottle, is something many people use for cramps.', fact: true, why: 'Warm baths, heat pads and hot-water bottles are common comfort ideas.', src: 'nhsPain' },
  { q: 'Period pain that stops you going to school or work is worth seeing a doctor about.', fact: true, why: 'Pain that disrupts daily life deserves attention — there are treatments that can help.', src: 'hdPain' },
  { q: 'Heavy periods can lead to low iron.', fact: true, why: 'Heavy bleeding can cause iron-deficiency anaemia, which may make you tired or short of breath.', src: 'acogHeavy' },
  { q: 'Period-tracker estimates can be used as birth control.', fact: false, why: 'Fertile days are hard to pin down and sperm can survive up to 7 days. Trackers like Puffkin can’t prevent pregnancy.', src: 'nhsPeriods' },
  { q: 'PMS feelings often ease once a period starts.', fact: true, why: 'Premenstrual symptoms usually improve when the period starts and fade a few days later.', src: 'nhsPeriods' },
  { q: 'Most people lose more than a litre of blood during a period.', fact: false, why: 'It’s usually about 20–90 ml in total — roughly 1 to 5 tablespoons — though some people bleed more.', src: 'nhsPeriods' },
  { q: 'Bleeding between periods or after sex should be checked by a doctor.', fact: true, why: 'Bleeding between periods, after sex, or after menopause needs to be checked.', src: 'nhsPeriods' },
  { q: 'Periods usually start around age 12, but earlier or later is common.', fact: true, why: 'Around 12 is typical, and a delay in starting isn’t usually a cause for concern.', src: 'nhsPeriods' },
  { q: 'Gentle exercise like walking, swimming or yoga may help ease period pain.', fact: true, why: 'Gentle exercise is one of the things people can try to ease period pain.', src: 'nhsPain' },
  { q: 'Stress can make a period late.', fact: true, why: 'Stress is one of the common causes of a late or missed period.', src: 'nhsMissed' },
  { q: 'Heavy periods are always normal and never worth checking.', fact: false, why: 'Heavy periods can be treated — see a doctor if they affect your life or you’ve had them for a while.', src: 'nhsHeavy' },
  { q: 'Missing 3 periods in a row is worth checking with a doctor.', fact: true, why: 'See a doctor if you’ve missed your period 3 times in a row.', src: 'nhsMissed' },
  { q: 'Toxic shock syndrome is rare but serious — if you feel suddenly very unwell using a tampon or cup, remove it and get help.', fact: true, why: 'TSS is rare but life-threatening and needs urgent treatment.', src: 'nhsTSS' },
];

// A short, friendly tip from the mate for each topic (summarising the topic, not new advice).
export const TIPS = {
  expect: 'Everyone’s “normal” is a bit different — logging helps you learn yours. 📒',
  cramps: 'You never have to “just put up with” pain that stops your day. 💛',
  comfort: 'Try one small comfort at a time and notice what helps you. 🧸',
  mood: 'Feelings are allowed. If they get very heavy, please reach out. 🫂',
  heavy: 'Changing every 1–2 hours or flooding through? That’s worth a chat with a doctor. 💧',
  late: 'Early, late, skipped — tracking helps you spot patterns to talk about. 🌙',
};
