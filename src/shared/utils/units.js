/**
 * Unit labels for lot measurements. The API stores the area unit as one of
 * `m2`, `ft2` or `vara2`; dimensions use the corresponding linear unit.
 */

const AREA_LABELS = {
  m2: "m²",
  ft2: "ft²",
  vara2: "varas²",
  varas2: "varas²",
};

const LINEAR_LABELS = {
  m2: "m",
  ft2: "ft",
  vara2: "varas",
  varas2: "varas",
};

export function normalizeMeasurementUnit(unit) {
  const normalized = String(unit || "").trim().toLowerCase();
  if (normalized === "" || normalized === "m²") return "m2";
  if (normalized === "ft²") return "ft2";
  if (normalized === "varas²" || normalized === "varas2") return "vara2";
  return normalized;
}

/** Area unit label: m², ft² or varas². */
export function areaUnitLabel(unit) {
  return AREA_LABELS[normalizeMeasurementUnit(unit)] || "m²";
}

/** Linear unit label: m, ft or varas. */
export function linearUnitLabel(unit) {
  return LINEAR_LABELS[normalizeMeasurementUnit(unit)] || "m";
}

/**
 * Area conversion factors relative to square meters. The API stores lot
 * dimensions in meters and surfaces areas in the project measurement unit,
 * so these are the single source of truth for m² ↔ unit conversions.
 */
export const M2_TO_FT2_FACTOR = 10.7639;
export const M2_TO_VARA2_FACTOR = 1.431;

const AREA_FACTORS_FROM_M2 = {
  m2: 1,
  ft2: M2_TO_FT2_FACTOR,
  vara2: M2_TO_VARA2_FACTOR,
};

/** Converts an area value between measurement units (2-decimal rounding). */
export function convertArea(value, from, to) {
  const amount = Number(value) || 0;
  const fromFactor = AREA_FACTORS_FROM_M2[normalizeMeasurementUnit(from)] ?? 1;
  const toFactor = AREA_FACTORS_FROM_M2[normalizeMeasurementUnit(to)] ?? 1;
  if (fromFactor === 0) return amount;
  return +(amount / fromFactor * toFactor).toFixed(2);
}

/** Converts a square-meter area into the given measurement unit. */
export function convertAreaFromM2(value, unit) {
  return convertArea(value, "m2", unit);
}
