# App Store Connect: App Privacy answers

Drafted 13 Dec 2026 to match the privacy policy (`app/privacy.tsx`) and the
code on `main` that day. App Store Connect → the app → **App Privacy**. Change
this file and the policy together.

## Privacy Policy URL

`https://runway35.com/privacy`. Support URL (on the version's page, not App
Privacy): `https://runway35.com/support`. Terms of use, for the App
Description or a custom EULA if wanted: `https://runway35.com/terms`. Marketing
URL (optional): `https://runway35.com`, the web version.

The old `raw-data.expo.app` was the previous Expo project's EAS Hosting; it
does not update any more and must not stay in the listing.

## Data collection

**Do you or your third-party partners collect data from this app?** Yes.

Apple counts data as collected when it leaves the device and is kept longer
than it takes to answer the request. The answers below are what the app, our
server (Cloudflare Worker `raw-data-api` and D1) and its providers (Clerk,
Anthropic, ElevenLabs, Expo) keep.

| Data type (ASC category) | Why it is collected | Purposes | Linked to the user | Tracking |
| --- | --- | --- | --- | --- |
| Contact Info → **Email Address** | Sign in with Apple or Google: Clerk and our `accounts` table keep it (may be Apple's relay address) | App Functionality | Yes | No |
| Contact Info → **Name** | First and last name that Apple or Google share at sign-in, on Clerk and in `accounts` | App Functionality | Yes | No |
| User Content → **Photos or Videos** | The profile photo, kept on the Clerk account when signed in | App Functionality | Yes | No |
| User Content → **Gameplay Content** | Challenge and Daily bests, weekly and crew entries, winner badges, shared scenarios saved to crew boards, and the replays a signed-in pilot chooses to save (`replays`) | App Functionality | Yes | No |
| User Content → **Other User Content** | Crew names and membership, plus interview answers sent to Anthropic with our account ID | App Functionality | Yes | No |
| Identifiers → **User ID** | Our account ID, Clerk's user ID, and the username shown on the rankings | App Functionality | Yes | No |
| Identifiers → **Device ID** | The iPhone's identifierForVendor, linked to the account at sign-in; also expo-updates' installation ID, which Expo says to declare | App Functionality, Analytics | Yes | No |
| Usage Data → **Product Interaction** | Interview turns and voice characters per account per day, for the daily limits (`interview_usage`, `interview_voice_usage`) | App Functionality | Yes | No |
| Usage Data → **Product Interaction** (the same type, one more purpose) | Daily totals of challenges sent, opened, flown and answered (`invite_counts`, 21 Dec 2026): a day, a step and a number, no account, device or address | Analytics | No | No |
| User Content → **Gameplay Content** (the same type, not linked) | The landing behind a shared link (`shared_landings`, 23 Dec 2026): the touchdown’s figures, the replay and the weather, no account, name or device, until the link expires, 30 days at most | App Functionality | No | No |
| Diagnostics → **Crash Data** | expo-updates sends Expo the failed update's ID and launch error | App Functionality | No | No |

The 3.2 release also adds user-directed links, image and video export, a local personal best replay and an optional device reminder. Friendly challenge links include the flight setup and result in the URL, and since 21 Dec 2026 the pilot’s username unless they turn it off on the sharing sheet. Recipients and the web host can read those values. A replay goes to our server when the pilot shares the landing (without an account, until the link expires; the row above) or when a signed-in pilot saves it (the flight path, the aircraft’s movements, the aircraft shown, weather, score, time and any playable challenge; private until they share it, deleted by them or with the account); signed out it stays on the device. The personal best is never uploaded, and neither are images or clips.

Notes on the choices:

- **Device ID, Analytics.** Expo's [EAS Update store declarations](https://docs.expo.dev/eas-update/store-privacy-declarations/) say to declare the update client ID as Device ID for App Functionality and Analytics (Expo counts installations per update). Because the identifierForVendor is linked to the account, the whole Device ID type is answered "linked". Leaving out Analytics is defensible only if you are sure Expo's update counts do not count; ticking it costs nothing.
- **Product Interaction, Analytics** (21 Dec 2026): tick the Analytics purpose too, for the invitations’ daily totals. App Store Connect asks once per type, so it stays “linked” for the interview’s counts.
- **Product Interaction** is the conservative answer for the daily usage counts. If you prefer, it can be left out as data kept only to enforce a limit, but App Review rarely objects to an extra type and often objects to a missing one.
- **Feedback email.** Feedback (in Profile) only drafts an email in the user's own mail app. It meets Apple's "optional disclosure" conditions (not used for tracking or ads, infrequent, optional, the user sees what is sent), so it is not listed. If you want to list it anyway: Contact Info → Email Address (already there) and User Content → Customer Support, App Functionality, linked.
- **Not collected:** Location (the `devices` table has location columns from the beta, but no app code sends them), Health and Fitness, Financial Info, Contacts, Browsing or Search History, Sensitive Info, Purchases, Audio Data (a spoken interview answer is turned into text by Apple's speech recognition on the device, `requiresOnDeviceRecognition`: no audio leaves the device, and the text goes with the answer as typed words do, in a live interview (22 Dec 2026) as soon as the answer ends; ElevenLabs receives only the fleet manager's text), Other Diagnostic Data, Advertising Data.
- **IP addresses** that Clerk and Cloudflare log for security are not a separate type: they are not used to locate the user.
- **Tracking:** No. There is no ad or analytics SDK and nothing is shared with data brokers, so the app does not need App Tracking Transparency.
- **Consent for the AI** (guideline 5.1.2(i)): the interview's consent screen (`app/interview/consent.tsx`) asks before the first turn goes to Anthropic, naming what is shared; the voice asks separately at the first Listen or live interview before anything goes to ElevenLabs; both are withdrawn in Profile's Settings under Command interview, and the app sends nothing without them (`components/interview/api.ts`).

## Before the answers hold

- Clerk must be on its **production** instance (the app still ships `pk_test_…`, see the plan's "App Store release" row).
- **Guideline 1.2 (user-generated content):** the usernames on the public rankings are user content. The terms (`/terms`) set the rules and give an email to report a name, but there is no in-app report or block and no filter for offensive names. App Review may ask for one; a word filter in `usernameProblem` and a Report action on the Ranking would answer it.
- The support address `support@flyairbus.app` puts "airbus" in a contact the listing shows. `runway35.com` already has Cloudflare Email Routing (only `me@` forwards today); a `support@runway35.com` rule would give a neutral address.

## Hosting the pages

The pages are routes of the web build (`/privacy`, `/support`, `/terms`),
which Workers Builds deploys from `main` to the Worker `rawdataapp`. The zone
`runway35.com` is on the same Cloudflare account; it was added as a **Custom
Domain** of the `rawdataapp` Worker on 13 Dec 2026 (the user's choice;
Workers & Pages → rawdataapp → Settings → Domains & Routes), so
`https://runway35.com` serves the app and every merge to `main` updates the
pages. Its mail records were left as they were, and the `clerk.` subdomain is
for Clerk's production instance. This keeps the developer's personal name out
of the listing's URLs, which the `workers.dev` address would show.
