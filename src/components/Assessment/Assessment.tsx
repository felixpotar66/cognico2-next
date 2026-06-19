"use client";

import type { AssessmentResult } from "@/lib/co2/types";
import styles from "./assess.module.css";

interface AssessmentProps {
  data: AssessmentResult;
  onStart: () => void;
  onBack: () => void;
}

function getRiskLabel(co2: number): string {
  if (co2 < 1000) return "\u{1F7E2} Safe";
  if (co2 < 2000) return "\u{1F535} Moderate";
  if (co2 < 5000) return "\u{1F7E1} High";
  return "\u{1F534} Dangerous";
}

function formatTime(minutes: number | null): string {
  if (minutes === null || minutes === undefined) return "indefinite";
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (m === 0) return `${h} hr`;
  return `${h} hr ${m} min`;
}

export default function Assessment({ data, onStart, onBack }: AssessmentProps) {
  const type = data.assessment_type;

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <span className={styles.logo}>{"\u{1F40B}"}</span>
        <h1>CogniCO{"\u2082"}</h1>
      </div>

      {type === "too_small" && (
        <>
          <div className={styles.assessIcon}>{"\u{1F6AB}"}</div>
          <h2 className={styles.assessTitle}>Room is TOO SMALL</h2>
          <div className={styles.assessBigStat}>
            Only {data.volume_per_person} m{"\u00B3"} per person!
            <small>(Minimum recommended: 7 m{"\u00B3"})</small>
          </div>
          <p className={styles.assessBody}>
            Not enough air for basic breathing and studying comfortably.
          </p>
          <div className={`${styles.assessTip} ${styles.tipGreen}`}>
            <span className={styles.tipTitle}>{"\u{1F33F}"} Recommended Indoor Plants</span>
            {data.plant_suggestions.map((p, i) => (
              <div key={i} className={styles.plantItem}>
                <span>{p.icon}</span> <strong>{p.name}</strong>
                <br />
                {p.benefit}
              </div>
            ))}
            <p style={{ fontSize: 12, marginTop: 8 }}>
              {"\u26A0\uFE0F"} Never close the door fully.
            </p>
          </div>
          <button
            className={`${styles.btn} ${styles.btnAmber} ${styles.btnFull}`}
            onClick={onStart}
          >
            {"\u26A1"} Simulate Anyway
          </button>
        </>
      )}

      {type === "danger_zone" && (
        <>
          <div className={styles.assessIcon}>{"\u26A0\uFE0F"}</div>
          <h2 className={styles.assessTitle}>Already in DANGER ZONE</h2>
          <div className={styles.statGrid}>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>Vol / Person</div>
              <div className={styles.statValue}>
                {data.volume_per_person} m{"\u00B3"} {"\u26A0\uFE0F"}
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>CO{"\u2082"} Rate</div>
              <div className={styles.statValue}>
                +{data.co2_rate_ppm_per_hour} ppm/hr
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>Steady State</div>
              <div className={styles.statValue}>{data.steady_state_co2} ppm</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>Risk Level NOW</div>
              <div className={styles.statValue}>
                {getRiskLabel(data.steady_state_co2)}
              </div>
            </div>
          </div>
          <div className={`${styles.assessTip} ${styles.tipRed}`}>
            {"\u26A0\uFE0F"} Open windows NOW. Reduce occupants if possible. The whale needs
            fresh air!
          </div>
          <button
            className={`${styles.btn} ${styles.btnDanger} ${styles.btnFull}`}
            onClick={onStart}
          >
            {"\u25B6"} Start Monitoring (Urgent)
          </button>
        </>
      )}

      {type === "safe" && (
        <>
          <div className={styles.assessIcon}>{"\u2705"}</div>
          <h2 className={styles.assessTitle}>Room is SAFE</h2>
          <div className={styles.statGrid}>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>Room Volume</div>
              <div className={styles.statValue}>
                {data.room_volume_m3} m{"\u00B3"}
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>CO{"\u2082"} Rate</div>
              <div className={styles.statValue}>
                +{data.co2_rate_ppm_per_hour} ppm/hr
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>Time to Moderate</div>
              <div className={styles.statValue}>
                {formatTime(data.time_to_moderate_min)}
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>Steady State</div>
              <div className={styles.statValue}>{data.steady_state_co2} ppm</div>
            </div>
          </div>
          <p className={styles.assessInfo}>
            Vol/person: {data.volume_per_person} m{"\u00B3"} (above 7 m{"\u00B3"} minimum)
          </p>
          <div className={`${styles.assessTip} ${styles.tipGreen}`}>
            {"\u{1F4A1}"} {data.recommendation}
          </div>
          <button
            className={`${styles.btn} ${styles.btnPrimary} ${styles.btnFull}`}
            onClick={onStart}
          >
            {"\u25B6"} Start Monitoring
          </button>
        </>
      )}

      <p className={styles.footerLink}>
        <a href="#" className={styles.link} onClick={(e) => { e.preventDefault(); onBack(); }}>
          {"\u2190"} Back to Form
        </a>
      </p>
    </div>
  );
}
