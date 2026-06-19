import {
  OUTDOOR_CO2,
  TOO_SMALL_THRESHOLD,
  CO2_SAFE,
  CO2_HIGH,
  CO2_DANGEROUS,
  ACTIVITIES,
  VENTILATION,
} from "./constants";
import type {
  Room,
  ActivityKey,
  VentilationKey,
  RiskLevel,
  AssessmentResult,
  TimeSeriesPoint,
  ThresholdResult,
  SimulateResult,
} from "./types";

export function classifyRisk(co2: number): RiskLevel {
  if (co2 < CO2_SAFE) return "safe";
  if (co2 < CO2_HIGH) return "moderate";
  if (co2 < CO2_DANGEROUS) return "high";
  return "dangerous";
}

function timeToThreshold(
  threshold: number,
  initialCo2: number,
  sourceRate: number,
  aer: number
): number | null {
  let steady: number;
  let effectiveAer = aer;

  if (aer > 0.001) {
    steady = OUTDOOR_CO2 + (sourceRate * 60) / aer;
  } else {
    steady = 99999;
    effectiveAer = 0;
  }

  if (effectiveAer === 0) {
    if (sourceRate <= 0) return null;
    const t = (threshold - initialCo2) / sourceRate;
    return t > 0 ? Math.round(t * 10) / 10 : null;
  }

  if (steady <= threshold) return null;
  if (initialCo2 >= threshold) return null;

  try {
    const t = -(60 / effectiveAer) * Math.log((threshold - steady) / (initialCo2 - steady));
    return t > 0 ? Math.round(t * 10) / 10 : null;
  } catch {
    return null;
  }
}

function findThresholdTime(
  timeSeries: TimeSeriesPoint[],
  threshold: number
): ThresholdResult {
  for (const point of timeSeries) {
    if (point.co2_ppm >= threshold) {
      return { reached: true, time_min: point.time_min };
    }
  }
  return { reached: false, time_min: null };
}

export function assess(
  room: Room,
  occupants: number,
  activity: ActivityKey,
  ventilation: VentilationKey
): AssessmentResult {
  const volume = room.length * room.width * room.height;
  const volPerPerson = occupants > 0 ? volume / occupants : 999;

  const G = ACTIVITIES[activity].co2_l_per_h;
  const AER = VENTILATION[ventilation].aer;

  const sourceRatePpmPerMin = (occupants * G * 1000) / volume / 60;
  const sourceRatePpmPerHour = sourceRatePpmPerMin * 60;

  let steadyState: number;
  if (AER > 0.001) {
    steadyState = OUTDOOR_CO2 + (sourceRatePpmPerMin * 60) / AER;
  } else {
    steadyState = 99999;
  }

  const initialRisk = classifyRisk(OUTDOOR_CO2);

  let assessmentType: AssessmentResult["assessment_type"];
  if (volPerPerson < TOO_SMALL_THRESHOLD) {
    assessmentType = "too_small";
  } else if (steadyState >= CO2_SAFE) {
    assessmentType = "danger_zone";
  } else {
    assessmentType = "safe";
  }

  const timeModerate = timeToThreshold(CO2_SAFE, OUTDOOR_CO2, sourceRatePpmPerMin, AER);
  const timeHigh = timeToThreshold(CO2_HIGH, OUTDOOR_CO2, sourceRatePpmPerMin, AER);
  const timeDangerous = timeToThreshold(CO2_DANGEROUS, OUTDOOR_CO2, sourceRatePpmPerMin, AER);

  let recommendation: string;
  if (assessmentType === "too_small") {
    recommendation = "Room is too small. Consider adding indoor plants and never closing the door fully.";
  } else if (assessmentType === "danger_zone") {
    recommendation = "Open windows NOW. Reduce occupants if possible. The whale needs fresh air!";
  } else {
    if (timeModerate) {
      const hrs = timeModerate / 60;
      if (hrs < 1) {
        recommendation = "Room is safe but CO\u2082 will reach moderate levels soon. Open a window.";
      } else {
        recommendation = `Open windows every ${Math.round(hrs)} hours to stay safe. Fresh air = healthier brain for studying!`;
      }
    } else {
      recommendation = "Great ventilation! CO\u2082 levels should stay safe indefinitely.";
    }
  }

  const plantSuggestions =
    assessmentType === "too_small"
      ? [
          { icon: "\u{1FAB4}", name: "Snake Plant", benefit: "NASA-approved air purifier. Thrives in low light." },
          { icon: "\u{1F331}", name: "Spider Plant", benefit: "Removes CO\u2082 effectively. Easy to grow indoors." },
          { icon: "\u{1F54A}\uFE0F", name: "Peace Lily", benefit: "Improves overall air quality. Beautiful and low maintenance." },
        ]
      : [];

  return {
    assessment_type: assessmentType,
    room_volume_m3: Math.round(volume * 100) / 100,
    volume_per_person: Math.round(volPerPerson * 100) / 100,
    too_small: volPerPerson < TOO_SMALL_THRESHOLD,
    co2_rate_ppm_per_hour: Math.round(sourceRatePpmPerHour * 10) / 10,
    steady_state_co2: Math.round(steadyState),
    time_to_moderate_min: timeModerate,
    time_to_high_min: timeHigh,
    time_to_dangerous_min: timeDangerous,
    initial_risk: initialRisk,
    recommendation,
    plant_suggestions: plantSuggestions,
  };
}

export function simulate(
  volume: number,
  occupants: number,
  activity: ActivityKey,
  ventilation: VentilationKey,
  initialCo2: number = OUTDOOR_CO2,
  durationHours: number = 24,
  stepMin: number = 1
): SimulateResult {
  const G = ACTIVITIES[activity].co2_l_per_h;
  let AER = VENTILATION[ventilation].aer;

  const sourceRate = (occupants * G * 1000) / volume / 60;

  let steadyState: number;
  if (AER > 0.001) {
    steadyState = OUTDOOR_CO2 + (sourceRate * 60) / AER;
  } else {
    steadyState = 99999;
    AER = 0;
  }

  const totalMin = Math.floor(durationHours * 60);
  const timeSeries: TimeSeriesPoint[] = [];

  for (let t = 0; t <= totalMin; t += stepMin) {
    let co2: number;
    if (AER > 0) {
      co2 = steadyState + (initialCo2 - steadyState) * Math.exp(-AER * t / 60);
    } else {
      co2 = initialCo2 + sourceRate * t;
    }
    timeSeries.push({ time_min: t, co2_ppm: Math.round(co2 * 10) / 10 });
  }

  const thresholdModerate = findThresholdTime(timeSeries, CO2_SAFE);
  const thresholdHigh = findThresholdTime(timeSeries, CO2_HIGH);
  const thresholdDangerous = findThresholdTime(timeSeries, CO2_DANGEROUS);

  return {
    time_series: timeSeries,
    steady_state_co2: Math.round(steadyState),
    thresholds: {
      moderate: thresholdModerate,
      high: thresholdHigh,
      dangerous: thresholdDangerous,
    },
  };
}

export function recalc(
  volume: number,
  occupants: number,
  activity: ActivityKey,
  ventilation: VentilationKey,
  currentCo2: number,
  currentTimeMin: number,
  remainingHours: number = 24,
  stepMin: number = 1
): SimulateResult {
  const G = ACTIVITIES[activity].co2_l_per_h;
  let AER = VENTILATION[ventilation].aer;

  const sourceRate = (occupants * G * 1000) / volume / 60;

  let steadyState: number;
  if (AER > 0.001) {
    steadyState = OUTDOOR_CO2 + (sourceRate * 60) / AER;
  } else {
    steadyState = 99999;
    AER = 0;
  }

  const totalMin = Math.floor(currentTimeMin + remainingHours * 60);
  const timeSeries: TimeSeriesPoint[] = [];

  const startT = Math.floor(currentTimeMin);
  for (let t = startT; t <= totalMin; t += stepMin) {
    const elapsed = t - startT;
    let co2: number;
    if (AER > 0) {
      co2 = steadyState + (currentCo2 - steadyState) * Math.exp(-AER * elapsed / 60);
    } else {
      co2 = currentCo2 + sourceRate * elapsed;
    }
    timeSeries.push({ time_min: t, co2_ppm: Math.round(co2 * 10) / 10 });
  }

  const thresholdModerate = findThresholdTime(timeSeries, CO2_SAFE);
  const thresholdHigh = findThresholdTime(timeSeries, CO2_HIGH);
  const thresholdDangerous = findThresholdTime(timeSeries, CO2_DANGEROUS);

  return {
    time_series: timeSeries,
    steady_state_co2: Math.round(steadyState),
    thresholds: {
      moderate: thresholdModerate,
      high: thresholdHigh,
      dangerous: thresholdDangerous,
    },
  };
}
