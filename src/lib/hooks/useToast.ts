"use client";

import { useState, useCallback, useRef } from "react";
import type { RiskLevel } from "@/lib/co2/types";

export interface Toast {
  id: number;
  message: string;
  risk: RiskLevel;
  duration: number;
  manual: boolean;
}

let toastIdCounter = 0;

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const removeToast = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, risk: RiskLevel, duration: number = 5000, manual: boolean = false) => {
      const id = ++toastIdCounter;
      const toast: Toast = { id, message, risk, duration, manual };

      setToasts((prev) => {
        const next = [...prev, toast];
        if (next.length > 3) {
          const removed = next.shift()!;
          const timer = timersRef.current.get(removed.id);
          if (timer) {
            clearTimeout(timer);
            timersRef.current.delete(removed.id);
          }
        }
        return next;
      });

      if (!manual) {
        const timer = setTimeout(() => removeToast(id), duration);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [removeToast]
  );

  const clearToasts = useCallback(() => {
    timersRef.current.forEach((timer) => clearTimeout(timer));
    timersRef.current.clear();
    setToasts([]);
  }, []);

  return { toasts, showToast, removeToast, clearToasts };
}
