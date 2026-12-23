# Flight game sounds

- **Voices** (`v_*.wav`: height callouts, RETARD, the alerts, the TCAS, the EGPWS and the stall warning, its cricket synthesised by `voices.py`).
  Generated with [ElevenLabs](https://elevenlabs.io), the library voice The
  Curator, model `eleven_v4`, on 13 Dec 2026, on the account's paid Starter
  plan, whose commercial licence covers audio made while the plan is active
  (it stays licensed if the plan later ends). Each phrase's take was chosen
  of two by its likeness to the take of 7 Dec 2026 that the owner auditioned.
  These replace the takes of 7 and 8 Dec 2026, which were made on the free
  plan (no commercial licence, credit required) and are no longer in the app.
  The takes are kept in `scripts/sound/recordings/voices/`;
  `scripts/sound/voices.py --from` tightens their pauses and tempo, then
  trims, filters and level-matches them like a cockpit loudspeaker. Until
  7 Dec 2026 the voices came from [Piper](https://github.com/OHF-Voice/piper1-gpl)
  and a LibriTTS voice (CC BY 4.0); the script still makes them that way.
- **Engines and airflow** (`engine.wav`): the app owner's own recording, sent on
  23 Dec 2026 as `engine.m4a` (`scripts/sound/recordings/a320_cockpit.m4a`),
  cut, spliced into a loop and mastered by `scripts/sound/engine.py`. It
  replaces the CFM's low hum (`a320_cfm_hum.wav`, the engine from 7 Dec 2026)
  and the synthesised airflow (`wind.wav`). The owner's earlier recordings are
  kept: the hum, the cabin rumble (`a320_engine_cabin.m4a`, 20 Nov 2026) and
  the first (`a320_engine.m4a`, fan whine and hiss). Its origin is the owner's
  to confirm before the App Store.
- **Everything else** (buffet, runway, reverse and hydraulic loops;
  touchdown, gear lock; the repetitive chime; the autopilot's cavalry
  charge, `cavalry.wav`) is synthesised by `scripts/sound/synth.py`.
- **The cabin's reaction** (`crowd_cheering_for_the_best.wav`,
  `crowd_cheers.wav`, `crowd_boo.wav`, `crowd_hard.wav`, `crowd_scream.wav`:
  the landing heard by its load): since 15 Dec 2026 the user's own
  recordings, sent to the project that day as `Cheering_for_The_best.mp3`,
  `Cheers.mp3`, `Boo.mp3` (and `Boo-2.mp3`, the same file), `Hard.mp3` and
  `Scream.mp3`, kept in `scripts/sound/recordings/crowd/` and shaped by
  `scripts/sound/crowd.py`. Their licence is the user's to confirm before
  the App Store. They replace the applause of the same morning (an
  ElevenLabs sound effect, its four takes still in
  `scripts/sound/recordings/applause/`), which replaced the one `synth.py`
  made on 13 Dec 2026.
