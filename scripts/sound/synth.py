# Synthesises the flight game's generated sounds: the loops the game mixes
# from the flight state (airflow, buffet, runway, reverse, hydraulics; the
# engine is the user's recording, scripts/sound/engine.py), the touchdown and gear-lock one-shots, the
# continuous repetitive chime and the autopilot disconnection's cavalry charge. Loops are seamless: their noise is periodic
# (random-phase spectra) and their tones make whole cycles.
#
# Usage: python3 -I scripts/sound/synth.py <dir with numpy, or ""> assets/sound [name,name...]
# With names, only those sounds are written (the others keep their files).
import sys
import os
import subprocess
import wave

if sys.argv[1]:
    sys.path.insert(0, sys.argv[1])
import numpy as np  # noqa: E402

SR = 22050
rng = np.random.default_rng(320)
RECORDINGS = os.path.join(os.path.dirname(__file__), "recordings", "effects")


def n_of(seconds):
    return int(round(seconds * SR))


def band(f, lo, hi, slope=1.0):
    # Smooth band-pass magnitude: second order below lo, fourth above hi.
    return (f / lo) ** 2 / (1 + (f / lo) ** 2) / (1 + (f / hi) ** 4) / np.maximum(f, 1) ** slope


def noise(seconds, shape):
    # Periodic noise with the given magnitude spectrum, peak 1.
    n = n_of(seconds)
    f = np.fft.rfftfreq(n, 1 / SR)
    spec = shape(np.maximum(f, 1e-3)) * np.exp(2j * np.pi * rng.random(len(f)))
    spec[0] = 0
    x = np.fft.irfft(spec, n)
    return x / np.abs(x).max()


def tone(seconds, freq, amp=1.0):
    # A sine with a whole number of cycles in the loop.
    n = n_of(seconds)
    cycles = max(1, round(freq * seconds))
    return amp * np.sin(2 * np.pi * cycles * np.arange(n) / n + rng.random() * 2 * np.pi)


def lfo(seconds, rate_hz, partials=3):
    # Smooth random modulation in -1..1, periodic over the loop.
    x = sum(tone(seconds, rate_hz * rng.uniform(0.6, 1.6), rng.uniform(0.5, 1)) for _ in range(partials))
    return x / np.abs(x).max()


def level(x, rms_db=-16.0, peak_db=-1.0):
    rms = np.sqrt(np.mean(x**2))
    return x * min(10 ** (rms_db / 20) / rms, 10 ** (peak_db / 20) / np.abs(x).max())


def decay(seconds, tau, attack=0.002):
    t = np.arange(n_of(seconds)) / SR
    return np.minimum(1, t / attack) * np.exp(-t / tau)


def write(path, x):
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def recording(name, peak_db):
    path = os.path.join(RECORDINGS, f"{name}.mp3")
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
        check=True,
        capture_output=True,
    ).stdout
    x = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
    if len(x) == 0 or np.abs(x).max() == 0:
        raise ValueError(f"{path}: empty or silent recording")
    x *= 10 ** (peak_db / 20) / np.abs(x).max()
    fade = min(n_of(0.005), len(x) // 2)
    if fade:
        x[:fade] *= np.linspace(0, 1, fade)
        x[-fade:] *= np.linspace(1, 0, fade)
    return x


def engine_whine(L=4.0):
    # CFM56 at N1 50 %: shaft orders (a buzz) and the fan's blade passing
    # tone (36 blades) with its second harmonic. The game plays it faster
    # with N1, so every tone follows the fan speed.
    shaft = round(5000 * 0.5 / 60 * L) / L
    x = sum(tone(L, shaft * k, k**-0.8 * rng.uniform(0.4, 1)) for k in range(1, 25)) * 0.22
    x = x + tone(L, shaft * 36, 0.3) * (1 + 0.2 * lfo(L, 3)) + tone(L, shaft * 72, 0.1)
    x = x + 0.35 * noise(L, lambda f: band(f, 60, 900, 0.5))
    return level(x)


def engine_roar(L=4.0):
    # Jet and fan broadband noise, louder with thrust.
    return level(noise(L, lambda f: band(f, 40, 1400, 0.5)) * (1 + 0.15 * lfo(L, 0.8)))


def wind(L=6.0):
    # Airflow over the cockpit, with slow gusts.
    x = noise(L, lambda f: band(f, 150, 3500, 0.3)) + 0.25 * noise(L, lambda f: band(f, 2500, 7000, 0))
    return level(x * (1 + 0.25 * lfo(L, 0.3)))


def buffet(L=4.0):
    # Low rumble of the gear and speedbrakes in the airflow.
    return level(noise(L, lambda f: band(f, 25, 160, 0.5)) * (1 + 0.6 * lfo(L, 8, 4)))


def runway(L=4.0):
    # Tyre rumble with the thumps of the centreline lights, 5 a second at
    # the loop's ground speed.
    x = noise(L, lambda f: band(f, 25, 260, 0.5))
    bump = noise(0.05, lambda f: band(f, 40, 300, 0.3)) * decay(0.05, 0.012)
    for i in range(int(L * 5)):
        at = n_of(i / 5)
        x[at : at + len(bump)] += bump[: len(x) - at] * rng.uniform(0.5, 1.2)
    return level(x)


def reverse(L=4.0):
    # Reverse thrust: a brighter, rougher roar.
    return level(noise(L, lambda f: band(f, 50, 2500, 0.2)) * (1 + 0.3 * lfo(L, 2.5, 4)))


def hydraulic(L=4.0):
    # Flap and gear motors: a hydraulic whine.
    x = tone(L, 420, 1) + tone(L, 840, 0.4) + tone(L, 1260, 0.2) + 0.3 * noise(L, lambda f: band(f, 300, 3000, 0))
    return level(x * (1 + 0.1 * lfo(L, 5)))


def touchdown(L=1.2):
    # Main gear contact: a low thump, the tyres' scrub and a short rumble.
    t = np.arange(n_of(L)) / SR
    thump = np.sin(2 * np.pi * np.cumsum(40 + 30 * np.exp(-t / 0.08)) / SR) * decay(L, 0.14)
    scrub = noise(L, lambda f: band(f, 80, 900, 0.3)) * decay(L, 0.09)
    chirp = noise(L, lambda f: band(f, 900, 3200, 0)) * decay(L, 0.05) * 0.35
    tail = noise(L, lambda f: band(f, 30, 200, 0.5)) * decay(L, 0.35, 0.05) * 0.4
    x = thump + 0.7 * scrub + chirp + tail
    return x / np.abs(x).max() * 10 ** (-1 / 20)


def gear_lock(L=0.5):
    # Gear up or down and locked: a thud and a metallic clunk.
    t = np.arange(n_of(L)) / SR
    thud = np.sin(2 * np.pi * 110 * t) * decay(L, 0.06)
    clank = (np.sin(2 * np.pi * 610 * t) + 0.6 * np.sin(2 * np.pi * 1370 * t)) * decay(L, 0.045) * 0.35
    click = noise(L, lambda f: band(f, 1500, 6000, 0)) * decay(L, 0.01) * 0.5
    x = thud + clank + click
    return x / np.abs(x).max() * 10 ** (-1 / 20)


def crc(period=0.3, strikes=3):
    # Continuous repetitive chime: a bell strike every 0.3 s, looped.
    L = period * strikes
    x = np.zeros(n_of(L))
    strike_t = np.arange(n_of(period)) / SR
    strike = sum(a * np.sin(2 * np.pi * 1046 * r * strike_t) for r, a in [(1, 1), (2, 0.3), (3, 0.12)])
    strike = strike * decay(period, 0.09, 0.003)
    for i in range(strikes):
        x[n_of(i * period) : n_of(i * period) + len(strike)] += strike
    return x / np.abs(x).max() * 10 ** (-3 / 20)


def cavalry(L=1.5):
    # The autopilot disconnection's "cavalry charge": a brassy rising call,
    # four notes and the last held (the A320's, from memory: an estimate).
    t_all = np.arange(n_of(L)) / SR
    x = np.zeros(len(t_all))
    notes = [(392.0, 0.0, 0.13), (523.3, 0.13, 0.13), (659.3, 0.26, 0.13), (784.0, 0.39, L - 0.39)]
    for f, at, dur in notes:
        n = n_of(dur)
        t = np.arange(n) / SR
        env = np.minimum(1, t / 0.012) * np.minimum(1, (dur - t) / 0.05)
        # A brass-like tone: odd and even partials falling off, a little vibrato late in the held note.
        vib = 1 + 0.004 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / 0.4)
        tone = sum(a * np.sin(2 * np.pi * f * k * vib * t) for k, a in [(1, 1), (2, 0.55), (3, 0.4), (4, 0.22), (5, 0.12)])
        i = n_of(at)
        x[i : i + n] += (tone * env)[: len(x) - i]
    return x / np.abs(x).max() * 10 ** (-4 / 20)


def single_chime(L=0.6):
    # The single chime of a level 2 caution: one strike of the repetitive
    # chime's bell, 0.5 s (FCOM DSC-31-10).
    t = np.arange(n_of(L)) / SR
    x = sum(a * np.sin(2 * np.pi * 1046 * r * t) for r, a in [(1, 1), (2, 0.3), (3, 0.12)]) * decay(L, 0.14, 0.003)
    return x / np.abs(x).max() * 10 ** (-3 / 20)


def triple_click(L=0.5):
    # The triple click: three short clicks in 0.5 s (FCOM DSC-31-10), from
    # tones (nothing from the random stream).
    x = np.zeros(n_of(L))
    t = np.arange(n_of(0.03)) / SR
    click = (np.sin(2 * np.pi * 2800 * t) + 0.5 * np.sin(2 * np.pi * 4200 * t)) * np.exp(-t / 0.006)
    for i in range(3):
        at = n_of(0.05 + i * 0.15)
        x[at : at + len(click)] += click
    return x / np.abs(x).max() * 10 ** (-4 / 20)


def c_chord(L=1.5):
    # The altitude alert's C-chord: C, E and G together, a soft attack, held
    # (general A320 knowledge; the FCOM's audio page was not extracted).
    t = np.arange(n_of(L)) / SR
    env = np.minimum(1, t / 0.03) * np.minimum(1, (L - t) / 0.15)
    x = sum(np.sin(2 * np.pi * f * t) + 0.2 * np.sin(4 * np.pi * f * t) for f in (523.3, 659.3, 784.0)) * env
    return x / np.abs(x).max() * 10 ** (-5 / 20)


def knock(freq, L, tau, seed):
    # The landing game's countdown (14 Dec 2026, the user: dry, low sounds in
    # place of the high beeps): a short, dry thump, a low tone whose pitch
    # falls a little as it starts, its harmonics dying first, with a dulled
    # tick of noise for the strike and no tail. The fundamental sits where a
    # phone's speaker still plays it, its harmonics making it heard lower.
    # Its own random stream: the committed sounds stay as they are.
    r = np.random.default_rng(seed)
    n = n_of(L)
    t = np.arange(n) / SR
    pitch = freq * (1 + 0.35 * np.exp(-t / 0.018))
    phase = 2 * np.pi * np.cumsum(pitch) / SR
    body = np.sin(phase) * np.exp(-t / tau)
    body += 0.45 * np.sin(2 * phase) * np.exp(-t / (tau * 0.55))
    body += 0.2 * np.sin(3 * phase) * np.exp(-t / (tau * 0.35))
    tick = np.fft.irfft(np.fft.rfft(r.standard_normal(n)) * band(np.fft.rfftfreq(n, 1 / SR), 300, 1400, 0), n)
    tick *= np.exp(-t / 0.004)
    x = body + 0.35 * tick / np.abs(tick).max()
    x *= np.minimum(1, t / 0.0015) * np.minimum(1, (L - t) / 0.02)
    return x / np.abs(x).max() * 10 ** (-2 / 20)


def applause(L=4.5, people=46):
    # The cabin clapping a greaser (13 Dec 2026, the plan's "Fun and
    # progression" row): each passenger claps 3.5 to 5.5 times a second, a
    # short band-passed burst each, joining in over the first second and
    # tailing off over the last 1.5 s; heard through the cockpit door, so
    # dulled. Its own random stream: the committed sounds stay as they are.
    r = np.random.default_rng(90)
    n = n_of(L)
    x = np.zeros(n)
    clap_n = n_of(0.06)
    t = np.arange(clap_n) / SR
    for _ in range(people):
        rate = r.uniform(3.5, 5.5)
        start = r.uniform(0.0, 1.0) ** 1.5
        stop = L - r.uniform(0.2, 1.6)
        loud = r.uniform(0.4, 1.0)
        lo, hi = r.uniform(700, 1100), r.uniform(1800, 3000)
        at = start
        while at < stop:
            burst = np.fft.irfft(np.fft.rfft(r.standard_normal(clap_n)) * band(np.fft.rfftfreq(clap_n, 1 / SR), lo, hi, 0), clap_n)
            burst *= np.minimum(1, t / 0.001) * np.exp(-t / r.uniform(0.008, 0.016))
            i = int(at * SR)
            j = min(n, i + clap_n)
            fade = min(1.0, (L - at) / 1.5) if at > L - 1.5 else 1.0
            x[i:j] += loud * fade * burst[: j - i] / (np.abs(burst).max() + 1e-9)
            at += 1 / rate * r.uniform(0.85, 1.15)
    # The door: the highs dulled.
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    x = np.fft.irfft(spec / (1 + (f / 2600) ** 2), n)
    env = np.minimum(1, np.arange(n) / SR / 0.25)
    return level(x * env, rms_db=-22.0, peak_db=-3.0)


def main():
    out = sys.argv[2]
    only = set(sys.argv[3].split(",")) if len(sys.argv) > 3 else None
    # The synthesised engine is no longer played, but it is still made first
    # so the random stream, and every sound after it, stays as committed.
    engine_whine()
    engine_roar()
    sounds = {
        "wind": wind(),
        "buffet": buffet(),
        "runway": runway(),
        "reverse": reverse(),
        "hydraulic": hydraulic(),
        "touchdown": touchdown(),
        "gear_lock": gear_lock(),
        "crc": recording("crc", -3),
        "cavalry_once": recording("cavalry-charge-once", -4),
        # Last: they draw nothing from the random stream.
        "count": knock(170, 0.18, 0.045, 3),
        "count_go": knock(115, 0.42, 0.11, 1),
        "cavalry": cavalry(),
        "single_chime": recording("chime", -3),
        "triple_click": recording("click", -4),
        "c_chord": recording("c-chord", -5),
        # Its own random stream.
        "applause": applause(),
    }
    for name, x in sounds.items():
        if only is not None and name not in only:
            continue
        write(f"{out}/{name}.wav", x)
        print(f"{name}.wav {len(x) / SR:.2f} s")


if __name__ == "__main__":
    main()
