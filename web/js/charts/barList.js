// Ranked list as HTML rows: name | mark | value. "bar" mode grows from zero;
// "dot" mode places a dot on a shared scale (for medians, where a zero baseline would hide the differences).
import { d3, inkFill, bindTooltip, fmtInt, fmt1 } from "./common.js";

export function renderBarList(container, { items, mode, color, format, tooltip, emptyText }) {
  const root = d3.select(container);
  root.selectAll("*").remove();
  if (!items.length) {
    root.append("p").attr("class", "card-sub").text(emptyText);
    return;
  }
  const values = items.map((d) => d.value);
  let scale;
  if (mode === "bar") {
    scale = d3.scaleLinear([0, d3.max(values)], [0, 100]);
  } else {
    const [lo, hi] = d3.extent(values);
    const pad = Math.max(2, (hi - lo) * 0.15);
    scale = d3.scaleLinear([lo - pad, hi + pad], [0, 100]);
  }
  const rows = root
    .append("div")
    .attr("class", `barlist mode-${mode}`)
    .selectAll("div.barlist-row")
    .data(items)
    .join("div")
    .attr("class", "barlist-row")
    .attr("aria-label", (d) => `${d.label}: ${format(d.value)}`);
  rows.append("div").attr("class", "barlist-label").attr("title", (d) => d.label).text((d) => d.label);
  const track = rows.append("div").attr("class", "barlist-track");
  if (mode === "bar") {
    track.append("div").attr("class", "barlist-bar").style("width", (d) => `${Math.max(0.5, scale(d.value))}%`).style("background", inkFill(color)).style("border", `1px solid ${color}`);
  } else {
    track.append("div").attr("class", "barlist-rule");
    track.append("div").attr("class", "barlist-dot").style("left", (d) => `${scale(d.value)}%`).style("background", color);
  }
  rows.append("div").attr("class", "barlist-value").text((d) => format(d.value));
  bindTooltip(rows, tooltip, {
    onEnter: function (d) {
      rows.classed("dim", (x) => x !== d);
    },
    onLeave: () => rows.classed("dim", false),
  });
}

export { fmtInt, fmt1 };
