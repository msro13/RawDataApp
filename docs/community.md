# Runway 35 community release

## What ships together

1. Apply the additive crew and event section of `server/schema.sql` to the intended D1 database before deploying the Worker. The new tables and triggers use `IF NOT EXISTS`. Test on a preview database first. Existing Challenge and Daily data stay in place.
2. Deploy the Worker and check that an anonymous GET of `/api/community/board` returns the current Monday in UTC, an empty or populated places list and no account identifiers. Signed-in tests should use the matching Clerk instance. Use separate test accounts for crew owner, member and outsider.
3. Publish the static Expo web export with extensionless routes for `/duel`, `/flightgame/play` and `/community` at runway35.com. Production links use that origin. Set `EXPO_PUBLIC_WEB_ORIGIN` to the preview site’s HTTPS origin for testing invitations. A client without the Worker update can still fly friendly matches. The weekly board will be unavailable until the Worker and schema are current.
4. Build fresh native binaries for runtime 3.2. The notification, file sharing and view capture dependencies require native code. Do not send this update to 3.1 binaries. Check both orientations on iPhone, iPad and Android. The browser and Android retain anonymous access.

For rollback, restore the previous clients before the Worker. Leave the additive tables in place to preserve crew membership and results.

## The invite loop (21 December 2026)

A qualifying landing offers Challenge a colleague on its report or debrief. The link carries the pilot’s username (`from`, off with Send it as) beside the flight, so older versions still open it. The site’s Worker (`server/web`) writes the landing and the name into the page’s head for WhatsApp’s card; its picture is `public/share-card.jpg` (`scripts/share/card.mjs`). The message opens with the touchdown’s g as a dare (`shareCardOf`, `shareText` in `invite.ts`), or on a result sent back with the two touchdowns, then the height over the threshold, the landing distance and the score. The height comes from the replay’s film (`thresholdFt`), so WhatsApp’s card, made from the link alone, has the distance without it. On an iPhone or iPad the share sheet shows a shorter first line, as iOS cuts it at about 30 letters, beside the app’s icon: a small native module of our own, `modules/share-card` (25 December 2026). Builds made before it take the new message by update, but keep iOS’s text symbol at the top of the sheet. After the match the recipient can send the result back and, in a browser off Android, tap Get Runway 35.

To release it:

1. `INSTALL_URL` (`components/community/install.ts`) holds the TestFlight public link (App Store Connect, TestFlight, the Testers group, Public Link). It works only while that group has an approved build. Change it to the App Store’s address later the same way; only the site needs deploying again.
2. Create `invite_counts` in D1 (the last table of `server/schema.sql`), then deploy the API Worker. Until then the counts are lost and nothing else changes.
3. Merge to `main`, which deploys the site, then publish the iOS update. Links from older apps get a card without a name.
4. Send a link to yourself in WhatsApp and check the card, then open it on an iPhone.

What to read (Cloudflare’s D1 console, or `wrangler d1 execute raw-data-beta --remote --command`):

```sql
SELECT event, SUM(n) AS n FROM invite_counts WHERE day >= date('now', '-14 days') GROUP BY event;
```

`flown / opened` is the share of recipients who finished a flight (target 50%), `replied / flown` those who answered (25%), and `get / opened` those who went for the app. `sender` counts each device once, on its first invitation; divide it by the devices EAS reports (`eas channel:insights --channel production --runtime-version 3.2 --days 14`) for the share of pilots who send one (30%). These are totals, not people: a second browser or cleared site data counts again, and anyone can add to them. Development, branch previews and Pass the controls are not counted.

## Links that open the app (23 December 2026)

A shared link opens the installed app on an iPhone or iPad: `/duel` (a challenge, with its report and replay), `/replays?id=` (a public replay) and `/community?join=` (a crew). Everyone else gets the same page in the browser, with Open in Runway 35 on an iPhone or iPad. The report and the replay travel through our server (`shared_landings` in D1, `server/ranking/landings.ts`): sent when the pilot shares, no account, gone with the link. If they cannot be sent, the link carries the challenge alone, as before.

Released on 23 December 2026: the server, the site and build 3.2 (93). Two things learnt: ask Apple’s cache for the file only once the site answers, because it keeps a 404 for an hour; and `EXPO_NO_CAPABILITY_SYNC=1` with the capability turned on through the App Store Connect API leaves the App ID’s other capabilities alone.

To release it, in this order:

1. Create `shared_landings` in D1 (the last table of `server/schema.sql`), then deploy the API Worker. Until then links carry the challenge alone.
2. Merge to `main`, which deploys the site. Check `https://runway35.com/.well-known/apple-app-site-association` answers JSON. It must be live before step 4: iOS reads it when the app is installed or updated, through Apple’s cache (`https://app-site-association.cdn-apple.com/a/v1/runway35.com`).
3. Publish the iOS update if older builds should show the report too. In them a link still opens the browser, where Open in Runway 35 works.
4. Make a new iOS build: `ios.associatedDomains` in `app.json` is a native entitlement. The App ID needs Apple’s **Associated Domains** capability and a provisioning profile made after it. EAS turns it on and renews the profile when it is signed in to Apple: set `EXPO_ASC_API_KEY_PATH`, `EXPO_ASC_KEY_ID` and `EXPO_ASC_ISSUER_ID` for the build. Otherwise turn it on for `com.msro13.flighttrain` in the Apple Developer site and make the profile again. Without it the build stops with “doesn’t support the Associated Domains capability”.
5. On an iPhone with that build, send yourself a link in WhatsApp and tap it. A link typed into Safari’s address bar stays in Safari; that is iOS’s rule.

When the landing’s score changes (`SCORING` in `sim/game/landing.ts`, 25 December 2026), deploy the API Worker before merging: the one of 23 December refuses a landing whose score it works out otherwise, and the link then carries the challenge alone. From 25 December the server checks the g, the centreline and the distance, not the score, so versions can differ.

At most 500 landings are kept a day and 5,000 at once (about 26 kB each). Past that, links carry the challenge alone: raise `DAY_CEILING` and `CEILING` in `landings.ts` if it happens.

## Competition rules

- The weekly event starts Monday at 00:00 UTC. The rotation uses the week beginning 14 December 2026 as its first crosswind event. Leaderboards keep each account’s best, with earlier submissions winning ties. Scores are client-reported and intended for informal competition.
- For the Consistency Cup, use Fly again to complete three consecutive qualifying landings in the same session. The most recent three count. An unsuccessful attempt breaks the series. The Perfect Approach event starts at 5 NM. The app uses the existing simulator debrief to assess stability.
- For a guest week, invite the consenting captain to post to the public weekly event first. Associate their internal account ID with the Monday in `guest_captains(week, account_id)`. Their actual published best becomes the target. Removing the row withdraws the feature. The event can run without a guest.
- A signed-in visit to the public board awards badges for closed weeks. A pilot’s wins appear below that board. Crew owners can rotate invitation codes. A member may set one extra flight per week by pasting a fresh challenge link. The weekly event stays available separately.
- A friendly match is a versioned challenge URL. Anyone with the link can read the encoded conditions and results. The app declines unsupported or expired links. Changes to the weather generator or scoring model should use a new version while supporting unexpired previous links.

## Trial checklist

- Open a received link in a fresh browser and on a device with existing flights. Check that it goes directly to the target, retains the weather after midnight, compares a win, tie and loss, and offers a reply only for a qualifying result. Repeat on one phone using Pass the controls. The owner’s XP, logbook and rankings must stay unchanged.
- Try an invalid link, offline board, cancelled share, dismissed permission prompt and deleted account. Confirm the reminder is off by default, schedules at most once per day and can be disabled.
- Export both replay styles. Check the saved portrait video, touchdown overlay, watermark, PNG and fallback link on real devices. Clip recording requires canvas capture and MediaRecorder in the browser or native web view. On unsupported devices use the scorecard and invitation.
- Verify a signed-in place outside the first 100, weekly rollover, winner badge, failed upload retry, code rotation, membership boundaries and cleanup after leaving.
- Run a two-week trial with 20–30 volunteers. Count each person once per measure using opt-in check-ins. Record how many testers sent an invitation, how many recipients reported finishing a flight, how many finishers replied with a result and how many first-week participants returned in week two. Initial targets are 30%, 50%, 25% and 40% respectively. Keep denominators and missing responses visible. Record observations of friction alongside the counts. The invite loop’s daily totals above check the first three. No tracking SDK or automatic outreach is involved.
