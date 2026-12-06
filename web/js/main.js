// Page wiring: load the JSON built by pipeline/build.py, keep filter state, render every chart.
import { cssVar, fmtInt, fmt1, fmtPct } from "./charts/common.js";
import { dots, weightClass, percentileOf, KG_PER_LB } from "./scoring.js";
import { renderKpis } from "./charts/kpis.js";
import { renderDotsChart } from "./charts/dotsHistogram.js";
import { renderLeaderboard } from "./charts/leaderboard.js";
import { renderWeightClassChart } from "./charts/weightClass.js";
import { renderBarList } from "./charts/barList.js";
import { renderAgeChart } from "./charts/ageCurve.js";
import { renderAttempts } from "./charts/attempts.js";
import { renderTrendChart } from "./charts/trend.js";

const SEX_LABEL = { M: "Men", F: "Women" };
const SEX_NOUN = { M: "men", F: "women" };
const SCOPE_LABEL = { all: "all federations", tested: "drug-tested federations" };
const SOURCE_LABEL = {
  openpowerlifting: "OpenPowerlifting",
  openipf: "OpenPowerlifting (IPF affiliates only)",
  synthetic: "synthetic demo data",
};
const PLACEHOLDERS = { kg: ["e.g. 83", "e.g. 600"], lb: ["e.g. 183", "e.g. 1323"] };

const state = { sex: "M", equipment: "Raw", scope: "all", unit: "kg", geoDim: "country", leaderClass: "all" };
let data = null;
const $ = (id) => document.getElementById(id);
const groupLabel = () => `${state.equipment.toLowerCase()} ${SEX_NOUN[state.sex]}, ${SCOPE_LABEL[state.scope]}`;

// --- Data -------------------------------------------------------------------
async function loadData() {
  const names = ["meta", "headline", "dots", "weight_classes", "leaderboard", "geography", "age", "attempts", "participation"];
  const parts = await Promise.all(
    names.map(async (name) => {
      const response = await fetch(`json/${name}.json`, { cache: "no-cache" });
      if (!response.ok) throw new Error(`json/${name}.json: HTTP ${response.status}`);
      return response.json();
    })
  );
  return Object.fromEntries(names.map((name, i) => [name, parts[i]]));
}

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function showEmptyState(error) {
  console.error(error);
  document.querySelector(".filters").hidden = true;
  const box = el("div", null, "empty");
  box.append(el("h2", "No chart data yet"));
  if (location.protocol === "file:") {
    box.append(
      el("p", "This page loads its data with fetch(), which browsers block for pages opened straight from disk. Start a local server from the project folder:"),
      el("pre", "python3 -m pipeline serve"),
      el("p", "then open http://localhost:8000.")
    );
  } else {
    box.append(
      el("p", "Build the JSON files the charts read, then reload this page:"),
      el("pre", "python3 -m pipeline demo   # synthetic demo data, takes seconds\npython3 -m pipeline all    # real OpenPowerlifting results (~165 MB download)")
    );
  }
  $("content").replaceChildren(box);
}

// Equipment types with at least one lifter; buttons for the rest are hidden.
function availableEquipment() {
  return data.meta.equipment.filter((eq) => data.meta.sexes.some((sex) => data.dots.all[sex][eq].n > 0));
}

function hideEmptyEquipment() {
  const available = availableEquipment();
  document.querySelectorAll('.seg[data-filter="equipment"] button').forEach((btn) => {
    btn.hidden = !available.includes(btn.dataset.value);
  });
  if (!available.includes(state.equipment) && available.length) state.equipment = available[0];
  syncControls();
}

function describeData(meta) {
  const through = new Date(`${meta.data_through}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  $("subtitle").textContent = `${fmtInt(meta.rows_kept)} full-power results from ${SOURCE_LABEL[meta.source] ?? meta.source} · meets through ${through}`;

  if (meta.synthetic) {
    const banner = $("banner");
    banner.replaceChildren(
      el("strong", "Synthetic demo data. "),
      document.createTextNode("These lifters are made up by pipeline/synthetic.py. Run "),
      el("code", "python3 -m pipeline all"),
      document.createTextNode(" to load real OpenPowerlifting results.")
    );
    banner.hidden = false;
  }
  $("funnel").replaceChildren(...meta.funnel.map((f) => el("li", `${f.step}: ${fmtInt(f.rows)}`)));
  if (meta.release?.release) {
    $("funnel").after(el("p", `Built from ${meta.release.release}.`));
  }
}

// --- Controls ---------------------------------------------------------------
function syncControls() {
  document.querySelectorAll(".seg[data-filter]").forEach((group) => {
    const key = group.dataset.filter;
    group.querySelectorAll("button").forEach((btn) => btn.setAttribute("aria-pressed", String(state[key] === btn.dataset.value)));
  });
  const form = $("rank-form");
  form.elements.bodyweight.placeholder = PLACEHOLDERS[state.unit][0];
  form.elements.total.placeholder = PLACEHOLDERS[state.unit][1];
}

function convertInputs(from, to) {
  const factor = from === "kg" && to === "lb" ? 1 / KG_PER_LB : from === "lb" && to === "kg" ? KG_PER_LB : 1;
  const form = $("rank-form");
  for (const name of ["bodyweight", "total"]) {
    const value = parseFloat(form.elements[name].value);
    if (value > 0) form.elements[name].value = String(+(value * factor).toFixed(1));
  }
}

function setupControls() {
  document.querySelectorAll(".seg[data-filter]").forEach((group) => {
    const key = group.dataset.filter;
    group.querySelectorAll("button").forEach((btn) =>
      btn.addEventListener("click", () => {
        const value = btn.dataset.value;
        if (state[key] === value) return;
        if (key === "unit") convertInputs(state.unit, value);
        state[key] = value;
        syncControls();
        renderAll();
      })
    );
  });
  $("rank-form").addEventListener("input", renderAll);
  $("lb-class").addEventListener("change", (event) => {
    state.leaderClass = event.target.value;
    renderLeaderboardSection();
  });
  $("rank-form").addEventListener("submit", (event) => event.preventDefault());
}

// --- "Where do you rank?" -----------------------------------------------------
function computeYou() {
  const form = $("rank-form");
  const bw = parseFloat(form.elements.bodyweight.value);
  const total = parseFloat(form.elements.total.value);
  if (!(bw > 0 && total > 0)) return null;
  const k = state.unit === "lb" ? KG_PER_LB : 1;
  const bodyweightKg = bw * k;
  const totalKg = total * k;
  const score = dots(totalKg, bodyweightKg, state.sex);
  const age = parseFloat(form.elements.age.value);
  const summary = data.dots[state.scope][state.sex][state.equipment];
  const wc = weightClass(bodyweightKg, data.meta.weight_classes[state.sex]);
  return {
    bodyweightKg,
    totalKg,
    age: age > 0 ? age : null,
    dots: score,
    pct: summary.n ? percentileOf(score, summary.quantiles) : NaN,
    wc,
    wcRow: data.weight_classes[state.scope][state.sex][state.equipment].find((r) => r.wc === wc),
  };
}

function renderTiles(you) {
  const set = (id, text) => ($(id).textContent = text);
  $("tiles").classList.toggle("is-set", Boolean(you));
  if (!you) {
    ["t-dots", "t-pct", "t-wc"].forEach((id) => set(id, "–"));
    set("t-dots-note", "Enter a bodyweight and total to place yourself on the charts.");
    set("t-pct-note", "");
    set("t-wc-note", "");
    return;
  }
  // Notes follow the unit the lifter typed in; the charts stay in kg.
  const unit = state.unit;
  const show = (kg) => `${fmt1(unit === "lb" ? kg / KG_PER_LB : kg)} ${unit}`;
  set("t-dots", fmt1(you.dots));
  set("t-dots-note", `${show(you.totalKg)} total at ${show(you.bodyweightKg)} bodyweight`);

  if (Number.isFinite(you.pct)) {
    const top = 100 - you.pct;
    set("t-pct", top <= 0 ? "Top lifter" : top < 1 ? `Top ${fmt1(Math.max(top, 0.1))}%` : `Top ${Math.round(top)}%`);
    set("t-pct-note", `Higher DOTS than ${fmt1(Math.min(you.pct, 100))}% of ${groupLabel()}`);
  } else {
    set("t-pct", "–");
    set("t-pct-note", "No lifters in this selection.");
  }

  set("t-wc", `${you.wc} kg`);
  if (you.wcRow?.n) {
    const diff = you.totalKg - you.wcRow.p50;
    const sign = diff >= 0 ? "+" : "−";
    set("t-wc-note", `${sign}${show(Math.abs(diff))} vs the class median of ${show(you.wcRow.p50)}`);
  } else {
    set("t-wc-note", "No lifters in this class for this selection.");
  }
}

// Fixed lines a lifter's result sits against: field median, the top-10% cut, the strongest age.
function renderReferenceLines(summary, age, you) {
  const q = (p) => summary.quantiles.find(([pct]) => pct === p)?.[1];
  const delta = (v) => {
    if (!you || v == null) return null;
    const d = you.dots - v;
    return `You are ${fmt1(Math.abs(d))} DOTS ${d >= 0 ? "above" : "below"} this line`;
  };
  const lines = [
    { label: "Field median DOTS", value: q(50), note: delta(q(50)) },
    { label: "Top 10% starts at", value: q(90), note: delta(q(90)) },
    age?.peak ? { label: "Strongest age", text: `${age.peak.age} · median ${fmt1(age.peak.p50)}`, note: null } : null,
  ].filter((l) => l && (l.text || l.value != null));
  $("ref-lines").replaceChildren(
    ...lines.map((l) => {
      const row = el("div", null, "ref-row");
      row.append(el("span", l.label), el("strong", l.text ?? fmt1(l.value)));
      if (l.note) row.append(el("span", l.note, "tile-note"));
      return row;
    })
  );
}

// --- Render -----------------------------------------------------------------
function renderLegend(series) {
  $("trend-legend").replaceChildren(
    ...series.map((s) => {
      const item = el("span");
      const key = el("i");
      key.style.background = s.color;
      key.style.opacity = s.key === state.sex ? 1 : 0.4;
      const label = el("span", s.label);
      if (s.key === state.sex) label.style.fontWeight = 600;
      item.append(key, label);
      return item;
    })
  );
}

const pick = (table) => table[state.scope][state.sex][state.equipment];
const syntheticPrefix = () => (data.meta.synthetic ? "Synthetic demo data · " : "");

function renderLeaderboardSection() {
  const board = pick(data.leaderboard);
  const classes = data.meta.weight_classes[state.sex];
  if (state.leaderClass !== "all" && !classes.includes(state.leaderClass)) state.leaderClass = "all";
  const select = $("lb-class");
  select.replaceChildren(
    el("option", "All classes · ranked by DOTS"),
    ...classes.map((wc) => el("option", `${wc} kg · ranked by total`))
  );
  ["all", ...classes].forEach((value, i) => (select.options[i].value = value));
  select.value = state.leaderClass;

  const byClass = state.leaderClass !== "all";
  const rows = board[state.leaderClass] ?? [];
  $("lb-sub").textContent = byClass
    ? `${syntheticPrefix()}Top ${rows.length} ${groupLabel()} in the ${state.leaderClass} kg class by best total, one row per lifter.`
    : `${syntheticPrefix()}Top ${rows.length} ${groupLabel()} by best DOTS, one row per lifter.`;
  renderLeaderboard($("leaderboard"), { columns: data.leaderboard.columns, rows, rankBy: byClass ? "total" : "dots" });
}

function renderGeography(color) {
  const geo = pick(data.geography)[state.geoDim];
  const isCountry = state.geoDim === "country";
  const noun = isCountry ? "countries" : "federations";
  $("geo-sub").textContent = isCountry
    ? `${syntheticPrefix()}Lifters' home countries, each lifter counted once at their best DOTS. Home country is recorded for ${fmtPct(geo.coverage)} of lifters.`
    : `${syntheticPrefix()}The federation that hosted each meet. International championships appear as their own federation (for example IPF or EPF), so they rank high on strength.`;
  $("geo-strong-title").textContent = `Highest median DOTS (${noun} with ${fmtInt(geo.min_lifters)}+ lifters)`;
  const toItems = (rows, valueIndex) => rows.map(([label, lifters, median]) => ({ label, lifters, median, value: [null, lifters, median][valueIndex] }));
  const tooltip = (d) => ({
    title: d.label,
    rows: [
      { value: fmtInt(d.lifters), label: "lifters" },
      { value: fmt1(d.median), label: "median best DOTS" },
    ],
  });
  renderBarList($("geo-most"), {
    items: toItems(geo.most, 1),
    mode: "bar",
    color,
    format: fmtInt,
    tooltip,
    emptyText: `No ${noun} recorded for this selection.`,
  });
  renderBarList($("geo-strong"), {
    items: toItems(geo.strongest, 2),
    mode: "dot",
    color,
    format: fmt1,
    tooltip,
    emptyText: `No ${noun} have ${fmtInt(geo.min_lifters)}+ lifters in this selection.`,
  });
}

function renderAll() {
  if (!data) return;
  const you = computeYou();
  const color = cssVar(`--series-${state.sex}`);
  const synthetic = syntheticPrefix();
  const summary = data.dots[state.scope][state.sex][state.equipment];

  renderKpis($("kpis"), pick(data.headline));
  const label = groupLabel();
  $("kpi-caption").textContent = `This selection: ${label}`;
  renderReferenceLines(summary, pick(data.age), you);

  $("rank-sub").textContent = `Compared with the best meet of ${fmtInt(summary.n)} ${groupLabel()}.`;
  renderTiles(you);

  $("dots-sub").textContent = `${synthetic}${fmtInt(summary.n)} ${groupLabel()}, each counted once at their best DOTS.`;
  renderDotsChart($("dots-chart"), $("dots-table"), {
    summary,
    binWidth: data.dots.bin_width,
    max: data.dots.max,
    color,
    you,
    groupLabel: groupLabel(),
  });

  $("wc-sub").textContent = `${synthetic}Best total per lifter in each IPF class, ${groupLabel()}. Box: middle 50% · whiskers: 10th–90th percentile · gap: median.`;
  renderWeightClassChart($("wc-chart"), $("wc-table"), {
    rows: data.weight_classes[state.scope][state.sex][state.equipment],
    color,
    you,
    classSuffix: ", assigned from bodyweight",
  });

  renderLeaderboardSection();
  renderGeography(color);

  const age = pick(data.age);
  $("age-sub").textContent = `${synthetic}Median of each lifter's best DOTS at each age; the band is the middle 50%. Age is recorded for ${fmtPct(age.coverage)} of ${groupLabel()}. Older ages include only lifters who are still competing.`;
  renderAgeChart($("age-chart"), $("age-table"), { summary: age, color, you });

  const att = pick(data.attempts);
  const coverage = att.lifts.squat.coverage;
  $("att-sub").textContent = `${synthetic}Share of 1st, 2nd and 3rd attempts made, from the ${fmtPct(coverage)} of ${fmtInt(att.entries)} entries with attempts recorded, ${groupLabel()}.`;
  renderAttempts($("attempts"), $("att-table"), { summary: att, color });

  const last = data.meta.last_full_year;
  const series = data.meta.sexes.map((key) => ({
    key,
    label: SEX_LABEL[key],
    color: cssVar(`--series-${key}`),
    values: data.participation[state.scope][state.equipment][key],
  }));
  $("trend-sub").textContent = `${synthetic}Unique lifters with a ${state.equipment.toLowerCase()} full-power result each year, ${SCOPE_LABEL[state.scope]}. Shown through ${last}; ${last + 1} results are still being added.`;
  renderLegend(series);
  renderTrendChart($("trend-chart"), $("trend-table"), { series, selected: state.sex });
}

function watchLayout() {
  let lastWidth = $("content").clientWidth;
  let frame = 0;
  new ResizeObserver(() => {
    const width = $("content").clientWidth;
    if (width === lastWidth) return;
    lastWidth = width;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(renderAll);
  }).observe($("content"));
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", renderAll);
}

async function init() {
  setupControls();
  syncControls();
  try {
    data = await loadData();
  } catch (error) {
    showEmptyState(error);
    return;
  }
  describeData(data.meta);
  hideEmptyEquipment();
  renderAll();
  watchLayout();
}

init();
