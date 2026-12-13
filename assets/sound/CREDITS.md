# Flight game sounds

- **Voices** (`v_*.wav`: height callouts, RETARD, the alerts, the TCAS, the EGPWS and the stall warning, its cricket synthesised by `voices.py`).
  Generated with [ElevenLabs](https://elevenlabs.io) (elevenlabs.io), the
  library voice The Curator, model `eleven_v4`, on 7 Dec 2026 (GLIDE SLOPE on
  8 Dec 2026), on the
  account's free plan. ElevenLabs' free plan requires this credit and grants
  no commercial licence; a commercial release needs the takes generated again
  on a paid plan. The takes are kept in `scripts/sound/recordings/voices/`;
  `scripts/sound/voices.py --from` tightens their pauses and tempo, then
  trims, filters and level-matches them like a cockpit loudspeaker. Until
  7 Dec 2026 the voices came from [Piper](https://github.com/OHF-Voice/piper1-gpl)
  and a LibriTTS voice (CC BY 4.0); the script still makes them that way.
- **Engine** (`engine.wav`): the app owner's own A320 recording, the CFM's low
  hum (`scripts/sound/recordings/a320_cfm_hum.wav`, 7 Dec 2026), its end
  crossfaded into its start by `scripts/sound/engine.py`. The owner's earlier
  recordings are kept: the cabin rumble (`a320_engine_cabin.m4a`, 20 Nov 2026,
  the loop until 7 Dec) and the first (`a320_engine.m4a`, fan whine and hiss),
  which the same script weaves into a loop with `weave`.
- **Everything else** (airflow, buffet, runway, reverse and hydraulic
  loops; touchdown, gear lock; the repetitive chime; the autopilot's cavalry
  charge, `cavalry.wav`; the cabin's applause for a butter landing,
  `applause.wav`, 13 Dec 2026) is synthesised by
  `scripts/sound/synth.py`.
