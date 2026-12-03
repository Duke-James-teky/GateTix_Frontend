import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2 } from "lucide-react";
import { organiserService } from "../../services/gateTix";
import { readErrorMessage } from "../../services/api";
import { useAuth } from "../../context/useAuth";
import { TextInput } from "../../components/common/Field";
import Alert from "../../components/common/Alert";
import PageHeading from "../../components/common/PageHeading";

export default function OrganiserApplyPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [orgName, setOrgName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      await organiserService.apply({ organisation_name: orgName });
      setSuccess("Application submitted. An administrator will review it.");
      setTimeout(() => navigate("/organiser"), 1200);
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (!user) {
    return (
      <section className="container section">
        <PageHeading title="Apply to become an organiser" />
        <Alert tone="error">Please log in first.</Alert>
      </section>
    );
  }

  return (
    <section className="container section">
      <PageHeading eyebrow="ORGANISER" title="Apply to become an organiser" description="Tell us about your organisation." />
      {error && <Alert tone="error">{error}</Alert>}
      {success && <Alert tone="success">{success}</Alert>}
      <form className="auth-card" onSubmit={handleSubmit} style={{ margin: "0 auto" }}>
        <TextInput
          label="Organisation name"
          required
          value={orgName}
          onChange={(e) => setOrgName(e.target.value)}
          placeholder="Your organisation or brand"
        />
        <button className="button button-primary button-full" type="submit" disabled={submitting}>
          {submitting ? "Submitting…" : (<><Building2 size={17} /> Submit application</>)}
        </button>
      </form>
    </section>
  );
}
