---
version: 1
slug: "web-index-html"
primary_target: "web/index.html"
related_targets: []
---

# Surface: Powerlifting Meet Explorer dashboard (web/index.html)

Mode: Operate. Audience: hiring reviewers on laptops and lifters on phones, weighted equally.
Job: place yourself in the distribution; read leaderboard, classes, countries, age, attempts, participation.
Constraints: keep every section, filter, tooltip, table view, dark mode, ARIA; never change computed numbers.

## Direction contract

THESIS: The dashboard is the results sheet posted on the wall after the last flight: framed header cells, a ruled placings table, everything judged in ink. It refuses the grey card grid of the category default.

OWN-WORLD: Paper #fbfbf9 ground, ink #141414 2px frames and 1px grey rules, Archivo Narrow throughout with tabular figures, uppercase tracked section heads under a 2px rule. Red #c8281e is reserved for a missed or failed attempt (struck through). Men ink-blue, women ochre. Dark theme is the carbon copy: ink ground, paper type, same rules. No rounded cards, no shadows.

STORY: A reviewer sees an official-looking sheet with real placings and methodology at a glance; a lifter enters bodyweight and total and reads their DOTS, percentile and class as lines on the sheet.

FIRST VIEWPORT: Framed header row (title and source left; Lifters / Meet entries / Meets / Countries / Federations / Years cells right), filter strip attached under it, then a two-column body: leaderboard sheet left, "Where do you rank?" sheet panel right. The calculator is the primary action.

FORM: Meet Results Sheet, position 1 on my ordered list (IMPECCABLE'S PICK over the roll); seed:84e65c046c8bcbb4. Signature move: missed attempts struck in red; attempt success read as a 1st/2nd/3rd sheet.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
