// About Simply Made Studio, plus Puffkin's Terms of Use and Privacy Policy.
// Written to match simplymadestudio.net/terms and /privacy (28 Oct 2026).
import { STUDIO } from './config.js';
import { esc, mate } from './ui.js';

const UPDATED = '31 December 2026';
// Contact goes through the feedback page, which opens the person's email app — no address is printed.
const mail = '<a href="#/feedback">the feedback page</a> (it opens your email app with a message to us)';

const PROMISES = [
  ['🚫👤', 'No accounts', 'Open Puffkin and it works. Nothing to sign up for — your settings and entries live on the device you’re using, and a backup file moves them when you want.'],
  ['🚫📣', 'No ads', 'Nothing to sell you, no feed to keep you scrolling, and no brand pays to appear in the Products list.'],
  ['🚫👣', 'No tracking', 'What you log stays on your device. No analytics, no cookies, nothing from anyone else’s servers, and a strict Content Security Policy.'],
  ['✅🧪', 'No guesswork', 'The cycle maths, logging, themes and games are checked by automated tests on every build before anyone relies on them, and every health fact links to its source.'],
];

export function aboutView(main) {
  main.innerHTML = `
  <section class="page legal">
    <div class="page-head"><div><p class="eyebrow">💛 About</p><h1>Made by ${esc(STUDIO.name)}</h1>
      <p>Puffkin is a small, careful app from a one-person studio in ${esc(STUDIO.city)}.</p></div></div>
    <div class="card about-hero stitched">
      <div class="ab-mate">${mate({ expr: 'love', idle: true })}</div>
      <div>
        <h2>Small software that asks for nothing and works beautifully.</h2>
        <p>Puffkin is made with the studio’s promise below: kind, private and simple. Want to know more about ${esc(STUDIO.name)}? Visit the studio’s website.</p>
        <div class="btn-row"><a class="btn" href="${STUDIO.site}" target="_blank" rel="noopener noreferrer">Visit the studio ↗</a><a class="btn ghost" href="#/feedback">Send feedback</a></div>
      </div>
    </div>
    <h2 style="margin-top:22px">The promise</h2>
    <div class="promises">
      ${PROMISES.map(([e, t, d], i) => `<div class="card promise"><span class="pr-num">0${i + 1}</span><span class="pr-emoji" aria-hidden="true">${e}</span><h3>${t}</h3><p>${d}</p></div>`).join('')}
    </div>
    <div class="card soft" style="margin-top:18px">
      <h2>Contact</h2>
      <p>Questions, ideas or something broken? Use ${mail} — your message arrives straight to the studio.</p>
      <p class="small muted">Puffkin version ${esc(STUDIO.version)} · <a href="#/terms">Terms of Use</a> · <a href="#/privacy">Privacy Policy</a> · © 2026 ${esc(STUDIO.name)}, ${esc(STUDIO.city)}</p>
    </div>
  </section>`;
}

const section = (title, body) => `<section><h2>${title}</h2>${body}</section>`;

export function termsView(main) {
  main.innerHTML = `
  <section class="page legal doc">
    <p class="eyebrow">Legal</p>
    <h1>Puffkin Terms of Use</h1>
    <p class="muted">Last updated ${UPDATED}</p>
    ${section('About these terms', `<p>These terms apply to Puffkin, on the web and on Google Play. Puffkin is made by ${esc(STUDIO.name)}, an independent studio based in New South Wales, Australia. By using Puffkin you agree to these terms. If you don’t agree, please don’t use it. These terms work alongside the studio’s general <a href="${STUDIO.site}/terms" target="_blank" rel="noopener noreferrer">Terms of Use</a>; where they differ, these terms apply to Puffkin.</p>`)}
    ${section('What Puffkin is — and isn’t', `<ul>
      <li>Puffkin is a personal period-tracking and wellbeing companion with general health information, games and activities. It is <strong>not a medical device</strong> and does not diagnose, treat or prevent any condition.</li>
      <li>The health guide is general education based on the public-health and clinical sources it links to. It is not personal medical advice. Always talk to a doctor, nurse or pharmacist about your own health.</li>
      <li>Cycle estimates, expected dates, insights and patterns are worked out only from what you enter. They can be wrong. <strong>They must not be used as contraception</strong> or to plan or avoid pregnancy.</li>
      <li><strong>In an emergency, call your local emergency number</strong> (for example 000 in Australia, 999 in the UK, 911 in the US and Canada, 112 in many other countries). Puffkin cannot contact anyone for you.</li>
      <li>Activities and games are for fun and calm. They do not treat any health condition.</li>
    </ul>`)}
    ${section('Who can use Puffkin', '<p>Puffkin is made for general audiences, including teenagers, because it collects nothing from anyone. If you are young, we encourage you to talk with a parent, carer, school nurse or another trusted adult about your health.</p>')}
    ${section('Using Puffkin', '<p>Puffkin is free to use for your own personal purposes. Please don’t use it in a way that breaks the law, harms others, or tries to disrupt the app or the services that host it.</p>')}
    ${section('Products and outside links', '<p>The Products page lists widely available period-product brands by country, with links to official brand websites where we could confirm them. We are not sponsored by or affiliated with any brand, we don’t list prices, and availability changes. Links to other websites take you to services with their own terms and privacy policies.</p>')}
    ${section('Your data', `<p>What you enter is saved on your own device. You are responsible for keeping backups (Settings → Export backup). Uninstalling the app, clearing its storage or clearing your browser data deletes it, and we can’t recover it because we never had it. Our <a href="#/privacy">Privacy Policy</a> explains this in full.</p>`)}
    ${section('Ownership', `<p>Puffkin’s design, characters, writing, the Puffkin name and the ${esc(STUDIO.name)} name and logo belong to ${esc(STUDIO.name)}. Fonts (Fredoka and Nunito, SIL Open Font Licence) and other third-party material belong to their owners and are used under their licences. Health information is summarised from, and credited to, the sources linked in the app.</p>`)}
    ${section('No warranty', '<p>We work hard to make Puffkin accurate and reliable, and test it before each release, but it is provided “as is” and “as available”. To the extent the law allows, we don’t promise that it will be free of errors, always available, or suitable for any particular purpose.</p><p>Nothing in these terms excludes, restricts or changes any right or remedy you have under the Australian Consumer Law or any other law that cannot be excluded.</p>')}
    ${section('Liability', '<p>To the extent the law allows, we are not liable for any loss or damage arising from your use of Puffkin, including loss of data or decisions made using its estimates or information. Where the law allows our liability to be limited but not excluded, it is limited to supplying the service again.</p>')}
    ${section('Governing law', '<p>These terms are governed by the laws of New South Wales, Australia, and you agree to the non-exclusive jurisdiction of its courts.</p>')}
    ${section('Changes to these terms', '<p>We may update these terms. The date at the top shows when they last changed. Continuing to use Puffkin after a change means you accept the updated terms.</p>')}
    ${section('Contact', `<p>Questions about these terms: ${mail}. See also our <a href="#/privacy">Privacy Policy</a>.</p>`)}
  </section>`;
}

export function privacyView(main) {
  main.innerHTML = `
  <section class="page legal doc">
    <p class="eyebrow">Legal</p>
    <h1>Puffkin Privacy Policy</h1>
    <p class="muted">Last updated ${UPDATED}</p>
    ${section('The short version', `<ul>
      <li>Puffkin has no accounts, ads, analytics, cookies or tracking.</li>
      <li>Your period entries, moods, symptoms, notes and settings are saved on your own device, not sent to us.</li>
      <li>We don’t sell, share or receive your personal information.</li>
      <li>If you choose to email us feedback, we receive that email — nothing else.</li>
    </ul>`)}
    ${section('Who we are', `<p>Puffkin is made by ${esc(STUDIO.name)}, an independent studio based in New South Wales, Australia. “We”, “us” and “our” mean ${esc(STUDIO.name)}. Contact: ${mail}. This policy works alongside the studio’s general <a href="${STUDIO.site}/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.</p>`)}
    ${section('Information kept on your device', `<p>Puffkin saves what you enter on the device you are using: in the Android app’s private storage, or in your browser’s local storage on the website. This includes:</p>
      <ul>
        <li>period days and flow, symptoms, moods and notes, and any expected dates you set;</li>
        <li>your settings: chosen vibe, mate and theme options, optional name or nickname, whether you said you’re a girl or a guy (Puffkin then talks about your own period or your partner’s, and picks a matching nickname style; you can skip it), country for the Products page, motion and other preferences;</li>
        <li>game progress, stickers, quiz and Partner Academy scores, and feedback drafts you save.</li>
      </ul>
      <p>This information stays on that device. We cannot see it, and it is not sent to us or anyone else. Health information is sensitive, so please keep your device private: Puffkin has no passcode yet, and anyone who can open your phone, or your browser profile on the website, can open it.</p>
      <p>Uninstalling the app or clearing its storage deletes it. On the website, clearing your browser’s site data deletes it and a private window hides it. Settings → Export backup creates a file you can save wherever you choose; we never receive it. Settings → Delete all my data removes everything Puffkin stored on that phone or in that browser.</p>`)}
    ${section('Things we never ask for', '<p>Puffkin does not ask for your location. The Products page may suggest a country from your device’s time-zone setting; that happens on your device and is never sent anywhere, and you can change it.</p><p>Puffkin does not use the camera, microphone, contacts, or notifications on the web.</p>')}
    ${section('Feedback by email', `<p>The feedback page opens your own email app with your message filled in. Nothing is sent unless you press send in your email app. If you do, we receive your email address and whatever you wrote. We use it only to read your feedback and reply, don’t add you to any list, and delete it when it’s no longer needed. Please don’t include health details you wouldn’t want to share.</p>`)}
    ${section('Offline files', '<p>The Android app has all its files inside it. To work offline, the website stores a copy of its own files (code, styles, fonts) in your browser’s cache. This contains no personal information.</p>')}
    ${section('Hosting', '<p>The web version is hosted by a hosting provider (our web apps are hosted by Vercel Inc.). When your browser downloads Puffkin, the host’s servers receive the technical information any website host receives, such as your IP address, browser type and the time of the request, and may keep it in their logs for security and to run their service. Your entries are never part of these requests. We don’t use these logs to identify anyone. See the <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">Vercel Privacy Policy</a>.</p>')}
    ${section('Links to other sites', '<p>The guide links to health organisations and the Products page links to brand websites. Those sites have their own privacy policies.</p>')}
    ${section('Android app', '<p>The Android app contains the same Puffkin, packaged with all its files inside the app. It follows this policy: no accounts, ads, analytics or tracking, and your information stays on your phone. The app has no internet permission at all, so it can’t contact any server or send your entries anywhere: it only loads the files built into it. It uses vibrate, so your mate can buzz when you touch it (you can turn this off in Settings → Sounds & vibration). It can also show gentle notifications from your mate: a nudge to log the next day of your period (up to Day 7, asking from Day 5 whether it has ended), one self-care tip after you log a period day (it may mention what you logged, such as cramps), a heads-up in the 5 days before your estimated next period, a monthly “are you okay?” if you haven’t opened the app for a month (6 at most), and, if you said you’re a guy, a monthly note about the Partner Academy. Android asks you once whether Puffkin may show notifications. They are worked out and shown entirely on your phone (nothing is sent anywhere), their text is hidden on a locked screen, and you can switch them all off in Settings → Gentle notifications. To keep them after a restart, the app is also allowed to start when the phone boots, and to wake briefly when one is due. Links you tap (such as sources or brand websites) open in your own browser. Your entries are excluded from Android’s cloud and device-transfer backups, so they don’t leave your phone — use Export backup if you want a copy. Google Play handles downloads and updates under Google’s own privacy policy.</p>')}
    ${section('Sounds', '<p>Puffkin’s sound effects are generated on your device. There are no audio files, nothing is downloaded, and Puffkin never uses the microphone. You can turn sounds off or adjust them in Settings → Sounds.</p>')}
    ${section('Your rights', `<p>Because we don’t collect personal information through Puffkin, we have nothing about you to show, correct or delete, except emails you send us. You can ask about those, or about anything in this policy, at ${mail}. We aim to handle information in line with the Australian Privacy Principles. If you’re unhappy with our response, you can contact the Office of the Australian Information Commissioner at <a href="https://www.oaic.gov.au/" target="_blank" rel="noopener noreferrer">oaic.gov.au</a>.</p>`)}
    ${section('Changes to this policy', '<p>If the way Puffkin handles information changes, we will update this page and the date at the top before the change takes effect. Any change that would involve collecting personal information would be shown clearly in the app first.</p>')}
  </section>`;
}
