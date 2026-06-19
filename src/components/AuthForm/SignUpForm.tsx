"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import styles from "./auth.module.css";

export default function SignUpForm() {
  const router = useRouter();
  const supabase = createClient();
  const cardRef = useRef<HTMLDivElement>(null);

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [emailErr, setEmailErr] = useState("");
  const [usernameErr, setUsernameErr] = useState("");
  const [passwordErr, setPasswordErr] = useState("");
  const [confirmErr, setConfirmErr] = useState("");
  const [generalErr, setGeneralErr] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const shake = () => {
    cardRef.current?.classList.add(styles.cardShake);
    setTimeout(() => cardRef.current?.classList.remove(styles.cardShake), 200);
  };

  const clearErrors = () => {
    setEmailErr("");
    setUsernameErr("");
    setPasswordErr("");
    setConfirmErr("");
    setGeneralErr("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();

    const em = email.trim();
    const u = username.trim();
    let hasError = false;

    if (!em) {
      setEmailErr("Email is required");
      hasError = true;
    } else if (!em.includes("@")) {
      setEmailErr("Please enter a valid email");
      hasError = true;
    }

    if (!u) {
      setUsernameErr("Username is required");
      hasError = true;
    } else if (u.length < 3) {
      setUsernameErr("Username must be at least 3 characters");
      hasError = true;
    } else if (u.length > 20) {
      setUsernameErr("Username must be under 20 characters");
      hasError = true;
    }

    if (!password) {
      setPasswordErr("Password is required");
      hasError = true;
    } else if (password.length < 6) {
      setPasswordErr("Password must be at least 6 characters");
      hasError = true;
    }

    if (!confirm) {
      setConfirmErr("Please confirm your password");
      hasError = true;
    } else if (password !== confirm) {
      setConfirmErr("Passwords do not match");
      hasError = true;
    }

    if (hasError) {
      shake();
      return;
    }

    setSubmitting(true);

    const { error } = await supabase.auth.signUp({
      email: em,
      password,
      options: { data: { username: u } },
    });

    setSubmitting(false);

    if (error) {
      if (error.message.includes("already") || error.message.includes("registered")) {
        setEmailErr("This email is already registered");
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
        <p className={styles.sectionTitle}>CREATE ACCOUNT</p>

        <form onSubmit={handleSubmit} autoComplete="off" noValidate>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>Email</label>
            <input
              type="email"
              className={`${styles.inputField} ${emailErr ? styles.inputError : ""}`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <span className={styles.fieldError}>{emailErr}</span>
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>Username</label>
            <input
              type="text"
              className={`${styles.inputField} ${usernameErr ? styles.inputError : ""}`}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              maxLength={20}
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
              minLength={6}
              required
            />
            <span className={styles.fieldError}>{passwordErr}</span>
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>Confirm Password</label>
            <input
              type="password"
              className={`${styles.inputField} ${confirmErr ? styles.inputError : ""}`}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
            <span className={styles.fieldError}>{confirmErr}</span>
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
              <span>{"\u{1F4DD}"} Sign Up</span>
            )}
          </button>
        </form>

        <p className={styles.footerLink}>
          Already have an account?{" "}
          <a href="/signin" className={styles.link}>
            {"\u2192"} Sign In
          </a>
        </p>
      </div>
    </div>
  );
}
