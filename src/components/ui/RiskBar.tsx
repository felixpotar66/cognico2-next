"use client";

import { RISK_COLORS } from "@/lib/co2/constants";
import type { RiskLevel } from "@/lib/co2/types";

interface RiskBarProps {
  risk: RiskLevel;
}

export default function RiskBar({ risk }: RiskBarProps) {
  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: 4,
        zIndex: 1000,
        backgroundColor: RISK_COLORS[risk] || "#2e7d32",
        transition: "background-color 0.8s ease",
      }}
    />
  );
}
