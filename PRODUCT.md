# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two audiences, weighted equally (confirmed):

- **Hiring managers and reviewers** skimming a data/analytics portfolio. They spend a minute or two, judge data
  handling, chart choices and finish, and may never touch a control.
- **Competitive lifters** who use it: they enter their bodyweight and total to see their DOTS, percentile and
  weight-class standing, scan the leaderboard, and compare federations, countries and ages.

## Product Purpose

An interactive dashboard of full-power (squat, bench, deadlift) meet results from OpenPowerlifting. A Python
pipeline reduces the 1.5M+ row bulk CSV to small JSON summaries; a static D3 page charts them. Success: a reviewer
sees rigorous, honest data work in a page that looks finished, and a lifter can place themselves in the
distribution in seconds.

## Positioning

Not a rankings site (openpowerlifting.org already is one). Its distinct claim is the personal placement: "where do
you rank?" against each lifter's best result, counted once, with methodology stated openly (cleaning funnel,
DOTS formula, thresholds) rather than hidden.

## Operating Context

- Served as static files (`python3 -m pipeline serve`, or GitHub Pages later). No framework, no build step.
- Lifters typically arrive with a number in mind (their last meet total) and often on a phone.
- Reviewers arrive from a portfolio site or GitHub README, usually on a laptop.

## Capabilities and Constraints

- Sections: headline numbers, rank calculator, DOTS histogram, leaderboard (overall by DOTS or by class by total),
  totals by weight class (box plots), countries & federations, strength by age, attempt success, lifters per year.
- Filters: sex, equipment (hidden when absent from data), federation scope (all / drug-tested). Units kg/lb.
- Every chart has tooltips, a table view, and a dark mode. These must survive any redesign.
- Data and methodology live in `pipeline/` and `web/json/`; the JS scoring mirrors Python and is parity-tested.
  Visual work must not change computed numbers.
- Stack: plain HTML/CSS/ES modules + D3, no build step (existing codebase).

## Brand Commitments

- Name: "Powerlifting Meet Explorer".
- Voice: plain, precise, methodology-forward; states limits ("lifters are matched by name").
- Must credit OpenPowerlifting as the data source.

## Evidence on Hand

- Real OpenIPF release `openipf-2026-10-17` built into `web/json/` (1,068,217 rows kept).
- A synthetic demo mode exists and must keep its "synthetic data" banner.
- No testimonials, users, or usage numbers exist; do not invent any.

## Product Principles

1. The numbers are the product: never decorate at the cost of legibility or honesty.
2. The lifter's own result is the hero whenever they've entered one.
3. Show the method: every chart says what's counted and how.
4. Usable by a lifter on a phone, impressive to a reviewer on a laptop.

## Accessibility & Inclusion

Keep the existing table views, ARIA labels and live region; keep both light and dark themes legible (WCAG AA text
contrast). Men/women series colors must stay distinguishable for common color-vision deficiencies.
