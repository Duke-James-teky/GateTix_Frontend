import { createElement, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Building2, ClipboardCheck, Globe2, MapPin, ShieldCheck, Users } from "lucide-react";
import { organiserService } from "../../services/gateTix";
import { readErrorMessage } from "../../services/api";
import { useAuth } from "../../context/useAuth";
import { SelectInput, TextInput, TextareaInput } from "../../components/common/Field";
import Alert from "../../components/common/Alert";
import PageHeading from "../../components/common/PageHeading";

const EVENT_INTERESTS = [
  ["music", "Music and concerts"], ["festivals", "Festivals and carnivals"],
  ["conferences", "Conferences and summits"], ["workshops", "Workshops and training"],
  ["sports", "Sports and competitions"], ["faith", "Faith-based programmes"],
  ["community", "Community events"], ["arts", "Arts and culture"],
  ["education", "Education and campus events"], ["business", "Business and networking"],
  ["other", "Other events"],
];

const MIN_PAST_EVENTS_LENGTH = 10;
const MIN_ABOUT_EVENTS_LENGTH = 30;

function getApplicationFieldErrors(error) {
  const details = error.response?.data?.detail;
  if (!Array.isArray(details)) return {};

  const fieldErrors = {};
  for (const item of details) {
    const location = Array.isArray(item?.loc) ? item.loc : [];
    const field = location[location.length - 1];
    if (field === "past_events") {
      fieldErrors.past_events = "Please add at least 10 characters describing your previous events or relevant experience.";
    }
    if (field === "about_events") {
      fieldErrors.about_events = "Please add at least 30 characters explaining what you plan to bring to GateTix.";
    }
  }
  return fieldErrors;
}

const INITIAL_FORM = {
  organisation_name: "", organisation_type: "event_company", registration_status: "registered",
  contact_name: "", contact_role: "", contact_email: "", contact_phone: "",
  city: "Bonny Island", state: "Rivers", website: "", instagram_url: "",
  facebook_url: "", linkedin_url: "", event_categories: ["music", "community"],
  event_frequency: "1_2", expected_audience: "100_500", past_events: "",
  about_events: "", accepted_terms: false,
};

function SectionTitle({ number, title, description, icon: Icon }) {
  return (
    <div className="organiser-form-section-title">
      <span className="organiser-form-number">{number}</span>
      <span className="organiser-form-section-icon">{createElement(Icon, { size: 18 })}</span>
      <div><h2>{title}</h2><p>{description}</p></div>
    </div>
  );
}

export default function OrganiserApplyPage() {
  const { user } = useAuth();
  const [form, setForm] = useState(() => ({
    ...INITIAL_FORM, contact_name: user?.name || "", contact_email: user?.email || "",
  }));
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [existingApplication, setExistingApplication] = useState(null);
  const [checkingApplication, setCheckingApplication] = useState(true);
  const [applicationCheckError, setApplicationCheckError] = useState("");
  const [applicationCheckAttempt, setApplicationCheckAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    if (!user?.id) {
      setCheckingApplication(false);
      return undefined;
    }

    setCheckingApplication(true);
    setApplicationCheckError("");
    organiserService.myApplication()
      .then((application) => {
        if (active) setExistingApplication(application);
      })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 404) {
          setExistingApplication(null);
          return;
        }
        setApplicationCheckError(readErrorMessage(err));
      })
      .finally(() => {
        if (active) setCheckingApplication(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id, applicationCheckAttempt]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function toggleCategory(category) {
    setForm((current) => {
      const exists = current.event_categories.includes(category);
      return {
        ...current,
        event_categories: exists
          ? current.event_categories.filter((item) => item !== category)
          : [...current.event_categories, category],
      };
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const pastEventsLength = form.past_events.trim().length;
    const aboutEventsLength = form.about_events.trim().length;
    const nextFieldErrors = {};
    if (pastEventsLength < MIN_PAST_EVENTS_LENGTH) {
      nextFieldErrors.past_events = `Please add at least ${MIN_PAST_EVENTS_LENGTH} characters describing your previous events or relevant experience. You have entered ${pastEventsLength}.`;
    }
    if (aboutEventsLength < MIN_ABOUT_EVENTS_LENGTH) {
      nextFieldErrors.about_events = `Please add at least ${MIN_ABOUT_EVENTS_LENGTH} characters explaining what you plan to bring to GateTix. You have entered ${aboutEventsLength}.`;
    }
    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length) return;

    if (!form.event_categories.length) {
      setError("Choose at least one type of event your organisation plans to host.");
      return;
    }
    if (!form.accepted_terms) {
      setError("Please confirm that the information in this application is accurate.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        contact_role: form.contact_role.trim() || null,
        website: form.website.trim() || null,
        instagram_url: form.instagram_url.trim() || null,
        facebook_url: form.facebook_url.trim() || null,
        linkedin_url: form.linkedin_url.trim() || null,
      };
      const application = await organiserService.apply(payload);
      setExistingApplication(application);
    } catch (err) {
      const serverFieldErrors = getApplicationFieldErrors(err);
      if (Object.keys(serverFieldErrors).length) {
        setFieldErrors((current) => ({ ...current, ...serverFieldErrors }));
        setError("Please review the highlighted fields and try again.");
      } else {
        setError(readErrorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (!user) {
    return (
      <section className="container section">
        <PageHeading title="Apply to become an organiser" />
        <Alert tone="error">Please log in first so we can attach the application to your account.</Alert>
      </section>
    );
  }

  if (checkingApplication) {
    return (
      <section className="container section">
        <PageHeading title="Checking your organiser application…" />
        <p className="muted">We check your latest application first so you do not accidentally submit a duplicate.</p>
      </section>
    );
  }

  if (applicationCheckError) {
    return (
      <section className="container section">
        <PageHeading title="We couldn't check your application" />
        <Alert tone="error">{applicationCheckError}</Alert>
        <button
          type="button"
          className="button button-ghost"
          onClick={() => setApplicationCheckAttempt((attempt) => attempt + 1)}
        >
          Try again
        </button>
      </section>
    );
  }

  if (existingApplication?.status === "pending" || existingApplication?.status === "approved") {
    const approved = existingApplication.status === "approved";
    return (
      <section className="container section organiser-apply-page">
        <PageHeading
          eyebrow="GATETIX PARTNER APPLICATION"
          title={approved ? "You're already an organiser" : "Your application is under review"}
          description="You can check this status here at any time. We will notify you when the review is complete."
        />
        <div className="panel contact-card">
          <Alert tone="success">
            {approved
              ? "Your organiser application was approved. Organiser access is already attached to your account."
              : "Your application has been received and is awaiting review. You do not need to submit another one."}
          </Alert>
          <p><strong>{existingApplication.organisation_name}</strong> · Application #{existingApplication.id}</p>
          <p className="muted">Status: {approved ? "Approved" : "Pending review"}</p>
          <Link to={approved ? "/organiser" : "/dashboard"} className="button button-primary">
            {approved ? "Open organiser studio" : "Go to your dashboard"}
          </Link>
        </div>
      </section>
    );
  }

  if (user.role === "organiser" || user.role === "admin") {
    const destination = user.role === "admin" ? "/admin" : "/organiser";
    return (
      <section className="container section organiser-apply-page">
        <PageHeading
          eyebrow="GATETIX PARTNER APPLICATION"
          title="Your account already has organiser access"
          description="This account does not need to submit another organiser application."
        />
        <Link to={destination} className="button button-primary">
          {user.role === "admin" ? "Open admin dashboard" : "Open organiser studio"}
        </Link>
      </section>
    );
  }

  return (
    <section className="container section organiser-apply-page">
      <PageHeading
        eyebrow="GATETIX PARTNER APPLICATION"
        title="Become a GateTix organiser"
        description="Tell us who you are, what you organise and how you plan to serve your audience. Every application is reviewed before organiser access is granted."
      />
      <div className="organiser-apply-intro">
        <div className="organiser-apply-trust">
          <span><ShieldCheck size={16} /> Reviewed applications</span>
          <span><Users size={16} /> Built for real event teams</span>
          <span><ClipboardCheck size={16} /> One clear application</span>
        </div>
        <p><strong>Signed in as {user.email}.</strong> Your application will be linked to this GateTix account.</p>
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      {existingApplication?.status === "rejected" && (
        <Alert tone="info">
          Your previous application was not approved. You can submit an updated application with any additional information requested by the review team.
        </Alert>
      )}

      <form className="organiser-application-form" onSubmit={handleSubmit}>
        <div className="organiser-form-section">
          <SectionTitle number="01" title="Organisation profile" description="Give us the basic identity and structure of the team or brand applying." icon={Building2} />
          <div className="organiser-form-grid">
            <TextInput label="Organisation or brand name" required minLength={2} maxLength={150} placeholder="e.g. Bonny Events Collective" value={form.organisation_name} onChange={(event) => update("organisation_name", event.target.value)} />
            <SelectInput label="What best describes you?" required value={form.organisation_type} onChange={(event) => update("organisation_type", event.target.value)}>
              <option value="event_company">Event management company</option>
              <option value="event_promoter">Event promoter</option>
              <option value="community_group">Community group or association</option>
              <option value="business_brand">Business or brand</option>
              <option value="school_campus">School or campus organisation</option>
              <option value="faith_organisation">Faith-based organisation</option>
              <option value="nonprofit">Non-profit or charity</option>
              <option value="individual">Independent organiser</option>
              <option value="other">Other</option>
            </SelectInput>
            <SelectInput label="Business / organisation registration" required value={form.registration_status} onChange={(event) => update("registration_status", event.target.value)}>
              <option value="registered">Registered organisation</option>
              <option value="in_progress">Registration in progress</option>
              <option value="not_registered">Not formally registered</option>
              <option value="not_applicable">Not applicable</option>
            </SelectInput>
          </div>
        </div>

        <div className="organiser-form-section">
          <SectionTitle number="02" title="Primary contact" description="Who should GateTix contact about this application and future event operations?" icon={Users} />
          <div className="organiser-form-grid">
            <TextInput label="Contact person's full name" required minLength={2} maxLength={100} value={form.contact_name} onChange={(event) => update("contact_name", event.target.value)} />
            <TextInput label="Role in the organisation" maxLength={80} placeholder="e.g. Founder, Event Lead" value={form.contact_role} onChange={(event) => update("contact_role", event.target.value)} />
            <TextInput label="Contact email" type="email" required value={form.contact_email} onChange={(event) => update("contact_email", event.target.value)} />
            <TextInput label="Phone / WhatsApp number" type="tel" required minLength={7} maxLength={40} placeholder="+234…" value={form.contact_phone} onChange={(event) => update("contact_phone", event.target.value)} />
            <TextInput label="City or community" required value={form.city} onChange={(event) => update("city", event.target.value)} />
            <TextInput label="State" required value={form.state} onChange={(event) => update("state", event.target.value)} />
          </div>
        </div>

        <div className="organiser-form-section">
          <SectionTitle number="03" title="Online presence" description="Share public pages that help our review team understand your organisation. These links are optional." icon={Globe2} />
          <div className="organiser-form-grid">
            <TextInput label="Website" type="url" placeholder="https://yourwebsite.com" value={form.website} onChange={(event) => update("website", event.target.value)} />
            <TextInput label="Instagram page" type="url" placeholder="https://instagram.com/yourpage" value={form.instagram_url} onChange={(event) => update("instagram_url", event.target.value)} />
            <TextInput label="Facebook page" type="url" placeholder="https://facebook.com/yourpage" value={form.facebook_url} onChange={(event) => update("facebook_url", event.target.value)} />
            <TextInput label="LinkedIn page" type="url" placeholder="https://linkedin.com/company/yourpage" value={form.linkedin_url} onChange={(event) => update("linkedin_url", event.target.value)} />
          </div>
        </div>

        <div className="organiser-form-section">
          <SectionTitle number="04" title="Events and experience" description="Help us understand the events you run and the audience you expect to serve." icon={MapPin} />
          <div className="organiser-interest-block">
            <span className="organiser-input-label">What types of events do you organise? <b>*</b></span>
            <div className="organiser-interest-grid">
              {EVENT_INTERESTS.map(([value, label]) => (
                <label className={"organiser-interest-option" + (form.event_categories.includes(value) ? " is-selected" : "")} key={value}>
                  <input type="checkbox" checked={form.event_categories.includes(value)} onChange={() => toggleCategory(value)} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="organiser-form-grid">
            <SelectInput label="How often do you organise events?" required value={form.event_frequency} onChange={(event) => update("event_frequency", event.target.value)}>
              <option value="first_event">This will be our first event</option>
              <option value="1_2">1–2 events a year</option>
              <option value="3_5">3–5 events a year</option>
              <option value="6_10">6–10 events a year</option>
              <option value="10_plus">More than 10 events a year</option>
            </SelectInput>
            <SelectInput label="Typical expected audience" required value={form.expected_audience} onChange={(event) => update("expected_audience", event.target.value)}>
              <option value="under_100">Under 100 people</option>
              <option value="100_500">100–500 people</option>
              <option value="500_1000">500–1,000 people</option>
              <option value="1000_plus">More than 1,000 people</option>
              <option value="not_sure">Not sure yet</option>
            </SelectInput>
          </div>
          <TextareaInput
            label="Previous events or relevant experience"
            required
            maxLength={1500}
            rows={4}
            placeholder="Mention events you have hosted, supported or helped manage. New organisers can describe relevant experience."
            hint={`${form.past_events.trim().length}/1500 characters · at least 10 required`}
            error={fieldErrors.past_events}
            value={form.past_events}
            onChange={(event) => update("past_events", event.target.value)}
          />
          <TextareaInput
            label="What are you planning to bring to GateTix?"
            required
            maxLength={1800}
            rows={5}
            placeholder="Describe the kind of events you plan to publish, your audience and how you intend to run them responsibly."
            hint={`${form.about_events.trim().length}/1800 characters · at least 30 required`}
            error={fieldErrors.about_events}
            value={form.about_events}
            onChange={(event) => update("about_events", event.target.value)}
          />
        </div>

        <div className="organiser-form-declaration">
          <label className="organiser-terms">
            <input type="checkbox" checked={form.accepted_terms} onChange={(event) => update("accepted_terms", event.target.checked)} required />
            <span>I confirm that the information provided is accurate and that I am authorised to submit this application on behalf of the named organisation, where applicable.</span>
          </label>
          <p>We use these details to review your organiser application and contact you about its status. Do not include passwords, bank details or personal identity documents in this form.</p>
        </div>
        <div className="organiser-form-actions">
          <span>All required fields must be completed before submission.</span>
          <button className="button button-primary" type="submit" disabled={submitting}>
            {submitting ? "Submitting application…" : <>Submit application <ArrowRight size={17} /></>}
          </button>
        </div>
      </form>
    </section>
  );
}
