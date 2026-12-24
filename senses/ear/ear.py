#!/usr/bin/env python3
"""ear.py: sound, in the order it comes, to nameless stretches and what holds between them. No notes, beats, words, genres or titles.

  cut      a new stretch begins where the sound since the last cut is better described as two sounds than as one
  relate   each stretch is compared only with what came before: louder or softer, higher or lower, brighter, rougher, longer; is it
           moving; has something like it been heard already, and where

One rule decides every "different" here: two descriptions must save more bits than the second one costs (BIC). Below that it is "same".
Pitch is a continuous number (log2 of cycles a second), never one of twelve notes, so a slide or a bent note stays what it is.
What is still imposed, and should be doubted: 32 ms frames, 40 bands spaced as an ear spaces them, and the choice of these seven measures.

    python3 ear.py SOUND > stretches.json        [--shuffle SEED]  the same stretches in a random order, related afresh: the control
"""
import json, subprocess, sys
import numpy as np

RATE, WIN, HOP, BANDS, SHAPE = 16000, 1024, 512, 40, 12
OVERLAP = HOP / WIN          # frames share half their samples; settle() replaces this with what the recording itself shows


def sound(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


def frames(x):
    n = 1 + max(0, (len(x) - WIN) // HOP)
    f = np.lib.stride_tricks.sliding_window_view(x, WIN)[::HOP][:n] * np.hanning(WIN)
    power = np.abs(np.fft.rfft(f, axis=1)) ** 2 + 1e-10
    hz = np.fft.rfftfreq(WIN, 1 / RATE)
    mel = lambda h: 2595 * np.log10(1 + h / 700)
    edges = np.linspace(mel(60), mel(7600), BANDS + 2)
    w = np.maximum(0, np.minimum((mel(hz)[:, None] - edges[:-2]) / (edges[1:-1] - edges[:-2]), (edges[2:] - mel(hz)[:, None]) / (edges[2:] - edges[1:-1])))
    band = np.log(power @ w + 1e-10)
    dct = np.cos(np.pi / BANDS * (np.arange(BANDS) + .5)[None] * np.arange(SHAPE)[:, None])
    use = (hz > 60) & (hz < 7600)
    p = power[:, use]
    ac = np.fft.irfft(np.abs(np.fft.rfft(f, 2 * WIN, axis=1)) ** 2, axis=1)[:, :WIN]
    lo, hi = RATE // 1000, RATE // 60
    norm = ac[:, lo:hi] / (ac[:, :1] + 1e-10) / (1 - np.arange(lo, hi) / WIN)
    best = norm.max(1)
    first = np.argmax(norm >= .9 * best[:, None], axis=1)      # the shortest period nearly as good as the best: not an octave below
    while True:
        up = np.minimum(first + 1, norm.shape[1] - 1)
        climb = norm[np.arange(n), up] > norm[np.arange(n), first]
        if not climb.any():
            break
        first = np.where(climb, up, first)
    return dict(shape=band @ dct.T / BANDS, loud=10 * np.log10(p.sum(1)), high=np.log2(RATE / (first + lo)), tone=best,
                bright=(p * np.log2(hz[use])).sum(1) / p.sum(1), rough=np.log(p).mean(1) - np.log(p.mean(1)))


def cuts(s):
    """left to right, looking only at what has been heard since the last cut"""
    n, d = s.shape
    floor = s.var(0) * 1e-3 + 1e-9
    c1, c2 = np.vstack([np.zeros(d), np.cumsum(s, 0)]), np.vstack([np.zeros(d), np.cumsum(s * s, 0)])
    code = lambda a, b: OVERLAP * (b - a)[:, None] / 2 * np.log(np.maximum((c2[b] - c2[a]) / (b - a)[:, None] - ((c1[b] - c1[a]) / (b - a)[:, None]) ** 2, floor))
    out, a, least = [0], 0, 4
    for b in range(2 * least, n + 1):
        if b - a < 2 * least:
            continue
        t = np.arange(a + least, b - least + 1)
        one = code(np.array([a]), np.array([b])).sum()
        gain = one - (code(np.full_like(t, a), t) + code(t, np.full_like(t, b))).sum(1) - d * np.log(OVERLAP * (b - a))
        k = int(np.argmax(gain))
        if gain[k] > 0:
            a = int(t[k])
            out.append(a)
    return out + [n]


def settle(s):
    """Neighbouring frames repeat each other, so n of them are worth fewer. How many fewer is measured once, inside the stretches of a
    first cutting, and the cutting is done again with it. Once only: repeating it feeds on itself, since longer stretches look more
    alike inside (tried 2026-12-23: 72 s of speech became one stretch). This is the one place that looks at the whole recording."""
    global OVERLAP
    OVERLAP, up, down = HOP / WIN, 0.0, 0.0
    at = cuts(s)
    for a, b in zip(at[:-1], at[1:]):
        x = s[a:b] - s[a:b].mean(0)
        up, down = up + (x[1:] * x[:-1]).sum(0), down + (x * x).sum(0) * (b - a - 1) / (b - a)
    rho = float(np.clip(np.mean(up / (down + 1e-12)), 0, .98))
    OVERLAP = min(HOP / WIN, (1 - rho) / (1 + rho))
    return cuts(s)


def differs(p, q):
    """is one level enough for both, or do they need two? bits saved against the price of one more number"""
    n = OVERLAP * (len(p) + len(q))
    both = np.concatenate([p, q])
    within = (((p - p.mean()) ** 2).sum() + ((q - q.mean()) ** 2).sum()) / len(both) + 1e-9
    return n / 2 * np.log((both.var() + 1e-9) / within) > np.log(n) / 2


def moving(y):
    t = np.arange(len(y)) - (len(y) - 1) / 2
    k = (t @ (y - y.mean())) / (t @ t)
    left = ((y - y.mean() - k * t) ** 2).mean() + 1e-9
    n = OVERLAP * len(y)
    return ("rising" if k > 0 else "falling") if n / 2 * np.log((y.var() + 1e-9) / left) > np.log(max(n, 2)) / 2 else "steady"


def alike(p, q):
    """can one description serve both stretches? (loudness is left out: the same thing may come back louder)"""
    p, q = p[:, 1:], q[:, 1:]
    n, both = OVERLAP * (len(p) + len(q)), np.concatenate([p, q])
    v = lambda x: np.log(x.var(0) + 1e-6).sum()
    gain = n / 2 * v(both) - OVERLAP * (len(p) * v(p) + len(q) * v(q)) / 2
    return p.shape[1] * np.log(n) - gain       # above 0: they are one sound


def relate(F, spans):
    out, runs_before = [], {}
    way = lambda k, a, b: ("up" if F[k][b[0]:b[1]].mean() > F[k][a[0]:a[1]].mean() else "down") if differs(F[k][a[0]:a[1]], F[k][b[0]:b[1]]) else "same"
    for i, s in enumerate(spans):
        f = {"high_moves": moving(F["high"][s[0]:s[1]]), "loud_moves": moving(F["loud"][s[0]:s[1]])}
        again, carried = None, 0
        if i:
            p = spans[i - 1]
            for k in ("loud", "high", "bright", "rough", "tone"):
                f[k] = way(k, p, s)
            a, b = s[1] - s[0], p[1] - p[0]
            f["long"] = "same" if abs(a - b) <= 1 else "up" if a > b else "down"
            # which earlier stretches could this one be? and is it carrying on a run that has been heard before?
            now = {j for j, q in enumerate(spans[:i - 1]) if alike(F["shape"][q[0]:q[1]], F["shape"][s[0]:s[1]]) > 0}
            runs = {j: runs_before.get(j - 1, 0) + 1 for j in now}
            again = max(runs, key=lambda j: (runs[j], -j)) if runs else None
            carried, runs_before = (runs[again] if runs else 0), runs
            f["carries_on"] = "yes" if carried > 1 else "no"
        out.append({"i": i, "from": round(s[0] * HOP / RATE, 3), "to": round(s[1] * HOP / RATE, 3), "again": again, "run": carried, "features": f})
    return out


def main():
    F = frames(sound(sys.argv[1]))
    at = settle(F["shape"])
    spans = list(zip(at[:-1], at[1:]))
    if "--shuffle" in sys.argv:
        order = np.random.default_rng(int(sys.argv[sys.argv.index("--shuffle") + 1])).permutation(len(spans))
        spans = [spans[k] for k in order]
    json.dump({"seconds": round(len(F["loud"]) * HOP / RATE, 2), "frame_worth": round(OVERLAP, 3), "stretches": relate(F, spans)}, sys.stdout)


if __name__ == "__main__":
    main()
