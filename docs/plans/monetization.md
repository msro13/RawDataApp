# Plan: earning from Fly the Bus (proposed, not yet approved)

**Status:** proposed on 14 Nov 2026 and refreshed against `main` at 7adbb91 (build 3.1) on 9 Dec 2026. Saved for review at the user's request ("save the plan as a document"). Nothing is built from it until the user approves it. This is a living document: when a decision changes, update it here.

## Context

**Where the app stands.** Fly the Bus 3.1 (Land A320 and Raw Data Flight before that) is in TestFlight with internal testers and an External group. It has never been through App Review, and it is free. It already has:

- **Flying:**
  - an A320 hand-flying game, with wind, gusts, turbulence, a ceiling and a 3D windshield on Malé's runway 36;
  - autoland, a rudder and an FCU on the glareshield.
- **Scoring:**
  - a scored debrief after every approach (the stabilisation gate, the PM's callouts, the minimum, the touchdown);
  - the Logbook.
- **Social:**
  - the Challenge, a landing from 400 ft;
  - its ranking for signed-in pilots: Clerk accounts on a Cloudflare Worker with D1.
- **Memory items:**
  - seven drills (windshear, TCAS, loss of braking, EGPWS, the GPWS cautions, stall recovery, unreliable speed), each with a scored debrief;
  - surprise failures;
  - memory-item flashcards.
- **Procedures:** A350 Task Sharing, with Practice, Quiz, the user's own procedures and Progress.
- **Web:** a web build at raw-data.expo.app.

**What is missing.** The app takes no money: there are no in-app purchases and no paid tier.

**Decisions from the Q&A of 14 Nov 2026:**

| Topic | Decision |
|---|---|
| Customer | Type-rating students and A320 line pilots (LPC/OPC and recurrent prep, keeping manual-flying skills current). |
| Model | Freemium, with monthly and annual subscriptions and a lifetime purchase. |
| Channel | The App Store first, through in-app purchases. Apple is merchant of record and handles VAT and sales tax. |
| Source content | The user states that every source (FCOM, FCTM, QRH, charts, cockpit posters) has cleared the derived content, so it stays in the paid app. This would replace the "App Store release" row's rule in `docs/plans/a320-sim-session.md` that the Airbus-derived content goes before App Review. That row is changed only when this plan is approved. |

**Market anchors** (App Store snapshots, 14 Nov 2026):

| App | Price |
|---|---|
| A320 Memory Items Trainer | $69.99/yr |
| A320 EXPLAINAIR | €69.99/yr |
| A320 FMS Trainer | $199.99/yr |
| iAIRBUS A320 Type Rating Prep | $34.99 one-time |
| Infinite Flight Pro | $79.99/yr |

None of them lets a pilot *fly* the memory items and raw-data approaches and get a scored debrief. Fly the Bus already does both. That is the wedge.

## Offer

| | Free | Pro |
|---|---|---|
| Challenge and ranking | Everything: the hook, and the reason to sign in | Everything |
| Approaches (Setup) | Any distance and intercept; calm or light wind; clear weather | The full Setup: wind, gusts, turbulence, ceiling and visibility; surprise failures |
| Approach debrief | The grade and the touchdown | The full debrief: the gate, the callouts, the minimum, the touchdown |
| Logbook | The last 10 entries | The full history |
| Memory-item drills | One drill (TCAS) | All seven, each with its debrief |
| Flashcards | 3 cards | Every card, Learn and Test |
| Procedures (Task Sharing) | Browse | Practice, Quiz, the editor ("your airline's SOPs"), Progress |
| Coming next (take-off failures, A320 procedures, the Jump-seat session) | – | Included |

- **Prices:** €9.99 a month, €49.99 a year with a 7-day free trial, €99.99 lifetime.
- **Commission:** Apple takes 15% through the Small Business Program.
- **Launch offer:** the lifetime purchase at €79.99 for the first 30 days ("founding pilot").
- **Beta testers:** a year of Pro free through Apple offer codes, as thanks and in return for the first reviews.

## Roadmap

### Before launch: prerequisites (mostly the user's)

1. **App Store Connect:**
   - sign the Paid Applications Agreement;
   - add banking and tax details;
   - enrol in the Small Business Program;
   - create a subscription group `pro` (monthly, and annual with a 7-day free trial) and a non-consumable `pro_lifetime`.
2. **RevenueCat:** create an account (free up to $2.5k of monthly tracked revenue, then 1%), with the entitlement `pro` and an offering with the three products. The public iOS SDK key is not a secret.
3. **Clerk production instance.** Already a pre-launch item in the "Accounts" row: a domain, our own Google OAuth client IDs, the Sign in with Apple key and a Services ID.
4. **Rights:**
   - File the written clearances privately; App Review can ask for proof of rights (Guideline 5.2).
   - Make sure they cover commercial distribution and the trademarks "Airbus", "A320" and "A350".
   - **The name and the domain:** "Fly the Bus" alludes to Airbus, and the support domain `flyairbus.app` contains the mark. Either the clearance covers them, or move to a domain without "airbus" before money is taken under it.
5. **The code:**
   - make the repository private;
   - replace the MIT `LICENSE` with "All rights reserved". Today anyone may legally clone and resell the app.
6. **EAS:** the Free plan's 15 iOS builds a month ran out in November. Take a paid plan for release months.
7. **Personal and legal:** check your airline's outside-business policy, if you fly for one. Register the activity for income tax.

### Release "Pro": the next version with native code, about 2 weeks

1. **Purchases**
   - Install `react-native-purchases` and `expo-store-review`, after `npx expo install --fix`, as `CLAUDE.md` asks before a native module.
   - `components/pro/`:
     - `purchases.ts` (iOS), with web and Android stubs that are always free;
     - `useEntitlement.ts`: an external store with the last entitlement cached through `components/storage/textStore.ts`, for offline launches;
     - `features.ts`: the one table of what is Pro;
     - a lock and gate component.
   - Accounts:
     - Signed in, RevenueCat's app user ID is the Clerk user ID (`Purchases.logIn`, in a sync component beside `components/account/AccountNameSync.tsx`), so Pro follows the pilot across devices.
     - Signed out, it is anonymous.
     - A purchase never requires signing in (App Review 5.1.1).
2. **Paywall:** `app/paywall.tsx`, a modal dark sheet (`Sheet.tsx`, the `HOME` palette, an iOS glass twin). It shows:
   - the three plans;
   - the trial and renewal terms;
   - Restore Purchases;
   - the Terms (Apple's standard EULA) and the privacy policy (Guideline 3.1.2).
3. **Gates on what exists**
   - Setup (`components/flightgame/setup/SetupSheet.tsx`, `choices.ts`, `saved.ts`): a saved Pro choice falls back to a free one when Pro lapses.
   - Drills (`app/memoryitems.tsx`): the gate lives in the app; the catalog in `sim/failures` is untouched.
   - Flashcards (`app/flashcards.tsx`).
   - Debrief detail (`components/flightgame/debrief/DebriefCard.tsx`, `app/debrief.tsx`).
   - Logbook (`components/flightgame/logbook/logbook.ts`).
   - Procedures (`app/(tabs)/procedures.tsx`, `app/tasksharing/*`).
   - Profile: Pro status, Restore and Manage subscription.
   - Home: a Pro tile.
4. **Review prompt:** after a Butter landing or a passed drill, at most three times a year.
5. **Compliance and the listing**
   - The privacy and support pages: purchases go through Apple, and RevenueCat holds the purchase history.
   - The App Privacy label.
   - Listing screenshots: the Challenge, a drill, the debrief.
   - Keywords: A320, type rating, memory items, raw data, ILS, LPC, OPC, manual flying.
6. **Web:** raw-data.expo.app stays a free demo, with Pro locked and a link to the App Store.
7. **Submit for App Review:** the first App Store release.

### Months 1–3

- **A320 procedures:** A320 Task Sharing from `docs/extracts/sop`. Procedures is A350 only today.
- **A take-off start, with the failures that wait for it:**
  - EMER DESCENT;
  - STALL WARNING AT LIFT-OFF;
  - take-off windshear;
  - an engine failure, now that the A320 has a rudder.
- **Study library:** an in-app reader for `docs/guide/a320-fo-session` and `docs/guide/a320-lpc`.
- **A share card for a landing** ("1.04 g, Butter") from the Challenge's report, so the ranking spreads by word of mouth.
- **Google Play,** with the same RevenueCat products.

### Months 3–12

- **The Jump-seat session:** the EGKK→EGSS session, as Pro content on iPad and desktop.
- **B2B for type-rating centres and airlines:**
  - their SOPs through the existing procedures overrides;
  - offer codes for cohorts;
  - an instructor's view of the Logbook on the Worker and D1, through Clerk organisations.
- **Web subscriptions** through Stripe, tied to the Clerk account.
- **Ranking seasons and airline leagues.**

## Distribution

- **Seeding the first reviews:** the beta testers, given Pro and asked for reviews.
- **Built-in reach:** the Challenge's ranking and the share card.
- **People you know:**
  - crew rooms and type-rating course groups;
  - TRIs and SFIs, with offer codes for referrals.
- **Online communities:** PPRuNe, r/flying, r/aviation, Airbus pilot groups on Facebook and LinkedIn.
- **Video:** 15–30-second clips of a drill, or a Butter landing in a gusty crosswind.
- **Measure** in RevenueCat: downloads → trial starts → paid; churn.
  - Illustrative target: 1,500 downloads a month at 4% paid ≈ 60 payers a month, about €2.5–3k a month in new net revenue, with renewals adding up on top.
  - Fixed costs stay low: Apple's $99 a year, the EAS plan, Clerk, RevenueCat above its free band, and Cloudflare's Workers and D1.

## Decisions to take at review

- The free/Pro split.
- The prices.
- Replacing the "App Store release" row's IP rule.
- The name and domain trademark question.
- When to move Clerk to its production instance.

## Verification (once built)

- `npm run test:sim`, `npm run test:app` and `npm run test:server`, plus lint and types: the GitHub Actions checks on every pull request.
- The Expo web preview: demo mode with the Pro features locked.
- A TestFlight build, **on the user's request only**, tested with StoreKit sandbox accounts:
  - buy each plan, and see the trial start;
  - restore after a reinstall and on a second device signed in to the same account;
  - let a renewal expire: Pro locks again and saved choices fall back;
  - launch offline: the cached entitlement holds.
- App Review checklist:
  - Restore is present;
  - the subscription terms are on the paywall;
  - the EULA and privacy links work;
  - there is no login wall;
  - the clearances are ready to show if asked.

## Sources

- [A320 Memory Items Trainer](https://apps.apple.com/us/app/id1130919893)
- [iAIRBUS A320 Type Rating Prep](https://apps.apple.com/us/app/id1500107217)
- [A320Q](https://apps.apple.com/us/app/a320q/id6446994991?l=ko)
- [A320 FMS Trainer](https://apps.apple.com/app/id6743235055)
- [A320 EXPLAINAIR](https://appgoblin.info/apps/6738329093)
- [Infinite Flight Simulator](https://apps.apple.com/us/app/id471341991)
