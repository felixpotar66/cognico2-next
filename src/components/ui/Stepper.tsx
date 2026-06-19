"use client";

import styles from "./ui.module.css";

interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
}

export default function Stepper({ value, onChange, min = 1 }: StepperProps) {
  return (
    <div className={styles.stepperRow}>
      <button
        type="button"
        className={styles.stepperBtn}
        onClick={() => onChange(Math.max(min, value - 1))}
        aria-label="Decrease"
      >
        {"\u2212"}
      </button>
      <span className={styles.stepperValue}>{value}</span>
      <button
        type="button"
        className={styles.stepperBtn}
        onClick={() => onChange(value + 1)}
        aria-label="Increase"
      >
        +
      </button>
    </div>
  );
}
