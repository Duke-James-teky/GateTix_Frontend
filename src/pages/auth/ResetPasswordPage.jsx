import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { authService } from "../../services/gateTix";
import { readErrorMessage } from "../../services/api";
import { PasswordInput } from "../../components/common/Field";
import Alert from "../../components/common/Alert";

export default function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const token = new URLSearchParams(location.search).get("token") || "";
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      await authService.resetPassword({ token, new_password: password });
      setSuccess("Password updated. You can now log in.");
      setTimeout(() => navigate("/login"), 1200);
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="container auth-wrap">
      <form className="auth-card" onSubmit={handleSubmit}>
        <p className="eyebrow">NEW PASSWORD</p>
        <h1>Set a new password</h1>
        <p className="muted">Choose a strong password for your account.</p>
        {error && <Alert tone="error">{error}</Alert>}
        {success && <Alert tone="success">{success}</Alert>}
        <PasswordInput label="New password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="button button-primary button-full" type="submit" disabled={submitting || !token}>
          {submitting ? "Updating…" : "Update password"}
        </button>
        {!token && <Alert tone="error">Missing reset token.</Alert>}
      </form>
    </section>
  );
}
