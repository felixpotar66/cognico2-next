"use client";

import styles from "./dashboard.module.css";

interface DeltaBannerProps {
  oldSteady: number;
  newSteady: number;
  onClose: () => void;
}

export default function DeltaBanner({ oldSteady, newSteady, onClose }: DeltaBannerProps) {
  const diff = newSteady - oldSteady;
  const arrow = diff > 0 ? "\u25B2 +" : diff < 0 ? "\u25BC " : "\u27A1 ";

  return (
    <div className={styles.deltaBanner}>
      <span>
        {"\u{1F4C9}"} Steady state: {Math.round(oldSteady)} {"\u2192"} {Math.round(newSteady)} ppm
        ({arrow}{Math.abs(Math.round(diff))} ppm)
      </span>
      <button className={styles.deltaClose} onClick={onClose}>
        {"\u00D7"}
      </button>
    </div>
  );
}
