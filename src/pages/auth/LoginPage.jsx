import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn, Mail, Lock } from "lucide-react";
import { useAuth } from "../../context/useAuth";
import { readErrorMessage } from "../../services/api";
import { TextInput, PasswordInput } from "../../components/common/Field";
import PageHeading from "../../components/common/PageHeading";
import Alert from "../../components/common/Alert";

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

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login({ email, password, remember_me: rememberMe });
      navigate(next, { replace: true });
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="container auth-wrap">
      <form className="auth-card" onSubmit={handleSubmit}>
        <p className="eyebrow">WELCOME BACK</p>
        <h1>Log in to GateTix</h1>
        <p className="muted">Access your tickets and account.</p>

        {error && <Alert tone="error">{error}</Alert>}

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

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
          />
          <span>Remember me</span>
        </label>

        <button className="button button-primary button-full" type="submit" disabled={submitting}>
          {submitting ? "Signing in…" : (<><LogIn size={17} /> Log in</>)}
        </button>

        <p className="form-footnote">
          <Link to="/forgot-password" className="text-link">Forgot password?</Link>
        </p>
        <p className="form-footnote">
          New to GateTix? <Link to="/register">Create an account</Link>
        </p>
      </form>
    </section>
  );
}
