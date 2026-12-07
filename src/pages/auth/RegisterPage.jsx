import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { readErrorMessage } from "../../services/api";
import { useAuth } from "../../context/useAuth";
import { TextInput, PasswordInput } from "../../components/common/Field";
import Alert from "../../components/common/Alert";
import AuthLayout from "../../components/auth/AuthLayout";

const STRENGTH_LABELS = ["Too short", "Weak", "Fair", "Good", "Strong"];

function passwordScore(password) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const score = useMemo(() => passwordScore(password), [password]);
  const passwordProblem = useMemo(() => {
    if (!password) return "";
    if (password.length < 8) return "Use at least 8 characters.";
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return "Include at least one letter and one number.";
    }
    return "";
  }, [password]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (passwordProblem) {
      setError(passwordProblem);
      return;
    }

    setSubmitting(true);

    try {
      const registration = await register({ name, email, password });
      navigate(
        `/verify-email?email=${encodeURIComponent(email)}`,
        {
          state: {
            justRegistered: true,
            emailSent: registration.email_sent !== false,
          },
        },
      );
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Join GateTix"
      title="Create your account"
      subtitle="One account for every event, ticket and community on GateTix."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && <Alert tone="error">{error}</Alert>}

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

        {password && (
          <div className="password-meter" data-strength={score}>
            <div className="password-meter-bars" aria-hidden="true">
              {[1, 2, 3, 4].map((step) => (
                <span key={step} className={step <= score ? "is-on" : ""} />
              ))}
            </div>
            <p className="password-meter-text" aria-live="polite">
              {passwordProblem || `Password strength: ${STRENGTH_LABELS[score]}`}
            </p>
          </div>
        )}

        <button
          className="button button-primary button-full"
          type="submit"
          disabled={submitting}
        >
          {submitting ? (
            "Creating account…"
          ) : (
            <>
              <UserPlus size={17} /> Create account
            </>
          )}
        </button>

        <p className="auth-footnote">
          We&apos;ll email a six-digit code and a one-tap link to verify your
          address. The code expires after 10 minutes.
        </p>

        <div className="auth-links">
          <span>
            Already registered? <Link to="/login">Log in</Link>
          </span>
        </div>
      </form>
    </AuthLayout>
  );
}
