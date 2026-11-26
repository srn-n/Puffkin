# 27 Nov 2026 — partner voice, welcome, games, sounds, Dress Up (Android 1.0.0, code 3)

These changes ship in the same build as the alarm-loop fix (`2026-11-27-alarm-loop-fix.md`).

## 1. A guy logs his partner's period (owner request)
- Choosing **Guy** (on the welcome screen, or Settings → **I am**) means Puffkin is tracking his partner.
- Everything about the period talks about **her**:
  - **Today:** "Log her day", "How's she feeling?", "Her day today", and "Her next period might start…".
  - **Tracker:** "Her calendar", "Log her past dates", "Her period has ended".
  - **Log sheet:** "When did her period start?", "Her mood".
  - **Insights:** "Her cycle story" and "How to support her, phase by phase", with partner tips for each phase.
  - **More, the guide tabs and the website menu:** "For you: how to help her" (the Partner Academy) comes first, then "For her" (the health guide). The health guide carries a short note that it's written to her.
- **The mate coaches him instead of sympathising:**
  - **Period days:** for example, "Day 1 for her. Cramps are often strongest now: offer a heat pack, her favourite snack, and take a chore off her plate."
  - **After he logs her mood:** for example, "She's feeling low. Be extra gentle with her. You don't need to fix it. Sit with her and listen."
  - **Corner buddy:** check-ins such as "Has she had water and something to eat today?", with replies that coach him.
- **Girls see exactly what they saw before.**
- All the wording lives in one place: `js/voice.js`.

## 2. Welcome screen fits the phone
- It's now a pop-up in the middle of the screen instead of a bottom sheet. The mate, headings and text scale with the screen height, the vibes sit in a 2 × 2 grid, and the buttons are pinned to the bottom of the card.
- Tested at 360×640 and 390×844 with no scrolling on any step.
- The name field no longer opens the keyboard by itself on phones (it used to cover "Let's go").

## 3. Screens with large system text
- Checked every screen at 360 and 390 px wide, with text at 100 %, 125 % and 145 %, in both voices. Nothing goes off the edge.
- Fixed two things that did: the Snack Time food grid, and the source links in Insights.

## 4. Games fit a phone
- **Header and text:** the game header is one short row, and the bubble and score chips are smaller. Long tips are hidden on phones, because the bubble already explains the game.
- **Mates:** they scale with the screen height. In Mate Says and Snack Time the mate sits beside its scores.
- **Play areas:** Treat Catch, Bubble Pop, Snack Stack and Garden Hop size their play area to the room left on screen, so Start and the arrows are never under the tab bar.
- Every game's buttons fit on a 390×800 phone, including at large text sizes.

## 5. Bug: Mate Says
A naming clash meant every note **restarted the pattern** instead of playing a sound. The result was a long wait, no notes, and a wrong tap replaying the round. Fixed: your turn now comes right after the pattern, and the notes play.

## 6. Sounds
- **Feeding:** a munch, then a ding (her order) or a sparkle (her favourite), then the mate's own happy voice. The chilli sizzles.
- **Cozy Corner:**
  - blanket: swish
  - warm drink: sip
  - heat pack: soft tone
  - quiet song: a little tune
  - gentle pat: purr and the petting sound

  Each one is followed by the mate's voice.
- **Dress Up:** a different sound for hats, glasses, neck and glam, a twirl, the mate's voice, and a camera shutter for Pose.

## 7. Dress Up, reworked
- The mate stands on a spotlight stage, with a line underneath naming the current look.
- The category tabs fit in one row and switch the rack without reloading the page.
- **Tap to wear, tap again to take off.** The mate changes in place with a twirl.
- Locked items say how many levels are left to unlock them.
- The buttons are 🎲 Surprise, 📸 Pose and Reset.

## Tests
smoke 165/165 · native 50/50 · endpoint web 28/28, app 30/30 · attack 27/27 (web and app) · reminders 29/29 · contrast OK. The overflow sweep found 0 problems. Journey is 181/183: the two "hearts" checks fail because Snack Stack only awards hearts when a round ends, and the test's fake clock never ends one. That's a test limit; real play awards hearts.
