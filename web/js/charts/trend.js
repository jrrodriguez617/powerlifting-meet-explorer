// Lifters per year, men and women; the selected sex is emphasized. Crosshair + tooltip.
import { d3, makeSvg, emptyChart, yAxisWithGrid, showTooltipAt, hideTooltip, renderTable, fmtInt, fmtCompact } from "./common.js";

// series: [{key, label, color, values: [{year, lifters, entries}]}]
export function renderTrendChart(container, tableContainer, { series, selected }) {
  const all = series.flatMap((s) => s.values);
  if (!all.length) {
    emptyChart(container, "No complete years of data in this selection.");
    tableContainer.replaceChildren();
    return;
  }
  const margin = { top: 14, right: 104, bottom: 36, left: 56 };
  const { g, w, h } = makeSvg(container, 300, margin);
  const x = d3.scaleLinear(d3.extent(all, (d) => d.year), [0, w]);
  const y = d3.scaleLinear([0, d3.max(all, (d) => d.lifters) || 1], [h, 0]).nice();

  yAxisWithGrid(g, y, w, 5);
  const span = x.domain()[1] - x.domain()[0];
  // Year ticks: the smallest round step that leaves ~48px per label.
  const step = [1, 2, 5, 10, 20, 25, 50].find((s) => (span / s) * 48 <= w) ?? 50;
  const xAxis = g
    .append("g")
    .attr("class", "axis")
    .attr("transform", `translate(0,${h})`)
    .call(d3.axisBottom(x).tickValues(d3.range(Math.ceil(x.domain()[0] / step) * step, x.domain()[1] + 1, step)).tickFormat(d3.format("d")).tickSize(4));
  xAxis.select(".domain").attr("stroke", "var(--axis)");

  const line = d3.line().x((d) => x(d.year)).y((d) => y(d.lifters));
  // Draw the selected series last so it sits on top.
  const ordered = [...series].sort((a, b) => (a.key === selected) - (b.key === selected));
  const opacity = (s) => (s.key === selected ? 1 : 0.4);
  for (const s of ordered) {
    if (!s.values.length) continue;
    g.append("path").datum(s.values).attr("fill", "none").attr("stroke", s.color).attr("stroke-width", 2).attr("stroke-linejoin", "round").attr("stroke-linecap", "round").attr("opacity", opacity(s)).attr("d", line);
    const last = s.values[s.values.length - 1];
    g.append("circle").attr("cx", x(last.year)).attr("cy", y(last.lifters)).attr("r", 4).attr("fill", s.color).attr("stroke", "var(--surface-1)").attr("stroke-width", 2).attr("opacity", opacity(s));
  }

  // End labels; if they would overlap, spread them and draw short leader lines.
  const labels = series
    .filter((s) => s.values.length)
    .map((s) => {
      const last = s.values[s.values.length - 1];
      return { s, anchor: y(last.lifters), y: y(last.lifters), text: `${s.label} ${fmtCompact(last.lifters)}` };
    })
    .sort((a, b) => a.y - b.y);
  for (let i = 1; i < labels.length; i++) {
    const gap = labels[i].y - labels[i - 1].y;
    if (gap < 16) {
      const shift = (16 - gap) / 2;
      labels[i - 1].y -= shift;
      labels[i].y += shift;
    }
  }
  for (const l of labels) {
    if (Math.abs(l.y - l.anchor) > 1) {
      g.append("line").attr("x1", w + 6).attr("x2", w + 12).attr("y1", l.anchor).attr("y2", l.y).attr("stroke", "var(--axis)");
    }
    g.append("text").attr("class", "end-label").attr("x", w + 14).attr("y", l.y + 4).style("font-weight", l.s.key === selected ? 600 : 400).text(l.text);
  }

  // Crosshair: snaps to the nearest year; one tooltip lists every series.
  const years = Array.from(new Set(all.map((d) => d.year))).sort((a, b) => a - b);
  const cross = g.append("line").attr("class", "gridline").attr("y1", 0).attr("y2", h).style("stroke", "var(--axis)").attr("visibility", "hidden");
  const dots = g
    .append("g")
    .selectAll("circle")
    .data(series)
    .join("circle")
    .attr("r", 4)
    .attr("fill", (s) => s.color)
    .attr("stroke", "var(--surface-1)")
    .attr("stroke-width", 2)
    .attr("visibility", "hidden");

  function showYear(year, clientX, clientY) {
    cross.attr("x1", x(year)).attr("x2", x(year)).attr("visibility", "visible");
    const rows = [];
    dots.each(function (s) {
      const d = s.values.find((v) => v.year === year);
      d3.select(this).attr("visibility", d ? "visible" : "hidden").attr("cx", x(year)).attr("cy", d ? y(d.lifters) : 0);
      if (d) rows.push({ color: s.color, value: fmtInt(d.lifters), label: `${s.label} · ${fmtInt(d.entries)} entries` });
    });
    showTooltipAt(clientX, clientY, { title: String(year), rows });
  }
  function hide() {
    cross.attr("visibility", "hidden");
    dots.attr("visibility", "hidden");
    hideTooltip();
  }
  const nearestYear = (px) => years[d3.minIndex(years, (yr) => Math.abs(x(yr) - px))];
  let focusYear = years[years.length - 1];
  g.append("rect")
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "transparent")
    .attr("tabindex", 0)
    .attr("aria-label", "Lifters per year. Use the left and right arrow keys to step through years.")
    .on("pointermove", (event) => {
      const [px] = d3.pointer(event);
      focusYear = nearestYear(px);
      showYear(focusYear, event.clientX, event.clientY);
    })
    .on("pointerleave blur", hide)
    .on("focus keydown", function (event) {
      if (event.type === "keydown") {
        const i = years.indexOf(focusYear);
        if (event.key === "ArrowLeft") focusYear = years[Math.max(0, i - 1)];
        else if (event.key === "ArrowRight") focusYear = years[Math.min(years.length - 1, i + 1)];
        else return;
        event.preventDefault();
      }
      const box = this.getBoundingClientRect();
      showYear(focusYear, box.left + x(focusYear), box.top + 20);
    });

  const byYear = years.map((year) => {
    const row = { year };
    for (const s of series) row[s.key] = s.values.find((v) => v.year === year);
    return row;
  });
  renderTable(
    tableContainer,
    [
      { label: "Year", value: (r) => String(r.year) },
      ...series.flatMap((s) => [
        { label: `${s.label} lifters`, value: (r) => (r[s.key] ? fmtInt(r[s.key].lifters) : "0") },
        { label: `${s.label} entries`, value: (r) => (r[s.key] ? fmtInt(r[s.key].entries) : "0") },
      ]),
    ],
    byYear.reverse()
  );
}
