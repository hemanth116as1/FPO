"use client"
import "../LoginForm.css";
import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export default function ForgotPassword() {
    const [otpSent, setOtpSent] = useState(false);
    const [email, setEmail] = useState("");
    const [emailError, setEmailError] = useState("");
    const [otpError, setOtpError] = useState("");
    const [success, setSuccess] = useState("");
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

                <section className="login-content" aria-labelledby="forgot-password-title">
                    <p className="login-eyebrow"><span aria-hidden="true" /> Account recovery</p>
                    <h1 className="login-title" id="forgot-password-title">Forgot your <span>password?</span></h1>
                    <p className="login-description">
                        Verify the email address linked to your account, then choose a new password.
                    </p>

                    <form className="login-form forgot-password-form" onSubmit={async (e) => {
                        e.preventDefault();
                        const formData = new FormData(e.currentTarget);
                        const data = {
                            email: String(formData.get("email") ?? "").trim().toLowerCase(),
                            otp: String(formData.get("otp") ?? "").trim(),
                            password: String(formData.get("password") ?? ""),
                        };
                        if (!otpSent) {
                            if (!/^\S+@\S+\.\S+$/.test(data.email)) {
                                setEmailError("Enter a valid email address.");
                                return;
                            }
                            setEmailError("");
                            try {
                                const { error } = await authClient.emailOtp.requestPasswordReset({
                                    email: data.email,
                                });

                                if (!error) {
                                    setEmail(data.email);
                                    setOtpSent(true);
                                } else {
                                    setEmailError(error.message || "Unable to send the code. Check the email and try again.");
                                }
                            } catch (cause) {
                                console.error("Password reset code request failed:", cause);
                                setEmailError("Unable to send the code. Please try again.");
                            }
                        } else {
                            if (!data.otp) {
                                setOtpError("Enter the OTP.");
                                return;
                            }

                            setOtpError("");
                            if (data.password.length < 8) {
                                setOtpError("Password must be at least 8 characters.");
                                return;
                            }
                            try {
                                const { error } = await authClient.emailOtp.resetPassword({
                                    email,
                                    otp: data.otp,
                                    password: data.password,
                                });
                                if (!error) {
                                    setSuccess("Password updated. You can now sign in.");
                                } else {
                                    setOtpError(error.message || "Unable to reset the password.");
                                }
                            } catch (cause) {
                                console.error("Password reset failed:", cause);
                                setOtpError("Unable to reset the password. Please try again.");
                            }
                        }
                    }}>
                        <div className="login-field">
                            <label htmlFor="email">Email address</label>
                            <input
                                type="email"
                                name="email"
                                id="email"
                                placeholder="Enter your email address"
                                autoComplete="email"
                                aria-invalid={Boolean(emailError)}
                                aria-describedby={emailError ? "email-error" : undefined}
                                onChange={() => setEmailError("")}
                                readOnly={otpSent}
                                required
                            />
                            {emailError && <p className="forgot-password-error" id="email-error" role="alert">{emailError}</p>}
                        </div>
                        {otpSent && (
                            <>
                                <div className="login-field">
                                    <label htmlFor="otp">Verification code</label>
                                    <input
                                        type="text"
                                        name="otp"
                                        id="otp"
                                        placeholder="Enter your verification code"
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        aria-invalid={Boolean(otpError)}
                                        aria-describedby={otpError ? "otp-error" : undefined}
                                        onChange={() => setOtpError("")}
                                        required
                                    />
                                    {otpError && <p className="forgot-password-error" id="otp-error" role="alert">{otpError}</p>}
                                </div>
                                <div className="login-field">
                                    <label htmlFor="password">New password</label>
                                    <input
                                        type="password"
                                        name="password"
                                        id="password"
                                        placeholder="At least 8 characters"
                                        autoComplete="new-password"
                                        minLength={8}
                                        required
                                    />
                                </div>
                            </>
                        )}
                        {success && <p role="status">{success}</p>}
                        {!success && <button className="login-submit" type="submit">
                            {otpSent ? "Reset password" : "Send verification code"}
                            <span aria-hidden="true">&rarr;</span>
                        </button>}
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
    )
}