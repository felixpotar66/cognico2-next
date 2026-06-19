"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { assess } from "@/lib/co2/math";
import type { Room, ActivityKey, VentilationKey, AssessmentResult } from "@/lib/co2/types";
import InputForm from "@/components/InputForm/InputForm";
import Assessment from "@/components/Assessment/Assessment";
import SimDashboard from "@/components/Dashboard/SimDashboard";
import ToastContainer from "@/components/Toast/ToastContainer";
import { useToast } from "@/lib/hooks/useToast";

export default function DashboardClient() {
  const router = useRouter();
  const supabase = createClient();
  const { toasts, showToast, removeToast, clearToasts } = useToast();

  const [view, setView] = useState<"form" | "assess" | "dashboard">("form");
  const [assessment, setAssessment] = useState<AssessmentResult | null>(null);
  const [simParams, setSimParams] = useState<{
    room: Room;
    occupants: number;
    activity: ActivityKey;
    ventilation: VentilationKey;
  } | null>(null);

  const logSimulation = useCallback(async (
    room: Room,
    occupants: number,
    activity: ActivityKey,
    ventilation: VentilationKey,
    result: AssessmentResult
  ) => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const username = user.user_metadata?.username || "unknown";
      const volume = room.length * room.width * room.height;

      await supabase.from("simulations").insert({
        user_id: user.id,
        username,
        room_volume: volume,
        occupants,
        activity,
        ventilation,
        co2_rate: result.co2_rate_ppm_per_hour,
        steady_state: result.steady_state_co2,
        assessment: result.assessment_type,
        simulation_started: 0,
      });
    } catch {}
  }, [supabase]);

  const handleAssess = useCallback(
    (room: Room, occupants: number, activity: ActivityKey, ventilation: VentilationKey) => {
      const result = assess(room, occupants, activity, ventilation);
      setAssessment(result);
      setSimParams({ room, occupants, activity, ventilation });
      logSimulation(room, occupants, activity, ventilation, result);
      setView("assess");
    },
    [logSimulation]
  );

  const handleStartSim = useCallback(() => {
    setView("dashboard");
  }, []);

  const handleBackToForm = useCallback(() => {
    setView("form");
    setAssessment(null);
  }, []);

  const handleRestart = useCallback(() => {
    clearToasts();
    setView("form");
    setAssessment(null);
    setSimParams(null);
  }, [clearToasts]);

  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut();
    router.push("/signin");
  }, [supabase, router]);

  return (
    <>
      {view === "form" && (
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", width: "100%" }}>
          <InputForm onAssess={handleAssess} onLogout={handleLogout} />
        </div>
      )}

      {view === "assess" && assessment && (
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", width: "100%" }}>
          <Assessment data={assessment} onStart={handleStartSim} onBack={handleBackToForm} />
        </div>
      )}

      {view === "dashboard" && simParams && (
        <SimDashboard
          room={simParams.room}
          occupants={simParams.occupants}
          activity={simParams.activity}
          ventilation={simParams.ventilation}
          onRestart={handleRestart}
          showToast={showToast}
        />
      )}

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </>
  );
}
