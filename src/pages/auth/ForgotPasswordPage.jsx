import { useState } from "react";
import { Link } from "react-router-dom";
import { Send } from "lucide-react";
import { authService } from "../../services/gateTix";
import { readErrorMessage } from "../../services/api";
import { TextInput } from "../../components/common/Field";
import Alert from "../../components/common/Alert";
import AuthLayout from "../../components/auth/AuthLayout";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);

    try {
      await authService.forgotPassword({ email });
      setSuccess(
        "If an eligible account exists for that address, a reset link is on its way. Each link expires after 30 minutes and can be used once. Asking again does not immediately cancel an earlier unexpired link; all other links are invalidated after one reset succeeds.",
      );
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Reset password"
      title="Forgot your password?"
      subtitle="Enter the email address on your account and we'll send a secure reset link."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && <Alert tone="error">{error}</Alert>}
        {success && <Alert tone="success">{success}</Alert>}

        {success && (
          <p className="auth-footnote">
            Nothing arrived? Check spam, then ask again — you never have to wait
            for the previous link to expire.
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

        <button
          className="button button-primary button-full"
          type="submit"
          disabled={submitting}
        >
          {submitting ? (
            "Sending…"
          ) : (
            <>
              <Send size={17} /> Send reset link
            </>
          )}
        </button>

        <div className="auth-links">
          <span>
            <Link to="/login">Back to log in</Link>
          </span>
          <span>
            Never verified your email?{" "}
            <Link to={`/verify-email?email=${encodeURIComponent(email)}`}>
              Verify it instead
            </Link>
          </span>
        </div>
      </form>
    </AuthLayout>
  );
}
