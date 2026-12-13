# Clerk production instance: the switch-over

The App Store release needs Clerk's production instance in place of the
development one (`helping-basilisk-3015.clerk.accounts.dev`, Clerk's shared
Google credentials, a 100-user cap). Decided in the plan's "Accounts" row;
prepared 13 Dec 2026.

## What the code already does (this branch)

- The app's publishable key is the production instance's,
  `pk_live_Y2xlcmsucnVud2F5MzUuY29tJA` (that is `clerk.runway35.com` in
  base64), in `components/account/config.ts`;
  `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` still overrides it.
- The Worker's `CLERK_ISSUER` is `https://clerk.runway35.com`
  (`server/worker/wrangler.jsonc`). The server takes tokens from that
  instance only, so builds left on the development key see "session
  rejected" on the ranking until they update; the boards still show.
- Accounts are carried over. A pilot is a new Clerk user on production, with
  a new ID. At their first sign-in there, the server gives them the account
  the development instance made for the same **verified** email, once, with
  its devices, results, rankings and interviews
  (`adoptEarlierAccount` in `server/auth/handlers.ts`). Native Sign in with
  Apple keeps the same email (Apple's relay addresses are per team, and the
  team is the same), and Google's is the real address. Tested in
  `server/__tests__/auth.test.ts`.
- The new column `accounts.clerk_issuer` records each account's instance.
  It needs `server/migrations/2026-12-13-clerk-issuer.sql` run on
  `raw-data-beta` **before** the Worker is deployed.

## Steps in the consoles (only the owner can do these)

Never paste a secret key (`sk_live_…`, a Google client secret, an Apple
`.p8`) into a chat. The publishable key and the DNS records are public and
fine to share.

1. **Clerk, production instance.** In the Clerk dashboard, app "Raw Data
   Flight", switch to Production and create the instance from the
   development settings. Domain: `runway35.com` (Frontend API
   `clerk.runway35.com`).
2. **DNS.** Clerk then lists five CNAME records (`clerk`, `accounts`,
   `clkmail`, `clk._domainkey`, `clk2._domainkey`). The zone `runway35.com`
   is on the Cloudflare account Claude can reach, so Claude can add them
   from the values Clerk shows. They must be **DNS only** (grey cloud), not
   proxied. Then wait in Clerk's Domains page until the records are verified
   and the SSL certificates are issued.
3. **Native app.** Production, Configure, Native applications: add the iOS
   app with App ID Prefix `P9325MZT5S` and Bundle ID
   `com.msro13.flighttrain` (and `com.msro13.flighttrain.dev` for the dev
   client). Turn on the **Native API**. Under "Allowlist for mobile SSO
   redirect", add `flighttrain://sso-callback`.
4. **Apple.** Production, SSO connections: enable Apple for sign-up and
   sign-in. The app uses the native Sign in with Apple sheet, which needs
   only the App ID Prefix and Bundle ID from step 3: no Services ID or key.
   Only if the dashboard refuses to enable Apple without custom credentials:
   in Apple's developer portal make a Services ID and a Sign in with Apple
   key (`.p8`), and give Clerk the Services ID, Team ID `P9325MZT5S`, Key ID
   and the key's file there.
5. **Google.** The app signs in with Google in a browser sheet (`useSSO`),
   so production needs your own Google OAuth client:
   1. In Google Cloud Console, a project for the app. Google Auth Platform,
      Branding: app name "Fly the Bus", your support email, the privacy
      policy's address, authorised domain `runway35.com`. Audience:
      External, then **Publish app** (in Testing only listed test users can
      sign in).
   2. Clients, Create client, type **Web application**.
   3. In Clerk, Production, SSO connections, Google: "Use custom
      credentials", paste the client ID and client secret there, and copy
      the **Authorized Redirect URI** Clerk shows.
   4. Back in Google, add that URI under the web client's "Authorized
      redirect URIs".
6. **Publishable key.** Production, API keys: check the publishable key is
   `pk_live_Y2xlcmsucnVud2F5MzUuY29tJA`. If not (another domain), say so and
   the code changes to match.
7. **The Worker's secret.** In the Cloudflare dashboard of the account that
   holds `raw-data-api`: Workers, raw-data-api, Settings, Variables and
   Secrets: replace `CLERK_SECRET_KEY` with the production instance's
   `sk_live_…` key (Clerk, Production, API keys).
8. **Database and deploy** (Claude can run these from a session that has the
   Cloudflare API token for that account, or run them yourself in
   `server/worker`):
   1. `npx wrangler@4 d1 execute raw-data-beta --remote --file ../migrations/2026-12-13-clerk-issuer.sql`
   2. merge the pull request, then `npx wrangler@4 deploy` (a `--dry-run`
      first). `GET /api/health` should show `clerkIssuer` and `clerkSecret`
      true.
9. **Roll the leaked development secret.** The development instance's
   secret key was pasted in a chat on 28 Nov 2026. Once the Worker runs on
   the live key, Clerk, Development, API keys: roll (or delete) the secret
   key. Nothing uses it after step 8.
10. **Ship the app.** The next store build carries the key. An over-the-air
    update to runtime 3.1 would switch the TestFlight builds too: each
    tester is signed out once and signs in again, their account carried
    over.

## Checks after the switch

- On an iPhone: Sign in with Apple and with Google from Profile, the ranking
  sends a landing, Delete account works.
- In D1: `SELECT clerk_issuer, COUNT(*) FROM accounts GROUP BY 1` shows the
  accounts moving to `https://clerk.runway35.com` as testers sign in.
