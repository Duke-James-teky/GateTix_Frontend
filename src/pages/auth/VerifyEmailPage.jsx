import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CheckCircle2, MailCheck } from "lucide-react";
import { authService } from "../../services/gateTix";
import { readErrorMessage } from "../../services/api";
import { TextInput } from "../../components/common/Field";
import Alert from "../../components/common/Alert";
import OtpInput from "../../components/common/OtpInput";
import AuthLayout from "../../components/auth/AuthLayout";

const RESEND_COOLDOWN_SECONDS = 60;

export default function VerifyEmailPage() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const token = params.get("token") || "";

  const [email, setEmail] = useState(params.get("email") || "");
  const [code, setCode] = useState("");
  const [status, setStatus] = useState(token ? "checking" : "idle");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState(
    location.state?.emailSent === false
      ? "Your account was created, but GateTix could not send the verification email. Use “Send a new code” below to try again."
      : "",
  );
  const [cooldown, setCooldown] = useState(0);
  const attemptedLink = useRef(false);

  const verifyWithToken = useCallback(async (linkToken) => {
    setError("");
    setStatus("checking");
    setCooldown(0);

    try {
      await authService.verifyEmail({ token: linkToken });
      setStatus("verified");
    } catch (err) {
      setStatus("idle");
      setError(readErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    if (!token || attemptedLink.current) return;
    attemptedLink.current = true;
    verifyWithToken(token);
  }, [token, verifyWithToken]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function handleSubmit(event, submittedCode = code) {
    event?.preventDefault();
    if (submittedCode.length !== 6) {
      setError("Enter all six digits from your verification email.");
      return;
    }

    setError("");
    setNotice("");
    setSubmitting(true);

    try {
      await authService.verifyEmail({ email, code: submittedCode });
      setStatus("verified");
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    if (!email) {
      setError("Enter the email address you registered with first.");
      return;
    }

    setResending(true);
    setError("");
    setNotice("");

    try {
      await authService.resendVerification({ email });
      setNotice(
        "A new six-digit code is on its way. It expires in 10 minutes, and the previous code has stopped working.",
      );
      setCode("");
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      // Asking twice in a row is a wait, not a failure: the API answers 429
      // with the remaining seconds so the button can count down instead of
      // showing a red error for a normal action.
      const wait = Number(err.response?.data?.retry_after);

      if (err.response?.status === 429 && Number.isFinite(wait) && wait > 0) {
        setCooldown(wait);
        setNotice(
          err.response?.data?.detail ||
            `A code was just sent. You can ask for a new one in ${wait}s.`,
        );
      } else {
        setError(readErrorMessage(err));
      }
    } finally {
      setResending(false);
    }
  }

  if (status === "verified") {
    return (
      <AuthLayout
        eyebrow="Email verified"
        title="You're all set"
        subtitle="Your GateTix account is confirmed and ready for your first event."
      >
        <div className="auth-success-mark" aria-hidden="true">
          <CheckCircle2 size={26} />
        </div>
        <Alert tone="success">
          Your email address has been verified successfully.
        </Alert>
        <Link className="button button-primary button-full" to="/login">
          Continue to log in
        </Link>
        <div className="auth-links">
          <span>
            Want to explore first? <Link to="/events">Browse events</Link>
          </span>
        </div>
      </AuthLayout>
    );
  }

  if (status === "checking") {
    return (
      <AuthLayout
        eyebrow="Verifying"
        title="Checking your link"
        subtitle="This only takes a moment."
      >
        <Alert tone="info">Verifying your email address…</Alert>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      eyebrow="Verify email"
      title="Enter your code"
      subtitle="We emailed you a six-digit code and a one-tap verification link."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && <Alert tone="error">{error}</Alert>}
        {notice && <Alert tone="info">{notice}</Alert>}

        {token && (
          <p className="auth-footnote">
            That link could not be used. Enter the code from the email below, or
            request a fresh one.
          </p>
        )}

        <TextInput
          label="Email address"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />

        <OtpInput
          value={code}
          onChange={setCode}
          onComplete={(completeCode) => handleSubmit(undefined, completeCode)}
          disabled={submitting}
          autoFocus={Boolean(email)}
        />

        <button
          className="button button-primary button-full"
          type="submit"
          disabled={submitting || code.length !== 6}
        >
          {submitting ? "Verifying…" : (<><MailCheck size={17} /> Verify email</>)}
        </button>

        <button
          type="button"
          className="button button-ghost button-full"
          onClick={handleResend}
          disabled={resending || cooldown > 0}
        >
          {resending
            ? "Sending…"
            : cooldown > 0
              ? `Resend code in ${cooldown}s`
              : "Send a new code"}
        </button>

        <div className="auth-links">
          <span>
            Already verified? <Link to="/login">Log in</Link>
          </span>
          <span>
            Wrong address?{" "}
            <Link to="/login">Start again from log in</Link>
          </span>
          <span>
            Code expired? You can request a new one above without registering
            again.
          </span>
        </div>
      </form>
    </AuthLayout>
  );
}
