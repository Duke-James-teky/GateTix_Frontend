import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus, Mail, Lock, User } from "lucide-react";
import { readErrorMessage } from "../../services/api";
import { useAuth } from "../../context/useAuth";
import { TextInput, PasswordInput } from "../../components/common/Field";
import Alert from "../../components/common/Alert";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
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
      const result = await register({ name, email, password });
      setSuccess(result?.message || "Check your email for a verification code.");
      setTimeout(() => navigate(`/verify-email?email=${encodeURIComponent(email)}`), 1200);
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="container auth-wrap">
      <form className="auth-card" onSubmit={handleSubmit}>
        <p className="eyebrow">JOIN GATETIX</p>
        <h1>Create your account</h1>
        <p className="muted">A few details and you're ready to explore.</p>

        {error && <Alert tone="error">{error}</Alert>}
        {success && <Alert tone="success">{success}</Alert>}

        <TextInput
          label="Full name"
          autoComplete="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your full name"
        />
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
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Create a password (min 8 chars)"
        />

        <button className="button button-primary button-full" type="submit" disabled={submitting}>
          {submitting ? "Creating account…" : (<><UserPlus size={17} /> Create account</>)}
        </button>

        <p className="form-footnote">
          Already registered? <Link to="/login">Log in</Link>
        </p>
      </form>
    </section>
  );
}
