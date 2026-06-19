import type { Activity, ActivityKey, VentilationOption, VentilationKey } from "./types";

export const OUTDOOR_CO2 = 420;
export const TOO_SMALL_THRESHOLD = 7.0;
export const CO2_SAFE = 1000;
export const CO2_HIGH = 2000;
export const CO2_DANGEROUS = 5000;

export const ACTIVITIES: Record<ActivityKey, Activity> = {
  sleeping: { label: "\u{1F634} Sleeping", co2_l_per_h: 12 },
  studying: { label: "\u{1F4D6} Studying / Reading", co2_l_per_h: 17 },
  laptop: { label: "\u{1F4BB} Using laptop / Videos", co2_l_per_h: 15 },
  eating: { label: "\u{1F37D}\uFE0F Eating in room", co2_l_per_h: 16 },
  online_class: { label: "\u{1F393} Online class / Presenting", co2_l_per_h: 20 },
  group_discussion: { label: "\u{1F4AC} Group discussion / Chatting", co2_l_per_h: 21 },
  cleaning: { label: "\u{1F9F9} Cleaning / Organizing", co2_l_per_h: 24 },
  light_exercise: { label: "\u{1F3C3} Light exercise / Stretching", co2_l_per_h: 38 },
  social: { label: "\u{1F389} Hosting friends / Social", co2_l_per_h: 30 },
};

export const VENTILATION: Record<VentilationKey, VentilationOption> = {
  sealed: { label: "\u{1F512} Everything sealed", aer: 0.2, desc: "Minimal airflow" },
  slightly_open: { label: "\u{1FA9F} One window slightly open", aer: 0.5, desc: "Some airflow" },
  fully_open: { label: "\u{1FA9F} Window fully open, no fan", aer: 1.0, desc: "Good airflow" },
  window_fan: { label: "\u{1F300} Window open + fan running", aer: 2.0, desc: "Strong airflow" },
  cross_breeze: { label: "\u{1F32C}\uFE0F Door + window open (cross-breeze)", aer: 3.5, desc: "Excellent airflow" },
  ac_fresh: { label: "\u2744\uFE0F AC with fresh air intake", aer: 4.0, desc: "Mechanical ventilation" },
};

export const RISK_COLORS: Record<string, string> = {
  safe: "#2e7d32",
  moderate: "#1565c0",
  high: "#f9a825",
  dangerous: "#c62828",
};

export const SIM_SPEED = 4;
export const TICK_MS = 250;
export const MAX_HOURS = 24;
