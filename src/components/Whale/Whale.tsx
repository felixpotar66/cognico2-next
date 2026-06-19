"use client";

import type { RiskLevel } from "@/lib/co2/types";
import styles from "./whale.module.css";

interface WhaleProps {
  risk: RiskLevel;
}

export default function Whale({ risk }: WhaleProps) {
  const stateClass =
    risk === "safe"
      ? styles.stateSafe
      : risk === "moderate"
        ? styles.stateModerate
        : risk === "high"
          ? styles.stateHigh
          : styles.stateDangerous;

  return (
    <div className={`${styles.whaleContainer} ${stateClass}`}>
      <div className={styles.whaleBody}>
        <div className={styles.whaleBlowhole} />
        <span className={`${styles.whaleEye} ${styles.whaleEyeLeft}`}>
          {risk === "dangerous" ? "\u2716" : ""}
        </span>
        <span className={`${styles.whaleEye} ${styles.whaleEyeRight}`}>
          {risk === "dangerous" ? "\u2716" : ""}
        </span>
        <span className={`${styles.whaleBlush} ${styles.whaleBlushLeft}`} />
        <span className={`${styles.whaleBlush} ${styles.whaleBlushRight}`} />
        <span className={`${styles.whaleSweat} ${styles.sweat1}`} />
        <span className={`${styles.whaleSweat} ${styles.sweat2}`} />
        <span className={`${styles.whaleSweat} ${styles.sweat3}`} />
        <span className={`${styles.whaleSweat} ${styles.sweat4}`} />
      </div>
      <div className={`${styles.whaleBubble} ${styles.bubble1}`} />
      <div className={`${styles.whaleBubble} ${styles.bubble2}`} />
      <div className={`${styles.whaleBubble} ${styles.bubble3}`} />
    </div>
  );
}
