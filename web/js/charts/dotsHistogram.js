// DOTS distribution: one column per 10-point bin, with median and "you" markers.
import { d3, inkFill, makeSvg, emptyChart, yAxisWithGrid, topRoundedBar, bindTooltip, renderTable, fmtInt, fmt1 } from "./common.js";

export function renderDotsChart(container, tableContainer, { summary, binWidth, max, color, you, groupLabel }) {
  if (!summary || summary.n === 0) {
    emptyChart(container, "No lifters in this selection.");
    tableContainer.replaceChildren();
    return;
  }
  const margin = { top: 30, right: 16, bottom: 42, left: 52 };
  const { g, w, h } = makeSvg(container, 300, margin);
  const { counts, n, quantiles } = summary;
  const lastBin = counts.length - 1;
  const binLabel = (i) => (i === lastBin ? `${i * binWidth}+` : `${i * binWidth}–${(i + 1) * binWidth}`);

  // Trim the empty left tail so the populated range gets the width.
  const firstNonZero = counts.findIndex((c) => c > 0);
  const lo = Math.max(0, Math.floor((firstNonZero * binWidth) / 100) * 100);
  const x = d3.scaleLinear([lo, max], [0, w]);
  const y = d3.scaleLinear([0, d3.max(counts)], [h, 0]).nice();

  yAxisWithGrid(g, y, w, 4);

  const bins = counts.map((count, i) => ({ i, count })).filter((d) => d.i * binWidth >= lo);
  const bars = g
    .append("g")
    .selectAll("path")
    .data(bins)
    .join("path")
    // Bins you out-scored print in darker ink, so the share you beat reads at a glance.
    .attr("fill", (d) => inkFill(color, you && (d.i + 1) * binWidth <= you.dots ? 0.62 : 0.28))
    .attr("stroke", color)
    .attr("stroke-width", 1)
    .attr("shape-rendering", "crispEdges")
    .attr("d", (d) => {
      const x0 = x(d.i * binWidth) + 1; // 2px surface gap between touching columns
      const bw = x((d.i + 1) * binWidth) - x(d.i * binWidth) - 2;
      return topRoundedBar(x0, y(d.count), bw, h - y(d.count), Math.min(4, bw / 3));
    });

  // x axis (the baseline)
  const xAxis = g
    .append("g")
    .attr("class", "axis")
    .attr("transform", `translate(0,${h})`)
    .call(d3.axisBottom(x).ticks(Math.min(8, Math.floor(w / 70))).tickSize(4).tickFormat(d3.format("d")));
  xAxis.select(".domain").attr("stroke", "var(--axis)");
  g.append("text").attr("class", "axis-title").attr("x", w).attr("y", h + 36).attr("text-anchor", "end").text("DOTS (each lifter's best meet)");

  // Median and "you" markers; labels sit on opposite sides so they never collide.
  const median = quantiles.find(([p]) => p === 50)?.[1];
  const clampX = (v) => x(Math.max(lo, Math.min(max, v)));
  const youX = you ? clampX(you.dots) : null;
  const medX = median != null ? clampX(median) : null;
  const youRight = you && youX >= medX;

  if (median != null) {
    g.append("line").attr("class", "gridline").attr("x1", medX).attr("x2", medX).attr("y1", -6).attr("y2", h).style("stroke", "var(--text-secondary)");
    g.append("text")
      .attr("class", "annotation-muted")
      .attr("x", you ? medX + (youRight ? -4 : 4) : medX)
      .attr("y", -12)
      .attr("text-anchor", you ? (youRight ? "end" : "start") : "middle")
      .text(`Median ${fmt1(Math.round(median))}`);
  }
  if (you) {
    g.append("line").attr("x1", youX).attr("x2", youX).attr("y1", -6).attr("y2", h).attr("stroke", "var(--text-primary)").attr("stroke-width", 2);
    g.append("text")
      .attr("class", "annotation")
      .attr("x", youX + (youRight ? 4 : -4))
      .attr("y", -12)
      .attr("text-anchor", youRight ? "start" : "end")
      .text(`You ${Math.round(you.dots)}`);
  }

  // Hover: the whole bin column is the hit target.
  const hits = g
    .append("g")
    .selectAll("rect")
    .data(bins)
    .join("rect")
    .attr("x", (d) => x(d.i * binWidth))
    .attr("width", (d) => x((d.i + 1) * binWidth) - x(d.i * binWidth))
    .attr("y", 0)
    .attr("height", h)
    .attr("fill", "transparent")
    .attr("aria-label", (d) => `${binLabel(d.i)} DOTS: ${fmtInt(d.count)} lifters`);
  bindTooltip(
    hits,
    (d) => ({
      title: `${binLabel(d.i)} DOTS`,
      rows: [
        { value: fmtInt(d.count), label: "lifters" },
        { value: `${fmt1((d.count / n) * 100)}%`, label: `of ${groupLabel}` },
      ],
    }),
    {
      onEnter: (d) => bars.attr("opacity", (b) => (b.i === d.i ? 0.7 : 1)),
      onLeave: () => bars.attr("opacity", 1),
    }
  );

  let cumulative = 0;
  const tableRows = counts
    .map((count, i) => {
      cumulative += count;
      return { i, count, below: cumulative };
    })
    .filter((d) => d.count > 0);
  renderTable(
    tableContainer,
    [
      { label: "DOTS", value: (d) => binLabel(d.i) },
      { label: "Lifters", value: (d) => fmtInt(d.count) },
      { label: "Share", value: (d) => `${fmt1((d.count / n) * 100)}%` },
      { label: "At or below", value: (d) => `${fmt1((d.below / n) * 100)}%` },
    ],
    tableRows
  );
}
