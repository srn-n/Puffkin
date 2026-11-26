// Who Puffkin is talking to (Notion, 27 Nov 2026).
// A girl logs her own period: Puffkin says "you / your period", and the mate sympathises with her.
// A guy (Settings → "I am" → Guy, or the welcome screen) logs his partner's period: Puffkin says
// "she / her period", and the mate coaches him on how to support and comfort her.
// Every piece of period wording that changes goes through here, so both voices stay in step.
import { store } from './store.js';

/** True when the person using Puffkin is a guy tracking his partner. */
export const forHer = () => store.get().settings.gender === 'male';

/** Pick the girl's wording or the partner's wording. */
export const say = (you, partner) => (forHer() ? partner : you);

/** Short words that change: your/her, you/she, you're/she's … */
export const W = {
  get your() { return say('your', 'her'); },
  get Your() { return say('Your', 'Her'); },
  get you() { return say('you', 'she'); },
  get You() { return say('You', 'She'); },
  get youre() { return say('you’re', 'she’s'); },
  get yourself() { return say('yourself', 'herself'); },
};

/** Button labels used on Today, Tracker and the log sheet. */
export const logLabel = (logged) => (logged ? say('Edit today’s log', 'Edit her log') : say('Log today', 'Log her day'));
export const logShort = (logged) => (logged ? say('Edit today', 'Edit her day') : say('Log today', 'Log her day'));
export const pastLabel = () => say('Log past dates', 'Log her past dates');
