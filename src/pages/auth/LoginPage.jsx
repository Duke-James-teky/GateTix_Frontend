import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn } from "lucide-react";
import { useAuth } from "../../context/useAuth";
import { readErrorMessage } from "../../services/api";
import { authService } from "../../services/gateTix";
import { TextInput, PasswordInput } from "../../components/common/Field";
import Alert from "../../components/common/Alert";
import AuthLayout from "../../components/auth/AuthLayout";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const requestedNext =
    location.state?.from || new URLSearchParams(location.search).get("next");
  const next =
    typeof requestedNext === "string" &&
    requestedNext.startsWith("/") &&
    !requestedNext.startsWith("//")
      ? requestedNext
      : "/dashboard";

  const [email, setEmail] = useState(location.state?.email || "");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendResult, setResendResult] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setResendResult(null);
    setNeedsVerification(false);
    setSubmitting(true);

    try {
      const authenticatedUser = await login({
        email,
        password,
        remember_me: rememberMe,
      });
      const destination =
        authenticatedUser?.role === "admin" && next === "/dashboard"
          ? "/admin"
          : next;
      navigate(destination, { replace: true });
    } catch (err) {
      const message = readErrorMessage(err);
      setError(message);
      setNeedsVerification(
        err.response?.status === 403 && /verify your email/i.test(message),
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    if (!email) {
      setResendResult({
        tone: "error",
        message: "Enter the email address you registered with first.",
      });
      return;
    }

    setResending(true);
    setResendResult(null);

    try {
      await authService.resendVerification({ email });
      setResendResult({
        tone: "success",
        message:
          "A fresh verification email is on its way. The code inside expires in 10 minutes.",
      });
    } catch (err) {
      setResendResult({ tone: "error", message: readErrorMessage(err) });
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Log in to GateTix"
      subtitle="Your tickets, saved events and communities are right where you left them."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && (
          <Alert
            tone="error"
            action={
              needsVerification ? (
                <button
                  type="button"
                  className="button button-small button-ghost"
                  onClick={handleResend}
                  disabled={resending}
                >
                  {resending ? "Sending…" : "Resend email"}
                </button>
              ) : null
            }
          >
            {error}
          </Alert>
        )}

        {resendResult && <Alert tone={resendResult.tone}>{resendResult.message}</Alert>}

        {needsVerification && (
          <p className="auth-footnote">
            Already have a code?{" "}
            <Link
              to={`/verify-email?email=${encodeURIComponent(email)}`}
              className="text-link"
            >
              Enter it here
            </Link>
            .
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
        <PasswordInput
          label="Password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
        />

        <div className="auth-row-between">
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
            />
            <span>Remember me</span>
          </label>
          <Link to="/forgot-password" className="text-link">
            Forgot password?
          </Link>
        </div>

        <button
          className="button button-primary button-full"
          type="submit"
          disabled={submitting}
        >
          {submitting ? (
            "Signing in…"
          ) : (
            <>
              <LogIn size={17} /> Log in
            </>
          )}
        </button>

        <div className="auth-links">
          <span>
            New to GateTix? <Link to="/register">Create an account</Link>
          </span>
          <span>
            Didn&apos;t get your verification email?{" "}
            <Link to={`/verify-email?email=${encodeURIComponent(email)}`}>
              Verify your email
            </Link>
          </span>
        </div>
      </form>
    </AuthLayout>
  );
}
