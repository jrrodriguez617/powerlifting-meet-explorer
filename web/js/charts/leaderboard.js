// Leaderboard table: top lifters by DOTS (all classes) or by total (one class). One row per lifter.
import { fmt1, fmtDate } from "./common.js";

const num = (v) => (v == null ? "–" : fmt1(v));

export function renderLeaderboard(container, { columns, rows, rankBy }) {
  if (!rows?.length) {
    const p = document.createElement("p");
    p.className = "card-sub";
    p.textContent = "No lifters in this selection.";
    container.replaceChildren(p);
    return;
  }
  const col = Object.fromEntries(columns.map((c, i) => [c, i]));
  const headers = [
    ["Pl", "rank c-rank"], ["Lifter", "text c-lifter"], ["Class", "num c-class"], ["BW", "num c-bw"],
    ["Squat", "num c-s"], ["Bench", "num c-b"], ["Deadlift", "num c-d"], ["Total", "num c-total"], ["DOTS", "num c-dots"], ["Meet", "text c-meet"],
  ];
  const table = document.createElement("table");
  table.className = "leaderboard";
  const head = table.createTHead().insertRow();
  for (const [label, kind] of headers) {
    const th = document.createElement("th");
    th.textContent = label;
    th.className = kind;
    if (label === "Pl") th.title = "Placing";
    if (label === "BW") th.title = "Bodyweight (kg)";
    if ((label === "DOTS" && rankBy === "dots") || (label === "Total" && rankBy === "total")) th.classList.add("ranked");
    head.append(th);
  }
  const body = table.createTBody();
  rows.forEach((r, i) => {
    const tr = body.insertRow();
    const cell = (value, kind, extra) => {
      const td = tr.insertCell();
      td.className = kind + (extra ? ` ${extra}` : "");
      td.textContent = value;
      return td;
    };
    cell(String(i + 1), "rank c-rank");
    const lifter = cell("", "text lifter c-lifter");
    lifter.append(document.createTextNode(r[col.name] ?? "–"));
    const sub = document.createElement("div");
    sub.className = "meet-sub";
    sub.textContent = r[col.country] ?? "";
    // On phones the class and lift columns are hidden; their values ride on this line instead.
    const lifts = document.createElement("span");
    lifts.className = "lifter-lifts";
    lifts.textContent = `${r[col.country] ? " · " : ""}${r[col.weight_class] ?? "–"} kg · ${num(r[col.squat])} / ${num(r[col.bench])} / ${num(r[col.deadlift])}`;
    sub.append(lifts);
    lifter.append(sub);
    cell(r[col.weight_class] ?? "–", "num c-class");
    cell(num(r[col.bodyweight]), "num c-bw");
    cell(num(r[col.squat]), "num c-s");
    cell(num(r[col.bench]), "num c-b");
    cell(num(r[col.deadlift]), "num c-d");
    cell(num(r[col.total]), "num c-total", rankBy === "total" ? "ranked" : "");
    cell(num(r[col.dots]), "num c-dots", rankBy === "dots" ? "ranked" : "");
    const meet = cell("", "text meet c-meet");
    const name = document.createElement("div");
    name.textContent = r[col.meet] ?? "–";
    const where = document.createElement("div");
    where.className = "meet-sub";
    where.textContent = [r[col.federation], fmtDate(r[col.date])].filter(Boolean).join(" · ");
    meet.append(name, where);
    meet.title = `${r[col.meet] ?? ""} (${where.textContent})`;
  });
  const wrap = document.createElement("div");
  wrap.className = "leaderboard-scroll";
  wrap.tabIndex = 0;
  wrap.append(table);
  container.replaceChildren(wrap);
}
