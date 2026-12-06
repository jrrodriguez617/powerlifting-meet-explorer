---
name: Powerlifting Meet Explorer
description: Full-power meet results from OpenPowerlifting, set as the results sheet posted after the last flight.
colors:
  paper: "#fbfbf9"
  paper-raised: "#ffffff"
  ink: "#141414"
  ink-secondary: "#5a5a55"
  placeholder-grey: "#6e6e68"
  rule-grey: "#d6d6d0"
  grid-grey: "#e6e6e1"
  axis-grey: "#a9a9a2"
  wash: "#f0f0eb"
  series-m-ink-blue: "#1f5fbf"
  series-f-ochre: "#b8650a"
  miss-red: "#c8281e"
  miss-wash: "#f6dcd9"
  highlighter: "#fff1a8"
  notice-cream: "#fff6d6"
  carbon-paper: "#121211"
  carbon-raised: "#1b1b19"
  carbon-ink: "#ecebe6"
  carbon-ink-secondary: "#a3a29b"
  carbon-placeholder: "#8c8b84"
  carbon-rule: "#35352f"
  carbon-grid: "#262623"
  carbon-axis: "#5b5b55"
  carbon-wash: "#1f1f1c"
  carbon-series-m: "#6f9df2"
  carbon-series-f: "#e3a04a"
  carbon-miss-red: "#ff6b5e"
  carbon-miss-wash: "#3b1d1a"
  carbon-highlighter: "#4a4220"
  carbon-notice: "#2b2610"
typography:
  display:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "34px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.01em"
    fontFeature: "tnum"
  figure:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.1
    fontFeature: "tnum"
  headline:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    letterSpacing: "0.08em"
    fontFeature: "tnum"
  title:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    letterSpacing: "0.06em"
    fontFeature: "tnum"
  body:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "tnum"
  body-small:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "tnum"
  label:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    letterSpacing: "0.08em"
    fontFeature: "tnum"
  chart:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    fontFeature: "tnum"
rounded:
  none: "0px"
spacing:
  hairline: "4px"
  xs: "8px"
  sm: "10px"
  md: "16px"
  lg: "20px"
  xl: "32px"
  column: "40px"
  block: "48px"
components:
  segmented-button:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "5px 13px"
    typography: "{typography.body}"
  segmented-button-hover:
    backgroundColor: "{colors.wash}"
  segmented-button-pressed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  segmented-button-small:
    padding: "3px 10px"
  selection-caption:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    padding: "6px 16px"
  sheet-header:
    backgroundColor: "{colors.paper-raised}"
    rounded: "{rounded.none}"
  filter-strip:
    backgroundColor: "{colors.paper}"
    padding: "10px 14px"
  calculator-panel:
    backgroundColor: "{colors.paper-raised}"
    rounded: "{rounded.none}"
    padding: "16px 18px 18px"
  calculator-input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "4px 2px"
  calculator-input-focus:
    backgroundColor: "{colors.highlighter}"
  select:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "5px 8px"
  table-header:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.label}"
    padding: "8px 7px 6px"
  table-cell:
    padding: "8px 7px"
    typography: "{typography.body}"
  table-row-hover:
    backgroundColor: "{colors.highlighter}"
  ranked-column-cell:
    backgroundColor: "{colors.wash}"
  tooltip:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "7px 10px"
  notice-banner:
    backgroundColor: "{colors.notice-cream}"
    padding: "10px 14px"
---

# Design System: Powerlifting Meet Explorer

## Overview

**Creative North Star: "The Meet Results Sheet"**

The page is the sheet taped to the wall after the last flight: a framed header of headline cells, a ruled placings table, every number set in the same narrow face and judged in ink. Paper ground, ink frames, grey rules between rows. Nothing floats and nothing is softened. Hierarchy comes from frame weight (2px ink around and under the things that matter, 1px grey between rows), from weight and case in the type, and from where a thing sits on the sheet, not from colour, cards or depth.

Density is that of a scoresheet: tight rows, tabular figures, headings as uppercase tracked labels under a rule. Colour is spent on data only. Men are always ink blue and women always ochre; red belongs to the missed attempt and nothing else; the yellow highlighter marks the reader's own result and the row under their pointer. The dark theme is the carbon copy: an ink ground with paper-coloured type and the same frames and rules, never a different design.

**Key Characteristics:**
- Paper ground, 2px ink frames, 1px grey row rules, no radius, no shadow.
- One typeface (Archivo Narrow, self-hosted) with tabular figures everywhere.
- Section heads are uppercase tracked labels sitting on a 2px ink rule.
- Colour encodes data: series M ink blue, series F ochre, red only for misses.
- Highlighter yellow marks "you" and the hovered row.
- Dark mode is a carbon copy of the same sheet.

## Colors

A near-monochrome sheet of paper and ink, with two series inks, one reserved red and a highlighter.

### Primary
- **Ink** (ink): every frame, every heading rule, body text, the pressed segment, the selection caption bar, the "you" marker in charts, the focus outline. Ink is structure, not decoration.

### Secondary
- **Series M Ink Blue** (series-m-ink-blue): men's data everywhere (bars, boxes, lines, legend keys, the made share of attempts when men are selected).
- **Series F Ochre** (series-f-ochre): women's data everywhere, the same roles as series M. The blue/ochre pair is chosen to stay distinct under common colour-vision deficiencies.

### Tertiary
- **Miss Red** (miss-red): the struck-through missed-attempt percentage and the "Missed" key. Nothing else.
- **Miss Wash** (miss-wash): the track behind an attempt bar, so the unmade remainder reads as the missed share.
- **Highlighter** (highlighter): the swipe under the calculator's result figures, a focused calculator input, the hovered leaderboard row, text selection.

### Neutral
- **Paper** (paper): the page ground, the filter strip, input and select fields, sticky table heads.
- **Raised Paper** (paper-raised): the sheet header, the calculator panel, tooltips; a step lighter than the ground, separated by frames rather than shade.
- **Secondary Ink** (ink-secondary): subtitles, captions, labels, axis text, notes.
- **Placeholder Grey** (placeholder-grey): input placeholder figures.
- **Rule Grey** (rule-grey): 1px row rules in tables, lists, tiles and KPI cells.
- **Grid Grey** (grid-grey): table-view and minor fills. Chart gridlines use rule grey, dotted (1px on, 3px off).
- **Axis Grey** (axis-grey): axis lines, crosshairs, label leaders, scrollbar thumb.
- **Wash** (wash): segment hover, the ranked column in the leaderboard, code blocks.
- **Notice Cream** (notice-cream): the status banner (for example the synthetic-data notice), framed in ink.
- **Carbon set** (carbon-*): the dark theme's role-for-role counterparts. Series inks and red are lifted for contrast on the ink ground; the highlighter becomes a dark olive so paper type stays legible on it.

### Named Rules
**The Red Pen Rule.** Miss red appears only on a missed or failed attempt, and a miss is always struck through, never just coloured. No red for errors, warnings, emphasis or decoration.

**The Same Ink Everywhere Rule.** Series M is ink blue and series F is ochre in every chart, legend, tooltip key and table; a surface never re-maps them. Read series colours from the `--series-M` / `--series-F` custom properties at render time so the carbon copy follows.

**The Highlighter Rule.** The yellow mark means "this is you" or "this is the row you are on". It never fills a block, a button or a heading.

## Typography

**Display Font:** Archivo Narrow (with Arial Narrow, sans-serif), self-hosted woff2, weights 400 to 700
**Body Font:** Archivo Narrow
**Label/Mono Font:** Archivo Narrow; no second face

**Character:** A single condensed grotesque doing everything, as a typeset results sheet would: narrow enough to fit a placings row on a phone, sturdy enough at 700 to carry the headline figures.

### Hierarchy
- **Display** (700, 34px, line-height 1, uppercase, 0.01em; 28px under 520px): the page title in the sheet header only.
- **Figure** (700, 28px, line-height 1.1 to 1.15; 24px for KPIs under 520px): headline cells and calculator results. Supporting figures step down to 22px (calculator inputs), 18px (reference-line values) and 17px (made percentages).
- **Headline** (700, 15px, uppercase, 0.08em): section heads, always sitting on a 2px ink rule.
- **Title** (700, 13px, uppercase, 0.06em): sub-heads inside a section (lift names, list heads), on a 1px ink rule.
- **Body** (400, 15px, line-height 1.45): running text, table cells, segment labels. Section descriptions are 14px secondary ink capped at 75ch.
- **Body small** (400, 13px): notes under figures, meet sub-lines, attempt key.
- **Label** (600, 12px, uppercase, 0.08em): field labels, KPI and tile labels, table column heads, tooltip titles.
- **Chart** (400, 12.5px): axis ticks, axis titles and muted annotations; annotations that matter go 700 at 13px in primary ink.

### Named Rules
**The Tabular Figures Rule.** `font-variant-numeric: tabular-nums` is set at the root and repeated on chart text; every column of numbers aligns. Numbers in tables right-align.

**The Rank by Weight and Case Rule.** Section heads are body-sized (15px); they outrank body by weight, uppercase and tracking, and by the ink rule beneath them, not by size.

## Layout

Content sits in a single 1240px column centred on the page, with 32px side padding (16px/12px under 520px). The first viewport is the framed sheet header (title cell left at minmax(280px, 1fr), headline-number cells right at 1.6fr in a 3-column grid under the selection caption), the filter strip attached directly beneath it (overlapping the header frame by 2px so the frames merge), then a lead row: the leaderboard at 1.9fr and the calculator panel at minmax(300px, 1fr) with 40px between.

Below the lead row, sections stack with 48px between them (36px above the first). Paired sections and two-column lists use equal columns with 40px gaps; the attempt sheet uses three columns with 32px gaps. Rows inside lists, tables and tiles run 8 to 10px vertical padding, separated by rules rather than space.

The filter strip is sticky at the top of the viewport and the calculator panel is sticky at 64px, so the controls and "you" stay in view while the sheet scrolls.

Responsive behaviour:
- **980px:** lead and paired rows collapse to one column, and the calculator moves above the leaderboard; the calculator stops being sticky.
- **900px:** the sheet header stacks; the KPI cells move under the title with a 2px ink rule between.
- **820px:** the filter strip stops being sticky; the two-column lists and attempt sheet go to one column.
- **640px:** the leaderboard drops class, bodyweight, squat, bench, deadlift and meet columns and shows the lifts inline under the lifter's name.
- **520px:** KPI cells go to two columns; title and figures step down.

## Elevation & Depth

The sheet is flat. There are no shadows, no blur, no tonal stacking. Depth is conveyed only by frame weight (2px ink for the header, filter strip, calculator panel, banner, empty state and footer rule; 1.5px ink for the tooltip) and by the raised-paper step behind framed cells. Stickiness (filter strip, calculator, table heads) relies on an opaque paper background, never on a shadow.

The only `box-shadow` in the build is a 2px paper-coloured knockout ring around the dots in the ranked lists, the HTML twin of the 2px surface-coloured stroke on SVG markers. It separates a mark from the rule behind it; it is not elevation.

### Named Rules
**The Ink Not Shadow Rule.** If something needs to stand apart, frame it in ink or put it on a heavier rule. Never lift it with a shadow.

## Shapes

Square everything: zero radius on frames, panels, buttons, inputs, selects, tooltips, banners and chart bars and boxes (the column path is drawn square, and box-plot rects set rx 0). Circles appear only as data marks (chart points, the "you" dot, ranked-list dots), always with a 2px ground-coloured ring.

Lines carry the form language. 2px ink frames enclose; a 2px ink rule heads each section; a 1px ink rule heads sub-sections, table heads and the reference list; 1px grey rules separate rows. The rule under the third leaderboard row is ink, marking the podium. Calculator inputs are a bare 2px ink underline, like a blank on a form.

## Components

### Segmented Buttons
Filter and toggle groups set as a strip of ruled cells.
- **Shape:** square (0px), the group framed in 1px ink with 1px ink dividers between cells.
- **Default:** transparent on paper, 15px weight 500 primary ink, 5px 13px padding; small variant 3px 10px at 14px (units, group-by).
- **Hover:** wash background, 160ms cubic-bezier(0.16, 1, 0.3, 1).
- **Pressed:** solid ink cell with paper type at 700 (`aria-pressed="true"`).
- **Focus:** 2px ink outline, 2px offset, raised above neighbours.

### Sheet Header
The framed results header: a 2px ink frame on raised paper holding the title cell and the headline-number cells. The cells sit under a solid ink **selection caption** bar (12px label type in paper) whose text states the live selection ("This selection: ..."); it exists to carry filter state and must never hold static or decorative copy. Cells are 12px 16px 14px, divided by 1px grey rules, with a label, a 28px figure and a note.

### Filter Strip
The row of segmented groups, framed in 2px ink, pulled up 2px to share the header's bottom frame, 10px 14px padding, 8px by 20px gaps, sticky above 820px.

### Calculator Panel
"Where do you rank?" as a framed entry card: 2px ink frame on raised paper, 16px 18px 18px padding, its head on a 2px ink rule.
- **Inputs:** three columns of label-over-field; fields are 22px 700 figures on paper with only a 2px ink bottom border, 0 radius.
- **Focus:** no outline; the field fills with highlighter yellow.
- **Result rows:** label left, 28px figure right, note beneath, under a 2px ink rule and separated by 1px grey rules. When a result is set, a 40%-height highlighter swipe draws in under each figure from the right over 700ms (static under reduced motion).
- **Reference lines:** a 1px-ink-ruled list of benchmark rows, label left and 18px figure right.

### Ruled Tables
The leaderboard and every "Show as table" view.
- **Head:** sticky, paper background, 12px label type in secondary ink over a 1px ink rule; the ranked-by column head goes to primary ink.
- **Cells:** 8px 7px (4px 8px in table views), 1px grey rules, numbers right-aligned, rank and lifter name at 700, meet as a secondary sub-line.
- **Ranked column:** wash background and 700 weight.
- **Hover:** the whole row fills with highlighter.
- **Podium:** the rule under row three is ink.

### Inputs / Selects
Native selects are square, 1px ink, paper background, 15px, 5px 8px padding, sitting under an uppercase 12px label.

### Tooltip
A slip of paper: raised paper, 1.5px ink frame, square, 7px 10px padding, 14px text; title in 12px uppercase label type, rows of key swatch (12 by 3px series ink), bold tabular value and secondary label. Opens on hover and keyboard focus of every mark.

### Attempt Sheet (signature)
Attempt success read as a 1st/2nd/3rd sheet per lift. Each ruled row has the ordinal in 700, an 18px bar whose made share is an outlined series tint (t 0.4) over a miss-wash track, then the made percentage in 17px 700 and the missed percentage struck through in miss red (2px line-through) at 14px. Under each lift, a note gives typical jumps. A small key above the sheet shows a series swatch for "Made" and struck red "Missed".

### Ranked Lists
Countries and federations: label, a 12px dot-on-rule track, and a right-aligned 600 value per row, 1px grey row rules, under a 13px title on a 1px ink rule. Rows outside the active selection dim to 40%.

### Charts
SVG on the paper ground, drawn in ink. Gridlines are dotted rule-grey (1px on, 3px off) with no left domain line; every chart sits on a 1.5px ink baseline (the x-axis domain); ticks are 12.5px secondary ink. Area marks (histogram bins, box-plot boxes, ranked-list bars, the made share of attempts) are a tint of their series ink on the page, `inkFill(color, t)` = page→series at t (0.28 ordinary, 0.4 for attempts), outlined 1px (boxes 1.5px) in the full series ink; never a solid saturated fill. Box-plot medians are a 2.5px ink line. In the DOTS histogram, bins wholly below the reader's score print at t 0.62, so the share they out-scored reads at a glance. Lines are 2px with round joins. Annotations carry a 4px page-coloured halo (`paint-order: stroke`) so labels stay legible where they cross a mark. "You" is a primary-ink dot or 2px ink line; the median is a secondary-ink rule. Hovering dims the other marks (0.35 to 0.7) rather than recolouring. Small samples render at 45% opacity.

### Notice Banner and Empty State
The banner is notice cream framed in 2px ink, 10px 14px; the empty state is a 2px ink frame with 28px padding and a wash code block. Both are flat and square.

## Do's and Don'ts

### Do:
- **Do** frame primary regions in 2px ink and separate rows with 1px rule grey; head each section with an uppercase tracked 15px label on a 2px ink rule.
- **Do** set every number in Archivo Narrow with tabular figures, right-aligned in columns.
- **Do** keep men in series M ink blue and women in series F ochre in every chart, key and tooltip, read from the custom properties at render time.
- **Do** strike a missed attempt through in miss red; keep that red for misses only.
- **Do** mark the reader's own result and the hovered row with the highlighter, and draw "you" in chart space in primary ink.
- **Do** give every theme change its carbon-copy pair: same roles, same frames, values from the carbon set.
- **Do** keep sticky elements opaque on paper so they read as part of the sheet.

### Don't:
- **Do** draw "Show as table" and "Which rows are included" disclosures with the CSS chevron (1.5px currentColor border, rotating -45° closed to 45° open over 200ms), never the browser's default marker.
- **Don't** fill chart marks with solid saturated series colour; tint and outline them.
- **Don't** round corners on any frame, panel, control, tooltip or bar (0px everywhere; circles are for data marks only).
- **Don't** use drop shadows, glows or blur for depth; use an ink frame or a heavier rule.
- **Don't** use red for errors, warnings, emphasis or decoration.
- **Don't** introduce a second typeface or a system display face.
- **Don't** wrap sections in cards; sections are blocks on the sheet, headed by a rule.
- **Don't** put static or decorative copy in the ink selection caption; it carries the live selection only.
