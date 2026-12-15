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
- **Engine** (`engine.wav`): the app owner's own A320 recording, the CFM's low
  hum (`scripts/sound/recordings/a320_cfm_hum.wav`, 7 Dec 2026), its end
  crossfaded into its start by `scripts/sound/engine.py`, which since
  15 Dec 2026 also plays it a quarter slower (lower) and adds its overtones,
  so a phone's speaker plays it. The owner's earlier
  recordings are kept: the cabin rumble (`a320_engine_cabin.m4a`, 20 Nov 2026,
  the loop until 7 Dec) and the first (`a320_engine.m4a`, fan whine and hiss),
  which the same script weaves into a loop with `weave`.
- **Everything else** (airflow, buffet, runway, reverse and hydraulic
  loops; touchdown, gear lock; the repetitive chime; the autopilot's cavalry
  charge, `cavalry.wav`) is synthesised by `scripts/sound/synth.py`.
- **Applause** (`applause.wav`, the cabin clapping a Butter landing): since
  15 Dec 2026 a sound effect generated with [ElevenLabs](https://elevenlabs.io)
  (`eleven_text_to_sound_v3`) on the account's paid Starter plan, whose
  commercial licence covers it; the third of four takes, all kept in
  `scripts/sound/recordings/applause/`, shaped by `scripts/sound/applause.py`.
  It replaces the applause `synth.py` made on 13 Dec 2026.
