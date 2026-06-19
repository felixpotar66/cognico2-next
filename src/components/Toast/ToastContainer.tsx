"use client";

import { RISK_COLORS } from "@/lib/co2/constants";
import type { Toast as ToastType } from "@/lib/hooks/useToast";
import styles from "./toast.module.css";

interface ToastContainerProps {
  toasts: ToastType[];
  onRemove: (id: number) => void;
}

export default function ToastContainer({ toasts, onRemove }: ToastContainerProps) {
  return (
    <div className={styles.toastContainer}>
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={styles.toast}
          style={{ borderLeftColor: RISK_COLORS[toast.risk] || "#94a3b8" }}
        >
          <span className={styles.toastMsg}>{toast.message}</span>
          <button className={styles.toastClose} onClick={() => onRemove(toast.id)}>
            {"\u00D7"}
          </button>
        </div>
      ))}
    </div>
  );
}
