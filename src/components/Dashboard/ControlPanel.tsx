"use client";

import { ACTIVITIES, VENTILATION } from "@/lib/co2/constants";
import type { ActivityKey, VentilationKey } from "@/lib/co2/types";
import Stepper from "@/components/ui/Stepper";
import styles from "./dashboard.module.css";

interface ControlPanelProps {
  occupants: number;
  activity: ActivityKey;
  ventilation: VentilationKey;
  onOccupantsChange: (value: number) => void;
  onActivityChange: (value: ActivityKey) => void;
  onVentilationChange: (value: VentilationKey) => void;
}

export default function ControlPanel({
  occupants,
  activity,
  ventilation,
  onOccupantsChange,
  onActivityChange,
  onVentilationChange,
}: ControlPanelProps) {
  const vent = VENTILATION[ventilation];

  return (
    <div className={styles.dashCard}>
      <div className={styles.controlsRow}>
        <div className={styles.controlGroup}>
          <label className={styles.controlLabel}>{"\u{1F465}"} Occupants</label>
          <Stepper value={occupants} onChange={onOccupantsChange} min={1} />
        </div>

        <div className={styles.controlGroup}>
          <label className={styles.controlLabel}>{"\u{1F4CB}"} Activity</label>
          <select
            className={`${styles.inputField} ${styles.selectField}`}
            value={activity}
            onChange={(e) => onActivityChange(e.target.value as ActivityKey)}
          >
            {(Object.keys(ACTIVITIES) as ActivityKey[]).map((key) => (
              <option key={key} value={key}>
                {ACTIVITIES[key].label}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.controlGroup}>
          <label className={styles.controlLabel}>{"\u{1F32C}\uFE0F"} Ventilation</label>
          <select
            className={`${styles.inputField} ${styles.selectField}`}
            value={ventilation}
            onChange={(e) => onVentilationChange(e.target.value as VentilationKey)}
          >
            {(Object.keys(VENTILATION) as VentilationKey[]).map((key) => (
              <option key={key} value={key}>
                {VENTILATION[key].label}
              </option>
            ))}
          </select>
          <span className={styles.ventInfo}>
            AER: {vent.aer} | {vent.desc}
          </span>
        </div>
      </div>
    </div>
  );
}
