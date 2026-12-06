"""Paths, data sources and analysis settings shared by the pipeline."""
from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW_DIR = ROOT / "data" / "raw"
WEB_JSON_DIR = ROOT / "web" / "json"

# OpenPowerlifting bulk CSVs (published weekly).
# https://openpowerlifting.gitlab.io/opl-csv/bulk-csv.html
DATASETS = {
    "openpowerlifting": "https://openpowerlifting.gitlab.io/opl-csv/files/openpowerlifting-latest.zip",
    "openipf": "https://openpowerlifting.gitlab.io/opl-csv/files/openipf-latest.zip",
}
DEFAULT_DATASET = "openpowerlifting"


def raw_csv(dataset: str = DEFAULT_DATASET) -> Path:
    return RAW_DIR / f"{dataset}.csv"


# --- What counts as a result we analyze -------------------------------------
SEXES = ["M", "F"]  # "Mx" divisions are too small to chart on their own
EQUIPMENT = ["Raw", "Wraps", "Single-ply", "Multi-ply"]
INVALID_PLACES = {"DQ", "DD", "NS"}  # disqualified, doping DQ, no-show
BODYWEIGHT_RANGE = (30.0, 250.0)  # kg; outside this is almost always a data-entry error

# IPF weight classes (upper limits, kg). Lifters are assigned a class from their
# recorded bodyweight, so every federation's results line up on one set of classes.
# The heaviest class is open-ended ("120+", "84+").
WEIGHT_CLASSES = {
    "M": [59, 66, 74, 83, 93, 105, 120],
    "F": [47, 52, 57, 63, 69, 76, 84],
}


def weight_class_labels(sex: str) -> list[str]:
    limits = WEIGHT_CLASSES[sex]
    return [f"{x:g}" for x in limits] + [f"{limits[-1]:g}+"]


# --- Output settings --------------------------------------------------------
DOTS_BIN_WIDTH = 10
DOTS_MAX = 700  # the last histogram bin holds everything at or above this
# Percentile grid for the "where do you rank?" lookup: every 1% up to 99, then every 0.1%.
PERCENTILE_GRID = [float(p) for p in range(0, 99)] + [round(99 + i / 10, 1) for i in range(0, 11)]

# Leaderboard: top lifters by DOTS overall, and by total within each weight class.
LEADERBOARD_TOP = 50
LEADERBOARD_TOP_PER_CLASS = 20

# Countries & federations: how many to list, and the minimum lifters to rank by strength.
# The minimum scales with the selection (about 0.5% of its lifters, rounded down to a step),
# so a handful of national-team lifters can't put a small country at the top.
GEO_TOP = 12
GEO_MIN_LIFTERS_STEPS = (100, 250, 500, 1000)
GEO_MIN_SHARE = 0.005


def geo_min_lifters(selection_lifters: int) -> int:
    target = selection_lifters * GEO_MIN_SHARE
    return max([s for s in GEO_MIN_LIFTERS_STEPS if s <= target], default=GEO_MIN_LIFTERS_STEPS[0])

# Age curves: ages shown, lifters needed to plot an age, and to call it the peak.
AGE_RANGE = (14, 75)
AGE_MIN_LIFTERS = 50
AGE_PEAK_MIN_LIFTERS = 200
