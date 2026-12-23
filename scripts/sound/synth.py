# Synthesises the flight game's generated sounds: the loops the game mixes
# from the flight state (buffet, runway, reverse, hydraulics; the engines and
# the airflow are the user's recording, scripts/sound/engine.py), the touchdown and gear-lock one-shots, the
# continuous repetitive chime and the autopilot disconnection's cavalry charge. Loops are seamless: their noise is periodic
# (random-phase spectra) and their tones make whole cycles.
#
# Usage: python3 -I scripts/sound/synth.py <dir with numpy, or ""> assets/sound [name,name...]
# With names, only those sounds are written (the others keep their files).
# The repetitive chime, the cavalry charge, the single chime and the triple
# click come from the user's recording since 23 Dec 2026 (aurals.py): they are
# only synthesised when named.
import sys
import wave

if sys.argv[1]:
    sys.path.insert(0, sys.argv[1])
import numpy as np  # noqa: E402

SR = 22050
rng = np.random.default_rng(320)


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


def rainfall(L=9.0):
    # Airborne spray behind the glass and a stream of differently sized
    # impacts. Each impact excites a short, damped panel resonance and a
    # splash of noise. Wrap the tails so the loop has no audible seam.
    x = 0.4 * noise(L, lambda f: band(f, 230, 2400, 0.72))
    x += 0.2 * noise(L, lambda f: band(f, 1100, 6100, 0.22))
    x *= 1 + 0.18 * lfo(L, 0.5) + 0.07 * lfo(L, 3.4)
    t = np.arange(n_of(0.048)) / SR
    for i in range(round(540 * L)):
        size = rng.random() ** 3
        freq = rng.uniform(950, 3100) / (1 + 1.8 * size)
        env = np.exp(-t / (0.002 + size * 0.005)) * np.minimum(1, t / 0.0005)
        hit = np.sin(2 * np.pi * freq * t * (1 - 2 * t)) + 0.48 * rng.standard_normal(len(t))
        start = rng.integers(len(x))
        x[(start + np.arange(len(t))) % len(x)] += env * hit * (0.007 + 0.14 * size ** 2)
    return level(x, -18)


def wiper(L=0.68):
    # One stroke from rest to rest. A short mechanical knock at the rubber
    # reversal, motor harmonics under load, then the wet blade sliding.
    t = np.arange(n_of(L)) / SR
    speed = np.sin(np.pi * t / L)
    slip = noise(L, lambda f: band(f, 320, 1800, 0.6))
    spray = noise(L, lambda f: band(f, 1800, 4200, 0.4))
    rub = noise(L, lambda f: band(f, 96, 420, 1))
    phase = 2 * np.pi * np.cumsum(102 + 29 * speed + 2 * lfo(L, 8)) / SR
    motor = 0.09 * np.sin(phase) + 0.034 * np.sin(phase * 2) + 0.012 * np.sin(phase * 5)
    x = (0.55 * slip + 0.19 * spray + 0.75 * rub) * speed ** 1.3 * (1 + 0.24 * lfo(L, 7))
    x += motor * speed ** 0.45
    x += (0.48 * np.sin(phase * 1.65) + slip) * decay(L, 0.026)
    x += (0.3 * np.sin(phase * 2.8) + 0.5 * rub) * decay(L, 0.021)[::-1]
    return level(x * np.minimum(1, t / 0.003) * np.minimum(1, (L - t) / 0.004), -17)


def main():
    out = sys.argv[2]
    only = set(sys.argv[3].split(",")) if len(sys.argv) > 3 else None
    recorded = {"crc", "cavalry", "single_chime", "triple_click"}  # aurals.py's
    # The synthesised engine and wind are no longer played, but they are still
    # made first so the random stream, and every sound after them, stays as
    # committed.
    engine_whine()
    engine_roar()
    wind()
    sounds = {
        "buffet": buffet(),
        "runway": runway(),
        "reverse": reverse(),
        "hydraulic": hydraulic(),
        "touchdown": touchdown(),
        "gear_lock": gear_lock(),
        "crc": crc(),
        # Last: they draw nothing from the random stream.
        "count": knock(170, 0.18, 0.045, 3),
        "count_go": knock(115, 0.42, 0.11, 1),
        "cavalry": cavalry(),
        "single_chime": single_chime(),
        "triple_click": triple_click(),
        "c_chord": c_chord(),
        "rain": rainfall(),
        "wiper": wiper(),
    }
    for name, x in sounds.items():
        if name in recorded if only is None else name not in only:
            continue
        write(f"{out}/{name}.wav", x)
        print(f"{name}.wav {len(x) / SR:.2f} s")


if __name__ == "__main__":
    main()
