# Runway 35 community release

## What ships together

1. Apply the additive crew and event section of `server/schema.sql` to the intended D1 database before deploying the Worker. The new tables and triggers use `IF NOT EXISTS`. Test on a preview database first. Existing Challenge and Daily data stay in place.
2. Deploy the Worker and check that an anonymous GET of `/api/community/board` returns the current Monday in UTC, an empty or populated places list and no account identifiers. Signed-in tests should use the matching Clerk instance. Use separate test accounts for crew owner, member and outsider.
3. Publish the static Expo web export with extensionless routes for `/duel`, `/flightgame/play` and `/community` at runway35.com. Production links use that origin. Set `EXPO_PUBLIC_WEB_ORIGIN` to the preview site’s HTTPS origin for testing invitations. A client without the Worker update can still fly friendly matches. The weekly board will be unavailable until the Worker and schema are current.
4. Build fresh native binaries for runtime 3.2. The notification, file sharing and view capture dependencies require native code. Do not send this update to 3.1 binaries. Check both orientations on iPhone, iPad and Android. The browser and Android retain anonymous access.

For rollback, restore the previous clients before the Worker. Leave the additive tables in place to preserve crew membership and results.

## The invite loop (21 December 2026)

A qualifying landing offers Challenge a colleague on its report or debrief. The link carries the pilot’s username (`from`, off with Send it as) beside the flight, so older versions still open it. The site’s Worker (`server/web`) writes the landing and the name into the page’s head for WhatsApp’s card; its picture is `public/share-card.jpg` (`scripts/share/card.mjs`). After the match the recipient can send the result back and, in a browser off Android, tap Get Runway 35.

To release it:

1. Put the TestFlight public link in `INSTALL_URL` (`components/community/install.ts`). It is in App Store Connect under TestFlight, the Testers group, Public Link, and works only while that group has an approved build. Without it Get Runway 35 does not show. Change it to the App Store’s address later the same way; only the site needs deploying again.
2. Create `invite_counts` in D1 (the last table of `server/schema.sql`), then deploy the API Worker. Until then the counts are lost and nothing else changes.
3. Merge to `main`, which deploys the site, then publish the iOS update. Links from older apps get a card without a name.
4. Send a link to yourself in WhatsApp and check the card, then open it on an iPhone.

What to read (Cloudflare’s D1 console, or `wrangler d1 execute raw-data-beta --remote --command`):

```sql
SELECT event, SUM(n) AS n FROM invite_counts WHERE day >= date('now', '-14 days') GROUP BY event;
```

`flown / opened` is the share of recipients who finished a flight (target 50%), `replied / flown` those who answered (25%), and `get / opened` those who went for the app. `sender` counts each device once, on its first invitation; divide it by the devices EAS reports (`eas channel:insights --channel production --runtime-version 3.2 --days 14`) for the share of pilots who send one (30%). These are totals, not people: a second browser or cleared site data counts again, and anyone can add to them. Development, branch previews and Pass the controls are not counted.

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
