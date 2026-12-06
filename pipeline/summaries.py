"""Summaries the dashboard reads, computed from the cleaned frame (see build.clean).

Every summary is computed for each selection the page offers:
scope ("all" / "tested") x sex x equipment.
"""
from __future__ import annotations

from typing import Callable

import numpy as np
import pandas as pd

from . import config

SCOPES = ("all", "tested")
QUANTILES = (0.10, 0.25, 0.50, 0.75, 0.90)
LIFTS = ("squat", "bench", "deadlift")


# --- Helpers ----------------------------------------------------------------
def r1(x) -> float | None:
    """Round to 0.1 for JSON; NaN/None becomes null."""
    if x is None or pd.isna(x):
        return None
    return round(float(x), 1)


def text(x) -> str | None:
    return None if x is None or pd.isna(x) else str(x)


def scoped(df: pd.DataFrame, scope: str) -> pd.DataFrame:
    return df if scope == "all" else df[df["tested"]]


def best_per_lifter(df: pd.DataFrame, keys: list[str], metric: str) -> pd.DataFrame:
    """Each lifter's single best entry (by `metric`) within each `keys` group, sorted best first.

    Counting lifters rather than entries keeps people who compete often from
    dominating the distributions.
    """
    ordered = df.sort_values(metric, ascending=False, kind="stable")
    return ordered.drop_duplicates(subset=[*keys, "lifter"], keep="first")


def by_selection(df: pd.DataFrame, summarize: Callable[[pd.DataFrame], dict], empty: Callable[[], dict]) -> dict:
    """{scope: {sex: {equipment: summarize(rows)}}}, with `empty()` for selections with no rows."""
    result: dict = {}
    for scope in SCOPES:
        rows = scoped(df, scope)
        positions = rows.groupby(["sex", "equipment"], observed=True).indices
        result[scope] = {
            sex: {
                eq: summarize(rows.iloc[positions[(sex, eq)]]) if (sex, eq) in positions else empty()
                for eq in config.EQUIPMENT
            }
            for sex in config.SEXES
        }
    return result


# --- Distributions (original charts) -----------------------------------------
def weight_class_summary(df: pd.DataFrame) -> dict:
    """Total percentiles and median lifts per weight class (best total per lifter per class)."""

    def summarize(rows: pd.DataFrame) -> list[dict]:
        sex = rows["sex"].iloc[0]
        best = best_per_lifter(rows, ["weight_class"], "total")
        grouped = best.groupby("weight_class", observed=True)
        counts = grouped.size()
        quantiles = grouped["total"].quantile(list(QUANTILES)).unstack()
        medians = grouped[list(LIFTS)].median()
        out = []
        for wc in config.weight_class_labels(sex):
            n = int(counts.get(wc, 0))
            row = {"wc": wc, "n": n}
            for q in QUANTILES:
                row[f"p{round(q * 100)}"] = r1(quantiles.loc[wc, q]) if n else None
            for lift in LIFTS:
                row[lift] = r1(medians.loc[wc, lift]) if n else None
            out.append(row)
        return out

    result = by_selection(df, summarize, list)
    # Fill selections with no rows with empty classes so the page can still draw the axis.
    for scope in SCOPES:
        for sex in config.SEXES:
            for eq in config.EQUIPMENT:
                if not result[scope][sex][eq]:
                    result[scope][sex][eq] = [
                        {"wc": wc, "n": 0, **{f"p{round(q * 100)}": None for q in QUANTILES}, **{l: None for l in LIFTS}}
                        for wc in config.weight_class_labels(sex)
                    ]
    return result


def dots_summary(df: pd.DataFrame) -> dict:
    """DOTS histogram + percentile lookup table (best DOTS per lifter)."""
    width, top = config.DOTS_BIN_WIDTH, config.DOTS_MAX
    n_bins = top // width
    grid = np.array(config.PERCENTILE_GRID)

    def summarize(rows: pd.DataFrame) -> dict:
        values = best_per_lifter(rows, [], "dots")["dots"].to_numpy()
        bins = np.clip((values // width).astype(int), 0, n_bins - 1)
        pct = np.percentile(values, grid)
        return {
            "n": int(len(values)),
            "counts": np.bincount(bins, minlength=n_bins).tolist(),
            "quantiles": [[float(p), round(float(v), 1)] for p, v in zip(grid, pct)],
        }

    result = by_selection(df, summarize, lambda: {"n": 0, "counts": [0] * n_bins, "quantiles": []})
    return {"bin_width": width, "max": top, **result}


def participation(df: pd.DataFrame, last_full_year: int) -> dict:
    """Unique lifters and entries per year, by equipment and sex (complete years only)."""
    result: dict = {}
    for scope in SCOPES:
        rows = scoped(df, scope)
        rows = rows[rows["year"] <= last_full_year]
        stats = rows.groupby(["equipment", "sex", "year"], observed=True)["lifter"].agg(entries="size", lifters="nunique")
        result[scope] = {}
        for equipment in config.EQUIPMENT:
            result[scope][equipment] = {}
            years_present = rows.loc[rows["equipment"] == equipment, "year"]
            if years_present.empty:
                for sex in config.SEXES:
                    result[scope][equipment][sex] = []
                continue
            years = range(int(years_present.min()), last_full_year + 1)
            for sex in config.SEXES:
                series = []
                for year in years:
                    key = (equipment, sex, year)
                    has = key in stats.index
                    series.append(
                        {
                            "year": year,
                            "lifters": int(stats.loc[key, "lifters"]) if has else 0,
                            "entries": int(stats.loc[key, "entries"]) if has else 0,
                        }
                    )
                result[scope][equipment][sex] = series
    return result


# --- Headline numbers -------------------------------------------------------
def headline(df: pd.DataFrame) -> dict:
    def summarize(rows: pd.DataFrame) -> dict:
        return {
            "lifters": int(rows["lifter"].nunique()),
            "entries": int(len(rows)),
            "meets": int(rows["meet_id"].nunique()),
            "countries": int(rows["country"].nunique()),
            "federations": int(rows["federation"].nunique()),
            "first_year": int(rows["year"].min()),
            "last_year": int(rows["year"].max()),
        }

    empty = {"lifters": 0, "entries": 0, "meets": 0, "countries": 0, "federations": 0, "first_year": None, "last_year": None}
    return by_selection(df, summarize, lambda: dict(empty))


# --- Leaderboard ------------------------------------------------------------
LEADERBOARD_COLUMNS = [
    "name", "country", "bodyweight", "weight_class", "squat", "bench", "deadlift", "total", "dots",
    "federation", "date", "meet",
]


def _leaderboard_rows(best: pd.DataFrame) -> list[list]:
    rows = []
    for r in best.itertuples(index=False):
        rows.append(
            [
                text(r.name), text(r.country), r1(r.bodyweight), text(r.weight_class), r1(r.squat), r1(r.bench),
                r1(r.deadlift), r1(r.total), r1(r.dots), text(r.federation),
                r.date.strftime("%Y-%m-%d") if not pd.isna(r.date) else None, text(r.meet),
            ]
        )
    return rows


def leaderboard(df: pd.DataFrame) -> dict:
    """Top lifters by DOTS ("all"), and by total within each weight class. One row per lifter."""

    def summarize(rows: pd.DataFrame) -> dict:
        board = {"all": _leaderboard_rows(best_per_lifter(rows, [], "dots").head(config.LEADERBOARD_TOP))}
        by_total = best_per_lifter(rows, ["weight_class"], "total")
        for wc, group in by_total.groupby("weight_class", observed=True, sort=False):
            board[wc] = _leaderboard_rows(group.head(config.LEADERBOARD_TOP_PER_CLASS))
        return board

    return {"columns": LEADERBOARD_COLUMNS, **by_selection(df, summarize, lambda: {"all": []})}


# --- Countries & federations ------------------------------------------------
def geography(df: pd.DataFrame) -> dict:
    """Most lifters and highest median best-DOTS, by lifter's home country and by federation."""

    def rank(rows: pd.DataFrame, dim: str) -> dict:
        known = rows[rows[dim].notna()]
        total_lifters = rows["lifter"].nunique()
        min_lifters = config.geo_min_lifters(total_lifters)
        if known.empty:
            return {"most": [], "strongest": [], "coverage": 0.0, "min_lifters": min_lifters}
        best = best_per_lifter(known, [dim], "dots")
        stats = best.groupby(dim, observed=True)["dots"].agg(lifters="size", median_dots="median")
        most = stats.sort_values("lifters", ascending=False, kind="stable").head(config.GEO_TOP)
        strong = stats[stats["lifters"] >= min_lifters].sort_values("median_dots", ascending=False, kind="stable")
        fmt = lambda table: [[str(name), int(row["lifters"]), r1(row["median_dots"])] for name, row in table.iterrows()]
        return {
            "most": fmt(most),
            "strongest": fmt(strong.head(config.GEO_TOP)),
            "coverage": round(known["lifter"].nunique() / total_lifters, 3) if total_lifters else 0.0,
            "min_lifters": min_lifters,
        }

    def summarize(rows: pd.DataFrame) -> dict:
        return {"country": rank(rows, "country"), "federation": rank(rows, "federation")}

    empty = lambda: {
        d: {"most": [], "strongest": [], "coverage": 0.0, "min_lifters": config.GEO_MIN_LIFTERS_STEPS[0]}
        for d in ("country", "federation")
    }
    return by_selection(df, summarize, empty)


# --- Age curves -------------------------------------------------------------
def age_curve(df: pd.DataFrame) -> dict:
    """Median (and middle 50%) of each lifter's best DOTS at each age, plus the peak age."""
    lo, hi = config.AGE_RANGE

    def summarize(rows: pd.DataFrame) -> dict:
        total_lifters = rows["lifter"].nunique()
        aged = rows[rows["age"].between(lo, hi)]
        if aged.empty:
            return {"points": [], "peak": None, "coverage": 0.0}
        # OpenPowerlifting writes approximate ages as x.5 ("23 or 24"); floor keeps the lower bound.
        aged = aged.assign(age_year=np.floor(aged["age"]).astype(int))
        best = best_per_lifter(aged, ["age_year"], "dots")
        grouped = best.groupby("age_year")["dots"]
        stats = pd.DataFrame(
            {"n": grouped.size(), "p25": grouped.quantile(0.25), "p50": grouped.median(), "p75": grouped.quantile(0.75)}
        )
        stats = stats[stats["n"] >= config.AGE_MIN_LIFTERS]
        candidates = stats[stats["n"] >= config.AGE_PEAK_MIN_LIFTERS]
        peak = None
        if not candidates.empty:
            age = int(candidates["p50"].idxmax())
            peak = {"age": age, "p50": r1(candidates.loc[age, "p50"]), "n": int(candidates.loc[age, "n"])}
        return {
            "points": [[int(a), int(r["n"]), r1(r["p25"]), r1(r["p50"]), r1(r["p75"])] for a, r in stats.iterrows()],
            "peak": peak,
            "coverage": round(aged["lifter"].nunique() / total_lifters, 3) if total_lifters else 0.0,
        }

    return by_selection(df, summarize, lambda: {"points": [], "peak": None, "coverage": 0.0})


# --- Attempts ---------------------------------------------------------------
def attempts(df: pd.DataFrame) -> dict:
    """Success rate of 1st/2nd/3rd attempts per lift, and the typical jump between attempts.

    OpenPowerlifting records a missed attempt as a negative weight; blank means not recorded.
    """

    def summarize(rows: pd.DataFrame) -> dict:
        out = {"entries": int(len(rows)), "lifts": {}}
        for lift in LIFTS:
            tries = [rows[f"{lift}{k}"] for k in (1, 2, 3)]
            rates, counts = [], []
            for t in tries:
                made, missed = int((t > 0).sum()), int((t < 0).sum())
                counts.append(made + missed)
                rates.append(round(made / (made + missed), 4) if made + missed else None)
            jump_kg, jump_pct = [], []
            for a, b in ((tries[0], tries[1]), (tries[1], tries[2])):
                both = a.notna() & b.notna() & (a != 0) & (b != 0)
                diff = b[both].abs() - a[both].abs()
                jump_kg.append(r1(diff.median()) if both.any() else None)
                jump_pct.append(r1((diff / a[both].abs()).median() * 100) if both.any() else None)
            out["lifts"][lift] = {
                "rates": rates,
                "attempts": counts,
                "jump_kg": jump_kg,
                "jump_pct": jump_pct,
                "coverage": round(float(tries[0].notna().mean()), 3) if len(rows) else 0.0,
            }
        return out

    def empty() -> dict:
        blank = {"rates": [None] * 3, "attempts": [0] * 3, "jump_kg": [None] * 2, "jump_pct": [None] * 2, "coverage": 0.0}
        return {"entries": 0, "lifts": {lift: dict(blank) for lift in LIFTS}}

    return by_selection(df, summarize, empty)
