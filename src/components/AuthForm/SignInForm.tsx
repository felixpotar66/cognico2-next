"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import styles from "./auth.module.css";

export default function SignInForm() {
  const router = useRouter();
  const supabase = createClient();
  const cardRef = useRef<HTMLDivElement>(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [usernameErr, setUsernameErr] = useState("");
  const [passwordErr, setPasswordErr] = useState("");
  const [generalErr, setGeneralErr] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const shake = () => {
    cardRef.current?.classList.add(styles.cardShake);
    setTimeout(() => cardRef.current?.classList.remove(styles.cardShake), 200);
  };

  const clearErrors = () => {
    setUsernameErr("");
    setPasswordErr("");
    setGeneralErr("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();

    const u = username.trim();
    let hasError = false;

    if (!u) {
      setUsernameErr("Username is required");
      hasError = true;
    }
    if (!password) {
      setPasswordErr("Password is required");
      hasError = true;
    }

    if (hasError) {
      shake();
      return;
    }

    setSubmitting(true);

    const email = `${u.toLowerCase()}@cognico2.local`;
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    setSubmitting(false);

    if (error) {
      if (error.message.includes("Invalid") || error.message.includes("invalid")) {
        setGeneralErr("Account not found or incorrect password.");
      } else {
        setGeneralErr(error.message);
      }
      shake();
    } else {
      router.push("/dashboard");
    }
  };

  return (
    <div className={styles.screen}>
      <div className={styles.card} ref={cardRef}>
        <div className={styles.cardHeader}>
          <span className={styles.logo}>{"\u{1F40B}"}</span>
          <h1>CogniCO{"\u2082"}</h1>
        </div>
        <p className={styles.sectionTitle}>WELCOME BACK</p>

        <form onSubmit={handleSubmit} autoComplete="off" noValidate>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>Username</label>
            <input
              type="text"
              className={`${styles.inputField} ${usernameErr ? styles.inputError : ""}`}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <span className={styles.fieldError}>{usernameErr}</span>
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>Password</label>
            <input
              type="password"
              className={`${styles.inputField} ${passwordErr ? styles.inputError : ""}`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <span className={styles.fieldError}>{passwordErr}</span>
          </div>

          {generalErr && (
            <div className={`${styles.formFeedback} ${styles.formFeedbackVisible}`}>
              {generalErr}
            </div>
          )}

          <button
            type="submit"
            className={`${styles.btn} ${styles.btnPrimary} ${styles.btnFull}`}
            disabled={submitting}
          >
            {submitting ? (
              <span className={styles.spinner} />
            ) : (
              <span>{"\u{1F511}"} Sign In</span>
            )}
          </button>
        </form>

        <p className={styles.footerLink}>
          Don&apos;t have an account?{" "}
          <a href="/signup" className={styles.link}>
            {"\u2192"} Sign Up
          </a>
        </p>
      </div>
    </div>
  );
}
