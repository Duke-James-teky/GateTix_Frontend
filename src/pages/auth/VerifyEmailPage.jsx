import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { authService } from "../../services/gateTix";
import { readErrorMessage } from "../../services/api";
import { TextInput } from "../../components/common/Field";
import Alert from "../../components/common/Alert";

export default function VerifyEmailPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState(new URLSearchParams(location.search).get("email") || "");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      await authService.verifyEmail({ email, code });
      setSuccess("Email verified. You can now log in.");
      setTimeout(() => navigate("/login"), 1200);
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setError("");
    try {
      await authService.resendVerification({ email });
      setSuccess("A new verification code has been sent.");
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  return (
    <section className="container auth-wrap">
      <form className="auth-card" onSubmit={handleSubmit}>
        <p className="eyebrow">VERIFY EMAIL</p>
        <h1>Enter your code</h1>
        <p className="muted">We sent a 6-digit code to your email.</p>

        {error && <Alert tone="error">{error}</Alert>}
        {success && <Alert tone="success">{success}</Alert>}

        <TextInput label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextInput label="Verification code" required value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" />

        <button className="button button-primary button-full" type="submit" disabled={submitting}>
          {submitting ? "Verifying…" : "Verify email"}
        </button>
        <button type="button" className="button button-ghost button-full" onClick={handleResend}>
          Resend code
        </button>
      </form>
    </section>
  );
}
