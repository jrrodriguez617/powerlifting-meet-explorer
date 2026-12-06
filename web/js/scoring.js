// DOTS score, weight classes and percentile lookup for the in-browser calculator.
// Mirrors pipeline/scoring.py; tests/test_js_parity.py checks they agree.

export const KG_PER_LB = 0.45359237;

const DOTS_COEFFICIENTS = {
  M: [-0.000001093, 0.0007391293, -0.1918759221, 24.0900756, -307.75076],
  F: [-0.0000010706, 0.0005158568, -0.1126655495, 13.6175032, -57.96288],
};
const DOTS_BODYWEIGHT_BOUNDS = { M: [40, 210], F: [40, 150] };

export function dots(totalKg, bodyweightKg, sex) {
  const coeffs = DOTS_COEFFICIENTS[sex];
  if (!coeffs) return NaN;
  const [a, b, c, d, e] = coeffs;
  const [lo, hi] = DOTS_BODYWEIGHT_BOUNDS[sex];
  const x = Math.min(Math.max(bodyweightKg, lo), hi);
  const denominator = (((a * x + b) * x + c) * x + d) * x + e;
  return (totalKg * 500) / denominator;
}

// labels like ["59", "66", ..., "120", "120+"]; a lifter at exactly 83.00 kg is in the 83 class.
export function weightClass(bodyweightKg, labels) {
  for (const label of labels) {
    if (label.endsWith("+")) return label;
    if (bodyweightKg <= Number(label)) return label;
  }
  return labels[labels.length - 1];
}

// quantiles: [[percentile, value], ...] sorted by percentile. Returns 0-100.
export function percentileOf(value, quantiles) {
  if (!quantiles.length) return NaN;
  if (value <= quantiles[0][1]) return quantiles[0][0];
  for (let i = 1; i < quantiles.length; i++) {
    const [p1, v1] = quantiles[i];
    if (value <= v1) {
      const [p0, v0] = quantiles[i - 1];
      return v1 === v0 ? p1 : p0 + ((value - v0) / (v1 - v0)) * (p1 - p0);
    }
  }
  return 100;
}
