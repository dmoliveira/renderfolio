"""Build the ten PCM test inputs from the fixed mono sources, using Python 3."""

import math
import random
import struct
import sys
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIST = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / ".private/audio"
RATE = 24000
RAND = random.Random(58271)


def read(name):
    with wave.open(str(ROOT / "docs/fixtures" / name), "rb") as file:
        assert file.getparams()[:3] == (1, 2, RATE)
        frames = file.readframes(file.getnframes())
    values = [k / 32768 for (k,) in struct.iter_unpack("<h", frames)]
    peak = max(map(abs, values))
    return [v / peak for v in values]


def write(num, *channels):
    assert len(set(map(len, channels))) == 1
    samples = [
        max(-32768, min(32767, round(sample * 32768)))
        for row in zip(*channels)
        for sample in row
    ]
    target = DIST / str(num)
    target.mkdir(parents=True, exist_ok=True)
    with wave.open(str(target / "input.wav"), "wb") as f:
        f.setparams((len(channels), 2, RATE, 0, "NONE", ""))
        f.writeframes(struct.pack(f"<{len(samples)}h", *samples))


def tone(f, t):
    return math.sin(math.tau * f * t)


def strike(t, f, fall=6):
    return (
        (
            min(1, 1000 * t)
            * math.exp(-fall * t)
            * (tone(f, t) + 0.22 * tone(f * 2.01, t))
        )
        if t >= 0
        else 0
    )


def bed(t):
    return sum(0.18 * strike(t - onset, 1420, 3.5) for onset in [3.25, 3.56]) + sum(
        0.1
        * tone(2600 + 1300 * (t - start), t - start)
        * math.sin(math.pi * (t - start) / 0.15) ** 2
        for start in (5.62, 5.88, 6.08)
        if start <= t < start + 0.15
    )


voice = read("path.wav")
field = read("courtyard.wav")
assert len(voice) == len(field) == RATE * 8
write(
    874,
    [
        0.65 * v
        + 0.061 * tone(60, i / RATE)
        + 0.031 * tone(120, i / RATE)
        + 0.016 * RAND.uniform(-1, 1)
        for i, v in enumerate(voice)
    ],
)
# All pitched and rhythmic tests are new signal patterns for this benchmark.
pluck = [
    strike(t % 0.5, [294, 415, 330, 523, 349, 277, 370, 440][int(t * 2)], 9)
    for t in (i / RATE for i in range(4 * RATE))
]
bass = [
    strike(t % 1, [98, 131, 110, 123][int(t)], 3)
    for t in (i / RATE for i in range(4 * RATE))
]
drums = [
    strike(t % 0.5, 82, 19) + 0.35 * math.exp(-38 * (t % 0.25)) * RAND.uniform(-1, 1)
    for t in (i / RATE for i in range(4 * RATE))
]
write(
    875,
    [0.26 * k for k in pluck] + [0.73 * k for k in bass] + [0.57 * k for k in drums],
)
write(
    876,
    [
        0
        if any(
            a <= i / RATE < b
            for a, b in [(1.146, 1.166), (2.808, 2.849), (4.31, 4.396), (6.14, 6.18)]
        )
        else 0.68 * v
        for i, v in enumerate(voice)
    ],
)
write(877, [0.065 * k for k in pluck], [0.56 * k for k in bass])
outside = [0.44 * v + bed(i / RATE) for i, v in enumerate(field)]
write(878, outside)
pulse = []
for i in range(RATE * 9):
    t = i / RATE
    k = int(t / 0.5)
    pulse.append(
        0.31 * strike(t % 0.5, [76, 305, 255][k % 3], 13)
        + 0.16 * strike(t % 0.25, 1143, 65)
        + 0.24 * strike(t % 0.5, [245, 369, 293, 275, 330, 391][k % 6])
    )
write(879, pulse)
write(880, [0.58 * v + 0.9 * b for v, b in zip(voice, outside)])
phrase = []
for i in range(RATE * 4):
    t = i / RATE
    k = int(t * 2)
    phrase.append(
        [0.22, 0.32, 0.44, 0.11, 0.26, 0.42, 0.33, 0.16][k]
        * strike(t % 0.5, [220, 370, 294, 0, 349, 247, 440, 330][k], 2)
    )
write(881, phrase)
gap = int(RATE * 0.137)
write(
    882,
    outside,
    [0.0] * gap + [0.63 * x + 0.002 * RAND.uniform(-1, 1) for x in outside[:-gap]],
)
write(
    883,
    [
        v * (4.8 if 1 < i / RATE < 3.3 or 5.8 < i / RATE < 7.9 else 0.62)
        for i, v in enumerate(voice)
    ],
)
