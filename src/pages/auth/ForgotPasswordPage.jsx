import { useState } from "react";
import { Link } from "react-router-dom";
import { authService } from "../../services/gateTix";
import { readErrorMessage } from "../../services/api";
import { TextInput } from "../../components/common/Field";
import Alert from "../../components/common/Alert";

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
      setSuccess("If that email exists, a reset link has been sent.");
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="container auth-wrap">
      <form className="auth-card" onSubmit={handleSubmit}>
        <p className="eyebrow">RESET PASSWORD</p>
        <h1>Forgot your password?</h1>
        <p className="muted">Enter your email and we'll send a reset link.</p>
        {error && <Alert tone="error">{error}</Alert>}
        {success && <Alert tone="success">{success}</Alert>}
        <TextInput label="Email address" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className="button button-primary button-full" type="submit" disabled={submitting}>
          {submitting ? "Sending…" : "Send reset link"}
        </button>
        <p className="form-footnote"><Link to="/login" className="text-link">Back to login</Link></p>
      </form>
    </section>
  );
}
