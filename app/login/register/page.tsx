"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import "../LoginForm.css";

export default function Register() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const formData = new FormData(event.currentTarget);
      if (!otpSent) {
        const verificationEmail = String(formData.get("email") ?? "")
          .trim()
          .toLowerCase();

        if (!/^\S+@\S+\.\S+$/.test(verificationEmail)) {
          setError("Enter a valid email address.");
          return;
        }

        const signupPassword = temporaryPassword || `${crypto.randomUUID()}A1!`;
        const signUpResult = await authClient.signUp.email({
          email: verificationEmail,
          name: verificationEmail.split("@")[0] || "FPO Member",
          password: signupPassword,
        });

        console.log("here is the password:--", signupPassword);

        if (signUpResult.error) {
          setError(signUpResult.error.message || "Unable to create your account.");
          return;
        }
        setTemporaryPassword(signupPassword);

        const resendResult = await authClient.emailOtp.sendVerificationOtp({
          email: verificationEmail,
          type:"email-verification"
          
        });
        if (resendResult.error) {
          setError(resendResult.error.message || "Unable to send the verification code.");
          return;
        }

        setEmail(verificationEmail);
        setOtpSent(true);
        return;
      }

      const code = String(formData.get("otp") ?? "").trim();
      if (!/^\d{6}$/.test(code)) {
        setError("Enter the 6-digit verification code.");
        return;
      }

      const { error: verifyError } = await authClient.emailOtp.verifyEmail({
        email,
        otp: code,
      });
      if (verifyError) {
        setError(verifyError.message || "The verification code is invalid.");
        return;
      }

      if (!temporaryPassword) {
        setError("Your signup session expired. Please start registration again.");
        return;
      }

      const { error: signInError } = await authClient.signIn.email({
        email,
        password: temporaryPassword,
      });
      if (signInError) {
        setError(signInError.message || "Email verified, but sign-in failed. Please try again.");
        return;
      }

      router.replace("/login/complete-profile");
      router.refresh();
    } catch (cause) {
      console.error("Email signup failed:", cause);
      setError("Email signup could not be completed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-page__grain" aria-hidden="true" />
      <main className="login-main">
        <header className="login-header">
          <Link className="login-brand" href="/" aria-label="FPO Dairy Connect home">
            <span className="login-brand__mark" aria-hidden="true">D</span>
            <span>FPO Dairy Connect</span>
          </Link>
          <Link className="login-home-link" href="/login">Back to sign in</Link>
        </header>

        <section className="login-content" aria-labelledby="register-title">
          <p className="login-eyebrow"><span aria-hidden="true" /> Create your account</p>
          <h1 className="login-title" id="register-title">Join <span>FPO.</span></h1>
          <p className="login-description">
            Verify your email first. You&apos;ll add your name and password next.
          </p>

          <form className="login-form" onSubmit={handleSubmit}>
            {!otpSent ? (
              <div className="login-field">
                <label htmlFor="email">Email address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email address"
                  required
                />
              </div>
            ) : (
              <>
                <div className="login-field">
                  <label htmlFor="emailDisplay">Email address</label>
                  <input
                    id="emailDisplay"
                    type="email"
                    value={email}
                    readOnly
                  />
                </div>
                <div className="login-field">
                  <label htmlFor="otp">Verification code</label>
                  <input
                    id="otp"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    autoComplete="one-time-code"
                    placeholder="Enter the 6-digit code sent to your email"
                    required
                  />
                </div>
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <button className="login-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? "Please wait..."
                : otpSent
                  ? "Verify email"
                  : "Send verification code"}
              <span aria-hidden="true">&rarr;</span>
            </button>
            {otpSent && (
              <button
                className="login-secondary"
                type="button"
                onClick={() => {
                  setOtpSent(false);
                  setEmail("");
                  setTemporaryPassword("");
                  setError("");
                }}
              >
                Change email address
              </button>
            )}
          </form>
        </section>

        <footer className="login-footer">
          <span>FPO</span>
          <span className="login-footer__line" aria-hidden="true" />
          <span>DAIRY CONNECT</span>
        </footer>
      </main>
      <aside className="login-visual" aria-hidden="true">
        <span className="login-visual__number">01</span>
        <span className="login-visual__message">Together<br />from farm<br />to collection.</span>
        <span className="login-visual__ring" />
      </aside>
    </div>
  );
}