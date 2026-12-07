export const DEFAULT_THEME = {
  light: {
    primary: "#22C55E",
    secondary: "#16A34A",
    accent: "#2563EB",
  },
  dark: {
    primary: "#4ADE80",
    secondary: "#22C55E",
    accent: "#60A5FA",
  },
};

export const THEME_FIELDS = [
  ["light", "primary", "theme_primary"],
  ["light", "secondary", "theme_secondary"],
  ["light", "accent", "theme_accent"],
  ["dark", "primary", "theme_primary_dark"],
  ["dark", "secondary", "theme_secondary_dark"],
  ["dark", "accent", "theme_accent_dark"],
];

const HEX_PATTERN = /^[0-9a-fA-F]{6}$/;

export function normalizeHex(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().replace(/^#/, "");
  if (!HEX_PATTERN.test(trimmed)) return null;
  return `#${trimmed.toUpperCase()}`;
}

export function isHex(value) {
  return normalizeHex(value) !== null;
}

export function hexToRgb(hex) {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;
  return {
    r: parseInt(normalized.slice(1, 3), 16),
    g: parseInt(normalized.slice(3, 5), 16),
    b: parseInt(normalized.slice(5, 7), 16),
  };
}

export function rgbToHex({ r, g, b }) {
  const channel = (value) =>
    Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0");
  return `#${channel(r)}${channel(g)}${channel(b)}`.toUpperCase();
}

export function mix(hex, targetHex, weight) {
  const from = hexToRgb(hex);
  const to = hexToRgb(targetHex);
  if (!from || !to) return normalizeHex(hex) || normalizeHex(targetHex);
  const ratio = Math.max(0, Math.min(1, weight));
  return rgbToHex({
    r: from.r + (to.r - from.r) * ratio,
    g: from.g + (to.g - from.g) * ratio,
    b: from.b + (to.b - from.b) * ratio,
  });
}

export function lighten(hex, amount) {
  return mix(hex, "#FFFFFF", amount);
}

export function darken(hex, amount) {
  return mix(hex, "#000000", amount);
}

export function relativeLuminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const channel = (value) => {
    const scaled = value / 255;
    return scaled <= 0.03928
      ? scaled / 12.92
      : ((scaled + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b)
  );
}

export function contrastRatio(a, b) {
  const lumA = relativeLuminance(a);
  const lumB = relativeLuminance(b);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function readableForeground(hex) {
  const normalized = normalizeHex(hex);
  if (!normalized) return "#0F172A";
  const whiteContrast = contrastRatio(normalized, "#FFFFFF");
  const inkContrast = contrastRatio(normalized, "#0F172A");
  return whiteContrast >= inkContrast ? "#FFFFFF" : "#0F172A";
}

export function saturation(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const max = Math.max(rgb.r, rgb.g, rgb.b) / 255;
  const min = Math.min(rgb.r, rgb.g, rgb.b) / 255;
  if (max === 0) return 0;
  return (max - min) / max;
}

export function hue(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta === 0) return 0;
  let value;
  if (max === r) value = ((g - b) / delta) % 6;
  else if (max === g) value = (b - r) / delta + 2;
  else value = (r - g) / delta + 4;
  return (Math.round(value * 60) + 360) % 360;
}

export function colorName(hex) {
  const normalized = normalizeHex(hex);
  if (!normalized) return "custom";
  const rgb = hexToRgb(normalized);
  const max = Math.max(rgb.r, rgb.g, rgb.b);
  const min = Math.min(rgb.r, rgb.g, rgb.b);
  if (max >= 245 && min >= 245) return "white";
  if (relativeLuminance(normalized) < 0.02) return "ink";
  if (saturation(normalized) < 0.12) return "gray";
  const angle = hue(normalized);
  if (angle < 20 || angle >= 340) return "red";
  if (angle < 70) return "yellow";
  if (angle < 170) return "green";
  if (angle < 260) return "blue";
  return "purple";
}

export function quantizePixels(data, { max = 5, step = 32 } = {}) {
  if (!data || data.length < 4) return [];
  const buckets = new Map();
  const quantize = (value) => Math.min(255, Math.round(value / step) * step);

  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3];
    if (alpha < 128) continue;
    const r = quantize(data[i]);
    const g = quantize(data[i + 1]);
    const b = quantize(data[i + 2]);
    const key = `${r},${g},${b}`;
    const entry = buckets.get(key) || { r, g, b, count: 0 };
    entry.count += 1;
    buckets.set(key, entry);
  }

  return [...buckets.values()]
    .map((entry) => {
      const hex = rgbToHex(entry);
      return { hex, count: entry.count, score: entry.count * (0.05 + saturation(hex) * 2) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map(({ hex, count }) => ({ hex, count, name: colorName(hex) }));
}

export async function extractLogoColors(src, options = {}) {
  if (!src || typeof document === "undefined") return [];
  try {
    const image = await new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
    const size = options.size || 96;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) return [];
    context.drawImage(image, 0, 0, size, size);
    const data = context.getImageData(0, 0, size, size).data;
    return quantizePixels(data, options);
  } catch {
    return [];
  }
}

function strongestSaturated(detected) {
  return detected.find((color) => saturation(color.hex) >= 0.25)?.hex || null;
}

export function suggestPalette(detected = []) {
  const saturated = strongestSaturated(detected);
  const primary = saturated || DEFAULT_THEME.light.primary;
  const secondary =
    detected.find(
      (color) =>
        color.hex !== primary &&
        saturation(color.hex) >= 0.25 &&
        relativeLuminance(color.hex) < relativeLuminance(primary)
    )?.hex || darken(primary, 0.15);
  const accent =
    detected.find((color) => {
      const angle = hue(color.hex);
      return angle >= 195 && angle <= 260 && saturation(color.hex) >= 0.3;
    })?.hex || DEFAULT_THEME.light.accent;

  return {
    light: { primary, secondary, accent },
    dark: {
      primary: lighten(primary, 0.2),
      secondary: lighten(secondary, 0.18),
      accent: lighten(accent, 0.2),
    },
    matchesLogo:
      normalizeHex(primary) === normalizeHex(DEFAULT_THEME.light.primary) ||
      Boolean(detected[0] && normalizeHex(detected[0].hex) === normalizeHex(primary)),
  };
}

export function paletteFromBranding(branding = {}) {
  const palette = { light: {}, dark: {} };
  for (const [mode, role, field] of THEME_FIELDS) {
    palette[mode][role] =
      normalizeHex(branding[field]) || DEFAULT_THEME[mode][role];
  }
  return palette;
}

export function paletteToBranding(palette) {
  const payload = {};
  for (const [mode, role, field] of THEME_FIELDS) {
    payload[field] =
      normalizeHex(palette?.[mode]?.[role]) || DEFAULT_THEME[mode][role];
  }
  return payload;
}

export function themeEquals(palette, branding = {}) {
  const current = paletteFromBranding(branding);
  return THEME_FIELDS.every(
    ([mode, role]) =>
      normalizeHex(palette?.[mode]?.[role]) === current[mode][role]
  );
}

export function updateRole(palette, mode, role, value) {
  return {
    ...palette,
    [mode]: {
      ...palette[mode],
      [role]: value,
    },
  };
}

export function createEmptyOverrides() {
  return {
    light: { primary: null, secondary: null, accent: null },
    dark: { primary: null, secondary: null, accent: null },
  };
}

export function overridePalette(overrides, mode, role, hex) {
  return {
    ...overrides,
    [mode]: {
      ...overrides?.[mode],
      [role]: normalizeHex(hex),
    },
  };
}

export function effectivePalette(suggestion, overrides = {}) {
  const palette = { light: {}, dark: {} };
  for (const mode of ["light", "dark"]) {
    for (const role of ["primary", "secondary", "accent"]) {
      palette[mode][role] =
        normalizeHex(overrides?.[mode]?.[role]) || suggestion[mode][role];
    }
  }
  return palette;
}
