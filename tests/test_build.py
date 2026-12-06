import json

import pandas as pd
import pytest

from pipeline import build, config, summaries
from pipeline.synthetic import generate

HEADER = "Name,Sex,Event,Equipment,BodyweightKg,Best3SquatKg,Best3BenchKg,Best3DeadliftKg,TotalKg,Place,Tested,Date,Sanctioned"
ROWS = [
    # kept: valid raw SBD results
    "Ann A,F,SBD,Raw,62.5,120,65,150,335,1,Yes,2024-03-02,Yes",
    "Ann A,F,SBD,Raw,62.8,125,67.5,155,347.5,1,Yes,2025-05-10,",  # same lifter, better total
    "Bob B,M,SBD,Raw,82.0,200,140,250,590,2,,2025-06-01,Yes",
    "Cal C,M,SBD,Single-ply,121.0,300,220,300,820,1,Yes,2026-02-01,Yes",
    # dropped, one reason each
    "Dee D,F,B,Raw,60.0,,70,,70,1,Yes,2025-01-01,Yes",          # bench-only meet
    "Eve E,Mx,SBD,Raw,70.0,150,90,180,420,1,,2025-01-01,Yes",   # Mx division
    "Fay F,F,SBD,Straps,60.0,100,60,140,300,1,,2025-01-01,Yes",  # not a powerlifting equipment class
    "Gus G,M,SBD,Raw,90.0,200,150,,,DQ,,2025-01-01,Yes",        # disqualified
    "Hal H,M,SBD,Raw,90.0,200,150,250,600,DD,,2025-01-01,Yes",  # doping DQ
    "Ida I,F,SBD,Raw,60.0,100,60,140,300,1,,2025-01-01,No",     # unsanctioned
    "Jon J,M,SBD,Raw,,200,150,250,600,1,,2025-01-01,Yes",       # no bodyweight
]


@pytest.fixture
def small_csv(tmp_path):
    path = tmp_path / "openpowerlifting.csv"
    path.write_text("\n".join([HEADER, *ROWS]) + "\n")
    return path


def test_clean_keeps_only_valid_full_power_results(small_csv):
    df, funnel, through = build.clean(build.load_raw(small_csv))
    assert len(df) == 4
    assert funnel[0] == {"step": "Rows in file", "rows": len(ROWS)}
    assert funnel[-1]["rows"] == 4
    assert str(through.date()) == "2026-02-01"
    cal = df[df["equipment"] == "Single-ply"].iloc[0]
    assert cal["weight_class"] == "120+" and bool(cal["tested"])
    assert not df.loc[df["sex"] == "M", "tested"].iloc[0]  # Bob's Tested is blank


def test_summaries_count_each_lifter_once(small_csv):
    df, _, _ = build.clean(build.load_raw(small_csv))
    wc = summaries.weight_class_summary(df)
    f_raw = {row["wc"]: row for row in wc["all"]["F"]["Raw"]}
    assert f_raw["63"]["n"] == 1                  # Ann's two meets -> one lifter
    assert f_raw["63"]["p50"] == 347.5            # her best total
    assert wc["tested"]["M"]["Raw"][3]["n"] == 0  # Bob is not in tested results
    assert len(wc["all"]["M"]["Raw"]) == len(config.weight_class_labels("M"))

    dots = summaries.dots_summary(df)
    assert dots["all"]["F"]["Raw"]["n"] == 1
    assert sum(dots["all"]["F"]["Raw"]["counts"]) == 1


def test_participation_stops_at_last_full_year(small_csv):
    df, _, _ = build.clean(build.load_raw(small_csv))
    part = summaries.participation(df, last_full_year=2025)
    raw_f = part["all"]["Raw"]["F"]
    assert [r["year"] for r in raw_f] == [2024, 2025]
    assert raw_f[1] == {"year": 2025, "lifters": 1, "entries": 1}
    assert part["all"]["Single-ply"]["M"] == []  # Cal's only meet is in 2026


def test_end_to_end_on_synthetic_data(tmp_path):
    csv = tmp_path / "synthetic.csv"
    generate(entries=8000, seed=1).to_csv(csv, index=False)
    out = tmp_path / "json"
    build.build(csv, out)

    meta = json.loads((out / "meta.json").read_text())
    assert meta["synthetic"] is True
    assert meta["last_full_year"] == 2025

    dots = json.loads((out / "dots.json").read_text())
    values = [v for _, v in dots["all"]["M"]["Raw"]["quantiles"]]
    assert values == sorted(values)
    assert len(dots["all"]["M"]["Raw"]["counts"]) == config.DOTS_MAX // config.DOTS_BIN_WIDTH

    wc = json.loads((out / "weight_classes.json").read_text())
    for row in wc["all"]["M"]["Raw"]:
        if row["n"]:
            assert row["p10"] <= row["p25"] <= row["p50"] <= row["p75"] <= row["p90"]

    part = json.loads((out / "participation.json").read_text())
    assert max(r["year"] for r in part["all"]["Raw"]["M"]) == 2025


def test_missing_required_column_is_a_clear_error(tmp_path):
    path = tmp_path / "bad.csv"
    pd.DataFrame({"Name": ["x"], "Sex": ["M"]}).to_csv(path, index=False)
    with pytest.raises(SystemExit, match="missing required columns"):
        build.load_raw(path)


def test_release_is_read_from_a_hand_unzipped_file_name(tmp_path, small_csv):
    renamed = tmp_path / "openipf-2026-10-17-c7782562.csv"
    small_csv.rename(renamed)
    meta = build.build(renamed, tmp_path / "json")["meta"]
    assert meta["source"] == "openipf"
    assert meta["release"] == {"release": "openipf-2026-10-17-c7782562"}
