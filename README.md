# Powerlifting Meet Explorer

**[Open the live dashboard →](https://jrrodriguez617.github.io/projects/meet-explorer/)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/dashboard-dark.png">
  <img src="docs/dashboard-light.png" alt="Powerlifting Meet Explorer: headline numbers, filters, the top of the raw men's leaderboard, and the rank calculator showing 405.1 DOTS, top 20%, for a sample 83 kg lifter with a 600 kg total" width="100%">
</picture>

An interactive dashboard of 1,068,217 full-power results from IPF-affiliated meets ([OpenPowerlifting](https://www.openpowerlifting.org)'s
OpenIPF release). A **Python** (pandas) pipeline reduces the bulk CSV to small JSON summaries, and a static **D3** page
charts them. Enter your bodyweight and total to see your DOTS score, percentile and weight-class standing.

## Run it

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python3 -m pipeline all --ipf    # download the OpenIPF CSV and build web/json/
python3 -m pipeline serve        # http://localhost:8000
```

`python3 -m pipeline demo` builds the page from synthetic data instead, with no download. Run the tests with `python3 -m pytest`.

## How the numbers are made

- **Cleaning:** keeps sanctioned full-power (SBD) results with a valid total, bodyweight and date. The dashboard footer shows how many rows each rule removed.
- **Each lifter counts once**, at their best result, so frequent competitors don't dominate. Lifters are matched by name.
- **DOTS** uses OpenPowerlifting's coefficients. A test checks that the Python and in-browser calculations agree.
- **Drug-tested** follows OpenPowerlifting's `Tested` flag, which marks tested federations, not individual tests.

Thresholds live in `pipeline/config.py`.

## Data

Meet results from [OpenPowerlifting](https://www.openpowerlifting.org) ([bulk downloads](https://openpowerlifting.gitlab.io/opl-csv/bulk-csv.html)).
Please credit OpenPowerlifting when sharing charts made from it.
