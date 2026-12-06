// Shared chart helpers: SVG setup, formatting, tooltip, table view.
import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";

export { d3 };

export const fmtInt = d3.format(",");
export const fmt1 = d3.format(",.1~f");

// Axis/label counts: in full under 1,000, compact above (8K, 12.3K), so one axis never mixes styles.
export function fmtCompact(v) {
  return Math.abs(v) >= 1000 ? d3.format(".3~s")(v).replace("k", "K").replace("G", "B") : fmtInt(v);
}

export const fmtPct = (v, digits = 0) => (v == null ? "–" : `${(v * 100).toFixed(digits)}%`);

export function fmtDate(iso) {
  if (!iso) return "";
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function cssVar(name) {
  return getComputedStyle(document.querySelector(".viz-root")).getPropertyValue(name).trim();
}

// Ink treatment: marks are a tint of their series colour on the page, outlined in the full colour.
// t is how much ink: 0.28 for ordinary marks, stronger for emphasis.
export function inkFill(color, t = 0.28) {
  return d3.interpolateRgb(cssVar("--page"), color)(t);
}

export function makeSvg(container, height, margin) {
  const width = Math.max(300, container.clientWidth);
  d3.select(container).selectAll("svg, .chart-empty").remove();
  const svg = d3
    .select(container)
    .append("svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewBox", `0 0 ${width} ${height}`);
  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
  return { svg, g, w: width - margin.left - margin.right, h: height - margin.top - margin.bottom };
}

export function emptyChart(container, message) {
  d3.select(container).selectAll("svg, .chart-empty").remove();
  d3.select(container).append("p").attr("class", "chart-empty card-sub").text(message);
}

// Horizontal gridlines + left axis labels without a domain line.
export function yAxisWithGrid(g, y, w, ticks, format = fmtCompact) {
  g.append("g")
    .selectAll("line")
    .data(y.ticks(ticks))
    .join("line")
    .attr("class", "gridline")
    .attr("x1", 0)
    .attr("x2", w)
    .attr("y1", (d) => Math.round(y(d)) + 0.5)
    .attr("y2", (d) => Math.round(y(d)) + 0.5);
  const axis = g.append("g").attr("class", "axis").call(d3.axisLeft(y).ticks(ticks).tickSize(0).tickPadding(8).tickFormat(format));
  axis.select(".domain").remove();
  return axis;
}

// Column as a square ink block (the results-sheet world has no rounded marks).
export function topRoundedBar(x, y, w, h) {
  if (h <= 0 || w <= 0) return "";
  return `M${x},${y + h}V${y}H${x + w}V${y + h}Z`;
}

// --- Tooltip (one shared element; content built with textContent) ----------
const tip = () => document.getElementById("tooltip");

function fill(content) {
  const el = tip();
  el.replaceChildren();
  const title = document.createElement("div");
  title.className = "tt-title";
  title.textContent = content.title;
  el.append(title);
  for (const row of content.rows) {
    const line = document.createElement("div");
    line.className = "tt-row";
    if (row.color) {
      const key = document.createElement("span");
      key.className = "tt-key";
      key.style.background = row.color;
      line.append(key);
    }
    const value = document.createElement("strong");
    value.textContent = row.value;
    const label = document.createElement("span");
    label.className = "tt-label";
    label.textContent = row.label ?? "";
    line.append(value, label);
    el.append(line);
  }
  el.hidden = false;
}

function place(clientX, clientY) {
  const el = tip();
  const pad = 14;
  const box = el.getBoundingClientRect();
  let left = clientX + pad;
  let top = clientY + pad;
  if (left + box.width > window.innerWidth - 8) left = clientX - box.width - pad;
  if (top + box.height > window.innerHeight - 8) top = clientY - box.height - pad;
  el.style.left = `${Math.max(8, left)}px`;
  el.style.top = `${Math.max(8, top)}px`;
}

export function showTooltipAt(clientX, clientY, content) {
  fill(content);
  place(clientX, clientY);
}

export function hideTooltip() {
  tip().hidden = true;
}

// Hover + keyboard focus on each mark's hit target. getContent(d) -> {title, rows}.
export function bindTooltip(selection, getContent, { onEnter, onLeave } = {}) {
  selection
    .attr("tabindex", 0)
    .on("pointerenter pointermove", function (event, d) {
      showTooltipAt(event.clientX, event.clientY, getContent(d));
      onEnter?.call(this, d);
    })
    .on("pointerleave blur", function (event, d) {
      hideTooltip();
      onLeave?.call(this, d);
    })
    .on("focus", function (event, d) {
      const box = this.getBoundingClientRect();
      showTooltipAt(box.left + box.width / 2, box.top + box.height / 3, getContent(d));
      onEnter?.call(this, d);
    });
}

// --- Table view -------------------------------------------------------------
export function renderTable(container, columns, rows) {
  const wrap = document.createElement("div");
  wrap.className = "scroll";
  const table = document.createElement("table");
  const head = table.createTHead().insertRow();
  for (const col of columns) {
    const th = document.createElement("th");
    th.textContent = col.label;
    head.append(th);
  }
  const body = table.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    for (const col of columns) tr.insertCell().textContent = col.value(row);
  }
  wrap.append(table);
  container.replaceChildren(wrap);
}
