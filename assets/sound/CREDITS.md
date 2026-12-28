# Flight game sounds

- **The aircraft's callouts and warnings** (23 Dec 2026): the app owner's
  recording of the Airbus aurals, sent to the project that day as
  `aurals.wav.mp4` and kept as `scripts/sound/recordings/airbus_aurals.mp4`,
  cut into one file per sound by `scripts/sound/aurals.py`. It gives the
  heights, HUNDRED ABOVE, MINIMUM, RETARD (TWENTY, RETARD joined from its two
  words), SINK RATE, WHOOP WHOOP PULL UP, TOO LOW GEAR, SPEED SPEED SPEED,
  WINDSHEAR, GO AROUND WINDSHEAR AHEAD, V1 (the engine failure practice), AUTOBRAKE OFF on rollout, the
  cricket and STALL STALL, and the repetitive chime, the cavalry charge, the single chime and the triple click.
  They are only cut, faded and level-matched. Which piece is which was worked
  out by comparing spectra with spoken references, not by ear: STALL STALL and
  the single chime are the least certain. Where the recording comes from, and
  its licence, are the owner's to confirm before the App Store.
- **The other voices** (`v_monitor_radar_display`, `v_traffic_traffic`,
  `v_climb_climb`, `v_descend_descend`, `v_clear_of_conflict`,
  `v_terrain_ahead`, `v_terrain_ahead_pull_up`, `v_glide_slope`: the phrases
  that recording does not have; every voice until 23 Dec 2026).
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
- **The pilot monitoring** (`crew.mp3`): made
  with [ElevenLabs](https://elevenlabs.io) (model `eleven_v4`) on 27 and 28 Dec 2026
  in its library voice "David - Airline Captain", on the owner's paid Starter
  plan, which licenses commercial use. The takes are kept in
  `scripts/sound/recordings/crew/`; `scripts/sound/crew.py` cuts them into
  the calls and shapes them like a headset. The words are the app's own list,
  `sim/efato/calls.ts`. The flight game shares six of the engine failure
  exercise’s calls for final approach and go-around.
- **The pilot flying** (`pf.mp3`, the engine failure exercise's orders and
  read-outs): made the same way, by the same script and on the same plan, on
  28 Dec 2026, in ElevenLabs' library voice "Jonathan - Calm & Precise
  Instructor", chosen higher than the pilot monitoring's so that the two are
  told apart by ear.
- **Engines and airflow** (`engine.wav`): the app owner's own recording, sent on
  23 Dec 2026 as `engine.m4a` (`scripts/sound/recordings/a320_cockpit.m4a`),
  cut, spliced into a loop and mastered by `scripts/sound/engine.py`. It
  replaces the CFM's low hum (`a320_cfm_hum.wav`, the engine from 7 Dec 2026)
  and the synthesised airflow (`wind.wav`). The owner's earlier recordings are
  kept: the hum, the cabin rumble (`a320_engine_cabin.m4a`, 20 Nov 2026) and
  the first (`a320_engine.m4a`, fan whine and hiss). Its origin is the owner's
  to confirm before the App Store.
- **A320 cockpit effects** (`a320/`, 27 Dec 2026). The owner supplied
  `Sounds.zip` from [FGMEMBERS/A320-family](https://github.com/FGMEMBERS/A320-family/tree/00038142d3443d7f4aec9410520df608e8ae7ba8/Sounds).
  The [sound pack credit](https://github.com/FGMEMBERS/A320-family/commit/053c0a307c5ac64aaefb89830f22cc11bfa87e0d)
  names FL2070. All 14 source files match that repository at the linked revision.
  Each engine uses its own four cockpit samples (`FL2070/cfm11a.wav` through
  `cfm14a.wav` and their `b` counterparts). The other sounds are FL2070's
  `320wind`, `320gear`, `320flaps`, `320roll`, `320touch` and the repository's
  `click.wav`. The app adds the owner's existing cockpit ambience and alerts.
  Rebuild with `python scripts/sound/a320.py --sounds /path/to/Sounds.zip`
  using NumPy and FFmpeg. The script removes DC offset, crossfades loop ends,
  fades one-shot edges and levels the sounds for 22.05 kHz mono PCM playback.
  The source repository's [GPLv2 text](a320/COPYING) accompanies the adapted
  assets. Verify redistribution terms for the recordings and the intended
  distribution channel before release. The project's MIT licence does not
  grant rights to these third-party recordings.
- **Everything else** (buffet, runway, reverse and hydraulic
  loops; touchdown, gear lock; the altitude alert's C-chord) is synthesised by `scripts/sound/synth.py`.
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
