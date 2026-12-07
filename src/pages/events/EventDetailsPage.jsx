import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock,
  ExternalLink,
  Globe2,
  MapPin,
  Share2,
  Users,
} from "lucide-react";
import usePageTitle from "../../hooks/usePageTitle";
import useAsync from "../../hooks/useAsync";
import { eventService, orderService, waitlistService } from "../../services/gateTix";
import { readErrorMessage } from "../../services/api";
import { useAuth } from "../../context/useAuth";
import { EventCard, TicketTierRow } from "../../components/common/EventCard";
import EmptyState from "../../components/common/EmptyState";
import Alert from "../../components/common/Alert";
import Modal from "../../components/common/Modal";
import { TextInput } from "../../components/common/Field";
import PageHeading from "../../components/common/PageHeading";
import {
  categoryLabel,
  formatDateRange,
  formatEventDate,
  formatMoney,
  formatTimeRange,
  isEventPast,
  joinPlaces,
} from "../../utils/format";
import { loadAllEvents } from "../../utils/events";
import { categoryImage, eventAlt, eventImage } from "../../utils/eventMedia";

export default function EventDetailsPage() {
  usePageTitle("Event details");
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, user } = useAuth();
  const referralCode = searchParams.get("ref")?.trim();

  const [selectedTierId, setSelectedTierId] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [registrationAnswers, setRegistrationAnswers] = useState([{}]);
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [waitlistTierId, setWaitlistTierId] = useState(null);
  const [waitlistForm, setWaitlistForm] = useState({ name: "", email: "" });
  const [waitlistStatus, setWaitlistStatus] = useState(null);
  const [actionError, setActionError] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const loader = useCallback(() => eventService.detail(eventId), [eventId]);
  const { data: event, loading, error, reload } = useAsync(loader, [eventId]);

  const relatedLoader = useCallback(async () => {
    const all = await loadAllEvents();
    return (all.items || []).filter((item) => item.id !== Number(eventId)).slice(0, 4);
  }, [eventId]);
  const { data: related } = useAsync(relatedLoader, [eventId], { immediate: true });

  const selectedTier = useMemo(
    () => event?.tiers?.find((tier) => tier.id === selectedTierId) || null,
    [event, selectedTierId],
  );

  const totalMinor = selectedTier ? selectedTier.price_minor * quantity : 0;
  const registrationFields = event?.registration_fields || [];

  useEffect(() => {
    setRegistrationAnswers((current) =>
      Array.from({ length: quantity }, (_, index) => current[index] || {})
    );
  }, [quantity]);

  useEffect(() => {
    setImageFailed(false);
  }, [event?.id]);

  function updateRegistrationAnswer(attendeeIndex, fieldId, value) {
    setRegistrationAnswers((current) => {
      const next = Array.from({ length: quantity }, (_, index) => current[index] || {});
      next[attendeeIndex] = { ...next[attendeeIndex], [fieldId]: value };
      return next;
    });
  }
  const past = event ? isEventPast(event.starts_at, event.ends_at) : false;
  const external = Boolean(event?.is_external);
  const tiers = event?.tiers || [];
  const soldOutAll = tiers.length > 0 && tiers.every((tier) => tier.remaining <= 0);
  const image = event ? eventImage(event, 1600) : null;
  const externalAction = /^free\b/i.test(event?.price_note || "")
    ? "Register with Organiser"
    : /package/i.test(event?.price_note || "")
      ? "View Packages"
      : "View Event Details";

  async function handleCheckout() {
    setActionError("");
    if (!selectedTier) {
      setActionError("Select a ticket tier first.");
      return;
    }
    if (!isAuthenticated) {
      const next = `/events/${eventId}${window.location.search}`;
      navigate(`/login?next=${encodeURIComponent(next)}`);
      return;
    }
    setCheckingOut(true);
    try {
      const order = await orderService.create({
        tier_id: selectedTier.id,
        quantity,
        ...(registrationFields.length
          ? { registration_answers: registrationAnswers.slice(0, quantity) }
          : {}),
        ...(referralCode ? { referral_code: referralCode } : {}),
      });
      if (order.status === "paid") {
        navigate(`/my-tickets?order=${order.id}`);
        return;
      }
      navigate(`/checkout/${order.id}`);
    } catch (err) {
      setActionError(readErrorMessage(err));
    } finally {
      setCheckingOut(false);
    }
  }

  async function handleWaitlistSubmit(eventSubmit) {
    eventSubmit.preventDefault();
    setWaitlistStatus(null);
    try {
      await waitlistService.join(event.id, {
        tier_id: waitlistTierId,
        name: waitlistForm.name || user?.name,
        email: waitlistForm.email || user?.email,
      });
      setWaitlistStatus("success");
    } catch (err) {
      setWaitlistStatus(readErrorMessage(err));
    }
  }

  function openWaitlist(tier) {
    setWaitlistTierId(tier.id);
    setWaitlistForm({ name: user?.name || "", email: user?.email || "" });
    setWaitlistStatus(null);
    setWaitlistOpen(true);
  }

  function shareEvent() {
    const payload = { title: event?.title, url: window.location.href };
    if (navigator.share) {
      navigator.share(payload).catch(() => {});
      return;
    }
    navigator.clipboard?.writeText(window.location.href);
  }

  if (loading) {
    return (
      <section className="container section">
        <PageHeading title="Loading event…" />
        <div className="event-detail-skeleton" aria-busy="true">
          <span className="skeleton" />
          <div>
            <span className="skeleton skeleton-line w-60" />
            <span className="skeleton skeleton-line w-40" />
            <span className="skeleton skeleton-line w-80" />
          </div>
        </div>
      </section>
    );
  }

  if (error || !event) {
    return (
      <section className="container section">
        <Link to="/events" className="home-text-link">
          <ArrowLeft size={14} /> Back to events
        </Link>
        <EmptyState
          title="Event not found"
          description={error?.userMessage || "This event may have been removed or is not published."}
          action={
            <button type="button" className="button button-ghost" onClick={() => reload()}>
              Retry
            </button>
          }
        />
      </section>
    );
  }

  return (
    <>
      <section className="container section event-detail">
        <Link to={past ? "/events?period=past" : "/events"} className="home-text-link back-link">
          <ArrowLeft size={14} /> {past ? "Back to archive" : "Back to events"}
        </Link>

        <div className="event-detail-hero">
          <div className="event-detail-media">
            <img
              src={imageFailed ? categoryImage(event.category, event.id, 1600) : image.src}
              alt={imageFailed ? `${event.title || "Event"} — illustrative event photo` : eventAlt(event)}
              onError={() => setImageFailed(true)}
            />
            <span className="event-detail-photo-credit">
              {image.illustrative || imageFailed
                ? "Illustrative image"
                : event.flyer_credit || "Official event artwork"}
            </span>
          </div>

          <div className="event-detail-copy">
            <div className="event-detail-badges">
              <span className="event-detail-category">
                <CalendarDays size={12} /> {categoryLabel(event.category)}
              </span>
              {event.event_format && event.event_format !== "physical" && (
                <span className="event-detail-category">
                  <Globe2 size={12} /> {event.event_format === "online" ? "Online" : "Hybrid"}
                </span>
              )}
              {external && (
                <span className="event-detail-category">
                  <ExternalLink size={12} /> External listing
                </span>
              )}
              {external && event.verification_status === "needs_verification" && (
                <span className="event-detail-category is-warning">Details being verified</span>
              )}
              {past && <span className="event-detail-category is-muted">Past event</span>}
            </div>

            <h1>{event.title}</h1>
            <p className="event-organiser">
              {external
                ? `Listed from ${event.source_name || "the organiser"}`
                : `Hosted by ${event.organiser_name || `Organiser #${event.organiser_id}`}`}
            </p>

            <div className="event-detail-meta">
              <span>
                <CalendarDays size={15} /> {formatDateRange(event.starts_at, event.ends_at)}
              </span>
              <span>
                <Clock size={15} />{" "}
                {event.time_tbc
                  ? "Start time to be confirmed"
                  : formatTimeRange(event.starts_at, event.ends_at)}
              </span>
              <span>
                <MapPin size={15} />{" "}
                {joinPlaces(event.venue, event.city, event.state)}
              </span>
            </div>

            {event.short_description && <p className="event-short-description">{event.short_description}</p>}
            <p className="event-description">{event.description}</p>
            {(event.highlights || []).length > 0 && (
              <div className="event-highlights">
                <h3>Event highlights</h3>
                <ul>{event.highlights.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
            )}
            {event.instructions && (
              <div className="event-instructions">
                <h3>Important instructions</h3>
                <p>{event.instructions}</p>
              </div>
            )}
            {(event.contact_name || event.contact_email || event.contact_phone) && (
              <div className="event-contact">
                <h3>Event contact</h3>
                {event.contact_name && <p>{event.contact_name}</p>}
                {event.contact_email && <p><a href={`mailto:${event.contact_email}`}>{event.contact_email}</a></p>}
                {event.contact_phone && <p><a href={`tel:${event.contact_phone}`}>{event.contact_phone}</a></p>}
              </div>
            )}

            {actionError && <Alert tone="error">{actionError}</Alert>}

            {external ? (
              <div className="event-external-card">
                <div>
                  <span className="event-external-eyebrow">REGISTRATION</span>
                  <strong>
                    {event.price_note ||
                      (event.external_url
                        ? "Tickets and registration are handled by the organiser."
                        : "Registration details are being confirmed.")}
                  </strong>
                  <p>
                    Tickets and registration are handled by the organiser. GateTix is listing
                    this event for discovery only and does not issue tickets or entry passes for
                    external events.
                  </p>
                </div>
                {event.external_url && !past && (
                  <a
                    className="button button-primary"
                    href={event.external_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {externalAction} <ExternalLink size={15} />
                  </a>
                )}
                {event.external_url && past && (
                  <a
                    className="button button-ghost"
                    href={event.external_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View organiser archive <ExternalLink size={15} />
                  </a>
                )}
                {event.source_url && event.source_url !== event.external_url && (
                  <a className="text-link" href={event.source_url} target="_blank" rel="noreferrer">
                    View original listing
                  </a>
                )}
                <small>
                  Source: {event.source_name || "organiser"} · Listed{" "}
                  {event.last_verified_at
                    ? formatEventDate(event.last_verified_at)
                    : "for discovery"}
                </small>
              </div>
            ) : (
              <div className="event-booking">
                <h2>{past ? "Ticketing closed" : "Choose your ticket"}</h2>

                {past ? (
                  <p className="muted">This event has already taken place.</p>
                ) : tiers.length === 0 ? (
                  <p className="muted">
                    Ticket tiers for this event have not been published yet. Check back soon.
                  </p>
                ) : (
                  <>
                    <div className="tier-list">
                      {tiers.map((tier) => (
                        <TicketTierRow
                          key={tier.id}
                          tier={tier}
                          currency={event.currency}
                          selected={selectedTierId === tier.id}
                          quantity={selectedTierId === tier.id ? quantity : 1}
                          onSelect={() => {
                            setSelectedTierId(tier.id);
                            setQuantity(1);
                            setRegistrationAnswers([{}]);
                          }}
                          onQuantityChange={setQuantity}
                        />
                      ))}
                    </div>

                    {selectedTier && registrationFields.length > 0 && (
                      <section className="panel" style={{ marginTop: 18 }}>
                        <h3>Attendee registration details</h3>
                        <p className="muted">Complete a separate form for each of the {quantity} ticket{quantity === 1 ? "" : "s"}.</p>
                        {!isAuthenticated ? (
                          <Alert tone="info">
                            Sign in before entering attendee details.{" "}
                            <Link to={`/login?next=${encodeURIComponent(`/events/${eventId}${window.location.search}`)}`} className="text-link">
                              Sign in to continue
                            </Link>
                          </Alert>
                        ) : (
                          <div className="form-grid">
                            {registrationAnswers.map((answers, attendeeIndex) => (
                              <div className="panel" key={attendeeIndex}>
                                <h4>Ticket {attendeeIndex + 1}</h4>
                                {registrationFields.map((field) => {
                                  const value = answers[field.id] ?? (field.type === "multiple_choice" ? [] : "");
                                  const fieldKey = `${attendeeIndex}-${field.id}`;
                                  return (
                                    <div className="field" key={field.id}>
                                      <label htmlFor={fieldKey}>
                                        {field.label}{field.required ? <span className="required-mark"> *</span> : ""}
                                      </label>
                                      {field.help_text && <p className="field-hint">{field.help_text}</p>}
                                      {field.type === "long_text" ? (
                                        <textarea id={fieldKey} rows={3} maxLength={2000} required={field.required} value={value} onChange={(e) => updateRegistrationAnswer(attendeeIndex, field.id, e.target.value)} />
                                      ) : field.type === "dropdown" ? (
                                        <select id={fieldKey} required={field.required} value={value} onChange={(e) => updateRegistrationAnswer(attendeeIndex, field.id, e.target.value)}>
                                          <option value="">Select an option</option>
                                          {(field.options || []).map((option) => <option value={option} key={option}>{option}</option>)}
                                        </select>
                                      ) : field.type === "multiple_choice" ? (
                                        <div style={{ display: "grid", gap: 8 }}>
                                          {(field.options || []).map((option) => (
                                            <label className="checkbox-row" key={option}>
                                              <input
                                                type="checkbox"
                                                checked={value.includes(option)}
                                                onChange={(e) => {
                                                  const next = e.target.checked
                                                    ? [...value, option]
                                                    : value.filter((selected) => selected !== option);
                                                  updateRegistrationAnswer(attendeeIndex, field.id, next);
                                                }}
                                              />
                                              {option}
                                            </label>
                                          ))}
                                          {field.required && value.length === 0 && <small className="muted">Choose at least one option.</small>}
                                        </div>
                                      ) : (
                                        <input
                                          id={fieldKey}
                                          type={field.type === "short_text" ? "text" : field.type === "phone" ? "tel" : field.type}
                                          maxLength={field.type === "short_text" ? 200 : undefined}
                                          required={field.required}
                                          value={value}
                                          onChange={(e) => updateRegistrationAnswer(
                                            attendeeIndex,
                                            field.id,
                                            field.type === "number" && e.target.value !== ""
                                              ? Number(e.target.value)
                                              : e.target.value
                                          )}
                                        />
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    )}

                    {selectedTier && (
                      <div className="booking-summary">
                        <div>
                          <span className="muted">Selected</span>
                          <strong>
                            {selectedTier.name} × {quantity}
                          </strong>
                        </div>
                        <div>
                          <span className="muted">Total</span>
                          <strong>{formatMoney(totalMinor, event.currency)}</strong>
                        </div>
                        <button
                          type="button"
                          className="button button-primary button-full"
                          onClick={handleCheckout}
                          disabled={checkingOut}
                        >
                          {checkingOut
                            ? "Preparing checkout…"
                            : selectedTier.price_minor === 0
                              ? "Get free ticket"
                              : "Continue to checkout"}
                        </button>
                      </div>
                    )}

                    {!selectedTier && soldOutAll && (
                      <p className="muted">All tiers are currently sold out.</p>
                    )}

                    {soldOutAll && tiers[0] && (
                      <button
                        type="button"
                        className="button button-ghost"
                        onClick={() => openWaitlist(tiers[0])}
                      >
                        <Users size={16} /> Join waitlist
                      </button>
                    )}
                  </>
                )}
              </div>
            )}

            <div className="event-policy">
              <h3>Good to know</h3>
              <ul>
                {external ? (
                  <>
                    <li>This is a third-party event; registration happens on the organiser's site.</li>
                    <li>GateTix does not issue tickets or QR passes for external listings.</li>
                    <li>Confirm the schedule and access details with the organiser before travelling.</li>
                  </>
                ) : (
                  <>
                    <li>Tickets are issued only after the backend verifies your payment.</li>
                    <li>Refunds can be requested until 48 hours before the event starts.</li>
                    <li>Bring your QR ticket (in My Tickets) to the gate.</li>
                  </>
                )}
              </ul>
              <div className="event-policy-actions">
                <a
                  className="home-text-link"
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${event.venue}, ${event.city}`,
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MapPin size={14} /> Open in Google Maps
                </a>
                <button type="button" className="button button-subtle button-small" onClick={shareEvent}>
                  <Share2 size={14} /> Share event
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {!external && (event.gallery_urls || []).length > 0 && (
        <section className="container section" aria-label="More event photos">
          <div className="home-section-head"><div><span className="section-kicker">EVENT PHOTOS</span><h2>More from this event</h2></div></div>
          <div className="event-grid">
            {event.gallery_urls.map((url, index) => (
              <figure className="event-card" key={url} style={{ margin: 0 }}>
                <img src={url} alt={`${event.title} photo ${index + 1}`} loading="lazy" style={{ display: "block", width: "100%", aspectRatio: "16 / 10", objectFit: "cover" }} />
              </figure>
            ))}
          </div>
        </section>
      )}

      {related && related.length > 0 && (
        <section className="container section">
          <div className="home-section-head">
            <div>
              <span className="section-kicker">KEEP EXPLORING</span>
              <h2>You might also like</h2>
            </div>
            <Link to="/events" className="home-text-link">
              All events <ArrowRight size={14} />
            </Link>
          </div>
          <div className="event-grid">
            {related.map((item) => (
              <EventCard event={item} key={item.id} />
            ))}
          </div>
        </section>
      )}

      <Modal
        open={waitlistOpen}
        onClose={() => setWaitlistOpen(false)}
        title="Join the waitlist"
        footer={
          <button type="submit" form="waitlist-form" className="button button-primary">
            Join waitlist
          </button>
        }
      >
        <form id="waitlist-form" onSubmit={handleWaitlistSubmit}>
          <TextInput
            label="Name"
            value={waitlistForm.name}
            onChange={(e) => setWaitlistForm((f) => ({ ...f, name: e.target.value }))}
            required
          />
          <TextInput
            label="Email"
            type="email"
            value={waitlistForm.email}
            onChange={(e) => setWaitlistForm((f) => ({ ...f, email: e.target.value }))}
            required
          />
          {waitlistStatus && waitlistStatus !== "success" && (
            <Alert tone="error">{waitlistStatus}</Alert>
          )}
          {waitlistStatus === "success" && (
            <Alert tone="success">You're on the waitlist. We'll email you when a seat opens.</Alert>
          )}
        </form>
      </Modal>
    </>
  );
}
