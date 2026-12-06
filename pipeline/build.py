"""Turn an OpenPowerlifting CSV into the small JSON files the D3 page reads.

    python3 -m pipeline.build                                   # data/raw/openpowerlifting.csv
    python3 -m pipeline.build --input data/raw/openipf.csv
    python3 -m pipeline.build --input data/raw/synthetic.csv    # demo data

Writes web/json/: meta, headline, dots, weight_classes, leaderboard, geography,
age, attempts and participation (.json).
"""
from __future__ import annotations

import argparse
import json
import re
import time
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd

from . import config, summaries
from .scoring import dots, weight_class

ATTEMPT_COLUMNS = {f"{lift}{k}Kg": f"{lift.lower()}{k}" for lift in ("Squat", "Bench", "Deadlift") for k in (1, 2, 3)}

# Columns we read, with memory-friendly dtypes (the full file is ~4M rows x 42 columns).
COLUMNS = {
    "Name": "category",
    "Sex": "category",
    "Event": "category",
    "Equipment": "category",
    "Age": "float32",
    "BodyweightKg": "float64",
    **{c: "float32" for c in ATTEMPT_COLUMNS},
    "Best3SquatKg": "float64",
    "Best3BenchKg": "float64",
    "Best3DeadliftKg": "float64",
    "TotalKg": "float64",
    "Place": "category",
    "Tested": "category",
    "Country": "category",
    "Federation": "category",
    "Date": "category",
    "MeetName": "category",
    "Sanctioned": "category",
}
REQUIRED = {"Name", "Sex", "Event", "Equipment", "BodyweightKg", "TotalKg", "Place", "Date"}


# --- Load & clean -----------------------------------------------------------
def load_raw(path: Path) -> pd.DataFrame:
    header = pd.read_csv(path, nrows=0).columns
    missing = REQUIRED - set(header)
    if missing:
        raise SystemExit(f"{path} is missing required columns: {', '.join(sorted(missing))}")
    use = [c for c in COLUMNS if c in header]
    return pd.read_csv(path, usecols=use, dtype={c: COLUMNS[c] for c in use})


def clean(raw: pd.DataFrame) -> tuple[pd.DataFrame, list[dict], pd.Timestamp]:
    """Filter to valid full-power results and add derived columns.

    Returns the tidy frame (one row per meet entry), a filter funnel for the
    methodology note, and the latest meet date in the file.
    """
    df = raw
    funnel = [{"step": "Rows in file", "rows": len(df)}]

    def keep(mask, step: str) -> None:
        nonlocal df
        df = df[np.asarray(mask, dtype=bool)]
        funnel.append({"step": step, "rows": len(df)})

    keep(df["Event"] == "SBD", "Full power (squat, bench and deadlift)")
    keep(df["Sex"].isin(config.SEXES), "Men's and women's divisions")
    keep(df["Equipment"].isin(config.EQUIPMENT), "Raw, Wraps, Single-ply or Multi-ply")
    keep(~df["Place"].isin(config.INVALID_PLACES) & (df["TotalKg"] > 0), "Has a valid total (no DQ or no-show)")
    if "Sanctioned" in df:
        keep(df["Sanctioned"] != "No", "Sanctioned meets")
    lo, hi = config.BODYWEIGHT_RANGE
    keep(df["BodyweightKg"].between(lo, hi), f"Bodyweight recorded ({lo:g}-{hi:g} kg)")
    dates = pd.to_datetime(df["Date"].astype(str), format="%Y-%m-%d", errors="coerce")
    keep(dates.notna(), "Valid meet date")
    dates = dates[dates.notna()]

    def number(name: str, dtype=float) -> np.ndarray:
        return df[name].to_numpy(dtype=dtype) if name in df else np.full(len(df), np.nan, dtype=dtype)

    def category(name: str):
        # Categorical columns stay compact: integer codes plus one copy of each label.
        return df[name].array if name in df else pd.Categorical([None] * len(df))

    out = pd.DataFrame(
        {
            "lifter": df["Name"].cat.codes.to_numpy(),  # integer id per unique name
            "name": category("Name"),
            "sex": df["Sex"].astype(str).to_numpy(),
            "equipment": df["Equipment"].astype(str).to_numpy(),
            "tested": (df["Tested"] == "Yes").to_numpy() if "Tested" in df else np.zeros(len(df), bool),
            "date": dates.to_numpy(),
            "year": dates.dt.year.to_numpy(),
            "age": number("Age"),
            "country": category("Country"),
            "federation": category("Federation"),
            "meet": category("MeetName"),
            "bodyweight": number("BodyweightKg"),
            "squat": number("Best3SquatKg"),
            "bench": number("Best3BenchKg"),
            "deadlift": number("Best3DeadliftKg"),
            "total": number("TotalKg"),
            **{short: number(col, np.float32) for col, short in ATTEMPT_COLUMNS.items()},
        }
    )
    out["dots"] = dots(out["total"], out["bodyweight"], out["sex"])
    out["weight_class"] = weight_class(out["bodyweight"], out["sex"])
    # A meet is one federation's event on one date; MeetName alone repeats every year.
    out["meet_id"] = out.groupby(["federation", "date", "meet"], observed=True, dropna=False, sort=False).ngroup()
    return out, funnel, dates.max()


# --- Main -------------------------------------------------------------------
def infer_source(path: Path) -> str:
    name = path.stem.lower()
    if "synthetic" in name:
        return "synthetic"
    if "openipf" in name:
        return "openipf"
    return "openpowerlifting"


def release_info(input_path: Path) -> dict | None:
    sidecar = input_path.with_suffix(".source.json")
    if sidecar.exists():
        return json.loads(sidecar.read_text())
    if re.fullmatch(r"(openpowerlifting|openipf)-\d{4}-\d{2}-\d{2}-[0-9a-f]+", input_path.stem):
        return {"release": input_path.stem}  # CSV taken straight from the release zip
    return None


def build(input_path: Path, out_dir: Path, source: str | None = None) -> dict:
    t0 = time.time()
    source = source or infer_source(input_path)
    print(f"Reading {input_path} ...")
    raw = load_raw(input_path)
    print(f"  {len(raw):,} rows in {time.time() - t0:.1f}s")

    df, funnel, data_through = clean(raw)
    del raw
    print(f"  kept {len(df):,} full-power results")

    # The newest year is usually still being entered, so trend lines stop at the last full year.
    last_full_year = data_through.year if (data_through.month, data_through.day) == (12, 31) else data_through.year - 1

    steps = {
        "headline": lambda: summaries.headline(df),
        "dots": lambda: summaries.dots_summary(df),
        "weight_classes": lambda: summaries.weight_class_summary(df),
        "leaderboard": lambda: summaries.leaderboard(df),
        "geography": lambda: summaries.geography(df),
        "age": lambda: summaries.age_curve(df),
        "attempts": lambda: summaries.attempts(df),
        "participation": lambda: summaries.participation(df, last_full_year),
    }
    outputs = {}
    for name, step in steps.items():
        t = time.time()
        outputs[name] = step()
        print(f"  {name:<15} {time.time() - t:5.1f}s")

    outputs["meta"] = {
        "source": source,
        "synthetic": source == "synthetic",
        "input_file": input_path.name,
        "release": release_info(input_path),
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "data_through": data_through.strftime("%Y-%m-%d"),
        "last_full_year": int(last_full_year),
        "rows_kept": int(len(df)),
        "funnel": funnel,
        "sexes": config.SEXES,
        "equipment": config.EQUIPMENT,
        "weight_classes": {s: config.weight_class_labels(s) for s in config.SEXES},
    }

    out_dir.mkdir(parents=True, exist_ok=True)
    for name, payload in outputs.items():
        path = out_dir / f"{name}.json"
        path.write_text(json.dumps(payload, separators=(",", ":"), allow_nan=False, ensure_ascii=False))
        print(f"  wrote {path} ({path.stat().st_size / 1024:.0f} KB)")
    print(f"Done in {time.time() - t0:.1f}s")
    return outputs


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--input", type=Path, default=config.raw_csv())
    parser.add_argument("--out", type=Path, default=config.WEB_JSON_DIR)
    parser.add_argument("--source", choices=["openpowerlifting", "openipf", "synthetic"], default=None,
                        help="label for the data source (inferred from the file name by default)")
    args = parser.parse_args(argv)
    if not args.input.exists():
        raise SystemExit(
            f"{args.input} not found. Run `python3 -m pipeline data` (real data) "
            "or `python3 -m pipeline demo` (synthetic demo data) first."
        )
    build(args.input, args.out, args.source)


if __name__ == "__main__":
    main()
