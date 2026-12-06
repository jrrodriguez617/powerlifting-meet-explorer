// Attempt success: per lift, one ruled row per attempt (1st/2nd/3rd).
// The made share is a bar in the series colour; the missed share is struck through in red, as on a scoresheet.
import { d3, inkFill, bindTooltip, renderTable, fmtInt, fmt1, fmtPct } from "./common.js";

const LIFTS = [
  ["squat", "Squat"],
  ["bench", "Bench"],
  ["deadlift", "Deadlift"],
];
const ORDINALS = ["1st", "2nd", "3rd"];
const kg = (v) => (v == null ? "–" : `${v >= 0 ? "+" : ""}${fmt1(v)} kg`);

function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = text;
  return el;
}

export function renderAttempts(container, tableContainer, { summary, color }) {
  container.replaceChildren();
  const recorded = summary.lifts.squat.attempts[0];
  if (!recorded) {
    container.append(node("p", "card-sub", "No attempts recorded for this selection."));
    tableContainer.replaceChildren();
    return;
  }

  const swatch = document.getElementById("att-key-made");
  swatch.style.background = inkFill(color, 0.4);
  swatch.style.border = `1px solid ${color}`;

  for (const [liftKey, label] of LIFTS) {
    const lift = summary.lifts[liftKey];
    const panel = node("div", "attempt-panel");
    panel.append(node("h3", null, label));
    const rows = ORDINALS.map((name, i) => ({ name, rate: lift.rates[i], n: lift.attempts[i], lift: label })).filter((d) => d.rate != null);
    const rowEls = rows.map((d) => {
      const row = node("div", "attempt-row");
      row.setAttribute("aria-label", `${d.name} ${label.toLowerCase()} attempt: ${fmtPct(d.rate, 1)} made, ${fmtPct(1 - d.rate, 1)} missed`);
      const bar = node("div", "attempt-bar");
      const fill = node("div", "attempt-made");
      fill.style.width = `${(d.rate * 100).toFixed(2)}%`;
      fill.style.background = inkFill(color, 0.4);
      fill.style.border = `1px solid ${color}`;
      bar.append(fill);
      const nums = node("div", "attempt-nums");
      nums.append(node("strong", null, fmtPct(d.rate)), node("s", null, fmtPct(1 - d.rate)));
      row.append(node("span", "attempt-ord", d.name), bar, nums);
      panel.append(row);
      return row;
    });
    const note = node("p", "tile-note", `Typical jumps: ${kg(lift.jump_kg[0])} (1st→2nd), ${kg(lift.jump_kg[1])} (2nd→3rd)`);
    panel.append(note);
    container.append(panel);

    const selection = d3.selectAll(rowEls).data(rows);
    bindTooltip(selection, (d) => ({
      title: `${d.name} ${label.toLowerCase()} attempt`,
      rows: [
        { value: fmtPct(d.rate, 1), label: "made" },
        { value: fmtPct(1 - d.rate, 1), label: "missed" },
        { value: fmtInt(d.n), label: "attempts" },
      ],
    }));
  }

  renderTable(
    tableContainer,
    [
      { label: "Lift", value: (r) => r.label },
      ...ORDINALS.map((o, i) => ({ label: `${o} made`, value: (r) => fmtPct(r.lift.rates[i], 1) })),
      { label: "Attempts (1st)", value: (r) => fmtInt(r.lift.attempts[0]) },
      { label: "Jump 1st→2nd", value: (r) => kg(r.lift.jump_kg[0]) },
      { label: "Jump 2nd→3rd", value: (r) => kg(r.lift.jump_kg[1]) },
    ],
    LIFTS.map(([key, label]) => ({ label, lift: summary.lifts[key] }))
  );
}
