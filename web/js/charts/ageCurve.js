// DOTS by age: median line with a middle-50% band, the peak age marked, and an optional "you" dot.
import { d3, makeSvg, emptyChart, yAxisWithGrid, showTooltipAt, hideTooltip, renderTable, fmtInt, fmt1 } from "./common.js";

export function renderAgeChart(container, tableContainer, { summary, color, you }) {
  const points = (summary?.points ?? []).map(([age, n, p25, p50, p75]) => ({ age, n, p25, p50, p75 }));
  if (points.length < 3) {
    emptyChart(container, "Not enough lifters with a recorded age in this selection.");
    tableContainer.replaceChildren();
    return;
  }
  const margin = { top: 24, right: 24, bottom: 36, left: 52 };
  const { g, w, h } = makeSvg(container, 300, margin);
  const youOk = you && you.age >= 10 && you.age <= 90;
  const ages = d3.extent(points, (d) => d.age);
  if (youOk) ages[0] = Math.min(ages[0], Math.floor(you.age)), ages[1] = Math.max(ages[1], Math.ceil(you.age));
  const x = d3.scaleLinear(ages, [0, w]);
  const lowHigh = [d3.min(points, (d) => d.p25), d3.max(points, (d) => d.p75)];
  if (youOk) lowHigh.push(you.dots);
  const [lo, hi] = d3.extent(lowHigh);
  const y = d3.scaleLinear([Math.max(0, lo - 15), hi + 15], [h, 0]).nice();

  yAxisWithGrid(g, y, w, 5, d3.format("d"));
  const xAxis = g.append("g").attr("class", "axis").attr("transform", `translate(0,${h})`).call(d3.axisBottom(x).ticks(Math.min(12, Math.floor(w / 60))).tickFormat(d3.format("d")).tickSize(4));
  xAxis.select(".domain").attr("stroke", "var(--axis)");
  g.append("text").attr("class", "axis-title").attr("x", w).attr("y", h + 32).attr("text-anchor", "end").text("Age");
  g.append("text").attr("class", "axis-title").attr("x", -margin.left).attr("y", -10).text("DOTS");

  // Break the line where an age is missing (too few lifters) instead of bridging the gap.
  const defined = new Set(points.map((d) => d.age));
  const series = d3.range(ages[0], ages[1] + 1).map((age) => points.find((p) => p.age === age) ?? { age, missing: true });
  g.append("path")
    .datum(series)
    .attr("fill", color)
    .attr("fill-opacity", 0.12)
    .attr("d", d3.area().defined((d) => !d.missing).x((d) => x(d.age)).y0((d) => y(d.p25)).y1((d) => y(d.p75)));
  g.append("path")
    .datum(series)
    .attr("fill", "none")
    .attr("stroke", color)
    .attr("stroke-width", 2)
    .attr("stroke-linejoin", "round")
    .attr("d", d3.line().defined((d) => !d.missing).x((d) => x(d.age)).y((d) => y(d.p50)));

  const peak = summary.peak;
  if (peak && defined.has(peak.age)) {
    const px = x(peak.age);
    const py = y(peak.p50);
    g.append("circle").attr("cx", px).attr("cy", py).attr("r", 4.5).attr("fill", color).attr("stroke", "var(--surface-1)").attr("stroke-width", 2);
    g.append("text").attr("class", "annotation").attr("x", px).attr("y", y(points.find((p) => p.age === peak.age).p75) - 8).attr("text-anchor", px > w - 120 ? "end" : "middle").text(`Peak at ${peak.age} · median ${Math.round(peak.p50)}`);
  }
  if (youOk) {
    const yx = x(you.age);
    const yy = y(you.dots);
    g.append("circle").attr("cx", yx).attr("cy", yy).attr("r", 5).attr("fill", "var(--text-primary)").attr("stroke", "var(--surface-1)").attr("stroke-width", 2);
    const right = yx < w - 70;
    g.append("text").attr("class", "annotation").attr("x", yx + (right ? 9 : -9)).attr("y", yy + 4).attr("text-anchor", right ? "start" : "end").text(`You ${Math.round(you.dots)}`);
  }

  // Crosshair snapping to the nearest plotted age.
  const cross = g.append("line").attr("class", "gridline").attr("y1", 0).attr("y2", h).style("stroke", "var(--axis)").attr("visibility", "hidden");
  const dot = g.append("circle").attr("r", 4).attr("fill", color).attr("stroke", "var(--surface-1)").attr("stroke-width", 2).attr("visibility", "hidden");
  const show = (d, cx, cy) => {
    cross.attr("x1", x(d.age)).attr("x2", x(d.age)).attr("visibility", "visible");
    dot.attr("cx", x(d.age)).attr("cy", y(d.p50)).attr("visibility", "visible");
    showTooltipAt(cx, cy, {
      title: `Age ${d.age} · ${fmtInt(d.n)} lifters`,
      rows: [
        { value: fmt1(d.p50), label: "median DOTS", color },
        { value: `${fmt1(d.p25)}–${fmt1(d.p75)}`, label: "middle 50%" },
      ],
    });
  };
  const hide = () => {
    cross.attr("visibility", "hidden");
    dot.attr("visibility", "hidden");
    hideTooltip();
  };
  let focus = points.length - 1;
  g.append("rect")
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "transparent")
    .attr("tabindex", 0)
    .attr("aria-label", "DOTS by age. Use the left and right arrow keys to step through ages.")
    .on("pointermove", (event) => {
      const [px] = d3.pointer(event);
      focus = d3.minIndex(points, (p) => Math.abs(x(p.age) - px));
      show(points[focus], event.clientX, event.clientY);
    })
    .on("pointerleave blur", hide)
    .on("focus keydown", function (event) {
      if (event.type === "keydown") {
        if (event.key === "ArrowLeft") focus = Math.max(0, focus - 1);
        else if (event.key === "ArrowRight") focus = Math.min(points.length - 1, focus + 1);
        else return;
        event.preventDefault();
      }
      const box = this.getBoundingClientRect();
      show(points[focus], box.left + x(points[focus].age), box.top + 20);
    });

  renderTable(
    tableContainer,
    [
      { label: "Age", value: (d) => String(d.age) },
      { label: "Lifters", value: (d) => fmtInt(d.n) },
      { label: "25th", value: (d) => fmt1(d.p25) },
      { label: "Median DOTS", value: (d) => fmt1(d.p50) },
      { label: "75th", value: (d) => fmt1(d.p75) },
    ],
    points
  );
}
