# Flight game sounds

- **Voices** (`v_*.wav`: height callouts, RETARD and the alerts). Generated with
  [Piper](https://github.com/OHF-Voice/piper1-gpl) text to speech and its LibriTTS
  voice (en-us-libritts-high, speaker 72). The voice is trained on
  [LibriTTS](https://www.openslr.org/60/) (Zen et al., 2019), licensed
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The clips are trimmed,
  filtered and level-matched by `scripts/sound/voices.py`.
- **Overspeed warning** (`overspeed.wav`): ten beeps of the Airbus repetitive
  chime cut from `overspeed.mp3` ("Aircraft Overspeed Alarm's | Part 2", by
  HDAV) by `scripts/sound/overspeed.py`. Licence not yet confirmed.
- **Everything else** (engine, airflow, buffet, runway, reverse and hydraulic
  loops; touchdown, gear lock; the repetitive chime) is synthesised by
  `scripts/sound/synth.py`.
