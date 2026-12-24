#!/usr/bin/env python3
"""raw.py OUT SOUND...: what reaches the ear, uncut and unlabelled: loud, tone, rough, bright, high, every 64 ms, as float32 rows."""
import os, sys
import numpy as np
from ear import frames, sound
out = sys.argv[1]
for p in sys.argv[2:]:
    to = os.path.join(out, os.path.basename(p).replace(".src", ".f32"))
    if os.path.exists(to): continue
    try:
        F = frames(sound(p))
        np.stack([F[k][::2] for k in ("loud", "tone", "rough", "bright", "high")], 1).astype("<f4").tofile(to + ".part"); os.replace(to + ".part", to)
    except Exception as e: print("GAP", p, type(e).__name__, e)
