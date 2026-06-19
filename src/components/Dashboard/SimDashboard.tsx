"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { RISK_COLORS, OUTDOOR_CO2 } from "@/lib/co2/constants";
import { simulate, recalc, classifyRisk } from "@/lib/co2/math";
import type {
  Room,
  ActivityKey,
  VentilationKey,
  RiskLevel,
  TimeSeriesPoint,
  SimulateResult,
} from "@/lib/co2/types";
import Whale from "@/components/Whale/Whale";
import CO2Graph from "./CO2Graph";
import ControlPanel from "./ControlPanel";
import DeltaBanner from "./DeltaBanner";
import RiskBar from "@/components/ui/RiskBar";
import styles from "./dashboard.module.css";

interface SimDashboardProps {
  room: Room;
  occupants: number;
  activity: ActivityKey;
  ventilation: VentilationKey;
  onRestart: () => void;
  showToast: (msg: string, risk: RiskLevel, duration?: number, manual?: boolean) => void;
}

let audioCtx: AudioContext | null = null;

function playBeep(freq: number, duration: number, type: OscillatorType) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = 0.08;
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + duration);
  } catch {}
}

function getInitialDarkMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem("cognico2_dark") === "1";
  } catch {
    return false;
  }
}

export default function SimDashboard({
  room,
  occupants: initialOccupants,
  activity: initialActivity,
  ventilation: initialVentilation,
  onRestart,
  showToast,
}: SimDashboardProps) {
  const volume = room.length * room.width * room.height;

  const [occupants, setOccupants] = useState(initialOccupants);
  const [activity, setActivity] = useState<ActivityKey>(initialActivity);
  const [ventilation, setVentilation] = useState<VentilationKey>(initialVentilation);

  const [currentTimeMin, setCurrentTimeMin] = useState(0);
  const [currentCO2, setCurrentCO2] = useState(OUTDOOR_CO2);
  const [risk, setRisk] = useState<RiskLevel>("safe");
  const [simPaused, setSimPaused] = useState(false);
  const [simEnded, setSimEnded] = useState(false);
  const [darkMode, setDarkMode] = useState(getInitialDarkMode);

  const [activeSeries, setActiveSeries] = useState<TimeSeriesPoint[]>([]);
  const [steadyState, setSteadyState] = useState(0);
  const [lastThresholds, setLastThresholds] = useState<SimulateResult["thresholds"]>({
    moderate: { reached: false, time_min: null },
    high: { reached: false, time_min: null },
    dangerous: { reached: false, time_min: null },
  });

  const thresholdCrossesRef = useRef({ moderate: false, high: false, dangerous: false });
  const clockRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeRef = useRef(0);
  const co2Ref = useRef(OUTDOOR_CO2);
  const riskRef = useRef<RiskLevel>("safe");
  const seriesRef = useRef<TimeSeriesPoint[]>([]);
  const pausedRef = useRef(false);
  const showToastRef = useRef(showToast);
  const initializedRef = useRef(false);
  const [deltaInfo, setDeltaInfo] = useState<{ oldSteady: number; newSteady: number } | null>(null);

  useEffect(() => {
    showToastRef.current = showToast;
  }, [showToast]);

  const checkThresholdCross = useCallback((co2: number) => {
    const crosses = thresholdCrossesRef.current;

    if (co2 >= 5000 && !crosses.dangerous) {
      crosses.dangerous = true;
      playBeep(200, 0.6, "sawtooth");
      showToastRef.current("\u{1F40B} A whale can't breathe in here! Open everything \u2014 NOW!", "dangerous", 10000, true);
    } else if (co2 >= 2000 && !crosses.high) {
      crosses.high = true;
      playBeep(500, 0.4, "triangle");
      showToastRef.current("\u{1F40B} The whale is sweating! CO\u2082 is high \u2014 let some fresh air in!", "high", 8000);
    } else if (co2 >= 1000 && !crosses.moderate) {
      crosses.moderate = true;
      playBeep(800, 0.3, "sine");
      showToastRef.current("\u{1F40B} Getting stuffy\u2026 crack a window?", "moderate", 8000);
    }

    if (riskRef.current === "dangerous" && co2 < 5000 && crosses.dangerous) {
      crosses.dangerous = false;
      showToastRef.current("\u{1F40B} Phew! CO\u2082 is dropping. Keep the air flowing!", "high", 5000);
    } else if (riskRef.current === "high" && co2 < 2000 && crosses.high) {
      crosses.high = false;
      showToastRef.current("\u{1F40B} Getting fresher! Almost back to comfy levels.", "moderate", 5000);
    } else if (riskRef.current === "moderate" && co2 < 1000 && crosses.moderate) {
      crosses.moderate = false;
      playBeep(1200, 0.2, "sine");
      showToastRef.current("\u{1F40B} Ahh, fresh air! The whale is happy again \u{1F60C}", "safe", 5000);
    }
  }, []);

  const endSimulation = useCallback(() => {
    if (clockRef.current) clearInterval(clockRef.current);
    setSimPaused(true);
    setSimEnded(true);
    pausedRef.current = true;
    const ppm = Math.round(co2Ref.current);
    const r = classifyRisk(co2Ref.current);
    showToastRef.current(`\u{1F40B} 24 hours complete! Final CO\u2082: ${ppm} ppm \u2014 ${r}.`, r, 10000, true);
  }, []);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const result = simulate(volume, initialOccupants, initialActivity, initialVentilation, OUTDOOR_CO2, 24, 1);
    setActiveSeries(result.time_series);
    seriesRef.current = result.time_series;
    setSteadyState(result.steady_state_co2);
    setLastThresholds(result.thresholds);
    thresholdCrossesRef.current = { moderate: false, high: false, dangerous: false };
  }, [volume, initialOccupants, initialActivity, initialVentilation]);

  useEffect(() => {
    if (activeSeries.length === 0) return;

    const tick = () => {
      if (pausedRef.current) return;

      timeRef.current += 1;
      if (timeRef.current > 1440) {
        endSimulation();
        return;
      }

      const point = activeSeries.find((p) => p.time_min === timeRef.current);
      if (point) {
        co2Ref.current = point.co2_ppm;
      } else {
        const last = activeSeries[activeSeries.length - 1];
        if (last) co2Ref.current = last.co2_ppm;
      }

      const co2 = co2Ref.current;
      const newRisk = classifyRisk(co2);

      checkThresholdCross(co2);

      setCurrentTimeMin(timeRef.current);
      setCurrentCO2(co2);
      setRisk(newRisk);
      riskRef.current = newRisk;
    };

    clockRef.current = setInterval(tick, 250);

    return () => {
      if (clockRef.current) clearInterval(clockRef.current);
    };
  }, [activeSeries, endSimulation, checkThresholdCross]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.setAttribute("data-theme", "light");
    }
  }, [darkMode]);

  const togglePause = () => {
    if (simEnded) {
      onRestart();
      return;
    }
    const newPaused = !simPaused;
    setSimPaused(newPaused);
    pausedRef.current = newPaused;
    if (newPaused) {
      if (clockRef.current) clearInterval(clockRef.current);
    } else {
      if (activeSeries.length === 0) return;
      clockRef.current = setInterval(() => {
        if (pausedRef.current) return;
        timeRef.current += 1;
        if (timeRef.current > 1440) {
          endSimulation();
          return;
        }
        const point = seriesRef.current.find((p) => p.time_min === timeRef.current);
        if (point) {
          co2Ref.current = point.co2_ppm;
        } else {
          const last = seriesRef.current[seriesRef.current.length - 1];
          if (last) co2Ref.current = last.co2_ppm;
        }
        const co2 = co2Ref.current;
        const newRisk = classifyRisk(co2);
        checkThresholdCross(co2);
        setCurrentTimeMin(timeRef.current);
        setCurrentCO2(co2);
        setRisk(newRisk);
        riskRef.current = newRisk;
      }, 250);
    }
  };

  const handleRestart = () => {
    if (confirm("Restart simulation? All progress will be lost.")) {
      if (clockRef.current) clearInterval(clockRef.current);
      onRestart();
    }
  };

  const handleRecalc = useCallback(
    (newOccupants: number, newActivity: ActivityKey, newVentilation: VentilationKey) => {
      const result = recalc(
        volume,
        newOccupants,
        newActivity,
        newVentilation,
        co2Ref.current,
        timeRef.current,
        24 - timeRef.current / 60,
        1
      );
      setActiveSeries(result.time_series);
      seriesRef.current = result.time_series;
      setLastThresholds(result.thresholds);
      const oldSteady = steadyState;
      setSteadyState(result.steady_state_co2);
      showToastRef.current("\u{1F40B} Room updated! Watching how CO\u2082 changes\u2026", "moderate", 5000);
      return { oldSteady, newSteady: result.steady_state_co2 };
    },
    [volume, steadyState]
  );

  const handleOccupantsChange = (v: number) => {
    setOccupants(v);
    const result = handleRecalc(v, activity, ventilation);
    if (simPaused) setDeltaInfo(result);
  };

  const handleActivityChange = (v: ActivityKey) => {
    setActivity(v);
    const result = handleRecalc(occupants, v, ventilation);
    if (simPaused) setDeltaInfo(result);
  };

  const handleVentilationChange = (v: VentilationKey) => {
    setVentilation(v);
    const result = handleRecalc(occupants, activity, v);
    if (simPaused) setDeltaInfo(result);
  };

  const toggleDarkMode = () => {
    const newDark = !darkMode;
    setDarkMode(newDark);
    try {
      localStorage.setItem("cognico2_dark", newDark ? "1" : "0");
    } catch {}
  };

  const exportCSV = () => {
    if (activeSeries.length === 0) return;
    let csv = "Time (min),Time (h),CO2 (ppm),Risk\n";
    for (const p of activeSeries) {
      const r = p.co2_ppm < 1000 ? "Safe" : p.co2_ppm < 2000 ? "Moderate" : p.co2_ppm < 5000 ? "High" : "Dangerous";
      csv += `${p.time_min},${(p.time_min / 60).toFixed(2)},${p.co2_ppm},${r}\n`;
    }
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cognico2_simulation.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatClock = (min: number) => {
    const h = Math.floor(min / 60);
    const m = Math.floor(min % 60);
    const s = Math.floor((min % 1) * 60);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const getMilestones = () => {
    const parts: string[] = [];
    if (lastThresholds.moderate?.reached) {
      const m = lastThresholds.moderate.time_min!;
      if (m >= 60) {
        parts.push(`\u2705 Moderate at ${Math.floor(m / 60)}h ${Math.round(m % 60)}m`);
      } else {
        parts.push(`\u2705 Moderate at ${m} min`);
      }
    } else if (lastThresholds.moderate && !lastThresholds.moderate.reached) {
      parts.push("\u23F3 Stays safe");
    }
    if (lastThresholds.high?.reached) {
      const mh = lastThresholds.high.time_min!;
      if (mh >= 60) {
        parts.push(`High at ${Math.floor(mh / 60)}h ${Math.round(mh % 60)}m`);
      } else {
        parts.push(`High at ${mh} min`);
      }
    }
    return parts.join(" | ") || "\u23F3 Monitoring...";
  };

  return (
    <div className={styles.dashWrap}>
      <RiskBar risk={risk} />

      <div className={styles.dashHeader}>
        <span className={styles.dashLogo}>{"\u{1F40B}"} CogniCO{"\u2082"}</span>
        <div className={styles.dashActions}>
          <button className={styles.iconBtn} onClick={toggleDarkMode} title="Toggle dark mode">
            {darkMode ? "\u2600\uFE0F" : "\u{1F319}"}
          </button>
          <button className={styles.iconBtn} onClick={togglePause} title={simPaused ? "Resume" : "Pause"}>
            {simEnded ? "\u{1F504}" : simPaused ? "\u25B6" : "\u23F8"}
          </button>
          <button className={styles.iconBtn} onClick={handleRestart} title="Restart">
            {"\u{1F504}"}
          </button>
        </div>
      </div>

      <div className={styles.dashBody}>
        <div className={styles.dashCard}>
          <div className={styles.statsRow}>
            <Whale risk={risk} />
            <div className={styles.statsInfo}>
              <div className={styles.co2Display}>
                <span className={styles.co2Number} style={{ color: RISK_COLORS[risk] }}>
                  {Math.round(currentCO2).toLocaleString()}
                </span>
                <span className={styles.co2Unit}>ppm</span>
              </div>
              <div className={styles.riskDisplay}>
                RISK <span className={styles.riskDot} style={{ color: RISK_COLORS[risk] }}>{"\u25CF"}</span>{" "}
                <span>{risk === "safe" ? "SAFE" : risk === "moderate" ? "MODERATE" : risk === "high" ? "HIGH" : "DANGEROUS"}</span>
              </div>
              <div className={styles.clockDisplay}>
                {"\u23F1"} <span className={styles.clock}>{formatClock(currentTimeMin)}</span> elapsed
              </div>
              <div className={styles.roomDisplay}>
                {"\u{1F4D0}"} {volume.toFixed(0)} m{"\u00B3"} / {occupants} people
              </div>
            </div>
          </div>
        </div>

        <div className={styles.dashCard}>
          <CO2Graph
            activeSeries={activeSeries}
            currentTimeMin={currentTimeMin}
            risk={risk}
            thresholds={lastThresholds}
          />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
            <div className={styles.graphMilestones}>{getMilestones()}</div>
            <button className={styles.btnExport} onClick={exportCSV} title="Download CSV">
              {"\u{1F4E5}"} CSV
            </button>
          </div>
        </div>

        <ControlPanel
          occupants={occupants}
          activity={activity}
          ventilation={ventilation}
          onOccupantsChange={handleOccupantsChange}
          onActivityChange={handleActivityChange}
          onVentilationChange={handleVentilationChange}
        />

        {deltaInfo && (
          <DeltaBanner
            oldSteady={deltaInfo.oldSteady}
            newSteady={deltaInfo.newSteady}
            onClose={() => setDeltaInfo(null)}
          />
        )}
      </div>
    </div>
  );
}
