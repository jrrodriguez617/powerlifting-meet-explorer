"""Generate a SYNTHETIC OpenPowerlifting-format CSV for demos and tests.

These are made-up lifters, not real results. The page shows a "synthetic data"
banner whenever it is built from this file.

    python3 -m pipeline.synthetic                 # writes data/raw/synthetic.csv
    python3 -m pipeline.synthetic --entries 20000
"""
from __future__ import annotations

import argparse
from datetime import date

import numpy as np
import pandas as pd

from . import config
from .scoring import DOTS_BODYWEIGHT_BOUNDS, DOTS_COEFFICIENTS

# Typical DOTS by sex and equipment, and each lift's rough share of the total.
DOTS_MEAN = {"M": 330.0, "F": 300.0}
EQUIPMENT_BONUS = {"Raw": 0.0, "Wraps": 15.0, "Single-ply": 40.0, "Multi-ply": 75.0}
LIFT_SHARE = {"M": (0.36, 0.25, 0.39), "F": (0.37, 0.21, 0.42)}
# Planned attempts as a share of the lifter's capacity, and how often each one is made.
ATTEMPT_PLAN = (0.91, 0.96, 1.01)
MAKE_RATE = {"squat": (0.92, 0.82, 0.58), "bench": (0.90, 0.76, 0.48), "deadlift": (0.94, 0.84, 0.55)}
COUNTRIES = [f"Country {c}" for c in "ABCDEFGHIJKL"]
FEDERATIONS_TESTED = [f"Tested Fed {i}" for i in range(1, 6)]
FEDERATIONS_OPEN = [f"Open Fed {i}" for i in range(1, 4)]
# Equipment mix by the era a lifter started competing (raw took over after ~2010).
ERA_MIX = [
    (2008, [0.15, 0.05, 0.45, 0.35]),
    (2015, [0.45, 0.15, 0.30, 0.10]),
    (9999, [0.75, 0.10, 0.12, 0.03]),
]


def _denominator(bodyweight: np.ndarray, sex: np.ndarray) -> np.ndarray:
    out = np.empty_like(bodyweight)
    for s, (a, b, c, d, e) in DOTS_COEFFICIENTS.items():
        lo, hi = DOTS_BODYWEIGHT_BOUNDS[s]
        x = np.clip(bodyweight, lo, hi)
        out = np.where(sex == s, (((a * x + b) * x + c) * x + d) * x + e, out)
    return out


def _round_plate(x: np.ndarray) -> np.ndarray:
    return np.round(x / 2.5) * 2.5


def generate(entries: int = 150_000, seed: int = 7, through: date = date(2026, 11, 28)) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    first_year, last_year = 1975, through.year

    # Lifters: when they started, sex, equipment, federation type, baseline strength.
    years = np.arange(first_year, last_year + 1)
    weights = np.exp(0.085 * (years - first_year))
    n_lifters = int(entries / 2.2)
    start = rng.choice(years, n_lifters, p=weights / weights.sum())
    female_share = 0.08 + 0.30 * (start - first_year) / (last_year - first_year)
    sex = np.where(rng.random(n_lifters) < female_share, "F", "M")
    equipment = np.empty(n_lifters, dtype=object)
    for i, s in enumerate(start):
        mix = next(m for cutoff, m in ERA_MIX if s < cutoff)
        equipment[i] = config.EQUIPMENT[rng.choice(4, p=mix)]
    tested = rng.random(n_lifters) < 0.55
    country_p = np.linspace(3, 0.5, len(COUNTRIES))
    country = np.array(COUNTRIES, dtype=object)[rng.choice(len(COUNTRIES), n_lifters, p=country_p / country_p.sum())]
    country[rng.random(n_lifters) < 0.10] = None  # home country not always recorded
    federation = np.where(
        tested,
        np.array(FEDERATIONS_TESTED, dtype=object)[rng.integers(0, len(FEDERATIONS_TESTED), n_lifters)],
        np.array(FEDERATIONS_OPEN, dtype=object)[rng.integers(0, len(FEDERATIONS_OPEN), n_lifters)],
    )
    start_age = np.clip(rng.normal(27, 9, n_lifters), 14, 68)
    base_dots = np.array([DOTS_MEAN[s] for s in sex]) + np.array([EQUIPMENT_BONUS[e] for e in equipment])
    base_dots = base_dots + rng.normal(0, 60, n_lifters)
    base_bw = np.where(sex == "M", rng.lognormal(np.log(88), 0.18, n_lifters), rng.lognormal(np.log(67), 0.20, n_lifters))

    # Entries: each lifter competes a few times, a year or two apart, improving a little each meet.
    meets = np.minimum(rng.geometric(0.42, n_lifters), 12)
    lifter = np.repeat(np.arange(n_lifters), meets)
    starts = np.cumsum(meets) - meets
    meet_no = np.arange(len(lifter)) - np.repeat(starts, meets)
    gaps = rng.geometric(0.65, len(lifter)) - 1
    gaps[starts] = 0
    cum = np.cumsum(gaps)
    year = start[lifter] + cum - np.repeat(cum[starts], meets)
    keep = year <= last_year
    lifter, meet_no, year = lifter[keep], meet_no[keep], year[keep]
    n = len(lifter)

    s = sex[lifter]
    age = start_age[lifter] + (year - start[lifter])
    bw = np.clip(base_bw[lifter] * rng.normal(1, 0.02, n), 40, 200)
    age_factor = np.clip(1 - 0.00025 * (age - 27) ** 2, 0.55, 1)  # strength peaks in the late 20s
    score = np.clip((base_dots[lifter] + 8 * np.minimum(meet_no, 6)) * age_factor + rng.normal(0, 15, n), 120, 650)
    capacity_total = score * _denominator(bw, s) / 500
    shares = np.array([LIFT_SHARE[x] for x in s]) * rng.normal(1, 0.05, (n, 3))
    shares /= shares.sum(axis=1, keepdims=True)
    capacity = capacity_total[:, None] * shares

    # Three attempts per lift; the best made attempt counts (the opener is made if all three would miss).
    attempts, lifts = {}, np.zeros((n, 3))
    for j, lift in enumerate(("squat", "bench", "deadlift")):
        planned = _round_plate(capacity[:, j : j + 1] * np.array(ATTEMPT_PLAN))
        made = rng.random((n, 3)) < np.array(MAKE_RATE[lift])
        made[~made.any(axis=1), 0] = True
        lifts[:, j] = np.where(made, planned, 0).max(axis=1)
        attempts[lift] = np.where(made, planned, -planned)
    total = lifts.sum(axis=1)
    recorded = rng.random(n) < 0.85  # attempts aren't published for every meet

    day_limit = np.where(year == through.year, through.timetuple().tm_yday, 365)
    day = np.minimum(rng.integers(0, 24, n) * 15, day_limit - 1)  # meets cluster on a few dates a year
    dates = (pd.to_datetime(year.astype(str), format="%Y") + pd.to_timedelta(day, unit="D")).strftime("%Y-%m-%d")

    # Noise the pipeline must filter out: other events, DQs, no-shows, Mx, unsanctioned meets.
    roll = rng.random(n)
    event = np.where(roll < 0.08, "B", np.where(roll < 0.11, "D", "SBD"))
    place = rng.choice(["1", "2", "3", "4", "G", "DQ", "NS", "DD"], n, p=[0.40, 0.25, 0.17, 0.13, 0.01, 0.025, 0.01, 0.005])
    sex_out = np.where(rng.random(n) < 0.003, "Mx", s)
    no_total = np.isin(place, ["DQ", "NS", "DD"])

    attempt_columns = {}
    for lift in ("squat", "bench", "deadlift"):
        for k in range(3):
            values = np.where(recorded, attempts[lift][:, k], np.nan)
            in_event = event == "SBD" if lift == "squat" else (event != "D" if lift == "bench" else event != "B")
            attempt_columns[f"{lift.capitalize()}{k + 1}Kg"] = np.where(in_event, values, np.nan)
    age_out = np.where(rng.random(n) < 0.25, np.nan, np.floor(age))  # age missing for some entries

    df = pd.DataFrame(
        {
            "Name": [f"Synthetic Lifter {i}" for i in lifter],
            "Sex": sex_out,
            "Event": event,
            "Equipment": equipment[lifter],
            "Age": age_out,
            "BodyweightKg": np.round(bw, 2),
            **attempt_columns,
            "Best3SquatKg": np.where(event == "SBD", lifts[:, 0], np.nan),
            "Best3BenchKg": np.where(event != "D", lifts[:, 1], np.nan),
            "Best3DeadliftKg": np.where(event != "B", lifts[:, 2], np.nan),
            "TotalKg": np.where(no_total, np.nan, np.where(event == "SBD", total, np.nan)),
            "Place": place,
            "Tested": np.where(tested[lifter], "Yes", ""),
            "Country": country[lifter],
            "Federation": federation[lifter],
            "Date": dates,
            "MeetName": np.array([f"Synthetic Open {m}" for m in range(1, 9)])[rng.integers(0, 8, n)],
            "Sanctioned": np.where(rng.random(n) < 0.01, "No", "Yes"),
        }
    )
    return df.sort_values("Date", kind="stable").reset_index(drop=True)


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--entries", type=int, default=150_000)
    parser.add_argument("--seed", type=int, default=7)
    args = parser.parse_args(argv)
    config.RAW_DIR.mkdir(parents=True, exist_ok=True)
    path = config.raw_csv("synthetic")
    df = generate(args.entries, args.seed)
    df.to_csv(path, index=False)
    print(f"Wrote {len(df):,} synthetic rows to {path.relative_to(config.ROOT)}")


if __name__ == "__main__":
    main()
