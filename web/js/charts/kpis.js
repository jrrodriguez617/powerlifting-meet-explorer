// Headline numbers for the current selection.
import { fmtInt } from "./common.js";

export function renderKpis(container, stats) {
  const years = stats.first_year ? `${stats.first_year}–${stats.last_year}` : "–";
  const tiles = [
    { label: "Lifters", value: stats.lifters, note: "unique names" },
    { label: "Meet entries", value: stats.entries, note: "full-power results" },
    { label: "Meets", value: stats.meets, note: "competitions" },
    { label: "Countries", value: stats.countries, note: "lifters' home countries" },
    { label: "Federations", value: stats.federations, note: "hosting federations" },
    { label: "Years", text: years, note: "first to latest meet" },
  ];
  container.replaceChildren(
    ...tiles.map((t) => {
      const tile = document.createElement("div");
      tile.className = "kpi";
      const label = document.createElement("div");
      label.className = "tile-label";
      label.textContent = t.label;
      const value = document.createElement("div");
      value.className = "kpi-value";
      value.textContent = t.text ?? fmtInt(t.value);
      const note = document.createElement("div");
      note.className = "tile-note";
      note.textContent = t.note;
      tile.append(label, value, note);
      return tile;
    })
  );
}
