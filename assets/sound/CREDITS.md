# Flight game sounds

- **Voices** (`v_*.wav`: height callouts, RETARD, the alerts and the TCAS). Generated with
  [Piper](https://github.com/OHF-Voice/piper1-gpl) text to speech and its LibriTTS
  voice (en-us-libritts-high, speaker 72). The voice is trained on
  [LibriTTS](https://www.openslr.org/60/) (Zen et al., 2019), licensed
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The clips are trimmed,
  filtered and level-matched by `scripts/sound/voices.py`.
- **Engine** (`engine.wav`): the app owner's own A320 cabin recording, the
  engines' low rumble (`scripts/sound/recordings/a320_engine_cabin.m4a`, 20 Nov
  2026), its end crossfaded into its start by `scripts/sound/engine.py`. The
  owner's first recording (`a320_engine.m4a`, fan whine and hiss) is kept; the
  same script weaves it into a loop with `weave`.
- **Everything else** (airflow, buffet, runway, reverse and hydraulic
  loops; touchdown, gear lock; the repetitive chime; the autopilot's cavalry
  charge, `cavalry.wav`) is synthesised by
  `scripts/sound/synth.py`.
