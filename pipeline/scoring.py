"""DOTS score and weight-class assignment.

web/js/scoring.js implements the same formulas for the in-browser calculator;
tests/test_js_parity.py checks that the two agree.
"""
from __future__ import annotations

import numpy as np

from . import config

# DOTS coefficients (a*x^4 + b*x^3 + c*x^2 + d*x + e), as used by OpenPowerlifting.
DOTS_COEFFICIENTS = {
    "M": (-0.0000010930, 0.0007391293, -0.1918759221, 24.0900756, -307.75076),
    "F": (-0.0000010706, 0.0005158568, -0.1126655495, 13.6175032, -57.96288),
}
# Bodyweights outside these bounds are scored as if they were at the bound.
DOTS_BODYWEIGHT_BOUNDS = {"M": (40.0, 210.0), "F": (40.0, 150.0)}


def dots(total, bodyweight, sex):
    """DOTS score. Accepts scalars or array-likes (vectorized). Unknown sex -> NaN."""
    total = np.asarray(total, dtype=float)
    bodyweight = np.asarray(bodyweight, dtype=float)
    sex = np.asarray(sex)
    shape = np.broadcast(total, bodyweight, sex).shape
    out = np.full(shape, np.nan)
    for s, (a, b, c, d, e) in DOTS_COEFFICIENTS.items():
        lo, hi = DOTS_BODYWEIGHT_BOUNDS[s]
        x = np.clip(bodyweight, lo, hi)
        denominator = (((a * x + b) * x + c) * x + d) * x + e
        out = np.where(sex == s, total * 500.0 / denominator, out)
    return float(out) if out.ndim == 0 else out


def weight_class(bodyweight, sex):
    """IPF weight-class label ("83", "120+") for each bodyweight. Unknown sex -> None."""
    bodyweight = np.atleast_1d(np.asarray(bodyweight, dtype=float))
    sex = np.broadcast_to(np.asarray(sex), bodyweight.shape)
    out = np.full(bodyweight.shape, None, dtype=object)
    for s, limits in config.WEIGHT_CLASSES.items():
        labels = np.array(config.weight_class_labels(s), dtype=object)
        mask = sex == s
        # side="left": a lifter at exactly 83.00 kg is in the 83 class.
        idx = np.searchsorted(np.asarray(limits, dtype=float), bodyweight[mask], side="left")
        out[mask] = labels[idx]
    return out
