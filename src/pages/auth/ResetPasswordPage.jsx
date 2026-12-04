import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CheckCircle2, KeyRound } from "lucide-react";
import { authService } from "../../services/gateTix";
import { readErrorMessage } from "../../services/api";
import { PasswordInput } from "../../components/common/Field";
import Alert from "../../components/common/Alert";
import AuthLayout from "../../components/auth/AuthLayout";

/**
 * The reset email links to `/reset-password#token=…`, so the token lives in the
 * URL fragment (never sent to a server in request logs). A `?token=` query is
 * still accepted for links copied from older emails.
 */
function readToken(location) {
  const fromHash = new URLSearchParams(String(location.hash || "").replace(/^#/, "")).get(
    "token",
  );
  if (fromHash) return fromHash;

  return new URLSearchParams(location.search).get("token") || "";
}

export default function ResetPasswordPage() {
  const location = useLocation();
  const token = useMemo(() => readToken(location), [location]);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const passwordProblem = useMemo(() => {
    if (password.length < 8) return "Use at least 8 characters.";
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return "Include at least one letter and one number.";
    }
    if (confirmation && password !== confirmation) return "The passwords do not match.";
    return "";
  }, [password, confirmation]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (passwordProblem) {
      setError(passwordProblem);
      return;
    }

    setSubmitting(true);

    try {
      await authService.resetPassword({ token, new_password: password });
      setSuccess(true);
    } catch (err) {
      const message = readErrorMessage(err);
      setError(
        message === "Invalid or expired password reset link."
          ? "This reset link has expired or has already been used. Request a fresh reset email and open a valid link."
          : message,
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!token) {
    return (
      <AuthLayout
        eyebrow="Reset password"
        title="This link is incomplete"
        subtitle="Reset links expire after 30 minutes and can only be used once. Request a fresh email if your link has expired or has already been used."
      >
        <Alert tone="error">
          This password reset link is missing its token. Request a new email and
          open the button inside it.
        </Alert>
        <Link className="button button-primary button-full" to="/forgot-password">
          Request a new reset link
        </Link>
        <div className="auth-links">
          <span>
            Remembered it? <Link to="/login">Back to log in</Link>
          </span>
        </div>
      </AuthLayout>
    );
  }

  if (success) {
    return (
      <AuthLayout
        eyebrow="Password updated"
        title="Your password is changed"
        subtitle="Every other signed-in device was logged out for your safety."
      >
        <div className="auth-success-mark" aria-hidden="true">
          <CheckCircle2 size={26} />
        </div>
        <Alert tone="success">
          Sign in with your new password. A confirmation email is on its way.
        </Alert>
        <Link className="button button-primary button-full" to="/login">
          Go to log in
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      eyebrow="New password"
      title="Set a new password"
      subtitle="Choose something you have not used on GateTix before."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && <Alert tone="error">{error}</Alert>}

        <PasswordInput
          label="New password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
          hint="Use letters, numbers and a symbol for a stronger password."
        />
        <PasswordInput
          label="Confirm new password"
          autoComplete="new-password"
          required
          minLength={8}
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          placeholder="Type it again"
        />

        <button
          className="button button-primary button-full"
          type="submit"
          disabled={submitting || Boolean(passwordProblem) || !confirmation}
        >
          {submitting ? (
            "Updating…"
          ) : (
            <>
              <KeyRound size={17} /> Update password
            </>
          )}
        </button>

        <div className="auth-links">
          <span>
            <Link to="/forgot-password">Request a new link</Link> ·{" "}
            <Link to="/login">Back to log in</Link>
          </span>
        </div>
      </form>
    </AuthLayout>
  );
}
