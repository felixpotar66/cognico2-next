"use client";

import dynamic from "next/dynamic";
import { RISK_COLORS } from "@/lib/co2/constants";
import type { RiskLevel, TimeSeriesPoint, SimulateResult } from "@/lib/co2/types";

const Plot = dynamic(() => import("react-plotly.js"), { ssr: false });

interface CO2GraphProps {
  activeSeries: TimeSeriesPoint[];
  currentTimeMin: number;
  risk: RiskLevel;
  thresholds: SimulateResult["thresholds"];
}

export default function CO2Graph({
  activeSeries,
  currentTimeMin,
  risk,
}: CO2GraphProps) {
  if (activeSeries.length === 0) {
    return (
      <div style={{ width: "100%", height: 350, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" }}>
        Loading graph...
      </div>
    );
  }

  const histH: number[] = [];
  const histY: number[] = [];
  const projH: number[] = [];
  const projY: number[] = [];

  for (const point of activeSeries) {
    const hr = Math.round((point.time_min / 60) * 10) / 10;
    if (point.time_min <= currentTimeMin + 1) {
      histH.push(hr);
      histY.push(point.co2_ppm);
    } else {
      projH.push(hr);
      projY.push(point.co2_ppm);
    }
  }

  if (histH.length > 0 && projH.length > 0) {
    histH.push(projH[0]);
    histY.push(projY[0]);
  }

  const maxH = projH.length > 0 ? projH[projH.length - 1] : Math.max(24, (currentTimeMin + 60) / 60);
  const maxPPM = 6000;
  const riskColor = RISK_COLORS[risk] || "#1565c0";

  const traces: Partial<Plotly.PlotData>[] = [
    { x: [0, maxH, maxH, 0], y: [0, 0, 1000, 1000], type: "scatter", mode: "none", fill: "toself", fillcolor: "rgba(46,125,50,0.06)", showlegend: false, hoverinfo: "none" },
    { x: [0, maxH, maxH, 0], y: [1000, 1000, 2000, 2000], type: "scatter", mode: "none", fill: "toself", fillcolor: "rgba(21,101,192,0.06)", showlegend: false, hoverinfo: "none" },
    { x: [0, maxH, maxH, 0], y: [2000, 2000, 5000, 5000], type: "scatter", mode: "none", fill: "toself", fillcolor: "rgba(249,168,37,0.06)", showlegend: false, hoverinfo: "none" },
    { x: [0, maxH, maxH, 0], y: [5000, 5000, maxPPM, maxPPM], type: "scatter", mode: "none", fill: "toself", fillcolor: "rgba(198,40,40,0.06)", showlegend: false, hoverinfo: "none" },
    {
      x: histH.concat(projH),
      y: histY.concat(projY.map(() => null as unknown as number)),
      type: "scatter",
      mode: "lines",
      line: { color: riskColor, width: 3 },
      fill: "tozeroy",
      fillcolor: riskColor.replace(")", ",0.08)").replace("rgb", "rgba"),
      name: "CO\u2082",
      hovertemplate: "%{y:.0f} ppm at %{x:.1f}h<extra></extra>",
    },
  ];

  if (projH.length > 0) {
    const projStart = histH.length > 0 ? histH[histH.length - 1] : projH[0];
    const projStartY = histY.length > 0 ? histY[histY.length - 1] : projY[0];
    traces.push({
      x: [projStart, ...projH],
      y: [projStartY, ...projY.map(() => null as unknown as number)],
      type: "scatter",
      mode: "lines",
      line: { color: riskColor, width: 3, dash: "dash" },
      fill: "tozeroy",
      fillcolor: riskColor.replace(")", ",0.04)").replace("rgb", "rgba"),
      hoverinfo: "none",
      showlegend: false,
    });
  }

  if (histH.length > 0) {
    traces.push({
      x: [histH[histH.length - 1]],
      y: [histY[histH.length - 1]],
      type: "scatter",
      mode: "markers",
      marker: { color: riskColor, size: 12, line: { color: "#fff", width: 2 } },
      hoverinfo: "none",
      showlegend: false,
    });
  }

  traces.push(
    { x: [0, maxH], y: [1000, 1000], type: "scatter", mode: "lines", line: { color: "#1565c0", width: 1, dash: "dot" }, hoverinfo: "none", showlegend: false },
    { x: [0, maxH], y: [2000, 2000], type: "scatter", mode: "lines", line: { color: "#f9a825", width: 1, dash: "dot" }, hoverinfo: "none", showlegend: false },
    { x: [0, maxH], y: [5000, 5000], type: "scatter", mode: "lines", line: { color: "#c62828", width: 1, dash: "dot" }, hoverinfo: "none", showlegend: false }
  );

  const annotations: Partial<Plotly.Annotations>[] = [
    { x: maxH, y: 1000, text: "  Moderate (1000)", xref: "x", yref: "y", showarrow: false, xanchor: "left", font: { size: 10, color: "#1565c0" } },
    { x: maxH, y: 2000, text: "  High (2000)", xref: "x", yref: "y", showarrow: false, xanchor: "left", font: { size: 10, color: "#f9a825" } },
    { x: maxH, y: 5000, text: "  Dangerous (5000)", xref: "x", yref: "y", showarrow: false, xanchor: "left", font: { size: 10, color: "#c62828" } },
  ];

  const layout: Partial<Plotly.Layout> = {
    xaxis: { title: { text: "Time (hours)" }, dtick: 1, range: [0, Math.max(24, currentTimeMin / 60 + 1)], gridcolor: "#f1f5f9", zeroline: false },
    yaxis: { title: { text: "CO\u2082 (ppm)" }, rangemode: "nonnegative", gridcolor: "#f1f5f9", zeroline: false },
    margin: { l: 50, r: 20, t: 10, b: 40 },
    plot_bgcolor: "#ffffff",
    paper_bgcolor: "rgba(0,0,0,0)",
    showlegend: false,
    hovermode: "x unified",
    annotations,
  };

  return (
    <Plot
      data={traces}
      layout={layout}
      config={{ responsive: true }}
      style={{ width: "100%", height: 350 }}
    />
  );
}
