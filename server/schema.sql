-- The beta testers' database: Cloudflare D1 (SQLite) "raw-data-beta",
-- reached only by the server code in server/. One row per device; each
-- approach and each quiz run is a row of its own. Times are ISO 8601 UTC
-- text. Applied by hand (the Cloudflare connector, or `wrangler d1
-- execute`); every statement can run again. D1 enforces foreign keys.

-- An account exists only for a user who signed in (optional: everyone
-- starts anonymous, by device). Clerk signs people in with Apple, Google or
-- an email code (decided 18 Nov 2026, in place of our own Sign in with
-- Apple). Deleting it deletes its devices and, with them, their results.
-- Migration of 18 Nov 2026 (no account existed yet): DROP TABLE accounts,
-- then this statement. Applied to raw-data-beta only on 28 Nov 2026: until
-- then its accounts table was still Sign in with Apple's (apple_sub, no
-- clerk_user_id), which `IF NOT EXISTS` kept, and every signed-in request
-- failed with a server error. Compare a live table with this file's
-- (pragma_table_info) before trusting `IF NOT EXISTS`.
-- Migration of 13 Dec 2026 (the move to Clerk's production instance):
-- server/migrations/2026-12-13-clerk-issuer.sql adds clerk_issuer to a
-- table made before it, ahead of the Worker that writes it.
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,                -- ours, random
  clerk_user_id TEXT NOT NULL UNIQUE, -- Clerk's user ID (user_…): the same across reinstalls, devices and sign-in methods
  clerk_issuer TEXT,                  -- the Clerk instance that user belongs to (its issuer); null: made before 13 Dec 2026, on the development instance
  email TEXT,                         -- from Clerk; may be Apple's private relay address
  given_name TEXT,
  family_name TEXT,
  created_at TEXT NOT NULL,
  last_sign_in TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,                -- identifierForVendor / Android ID / random on the web
  account_id TEXT REFERENCES accounts(id) ON DELETE CASCADE, -- null while anonymous
  platform TEXT NOT NULL,             -- ios, android, web
  os_version TEXT,
  model TEXT,
  app_version TEXT,
  first_seen TEXT NOT NULL,
  last_seen TEXT NOT NULL,
  motion_permission TEXT,             -- granted, denied, undetermined
  location_permission TEXT,
  lat_approx REAL,                    -- rounded to 0.1°, only if allowed
  lon_approx REAL,
  location_at TEXT
);

CREATE TABLE IF NOT EXISTS approaches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  device_id TEXT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL,            -- the app's own ID for the result: a resend is not a second row
  created_at TEXT NOT NULL,
  app_version TEXT,
  control_mode TEXT NOT NULL,         -- stick, tilt
  sensitivity TEXT,
  start_dist_nm REAL,
  start_angle_deg REAL,
  start_side TEXT,
  wind_dir_deg REAL,
  wind_kt REAL,
  gust_kt REAL,
  turbulence TEXT,
  visibility TEXT,
  outcome TEXT NOT NULL,              -- landed, crashed, go-around, abandoned
  duration_s REAL NOT NULL,
  score INTEGER,                      -- 0–100; null when not scored (abandoned)
  score_touchdown INTEGER,
  score_stable INTEGER,
  td_sink_fpm REAL,
  td_from_threshold_m REAL,
  td_off_centreline_m REAL,
  td_speed_dev_kt REAL,
  td_bank_deg REAL,
  stable_1000 INTEGER,                -- 0/1, null if not reached
  stable_500 INTEGER,
  stick_rms_pitch REAL,
  stick_rms_roll REAL,
  stick_reversals_per_min REAL,
  UNIQUE (device_id, client_id)
);
CREATE INDEX IF NOT EXISTS approaches_device ON approaches (device_id, created_at);

CREATE TABLE IF NOT EXISTS quiz_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  device_id TEXT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  app_version TEXT,
  mode TEXT NOT NULL,                 -- quiz, practice
  phase TEXT,
  correct INTEGER NOT NULL,
  total INTEGER NOT NULL,
  duration_s REAL,
  UNIQUE (device_id, client_id)
);
CREATE INDEX IF NOT EXISTS quiz_results_device ON quiz_results (device_id, created_at);
CREATE INDEX IF NOT EXISTS devices_account ON devices (account_id);

-- The Challenge's ranking (decided 21 Nov 2026, the user): each signed-in
-- pilot's best Challenge landing, ranked by its touchdown's load factor,
-- the softest first; a tie goes to whoever reached it first. One row per
-- account, kept only while it is beaten: the app sends its best and the
-- server keeps the lower. Deleting the account deletes it.
CREATE TABLE IF NOT EXISTS challenge_ranking (
  account_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,         -- the username the pilot chose in the app (Profile), shown to the others
  g_x100 INTEGER NOT NULL,            -- the touchdown's load factor in hundredths of a g, as the app shows it (104 = 1.04 g)
  score INTEGER,                      -- that landing's score out of 100
  landed_at TEXT NOT NULL,            -- when it was flown, by the app's clock
  client_id TEXT NOT NULL,            -- the app's ID for that landing
  app_version TEXT,
  achieved_at TEXT NOT NULL,          -- when the server took it as the best: the tie-break
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS challenge_ranking_order ON challenge_ranking (g_x100, achieved_at);

-- The Daily Challenge's ranking (13 Dec 2026, server/ranking/daily.ts):
-- the same landing for every pilot each day (UTC), each pilot's best of the
-- day ranked as the Challenge's. One row per day and account, kept only
-- while it is beaten; a best is taken for today or yesterday. Deleting the
-- account deletes them.
CREATE TABLE IF NOT EXISTS daily_ranking (
  day TEXT NOT NULL,                  -- YYYY-MM-DD, UTC
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  g_x100 INTEGER NOT NULL,
  score INTEGER,
  landed_at TEXT NOT NULL,
  client_id TEXT NOT NULL,
  app_version TEXT,
  achieved_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (day, account_id)
);
CREATE INDEX IF NOT EXISTS daily_ranking_order ON daily_ranking (day, g_x100, achieved_at);

-- The command upgrade interview (10 Dec 2026, the user: an AI fleet
-- manager, server/interview): no transcript is kept, only each signed-in
-- pilot's turns and tokens per day (UTC), for the daily limit and the bill.
-- Deleting the account deletes it.
CREATE TABLE IF NOT EXISTS interview_usage (
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  day TEXT NOT NULL,                  -- YYYY-MM-DD, UTC
  turns INTEGER NOT NULL DEFAULT 0,   -- the fleet manager's turns asked for that day
  input_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (account_id, day)
);

-- The fleet manager's voice (11 Dec 2026, server/interview/voice.ts): the
-- characters spoken for each signed-in pilot per day (UTC), for the daily
-- limit and the bill; neither the words nor the sound is kept. Deleting
-- the account deletes it.
CREATE TABLE IF NOT EXISTS interview_voice_usage (
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  day TEXT NOT NULL,                  -- YYYY-MM-DD, UTC
  characters INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (account_id, day)
);
