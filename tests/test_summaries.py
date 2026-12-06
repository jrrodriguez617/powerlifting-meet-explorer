"""New dashboard summaries: headline numbers, leaderboard, countries/federations, age curves, attempts."""
import pandas as pd
import pytest

from pipeline import build, config, summaries

BASE = dict(Sex="M", Event="SBD", Equipment="Raw", Place="1", Tested="Yes", Sanctioned="Yes")


def entry(name, total, bw, date, **extra):
    row = dict(BASE, Name=name, TotalKg=total, BodyweightKg=bw, Date=date,
               Best3SquatKg=total * 0.36, Best3BenchKg=total * 0.25, Best3DeadliftKg=total * 0.39)
    row.update(extra)
    return row


@pytest.fixture
def df(tmp_path):
    rows = [
        entry("Al", 700, 82, "2024-03-01", Age=24, Country="Norway", Federation="NPF", MeetName="Nationals",
              Squat1Kg=240, Squat2Kg=-250, Squat3Kg=250, Bench1Kg=170, Bench2Kg=175, Bench3Kg=-180),
        entry("Al", 720, 83, "2025-03-01", Age=25.5, Country="Norway", Federation="NPF", MeetName="Nationals",
              Squat1Kg=245, Squat2Kg=255, Squat3Kg=-262.5, Bench1Kg=172.5, Bench2Kg=-177.5, Bench3Kg=-177.5),
        entry("Bo", 650, 92, "2025-03-01", Age=24, Country="Sweden", Federation="SPF", MeetName="Nationals"),
        entry("Cy", 600, 74, "2025-03-01", Age=40, Federation="NPF", MeetName="Nationals"),  # no country
        entry("Di", 500, 74, "2025-06-01", Age=40, Country="Norway", Federation="NPF", MeetName="Summer Open"),
    ]
    path = tmp_path / "opl.csv"
    pd.DataFrame(rows).to_csv(path, index=False)
    cleaned, _, _ = build.clean(build.load_raw(path))
    return cleaned


def test_headline_counts_meets_by_federation_date_and_name(df):
    h = summaries.headline(df)["all"]["M"]["Raw"]
    # Two NPF "Nationals" a year apart are different meets; SPF Nationals on the same day is a third.
    assert h == {"lifters": 4, "entries": 5, "meets": 4, "countries": 2, "federations": 2,
                 "first_year": 2024, "last_year": 2025}


def test_leaderboard_lists_each_lifter_once_best_first(df):
    board = summaries.leaderboard(df)
    cols = board["columns"]
    rows = board["all"]["M"]["Raw"]["all"]
    names = [r[cols.index("name")] for r in rows]
    assert names[0] == "Al" and names.count("Al") == 1
    assert rows[0][cols.index("total")] == 720  # Al's better meet
    dots = [r[cols.index("dots")] for r in rows]
    assert dots == sorted(dots, reverse=True)
    # Within a class, lifters are ranked by total
    assert [r[cols.index("name")] for r in board["all"]["M"]["Raw"]["74"]] == ["Cy", "Di"]


def test_geography_skips_unknown_countries(df, monkeypatch):
    monkeypatch.setattr(config, "GEO_MIN_LIFTERS_STEPS", (1,))
    geo = summaries.geography(df)["all"]["M"]["Raw"]
    most = {name: lifters for name, lifters, _ in geo["country"]["most"]}
    assert most == {"Norway": 2, "Sweden": 1}
    assert geo["country"]["coverage"] == 0.75
    assert {name for name, *_ in geo["federation"]["most"]} == {"NPF", "SPF"}


def test_geography_min_lifters_scales_with_selection():
    assert config.geo_min_lifters(1_000) == 100
    assert config.geo_min_lifters(60_000) == 250
    assert config.geo_min_lifters(157_000) == 500
    assert config.geo_min_lifters(400_000) == 1000


def test_age_curve_uses_best_per_lifter_per_age(df, monkeypatch):
    monkeypatch.setattr(config, "AGE_MIN_LIFTERS", 1)
    monkeypatch.setattr(config, "AGE_PEAK_MIN_LIFTERS", 2)
    curve = summaries.age_curve(df)["all"]["M"]["Raw"]
    points = {age: n for age, n, *_ in curve["points"]}
    assert points == {24: 2, 25: 1, 40: 2}  # 25.5 ("25 or 26") counts as 25
    assert curve["peak"]["age"] in (24, 40)
    assert curve["coverage"] == 1.0


def test_attempt_success_rates_and_jumps(df):
    lifts = summaries.attempts(df)["all"]["M"]["Raw"]["lifts"]
    squat, bench = lifts["squat"], lifts["bench"]
    assert squat["attempts"] == [2, 2, 2]
    assert squat["rates"] == [1.0, 0.5, 0.5]
    assert bench["rates"] == [1.0, 0.5, 0.0]
    assert squat["jump_kg"] == [10.0, 3.8]  # medians of (10, 10) and (0, 7.5)
    assert squat["coverage"] == 0.4  # 2 of 5 entries have attempts recorded
