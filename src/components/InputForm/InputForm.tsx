"use client";

import { useState } from "react";
import { ACTIVITIES, VENTILATION } from "@/lib/co2/constants";
import type { Room, ActivityKey, VentilationKey } from "@/lib/co2/types";
import Stepper from "@/components/ui/Stepper";
import styles from "./input.module.css";

interface InputFormProps {
  onAssess: (room: Room, occupants: number, activity: ActivityKey, ventilation: VentilationKey) => void;
  onLogout: () => void;
}

function getSavedForm() {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(localStorage.getItem("cognico2_form") || "null");
  } catch {
    return null;
  }
}

export default function InputForm({ onAssess, onLogout }: InputFormProps) {
  const saved = getSavedForm();
  const [length, setLength] = useState(saved?.length ? parseFloat(saved.length) : 4.0);
  const [width, setWidth] = useState(saved?.width ? parseFloat(saved.width) : 3.0);
  const [height, setHeight] = useState(saved?.height ? parseFloat(saved.height) : 2.5);
  const [occupants, setOccupants] = useState(saved?.occupants ? parseInt(saved.occupants) : 1);
  const [activity, setActivity] = useState<ActivityKey>(saved?.activity || "studying");
  const [ventilation, setVentilation] = useState<VentilationKey>(saved?.ventilation || "slightly_open");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const saveForm = () => {
    try {
      localStorage.setItem(
        "cognico2_form",
        JSON.stringify({ length, width, height, occupants, activity, ventilation })
      );
    } catch {}
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!length || !width || !height || length < 1 || width < 1 || height < 1) {
      setError("Please enter valid room dimensions.");
      return;
    }
    if (occupants < 1) {
      setError("Room is empty \u2014 add at least one person.");
      return;
    }

    saveForm();
    setSubmitting(true);
    onAssess({ length, width, height }, occupants, activity, ventilation);
    setSubmitting(false);
  };

  const vent = VENTILATION[ventilation];

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <span className={styles.logo}>{"\u{1F40B}"}</span>
        <h1>CogniCO{"\u2082"}</h1>
      </div>

      <form onSubmit={handleSubmit} autoComplete="off" noValidate>
        <div className={styles.formSection}>
          <span className={styles.formDivider}>ROOM DIMENSIONS</span>
          <div className={styles.dimRow}>
            <div className={styles.dimField}>
              <input
                type="number"
                className={styles.inputField}
                value={length}
                onChange={(e) => setLength(parseFloat(e.target.value) || 0)}
                step={0.5}
                min={1.0}
                max={20.0}
                required
              />
              <span className={styles.dimLabel}>Length <small>m</small></span>
            </div>
            <div className={styles.dimField}>
              <input
                type="number"
                className={styles.inputField}
                value={width}
                onChange={(e) => setWidth(parseFloat(e.target.value) || 0)}
                step={0.5}
                min={1.0}
                max={20.0}
                required
              />
              <span className={styles.dimLabel}>Width <small>m</small></span>
            </div>
            <div className={styles.dimField}>
              <input
                type="number"
                className={styles.inputField}
                value={height}
                onChange={(e) => setHeight(parseFloat(e.target.value) || 0)}
                step={0.5}
                min={1.0}
                max={20.0}
                required
              />
              <span className={styles.dimLabel}>Height <small>m</small></span>
            </div>
          </div>
        </div>

        <div className={styles.formSection}>
          <span className={styles.formDivider}>OCCUPANTS</span>
          <Stepper value={occupants} onChange={setOccupants} min={1} />
        </div>

        <div className={styles.formSection}>
          <span className={styles.formDivider}>ACTIVITY</span>
          <select
            className={`${styles.inputField} ${styles.selectField}`}
            value={activity}
            onChange={(e) => setActivity(e.target.value as ActivityKey)}
            required
          >
            {(Object.keys(ACTIVITIES) as ActivityKey[]).map((key) => (
              <option key={key} value={key}>
                {ACTIVITIES[key].label}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.formSection}>
          <span className={styles.formDivider}>VENTILATION</span>
          <select
            className={`${styles.inputField} ${styles.selectField}`}
            value={ventilation}
            onChange={(e) => setVentilation(e.target.value as VentilationKey)}
            required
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

        {error && <div className={styles.formFeedback}>{error}</div>}

        <button
          type="submit"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.btnFull}`}
        >
          {submitting ? (
            <span className={styles.spinner} />
          ) : (
            <span>{"\u{1F50D}"} Check My Room</span>
          )}
        </button>
      </form>

      <p className={styles.formTip}>
        {"\u{1F4A1}"} Typical dorm room: 4 {"\u00D7"} 3 {"\u00D7"} 2.5 m = 30 m{"\u00B3"}
      </p>
      <p className={styles.footerLink}>
        <a href="#" className={styles.link} onClick={(e) => { e.preventDefault(); onLogout(); }}>
          {"\u{1F6AA}"} Logout
        </a>
      </p>
    </div>
  );
}
