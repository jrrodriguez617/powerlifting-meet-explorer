# Powerlifting Meet Explorer

**[Open the live dashboard →](https://jrrodriguez617.github.io/projects/meet-explorer/)** (1,068,217 results from
the OpenIPF release, meets through Oct 13, 2026)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/dashboard-dark.png">
  <img src="docs/dashboard-light.png" alt="Powerlifting Meet Explorer: headline numbers, filters, the top of the raw men's leaderboard, and the rank calculator showing 405.1 DOTS, top 20%, for a sample 83 kg lifter with a 600 kg total" width="100%">
</picture>

<sub>Screenshot with a sample lifter (83 kg bodyweight, 600 kg total) entered in the calculator.</sub>

An interactive dashboard of full-power meet results from [OpenPowerlifting](https://www.openpowerlifting.org)
(the full dataset or the IPF-only OpenIPF release). **Python** (pandas) cleans the bulk CSV of 1.5 to 4 million
rows down to a few small JSON files, and a static **D3** page charts them:

- **Headline numbers**: lifters, meet entries, meets, countries, federations and the years covered.
- **Where do you rank?** Enter a bodyweight and total (kg or lb), and optionally your age, to get your DOTS
  score, your percentile, and how your total compares with your weight class's median. You're marked on the
  charts below.
- **DOTS distribution**, a histogram of each lifter's best DOTS, with the median and your score marked.
- **Leaderboard**: the top 50 lifters by DOTS, or the top 20 in any weight class by total, like the rankings
  on openpowerlifting.org.
- **Totals by weight class**, box plots of best totals in each IPF class: the box is the middle 50% and the
  whiskers run from the 10th to the 90th percentile.
- **Countries & federations**: which have the most lifters, and which have the highest median DOTS.
- **Strength by age**: median DOTS at each age, with the peak age marked.
- **Attempt success**: how often 1st, 2nd and 3rd attempts are made on each lift, and the typical jumps between
  attempts.
- **Lifters per year**, unique men and women competing each year.

You can filter by sex, equipment and federation type (all federations or drug-tested only). Equipment types
missing from the data are hidden: OpenIPF has no Multi-ply results, for example. Every chart has hover tooltips,
a table view and a dark mode.

## Quick start

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt     # pandas, numpy, certifi, pytest

python3 -m pipeline all              # download the latest OpenPowerlifting CSV (~165 MB zip), build web/json/
python3 -m pipeline serve            # open http://localhost:8000
```

| Command | What it does |
|---|---|
| `python3 -m pipeline demo` | Builds the page from **synthetic** lifters, with no download. The page shows a banner saying so. |
| `python3 -m pipeline data` | Downloads the latest bulk CSV into `data/raw/`. |
| `python3 -m pipeline build` | Rebuilds `web/json/` from the downloaded CSV. |
| `python3 -m pipeline all` | Runs `data`, then `build`. |
| `python3 -m pipeline serve` | Serves the page at http://localhost:8000. Use `--port` to change the port. |

Add `--ipf` to `data`, `build` or `all` for a smaller download (~66 MB) that has only meets from IPF affiliates.

If you downloaded the zip yourself from the
[OpenPowerlifting data page](https://openpowerlifting.gitlab.io/opl-csv/bulk-csv.html), point the pipeline at it
instead. The zip is left where it is.

```bash
python3 -m pipeline all --zip ~/Downloads/openpowerlifting-latest.zip
```

The page has to be served over HTTP. Browsers block `fetch()` for files opened straight from disk, and the
page tells you this if you try.

## Project layout

```
pipeline/
  __main__.py    the `python3 -m pipeline ...` commands
  config.py      paths, dataset URLs, filters, IPF weight classes
  download.py    fetch + unzip the bulk CSV into data/raw/
  scoring.py     DOTS formula and weight-class assignment
  build.py       load + clean the CSV, then write web/json/*.json
  summaries.py   one function per dashboard section
  synthetic.py   fake OpenPowerlifting-format data for demos and tests
web/
  index.html, css/style.css
  js/main.js            filter state, calculator, wiring
  js/scoring.js         DOTS + percentile lookup in the browser (mirrors scoring.py)
  js/charts/*.js        one module per section, plus shared helpers
  json/                 build output, one file per section
tests/                  pytest: scoring, cleaning rules, end-to-end build, JS/Python parity
data/raw/               downloads (git-ignored)
```

## How the numbers are made

`pipeline/build.py` keeps a row only if it is:

1. a full-power meet (`Event == SBD`),
2. in a men's or women's division (`Mx` is too small to chart),
3. entered as Raw, Wraps, Single-ply or Multi-ply,
4. a valid result: has a total, and is not a DQ, doping DQ or no-show,
5. from a sanctioned meet,
6. recorded with a bodyweight between 30 and 250 kg and a valid date.

The page's footer lists how many rows each step removed.

Then:

- **DOTS** uses OpenPowerlifting's coefficients, with bodyweight clamped to 40–210 kg for men and 40–150 kg
  for women. The browser calculator uses the same formula, and `tests/test_js_parity.py` checks that the
  Python and JavaScript versions agree.
- **Weight classes** are the IPF classes, assigned from recorded bodyweight, so results from federations with
  different class systems land on one scale. A lifter at exactly 83.00 kg is in the 83 class.
- **Each lifter counts once.** The distributions use each lifter's best result (best DOTS for the histogram and
  percentile, best total in the class for the box plots), so people who compete often don't dominate.
  Lifters are identified by name. OpenPowerlifting adds `#1`, `#2` and so on to tell same-name lifters apart,
  but its disambiguation isn't perfect.
- **Drug-tested** follows OpenPowerlifting's `Tested` flag, which marks results from federations that count
  as tested. It does not mean the lifter was actually tested.
- **Leaderboard**: ranks each lifter's best DOTS across all classes. Within a class, it ranks each lifter's best
  total in that class.
- **Countries** are lifters' home countries. **Federations** are the federation that hosted the meet, so
  international championships (IPF, EPF and so on) appear as federations of their own. The "highest median
  DOTS" list only includes groups above a minimum size. The minimum scales with the selection (100, 250, 500
  or 1,000 lifters), so a few national-team lifters can't put a small country at the top.
- **Age curves** use each lifter's best DOTS at each age. Approximate ages (`23.5`, meaning 23 or 24) count as
  the lower age. Ages with fewer than 50 lifters are left out, and the peak is chosen from ages with 200+
  lifters. These are cross-sectional numbers, so older ages only include lifters who are still competing.
- **Attempts**: OpenPowerlifting records a missed attempt as a negative weight. Success rates use every entry
  with attempts recorded (not every meet publishes them). Jumps are medians of 2nd minus 1st and 3rd minus 2nd.
- **Lifters per year** stops at the last complete year. Results for the current year keep arriving for months,
  so including it would show a false drop.

All of these thresholds are set in `pipeline/config.py`.

## Tests

```bash
python3 -m pytest
```

The tests cover:

- DOTS values against published worked examples, and weight-class edges
- each cleaning rule, and counting each lifter once
- every dashboard summary: meet counting, leaderboard order, country coverage, age bins, attempt rates and jumps
- the end-to-end build on synthetic data
- agreement between the Python and JavaScript scoring (skipped if Node isn't installed)

## Ideas to extend it

- **World map**: draw the countries data as a choropleth.
- **Lift balance**: the squat, bench and deadlift share of the total by weight class (the medians are
  already in `weight_classes.json`).
- **Lifter pages**: click a leaderboard row to see that lifter's meet history.
- **IPF GL points**: offer GL as an alternative score to DOTS. OpenPowerlifting's `Goodlift` column already
  has it.
- **Publish it**: after `python3 -m pipeline build`, commit `web/` (including `web/json/`) and serve it with GitHub Pages.

## Data

Meet results come from [OpenPowerlifting](https://www.openpowerlifting.org), which publishes new bulk CSVs
every week ([download page](https://openpowerlifting.gitlab.io/opl-csv/bulk-csv.html)). Please credit
OpenPowerlifting when you share charts made from it. `python3 -m pipeline data` downloads the latest release, and
`python3 -m pipeline build` records which release it used in `web/json/meta.json`.
