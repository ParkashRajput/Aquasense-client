import type { MetricKey } from "../types";

export interface MetricColorConfig {
  label:     string;
  unit:      string;
  limit:     number | null;
  getColor:  (value: number) => string;
  getRisk:   (value: number) => "Safe" | "Warning" | "Danger";
  gradient:  string;          // CSS gradient for legend
  group:     "health" | "chemical" | "physical";
  icon:      string;
}

// ── interpolate between two hex colors ──
function lerp(a: string, b: string, t: number): string {
  const ah = parseInt(a.slice(1), 16);
  const bh = parseInt(b.slice(1), 16);
  const ar = (ah >> 16) & 0xff, ag = (ah >> 8) & 0xff, ab = ah & 0xff;
  const br = (bh >> 16) & 0xff, bg = (bh >> 8) & 0xff, bb = bh & 0xff;
  const r  = Math.round(ar + (br - ar) * t);
  const g  = Math.round(ag + (bg - ag) * t);
  const b_ = Math.round(ab + (bb - ab) * t);
  return `#${r.toString(16).padStart(2,"0")}${g.toString(16).padStart(2,"0")}${b_.toString(16).padStart(2,"0")}`;
}

function scaleColor(value: number, min: number, max: number, safe: string, warn: string, danger: string): string {
  const t = Math.min(Math.max((value - min) / (max - min), 0), 1);
  if (t < 0.5) return lerp(safe, warn, t * 2);
  return lerp(warn, danger, (t - 0.5) * 2);
}

export const METRIC_COLORS: Record<MetricKey, MetricColorConfig> = {
  ph: {
    label: "pH", unit: "", limit: null, group: "physical", icon: "⚗",
    getColor(v) {
      if (v < 6.5 || v > 8.5) return "#f43f5e";
      if (v < 6.8 || v > 8.2) return "#f97316";
      if (v < 7.0 || v > 8.0) return "#fbbf24";
      return "#4ade80";
    },
    getRisk(v) {
      if (v < 6.5 || v > 8.5) return "Danger";
      if (v < 6.8 || v > 8.2) return "Warning";
      return "Safe";
    },
    gradient: "linear-gradient(to right, #f43f5e, #fbbf24, #4ade80, #fbbf24, #f43f5e)",
  },

  fluoride: {
    label: "Fluoride", unit: "mg/L", limit: 1.5, group: "health", icon: "🦷",
    getColor(v) { return scaleColor(v, 0, 3, "#4ade80", "#fbbf24", "#f43f5e"); },
    getRisk(v)  {
      if (v > 1.5) return v > 3 ? "Danger" : "Warning";
      return "Safe";
    },
    gradient: "linear-gradient(to right, #4ade80, #fbbf24, #f43f5e)",
  },

  arsenic: {
    label: "Arsenic", unit: "ppb", limit: 10, group: "health", icon: "☠",
    getColor(v) { return scaleColor(v, 0, 20, "#4ade80", "#f97316", "#dc2626"); },
    getRisk(v)  {
      if (v > 10) return "Danger";
      if (v > 5)  return "Warning";
      return "Safe";
    },
    gradient: "linear-gradient(to right, #4ade80, #f97316, #dc2626)",
  },

  uranium: {
    label: "Uranium", unit: "ppb", limit: 30, group: "health", icon: "☢",
    getColor(v) { return scaleColor(v, 0, 60, "#4ade80", "#a855f7", "#7c3aed"); },
    getRisk(v)  {
      if (v > 30) return "Danger";
      if (v > 15) return "Warning";
      return "Safe";
    },
    gradient: "linear-gradient(to right, #4ade80, #a855f7, #7c3aed)",
  },

  no3: {
    label: "Nitrate", unit: "mg/L", limit: 45, group: "health", icon: "🌿",
    getColor(v) { return scaleColor(v, 0, 100, "#4ade80", "#fbbf24", "#f43f5e"); },
    getRisk(v)  {
      if (v > 45)  return "Danger";
      if (v > 30)  return "Warning";
      return "Safe";
    },
    gradient: "linear-gradient(to right, #4ade80, #fbbf24, #f43f5e)",
  },

  ec: {
    label: "Conductivity", unit: "µS/cm", limit: 1500, group: "physical", icon: "⚡",
    getColor(v) { return scaleColor(v, 0, 3000, "#4ade80", "#fbbf24", "#f43f5e"); },
    getRisk(v)  {
      if (v > 1500) return v > 2500 ? "Danger" : "Warning";
      return "Safe";
    },
    gradient: "linear-gradient(to right, #4ade80, #fbbf24, #f43f5e)",
  },

  hardness: {
    label: "Total Hardness", unit: "mg/L", limit: 600, group: "physical", icon: "💎",
    getColor(v) { return scaleColor(v, 0, 1200, "#4ade80", "#fbbf24", "#f43f5e"); },
    getRisk(v)  {
      if (v > 600) return v > 900 ? "Danger" : "Warning";
      return "Safe";
    },
    gradient: "linear-gradient(to right, #4ade80, #fbbf24, #f43f5e)",
  },

  cl: {
    label: "Chloride", unit: "mg/L", limit: 500, group: "chemical", icon: "🧂",
    getColor(v) { return scaleColor(v, 0, 1000, "#60a5fa", "#fbbf24", "#f43f5e"); },
    getRisk(v)  {
      if (v > 500) return v > 750 ? "Danger" : "Warning";
      return "Safe";
    },
    gradient: "linear-gradient(to right, #60a5fa, #fbbf24, #f43f5e)",
  },

  so4: {
    label: "Sulphate", unit: "mg/L", limit: 400, group: "chemical", icon: "🔬",
    getColor(v) { return scaleColor(v, 0, 800, "#60a5fa", "#fbbf24", "#f43f5e"); },
    getRisk(v)  {
      if (v > 400) return v > 600 ? "Danger" : "Warning";
      return "Safe";
    },
    gradient: "linear-gradient(to right, #60a5fa, #fbbf24, #f43f5e)",
  },

  fe: {
    label: "Iron", unit: "ppm", limit: 0.3, group: "chemical", icon: "🔩",
    getColor(v) { return scaleColor(v, 0, 1, "#4ade80", "#f97316", "#f43f5e"); },
    getRisk(v)  {
      if (v > 0.3) return v > 0.6 ? "Danger" : "Warning";
      return "Safe";
    },
    gradient: "linear-gradient(to right, #4ade80, #f97316, #f43f5e)",
  },

  ca: {
    label: "Calcium", unit: "mg/L", limit: 200, group: "chemical", icon: "🦴",
    getColor(v) { return scaleColor(v, 0, 400, "#4ade80", "#fbbf24", "#f43f5e"); },
    getRisk(v)  { return v > 200 ? "Warning" : "Safe"; },
    gradient: "linear-gradient(to right, #4ade80, #fbbf24, #f43f5e)",
  },

  mg: {
    label: "Magnesium", unit: "mg/L", limit: 100, group: "chemical", icon: "⚗",
    getColor(v) { return scaleColor(v, 0, 200, "#4ade80", "#fbbf24", "#f43f5e"); },
    getRisk(v)  { return v > 100 ? "Warning" : "Safe"; },
    gradient: "linear-gradient(to right, #4ade80, #fbbf24, #f43f5e)",
  },

  na: {
    label: "Sodium", unit: "mg/L", limit: 200, group: "chemical", icon: "🧪",
    getColor(v) { return scaleColor(v, 0, 400, "#60a5fa", "#fbbf24", "#f43f5e"); },
    getRisk(v)  { return v > 200 ? "Warning" : "Safe"; },
    gradient: "linear-gradient(to right, #60a5fa, #fbbf24, #f43f5e)",
  },

  hco3: {
    label: "Bicarbonate", unit: "mg/L", limit: null, group: "chemical", icon: "💧",
    getColor(v) { return scaleColor(v, 0, 800, "#60a5fa", "#fbbf24", "#f97316"); },
    getRisk(_)  { return "Safe"; },
    gradient: "linear-gradient(to right, #60a5fa, #fbbf24, #f97316)",
  },

  co3: {
    label: "Carbonate", unit: "mg/L", limit: null, group: "chemical", icon: "💧",
    getColor(v) { return scaleColor(v, 0, 200, "#60a5fa", "#fbbf24", "#f97316"); },
    getRisk(_)  { return "Safe"; },
    gradient: "linear-gradient(to right, #60a5fa, #fbbf24, #f97316)",
  },

  po4: {
    label: "Phosphate", unit: "mg/L", limit: null, group: "chemical", icon: "🌱",
    getColor(v) { return scaleColor(v, 0, 10, "#4ade80", "#fbbf24", "#f43f5e"); },
    getRisk(_)  { return "Safe"; },
    gradient: "linear-gradient(to right, #4ade80, #fbbf24, #f43f5e)",
  },

  k: {
    label: "Potassium", unit: "mg/L", limit: null, group: "chemical", icon: "🧬",
    getColor(v) { return scaleColor(v, 0, 50, "#60a5fa", "#fbbf24", "#f97316"); },
    getRisk(_)  { return "Safe"; },
    gradient: "linear-gradient(to right, #60a5fa, #fbbf24, #f97316)",
  },
};

// ── Group metrics for the selector UI ──
export const METRIC_GROUPS = {
  health: {
    label:   "Health Critical",
    color:   "#f43f5e",
    metrics: ["arsenic", "uranium", "fluoride", "no3"] as MetricKey[],
  },
  physical: {
    label:   "Physical",
    color:   "#f97316",
    metrics: ["ph", "ec", "hardness"] as MetricKey[],
  },
  chemical: {
    label:   "Chemical",
    color:   "#60a5fa",
    metrics: ["cl", "so4", "fe", "ca", "mg", "na", "hco3", "co3", "po4", "k"] as MetricKey[],
  },
};

export const ALL_METRIC_KEYS = Object.keys(METRIC_COLORS) as MetricKey[];