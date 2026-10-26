# Flight game sounds

- **Voices** (`v_*.wav`: height callouts, RETARD and the alerts). Generated with
  [Piper](https://github.com/OHF-Voice/piper1-gpl) text to speech and its LibriTTS
  voice (en-us-libritts-high, speaker 72). The voice is trained on
  [LibriTTS](https://www.openslr.org/60/) (Zen et al., 2019), licensed
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The clips are trimmed,
  filtered and level-matched by `scripts/sound/voices.py`.
- **Engine** (`engine.wav`): the app owner's own A320 cabin recording at approach
  thrust (`scripts/sound/recordings/a320_engine.m4a`), woven into a seamless loop
  by `scripts/sound/engine.py`.
- **Everything else** (airflow, buffet, runway, reverse and hydraulic
  loops; touchdown, gear lock; the repetitive chime) is synthesised by
  `scripts/sound/synth.py`.
