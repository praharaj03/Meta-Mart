"use client";

import { useAuth, useSignIn, useSignUp } from "@clerk/nextjs";
import type { SetActiveNavigate } from "@clerk/nextjs/types";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  FiArrowRight,
  FiEye,
  FiEyeOff,
  FiLock,
  FiMail,
  FiUser,
} from "react-icons/fi";
import { getAuthRedirect } from "@/lib/auth-redirect";
import styles from "./auth.module.css";

type Step = "details" | "code" | "new-password" | "resume";
type Factor = "email" | "mfa-email" | "mfa-phone" | "totp";
type AuthResult = { error: unknown };

function errorMessage(error: unknown): string {
  if (error && typeof error === "object") {
    if ("longMessage" in error && typeof error.longMessage === "string")
      return error.longMessage;
    if ("errors" in error && Array.isArray(error.errors))
      return errorMessage(error.errors[0]);
    if ("cause" in error) return errorMessage(error.cause);
  }
  return "We couldn't complete that request. Please try again.";
}

function check(result: AuthResult) {
  if (result.error) throw result.error;
}

export default function AuthForm({
  mode,
  redirectUrl,
  resume = false,
}: {
  mode: "sign-in" | "sign-up";
  redirectUrl?: string;
  resume?: boolean;
}) {
  const registering = mode === "sign-up";
  const { isLoaded, isSignedIn } = useAuth();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const [step, setStep] = useState<Step>(resume ? "resume" : "details");
  const [factor, setFactor] = useState<Factor>("email");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [resendIn, setResendIn] = useState(0);
  const codeInput = useRef<HTMLInputElement>(null);
  const actionPending = useRef(false);
  const ready = isLoaded && !!signIn && !!signUp;
  const destination = getAuthRedirect(redirectUrl);
  const switchHref = `${registering ? "/login" : "/register"}?redirect_url=${encodeURIComponent(destination)}`;
  const needsPassword =
    registering && (!signUp?.id || signUp.missingFields.includes("password"));

  useEffect(() => {
    if (step === "code") codeInput.current?.focus();
  }, [step]);

  useEffect(() => {
    if (resendIn === 0) return;
    const timer = setTimeout(() => setResendIn((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const navigate: SetActiveNavigate = ({ session, decorateUrl }) => {
    if (session.currentTask) {
      setError(
        "Your account needs an additional setup step. Please contact us for help completing it.",
      );
      return;
    }
    window.location.assign(decorateUrl(destination));
  };

  async function run(action: () => Promise<void>) {
    if (actionPending.current || !ready) return;
    actionPending.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      actionPending.current = false;
      setBusy(false);
    }
  }

  function showCode(nextFactor: Factor) {
    setFactor(nextFactor);
    setCode("");
    setStep("code");
    setResendIn(30);
  }

  async function finishSignIn() {
    if (!signIn) return;
    if (signIn.status === "complete") {
      check(await signIn.finalize({ navigate }));
    } else if (signIn.status === "needs_new_password") {
      setPassword("");
      setStep("new-password");
    } else if (
      signIn.status === "needs_second_factor" ||
      signIn.status === "needs_client_trust"
    ) {
      const factors = signIn.supportedSecondFactors;
      if (factors.some((item) => item.strategy === "totp")) {
        showCode("totp");
      } else if (factors.some((item) => item.strategy === "email_code")) {
        check(await signIn.mfa.sendEmailCode());
        showCode("mfa-email");
      } else if (factors.some((item) => item.strategy === "phone_code")) {
        check(await signIn.mfa.sendPhoneCode());
        showCode("mfa-phone");
      } else {
        setError(
          "This account uses a verification method that needs assistance. Please contact us.",
        );
      }
    } else {
      setError(
        "Sign-in isn't complete yet. Please start again or contact us for help.",
      );
    }
  }

  async function finishSignUp() {
    if (!signUp) return;
    if (signUp.status === "complete") {
      check(await signUp.finalize({ navigate }));
    } else if (signUp.missingFields.length) {
      setEmail(signUp.emailAddress ?? "");
      setName([signUp.firstName, signUp.lastName].filter(Boolean).join(" "));
      setStep("details");
      const supported = [
        "email_address",
        "password",
        "first_name",
        "last_name",
        "legal_accepted",
      ];
      if (signUp.missingFields.some((field) => !supported.includes(field))) {
        setError(
          "Your account needs more information. Please contact us for help.",
        );
      }
    } else if (signUp.unverifiedFields.includes("email_address")) {
      check(await signUp.verifications.sendEmailCode());
      setEmail(signUp.emailAddress ?? email);
      showCode("email");
    } else {
      setError(
        "Account setup isn't complete yet. Please start again or contact us for help.",
      );
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await run(async () => {
      if (!signIn || !signUp) return;
      if (step === "resume") {
        if (registering) await finishSignUp();
        else await finishSignIn();
      } else if (step === "new-password") {
        check(
          await signIn.resetPasswordEmailCode.submitPassword({
            password,
            signOutOfOtherSessions: true,
          }),
        );
        setPassword("");
        await finishSignIn();
      } else if (step === "code") {
        if (registering) {
          check(await signUp.verifications.verifyEmailCode({ code }));
          await finishSignUp();
        } else {
          if (factor === "mfa-email")
            check(await signIn.mfa.verifyEmailCode({ code }));
          else if (factor === "mfa-phone")
            check(await signIn.mfa.verifyPhoneCode({ code }));
          else if (factor === "totp")
            check(await signIn.mfa.verifyTOTP({ code }));
          else check(await signIn.emailCode.verifyCode({ code }));
          await finishSignIn();
        }
      } else if (registering) {
        const [firstName, ...lastName] = name.trim().split(/\s+/);
        const details = {
          emailAddress: email.trim(),
          ...(firstName ? { firstName, lastName: lastName.join(" ") } : {}),
          legalAccepted: true,
        };
        if (signUp.id && signUp.status === "missing_requirements") {
          check(
            await signUp.update({
              ...details,
              ...(needsPassword ? { password } : {}),
            }),
          );
        } else {
          check(await signUp.password({ ...details, password }));
        }
        setPassword("");
        await finishSignUp();
      } else {
        check(await signIn.emailCode.sendCode({ emailAddress: email.trim() }));
        showCode("email");
      }
    });
  }

  function startGoogle() {
    return run(async () => {
      const resource = registering ? signUp : signIn;
      if (!resource) return;
      check(
        await resource.sso({
          strategy: "oauth_google",
          redirectUrl: destination,
          redirectCallbackUrl: `/sso-callback?redirect_url=${encodeURIComponent(destination)}`,
        }),
      );
    });
  }

  function resend() {
    if (resendIn > 0) return;
    return run(async () => {
      if (!signIn || !signUp) return;
      if (registering) check(await signUp.verifications.sendEmailCode());
      else if (factor === "mfa-email") check(await signIn.mfa.sendEmailCode());
      else if (factor === "mfa-phone") check(await signIn.mfa.sendPhoneCode());
      else check(await signIn.emailCode.sendCode());
      setResendIn(30);
      setNotice(
        "A fresh code is on its way. Check your inbox and spam folder.",
      );
    });
  }

  function startOver() {
    return run(async () => {
      const resource = registering ? signUp : signIn;
      if (resource) check(await resource.reset());
      setCode("");
      setPassword("");
      setStep("details");
    });
  }

  if (isSignedIn) {
    return (
      <>
        <p className={styles.kicker}>ALL SET</p>
        <h1 className={styles.title}>You&apos;re right at home.</h1>
        <p className={styles.description}>
          You&apos;re already signed in. Your next good find is waiting.
        </p>
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        <Link className={styles.submit} href={destination}>
          Continue <FiArrowRight aria-hidden="true" />
        </Link>
      </>
    );
  }

  const verifying = step === "code";
  const title = verifying
    ? "Check your inbox."
    : step === "new-password"
      ? "A fresh start."
      : step === "resume"
        ? "One last step."
        : registering
          ? "Make yourself at home."
          : "Welcome back.";
  const description = verifying
    ? factor === "totp"
      ? "Enter the six-digit code from your authenticator app."
      : factor === "mfa-phone"
        ? "Enter the six-digit code sent to your phone."
        : `We've sent a six-digit code to ${email || signIn?.identifier || "your email address"}.`
    : step === "new-password"
      ? "Choose a new password to keep your account secure."
      : step === "resume"
        ? "Let's finish verifying your account so you can get back to the good stuff."
        : registering
          ? "A few details, and you're part of the everyday."
          : "Your favorites and everyday finds are waiting for you.";

  return (
    <>
      <p className={styles.kicker}>
        {verifying
          ? "JUST MAKING SURE IT'S YOU"
          : registering
            ? "YOUR EVERYDAY STARTS HERE"
            : "YOUR METAMART ACCOUNT"}
      </p>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.description}>{description}</p>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className={styles.notice} role="status">
          {notice}
        </p>
      )}
      {step === "details" && (
        <>
          <button
            className={styles.google}
            type="button"
            onClick={startGoogle}
            disabled={!ready || busy}
          >
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48">
              <path
                fill="#4285F4"
                d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.9 6.1-15Z"
              />
              <path
                fill="#34A853"
                d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.9-3.6-11.5-8.4H5.7v5.3A20.4 20.4 0 0 0 24 44Z"
              />
              <path
                fill="#FBBC05"
                d="M12.5 27.5a12.2 12.2 0 0 1 0-7V15H5.7a20 20 0 0 0 0 18l6.8-5.5Z"
              />
              <path
                fill="#EA4335"
                d="M24 12.1c3 0 5.6 1 7.7 3l5.8-5.8A19.5 19.5 0 0 0 24 4 20.4 20.4 0 0 0 5.7 15l6.8 5.3c1.6-4.8 6.2-8.2 11.5-8.2Z"
              />
            </svg>
            Continue with Google
          </button>
          <div className={styles.divider}>or continue with email</div>
        </>
      )}
      <form className={styles.form} onSubmit={submit} aria-busy={busy}>
        <fieldset disabled={busy} className="contents">
          {step === "details" && (
            <>
              {registering && (
                <div className={styles.fieldGroup}>
                  <label htmlFor="auth-name">
                    Full name <span className={styles.hint}>(optional)</span>
                  </label>
                  <div className={styles.inputWrap}>
                    <FiUser className={styles.inputIcon} aria-hidden="true" />
                    <input
                      id="auth-name"
                      name="name"
                      className={styles.input}
                      autoComplete="name"
                      placeholder="Your name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      maxLength={120}
                    />
                  </div>
                </div>
              )}
              <div className={styles.fieldGroup}>
                <label htmlFor="auth-email">Email address</label>
                <div className={styles.inputWrap}>
                  <FiMail className={styles.inputIcon} aria-hidden="true" />
                  <input
                    id="auth-email"
                    name="email"
                    className={styles.input}
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    maxLength={254}
                  />
                </div>
                {!registering && (
                  <p className={styles.hint}>
                    We&apos;ll email you a sign-in code. No password needed.
                  </p>
                )}
              </div>
            </>
          )}
          {(step === "new-password" ||
            (step === "details" && needsPassword)) && (
            <div className={styles.fieldGroup}>
              <label htmlFor="auth-password">
                {step === "new-password" ? "New password" : "Password"}
              </label>
              <div className={styles.inputWrap}>
                <FiLock className={styles.inputIcon} aria-hidden="true" />
                <input
                  id="auth-password"
                  name="password"
                  className={styles.input}
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Create a secure password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  maxLength={256}
                />
                <button
                  className={styles.passwordToggle}
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? (
                    <FiEyeOff aria-hidden="true" />
                  ) : (
                    <FiEye aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          )}
          {verifying && (
            <div className={styles.fieldGroup}>
              <label htmlFor="auth-code">Verification code</label>
              <input
                ref={codeInput}
                id="auth-code"
                name="code"
                className={`${styles.input} ${styles.code}`}
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                value={code}
                onChange={(event) =>
                  setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                pattern="[0-9]{6}"
                maxLength={6}
                required
                aria-describedby="code-hint"
              />
              <p id="code-hint" className={styles.hint}>
                {factor === "totp"
                  ? "Open your authenticator app to find your code."
                  : "Enter all six digits. You can paste your code here."}
              </p>
            </div>
          )}
          {registering && step === "details" && (
            <label className={styles.consent}>
              <input name="terms" type="checkbox" required />
              <span>
                I agree to the{" "}
                <Link href="/terms" target="_blank" rel="noreferrer">
                  Terms
                </Link>{" "}
                and{" "}
                <Link href="/privacy-policy" target="_blank" rel="noreferrer">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
          )}
          <div
            id="clerk-captcha"
            className={styles.captcha}
            data-cl-theme="dark"
          />
          <button
            className={styles.submit}
            type="submit"
            disabled={!ready || busy}
          >
            {busy ? (
              <>
                <span className={styles.spinner} aria-hidden="true" /> Please
                wait…
              </>
            ) : (
              <>
                {verifying
                  ? "Verify & continue"
                  : step === "resume"
                    ? "Continue verification"
                    : step === "new-password"
                      ? "Save password & continue"
                      : registering
                        ? "Create account"
                        : "Send sign-in code"}
                <FiArrowRight aria-hidden="true" />
              </>
            )}
          </button>
        </fieldset>
      </form>
      {!isLoaded && (
        <p className={styles.hint} role="status">
          Connecting securely… You can keep browsing while we connect.
        </p>
      )}
      {verifying || step === "resume" || step === "new-password" ? (
        <div className={styles.actions}>
          <button
            className={styles.textButton}
            type="button"
            onClick={startOver}
            disabled={busy}
          >
            Start again
          </button>
          {verifying && factor !== "totp" && (
            <button
              className={styles.textButton}
              type="button"
              onClick={resend}
              disabled={busy || resendIn > 0}
            >
              {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
            </button>
          )}
        </div>
      ) : (
        <p className={styles.switch}>
          {registering ? "Already part of MetaMart?" : "New around here?"}{" "}
          <Link href={switchHref}>
            {registering ? "Sign in" : "Create an account"}{" "}
            <span aria-hidden="true">↗</span>
          </Link>
        </p>
      )}
      <Link href="/shop" className={styles.guest}>
        Just browsing? Explore the shop <span aria-hidden="true">→</span>
      </Link>
    </>
  );
}
