export interface Room {
  length: number;
  width: number;
  height: number;
}

export interface Activity {
  label: string;
  co2_l_per_h: number;
}

export interface VentilationOption {
  label: string;
  aer: number;
  desc: string;
}

export interface AssessmentResult {
  assessment_type: "safe" | "danger_zone" | "too_small";
  room_volume_m3: number;
  volume_per_person: number;
  too_small: boolean;
  co2_rate_ppm_per_hour: number;
  steady_state_co2: number;
  time_to_moderate_min: number | null;
  time_to_high_min: number | null;
  time_to_dangerous_min: number | null;
  initial_risk: RiskLevel;
  recommendation: string;
  plant_suggestions: PlantSuggestion[];
}

export interface PlantSuggestion {
  icon: string;
  name: string;
  benefit: string;
}

export interface TimeSeriesPoint {
  time_min: number;
  co2_ppm: number;
}

export interface ThresholdResult {
  reached: boolean;
  time_min: number | null;
}

export interface SimulateResult {
  time_series: TimeSeriesPoint[];
  steady_state_co2: number;
  thresholds: {
    moderate: ThresholdResult;
    high: ThresholdResult;
    dangerous: ThresholdResult;
  };
}

export type RiskLevel = "safe" | "moderate" | "high" | "dangerous";

export type ActivityKey =
  | "sleeping"
  | "studying"
  | "laptop"
  | "eating"
  | "online_class"
  | "group_discussion"
  | "cleaning"
  | "light_exercise"
  | "social";

export type VentilationKey =
  | "sealed"
  | "slightly_open"
  | "fully_open"
  | "window_fan"
  | "cross_breeze"
  | "ac_fresh";

export interface SimState {
  view: "form" | "assess" | "dashboard";
  room: Room;
  occupants: number;
  activity: ActivityKey;
  ventilation: VentilationKey;
  assessment: AssessmentResult | null;
  simRunning: boolean;
  simPaused: boolean;
  currentTimeMin: number;
  currentCO2: number;
  risk: RiskLevel;
  prevRisk: RiskLevel;
  activeSeries: TimeSeriesPoint[];
  oldSeries: TimeSeriesPoint[] | null;
  steadyState: number;
  lastThresholds: SimulateResult["thresholds"];
  thresholdCrosses: {
    moderate: boolean;
    high: boolean;
    dangerous: boolean;
  };
  roomVolume: number;
}
