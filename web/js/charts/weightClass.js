// Totals by weight class: box = 25th-75th percentile, whiskers = 10th-90th, gap line = median.
import { d3, inkFill, makeSvg, emptyChart, yAxisWithGrid, bindTooltip, renderTable, fmtInt, fmt1 } from "./common.js";

const SMALL_SAMPLE = 30;
const num = (v) => (v == null ? "–" : fmt1(v));
const kg = (v) => (v == null ? "–" : `${fmt1(v)} kg`);

export function renderWeightClassChart(container, tableContainer, { rows, color, you, classSuffix }) {
  const valid = rows.filter((r) => r.n > 0);
  if (!valid.length) {
    emptyChart(container, "No lifters in this selection.");
    tableContainer.replaceChildren();
    return;
  }
  const margin = { top: 14, right: 16, bottom: 56, left: 56 };
  const { g, w, h } = makeSvg(container, 340, margin);

  const x = d3.scaleBand(rows.map((r) => r.wc), [0, w]).paddingInner(0.15);
  const values = valid.flatMap((r) => [r.p10, r.p90]);
  if (you) values.push(you.totalKg);
  const [vMin, vMax] = d3.extent(values);
  const pad = (vMax - vMin) * 0.06 || 20;
  const y = d3.scaleLinear([Math.max(0, vMin - pad), vMax + pad], [h, 0]).nice();

  yAxisWithGrid(g, y, w, 5, (v) => fmtInt(v));
  g.append("text").attr("class", "axis-title").attr("x", -margin.left).attr("y", -2).text("kg");

  // x axis: class label, with lifter count underneath
  const ticks = g.append("g").attr("class", "axis").attr("transform", `translate(0,${h})`);
  ticks.append("line").attr("class", "domain").attr("x1", 0).attr("x2", w);
  const tick = ticks
    .selectAll("g")
    .data(rows)
    .join("g")
    .attr("transform", (r) => `translate(${x(r.wc) + x.bandwidth() / 2},0)`);
  tick.append("text").attr("class", "tick-label").attr("y", 18).attr("text-anchor", "middle").style("fill", "var(--text-primary)").text((r) => r.wc);
  // Lifter counts under each class: full when there is room, compact when tight, omitted when the band is too narrow (they stay in the tooltip and table).
  const band = x.bandwidth();
  if (band >= 40) {
    const count = band >= 64 ? fmtInt : d3.format(".2~s");
    tick.append("text").attr("class", "tick-label").attr("y", 33).attr("text-anchor", "middle").style("font-size", "10.5px").text((r) => (r.n ? `n ${count(r.n)}` : "no data"));
  }
  g.append("text").attr("class", "axis-title").attr("x", w).attr("y", h + 50).attr("text-anchor", "end").text(`Weight class (kg)${classSuffix}`);

  const boxW = Math.min(24, x.bandwidth() * 0.55);
  const capW = boxW * 0.5;
  const marks = g
    .append("g")
    .selectAll("g")
    .data(valid)
    .join("g")
    .attr("transform", (r) => `translate(${x(r.wc) + x.bandwidth() / 2},0)`)
    .attr("opacity", (r) => (r.n < SMALL_SAMPLE ? 0.45 : 1));
  marks.append("line").attr("y1", (r) => y(r.p10)).attr("y2", (r) => y(r.p90)).attr("stroke", color).attr("stroke-width", 1.5);
  for (const key of ["p10", "p90"]) {
    marks.append("line").attr("x1", -capW / 2).attr("x2", capW / 2).attr("y1", (r) => y(r[key])).attr("y2", (r) => y(r[key])).attr("stroke", color).attr("stroke-width", 1.5);
  }
  marks
    .append("rect")
    .attr("x", -boxW / 2)
    .attr("width", boxW)
    .attr("y", (r) => y(r.p75))
    .attr("height", (r) => Math.max(2, y(r.p25) - y(r.p75)))
    .attr("rx", 0)
    .attr("fill", inkFill(color))
    .attr("stroke", color)
    .attr("stroke-width", 1.5);
  marks
    .append("line")
    .attr("x1", -boxW / 2)
    .attr("x2", boxW / 2)
    .attr("y1", (r) => y(r.p50))
    .attr("y2", (r) => y(r.p50))
    .attr("stroke", "var(--ink)")
    .attr("stroke-width", 2.5);

  // "You" marker in your class, ringed in the surface color so it reads over the box.
  if (you) {
    const row = valid.find((r) => r.wc === you.wc);
    const cx = x(you.wc) + x.bandwidth() / 2;
    if (row) {
      g.append("circle").attr("cx", cx).attr("cy", y(you.totalKg)).attr("r", 5).attr("fill", "var(--text-primary)").attr("stroke", "var(--surface-1)").attr("stroke-width", 2);
      const right = cx + boxW / 2 + 6 + 60 < w;
      g.append("text")
        .attr("class", "annotation")
        .attr("x", right ? cx + boxW / 2 + 6 : cx - boxW / 2 - 6)
        .attr("y", y(you.totalKg) + 4)
        .attr("text-anchor", right ? "start" : "end")
        .text(`You ${fmt1(you.totalKg)}`);
    }
  }

  const hits = g
    .append("g")
    .selectAll("rect")
    .data(valid)
    .join("rect")
    .attr("x", (r) => x(r.wc))
    .attr("width", x.bandwidth())
    .attr("y", 0)
    .attr("height", h)
    .attr("fill", "transparent")
    .attr("aria-label", (r) => `${r.wc} kg class: median total ${kg(r.p50)}, ${fmtInt(r.n)} lifters`);
  bindTooltip(
    hits,
    (r) => ({
      title: `${r.wc} kg class · ${fmtInt(r.n)} lifters${r.n < SMALL_SAMPLE ? " (small sample)" : ""}`,
      rows: [
        { value: kg(r.p50), label: "median total" },
        { value: `${fmt1(r.p25)}–${fmt1(r.p75)}`, label: "middle 50%" },
        { value: `${fmt1(r.p10)}–${fmt1(r.p90)}`, label: "10th–90th pct" },
        { value: `${num(r.squat)} / ${num(r.bench)} / ${num(r.deadlift)}`, label: "median S / B / D" },
      ],
    }),
    {
      onEnter: (d) => marks.attr("opacity", (r) => (r === d ? 1 : 0.35)),
      onLeave: () => marks.attr("opacity", (r) => (r.n < SMALL_SAMPLE ? 0.45 : 1)),
    }
  );

  renderTable(
    tableContainer,
    [
      { label: "Class (kg)", value: (r) => r.wc },
      { label: "Lifters", value: (r) => fmtInt(r.n) },
      { label: "10th", value: (r) => (r.n ? fmt1(r.p10) : "–") },
      { label: "25th", value: (r) => (r.n ? fmt1(r.p25) : "–") },
      { label: "Median", value: (r) => (r.n ? fmt1(r.p50) : "–") },
      { label: "75th", value: (r) => (r.n ? fmt1(r.p75) : "–") },
      { label: "90th", value: (r) => (r.n ? fmt1(r.p90) : "–") },
      { label: "Median squat", value: (r) => num(r.squat) },
      { label: "Median bench", value: (r) => num(r.bench) },
      { label: "Median deadlift", value: (r) => num(r.deadlift) },
    ],
    rows
  );
}
