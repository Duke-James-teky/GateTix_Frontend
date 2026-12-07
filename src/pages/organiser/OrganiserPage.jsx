import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Rocket,
  Eye,
  EyeOff,
  XCircle,
  Ticket,
  CalendarDays,
  MapPin,
  Users,
  BarChart3,
  Download,
  UserPlus,
  RefreshCw,
} from "lucide-react";
import usePageTitle from "../../hooks/usePageTitle";
import useAsync from "../../hooks/useAsync";
import { eventService, tierService, organiserService, insightService, request } from "../../services/gateTix";
import { endpoints } from "../../services/endpoints";
import { readErrorMessage } from "../../services/api";
import { useAuth } from "../../context/useAuth";
import PageHeading from "../../components/common/PageHeading";
import EmptyState from "../../components/common/EmptyState";
import Alert from "../../components/common/Alert";
import { TextInput, TextareaInput, SelectInput } from "../../components/common/Field";
import { formatEventDate, formatMoney, EVENT_CATEGORIES, EVENT_TYPES, formatMajorToMinor, minorToMajorInput } from "../../utils/format";
import { eventImage } from "../../utils/eventMedia";
import PosterUploader from "../../components/common/PosterUploader";

const EMPTY_EVENT_FORM = {
  title: "",
  short_description: "",
  description: "",
  venue: "",
  city: "",
  category: "music",
  event_type: "other",
  subcategory: "",
  currency: "NGN",
  state: "Rivers",
  event_format: "physical",
  contact_name: "",
  contact_email: "",
  contact_phone: "",
  highlights: "",
  instructions: "",
  registration_fields: [],
  starts_at: "",
  ends_at: "",
  visibility: "public",
};

const REGISTRATION_FIELD_TYPES = [
  ["short_text", "Short text"],
  ["long_text", "Long text"],
  ["email", "Email"],
  ["phone", "Phone number"],
  ["number", "Number"],
  ["date", "Date"],
  ["dropdown", "Dropdown"],
  ["multiple_choice", "Multiple choice"],
];

function optionsForField(field) {
  return ["dropdown", "multiple_choice"].includes(field.type)
    ? (field.options || []).join("\\n")
    : "";
}

function toLocalDateTimeInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

export default function OrganiserPage() {
  usePageTitle("Organiser studio");
  const { user } = useAuth();
  const [tab, setTab] = useState("events");
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const appLoader = useCallback(() => organiserService.myApplication().catch(() => null), []);
  const { data: application } = useAsync(appLoader, []);

  const eventsLoader = useCallback(() => eventService.mine({ page: 1, size: 50 }), []);
  const { data: eventsData, reload: reloadEvents } = useAsync(eventsLoader, []);
  const events = eventsData?.items || [];
  const publishedCount = events.filter((item) => item.status === "published").length;
  const draftCount = events.filter((item) => item.status === "draft").length;


  const insightsLoader = useCallback(() => insightService.organiser(), []);
  const { data: insights, loading: insightsLoading, reload: reloadInsights } = useAsync(insightsLoader, []);

  const approvedPromotersLoader = useCallback(
    () => request({ method: "get", url: endpoints.promoters.approved }),
    [],
  );
  const { data: approvedPromotersData } = useAsync(approvedPromotersLoader, []);
  const approvedPromoters = Array.isArray(approvedPromotersData) ? approvedPromotersData : [];



  const manageLoader = useCallback(
    () => (selectedEventId ? eventService.manage(selectedEventId) : Promise.resolve(null)),
    [selectedEventId],
  );
  const { data: managedEvent, reload: reloadManaged } = useAsync(manageLoader, [selectedEventId]);

  const ordersLoader = useCallback(
    () => (selectedEventId ? eventService.orders(selectedEventId, { page: 1, size: 100 }) : Promise.resolve(null)),
    [selectedEventId],
  );
  const { data: ordersData } = useAsync(ordersLoader, [selectedEventId]);
  const orders = ordersData?.items || [];

  const reportLoader = useCallback(
    () => selectedEventId ? eventService.report(selectedEventId) : Promise.resolve(null),
    [selectedEventId],
  );
  const { data: eventReport, loading: reportLoading, reload: reloadReport } = useAsync(reportLoader, [selectedEventId]);

  const announcementsLoader = useCallback(
    () => selectedEventId ? eventService.announcements(selectedEventId) : Promise.resolve([]),
    [selectedEventId],
  );
  const { data: announcementData, reload: reloadAnnouncements } = useAsync(announcementsLoader, [selectedEventId]);
  const eventAnnouncements = Array.isArray(announcementData) ? announcementData : announcementData?.items || [];


  const promoterLinksLoader = useCallback(
    () => selectedEventId
      ? request({ method: "get", url: endpoints.promoters.eventLinks(selectedEventId) })
      : Promise.resolve([]),
    [selectedEventId],
  );
  const { data: promoterLinksData, reload: reloadPromoterLinks } = useAsync(promoterLinksLoader, [selectedEventId]);
  const promoterLinks = Array.isArray(promoterLinksData) ? promoterLinksData : [];

  const promoterPerformanceLoader = useCallback(
    () => selectedEventId
      ? request({ method: "get", url: endpoints.promoters.eventPerformance(selectedEventId) })
      : Promise.resolve(null),
    [selectedEventId],
  );
  const { data: promoterPerformance, reload: reloadPromoterPerformance } = useAsync(promoterPerformanceLoader, [selectedEventId]);

  // Create event form state
  const [createForm, setCreateForm] = useState(() => ({ ...EMPTY_EVENT_FORM }));
  const [registrationDraft, setRegistrationDraft] = useState({
    label: "",
    type: "short_text",
    required: false,
    options: "",
    help_text: "",
  });
  const [creating, setCreating] = useState(false);
  const [editingEvent, setEditingEvent] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [promoterDraft, setPromoterDraft] = useState({
    promoter_id: "",
    commission_percent: "5",
    code: "",
  });
  const [creatingPromoterLink, setCreatingPromoterLink] = useState(false);
  const [announcementDraft, setAnnouncementDraft] = useState({ title: "", body: "" });
  const [sendingAnnouncement, setSendingAnnouncement] = useState(false);

  function addRegistrationField() {
    const label = registrationDraft.label.trim();
    if (label.length < 2) {
      setError("Enter a question label with at least two characters.");
      return;
    }
    const isChoice = ["dropdown", "multiple_choice"].includes(registrationDraft.type);
    const options = isChoice
      ? registrationDraft.options.split(/\\r?\\n/).map((item) => item.trim()).filter(Boolean)
      : [];
    if (isChoice && options.length < 2) {
      setError("Choice questions need at least two options, one per line.");
      return;
    }

    const base = label.toLowerCase().normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    const safeBase = /^[a-z]/.test(base) ? base : `field_${base || "question"}`;
    let id = safeBase.slice(0, 50);
    let suffix = 2;
    while (createForm.registration_fields.some((field) => field.id === id)) {
      id = `${safeBase.slice(0, 46)}_${suffix}`;
      suffix += 1;
    }

    setCreateForm((current) => ({
      ...current,
      registration_fields: [...current.registration_fields, {
        id,
        label,
        type: registrationDraft.type,
        required: registrationDraft.required,
        options,
        ...(registrationDraft.help_text.trim() ? { help_text: registrationDraft.help_text.trim() } : {}),
      }],
    }));
    setRegistrationDraft({ label: "", type: "short_text", required: false, options: "", help_text: "" });
    setError("");
  }

  function updateRegistrationField(index, patch) {
    setCreateForm((current) => ({
      ...current,
      registration_fields: current.registration_fields.map((field, fieldIndex) =>
        fieldIndex === index ? { ...field, ...patch } : field
      ),
    }));
  }

  function moveRegistrationField(index, direction) {
    setCreateForm((current) => {
      const fields = [...current.registration_fields];
      const target = index + direction;
      if (target < 0 || target >= fields.length) return current;
      [fields[index], fields[target]] = [fields[target], fields[index]];
      return { ...current, registration_fields: fields };
    });
  }

  function removeRegistrationField(index) {
    setCreateForm((current) => ({
      ...current,
      registration_fields: current.registration_fields.filter((_, fieldIndex) => fieldIndex !== index),
    }));
  }

  async function handleCreate(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setCreating(true);
    try {
      const payload = {
        ...createForm,
        highlights: createForm.highlights.split(/\\r?\\n/).map((item) => item.trim()).filter(Boolean),
        starts_at: new Date(createForm.starts_at).toISOString(),
        ends_at: new Date(createForm.ends_at).toISOString(),
      };
      const created = await eventService.create(payload);
      setSuccess(`Event "${created.title}" created as draft.`);
      setCreateForm({ ...EMPTY_EVENT_FORM });
      setRegistrationDraft({ label: "", type: "short_text", required: false, options: "", help_text: "" });
      reloadEvents();
      setSelectedEventId(created.id);
      setTab("manage");
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setCreating(false);
    }
  }

  function beginEventEdit() {
    if (!managedEvent) return;
    setError("");
    setSuccess("");
    setCreateForm({
      ...EMPTY_EVENT_FORM,
      ...managedEvent,
      highlights: (managedEvent.highlights || []).join("\n"),
      registration_fields: (managedEvent.registration_fields || []).map((field) => ({
        ...field,
        options: field.options || [],
      })),
      starts_at: toLocalDateTimeInput(managedEvent.starts_at),
      ends_at: toLocalDateTimeInput(managedEvent.ends_at),
    });
    setEditingEvent(true);
    setTab("create");
  }

  async function handleSaveEvent(event) {
    event.preventDefault();
    if (!selectedEventId) return;
    setError("");
    setSuccess("");
    setCreating(true);
    try {
      const payload = {
        ...createForm,
        highlights: createForm.highlights.split(/\\r?\\n/).map((item) => item.trim()).filter(Boolean),
        starts_at: new Date(createForm.starts_at).toISOString(),
        ends_at: new Date(createForm.ends_at).toISOString(),
      };
      const updated = await eventService.update(selectedEventId, payload);
      setEditingEvent(false);
      setSuccess(`Event "${updated.title}" updated successfully.`);
      setTab("manage");
      await Promise.all([reloadEvents(), reloadManaged(), reloadInsights()]);
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setCreating(false);
    }
  }

  async function handlePublish() {
    if (!selectedEventId) return;
    try {
      await eventService.publish(selectedEventId);
      setSuccess("Event published.");
      reloadEvents();
      reloadManaged();
      reloadInsights();
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  async function handleUnpublish() {
    if (!selectedEventId) return;
    try {
      await eventService.unpublish(selectedEventId);
      setSuccess("Event unpublished.");
      reloadEvents();
      reloadManaged();
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  async function handleCancel() {
    if (!selectedEventId) return;
    if (!window.confirm("Cancel this event and refund all paid orders?")) return;
    try {
      await eventService.cancel(selectedEventId);
      setSuccess("Event cancelled.");
      reloadEvents();
      reloadManaged();
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  // Tier form
  const [tierForm, setTierForm] = useState({
    name: "",
    price_major: "0",
    description: "",
    benefits: "",
    quantity: 10,
    sales_start: "",
    sales_end: "",
    max_per_order: 5,
    is_active: true,
  });
  const [creatingTier, setCreatingTier] = useState(false);
  const [editingTierId, setEditingTierId] = useState(null);
  const [tierEditForm, setTierEditForm] = useState(null);
  const [savingTierEdit, setSavingTierEdit] = useState(false);

  function beginTierEdit(tier) {
    setError("");
    setTierEditForm({
      name: tier.name,
      price_major: minorToMajorInput(tier.price_minor, managedEvent.currency),
      description: tier.description || "",
      benefits: (tier.benefits || []).join("\\n"),
      quantity: String(tier.quantity),
      sales_start: toLocalDateTimeInput(tier.sales_start),
      sales_end: toLocalDateTimeInput(tier.sales_end),
      max_per_order: String(tier.max_per_order),
      is_active: Boolean(tier.is_active),
    });
    setEditingTierId(tier.id);
  }

  async function handleUpdateTier(event) {
    event.preventDefault();
    if (!editingTierId || !tierEditForm) return;
    setError("");
    setSuccess("");
    setSavingTierEdit(true);
    try {
      const priceMinor = formatMajorToMinor(tierEditForm.price_major, managedEvent.currency);
      if (priceMinor === null) throw new Error("Enter a valid ticket price.");
      await tierService.update(editingTierId, {
        name: tierEditForm.name,
        description: tierEditForm.description,
        benefits: tierEditForm.benefits.split(/\\r?\\n/).map((item) => item.trim()).filter(Boolean),
        price_minor: priceMinor,
        quantity: Number(tierEditForm.quantity),
        max_per_order: Number(tierEditForm.max_per_order),
        sales_start: new Date(tierEditForm.sales_start).toISOString(),
        sales_end: new Date(tierEditForm.sales_end).toISOString(),
        is_active: tierEditForm.is_active,
      });
      setEditingTierId(null);
      setTierEditForm(null);
      setSuccess("Ticket tier updated.");
      await reloadManaged();
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setSavingTierEdit(false);
    }
  }

  async function handleCreateTier(event) {
    event.preventDefault();
    if (!selectedEventId) return;
    setError("");
    setSuccess("");
    setCreatingTier(true);
    try {
      const benefits = tierForm.benefits.split(/\\r?\\n/).map((item) => item.trim()).filter(Boolean);
      const priceMinor = formatMajorToMinor(tierForm.price_major, managedEvent.currency);
      if (priceMinor === null) throw new Error("Enter a valid ticket price.");
      await tierService.create(selectedEventId, {
        name: tierForm.name,
        description: tierForm.description,
        price_minor: priceMinor,
        benefits,
        quantity: Number(tierForm.quantity),
        max_per_order: Number(tierForm.max_per_order),
        sales_start: new Date(tierForm.sales_start).toISOString(),
        sales_end: new Date(tierForm.sales_end).toISOString(),
        is_active: tierForm.is_active,
      });
      setSuccess("Tier added.");
      setTierForm({ name: "", price_major: "0", description: "", benefits: "", quantity: 10, sales_start: "", sales_end: "", max_per_order: 5, is_active: true });
      reloadManaged();
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setCreatingTier(false);
    }
  }

  async function handleSendAnnouncement(event) {
    event.preventDefault();
    if (!selectedEventId) return;
    setError("");
    setSuccess("");
    setSendingAnnouncement(true);
    try {
      const result = await eventService.sendAnnouncement(selectedEventId, announcementDraft);
      setAnnouncementDraft({ title: "", body: "" });
      setSuccess(`Announcement sent to ${result.recipient_count} registered account(s); ${result.email_recipient_count || 0} opted-in email(s) queued.`);
      await reloadAnnouncements();
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setSendingAnnouncement(false);
    }
  }

  async function handleCreatePromoterLink(event) {
    event.preventDefault();
    if (!selectedEventId) return;
    setError("");
    setSuccess("");
    setCreatingPromoterLink(true);
    try {
      const commissionPercent = Number(promoterDraft.commission_percent);
      if (!Number.isFinite(commissionPercent) || commissionPercent < 0 || commissionPercent > 100) {
        throw new Error("Commission must be between 0 and 100 percent.");
      }
      await request({
        method: "post",
        url: endpoints.promoters.eventLinks(selectedEventId),
        data: {
          promoter_id: Number(promoterDraft.promoter_id),
          commission_bps: Math.round(commissionPercent * 100),
          ...(promoterDraft.code.trim() ? { code: promoterDraft.code.trim() } : {}),
        },
      });
      setPromoterDraft({ promoter_id: "", commission_percent: "5", code: "" });
      setSuccess("Promoter referral link created.");
      await Promise.all([reloadPromoterLinks(), reloadPromoterPerformance()]);
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setCreatingPromoterLink(false);
    }
  }

  async function handleTogglePromoterLink(link) {
    setError("");
    setSuccess("");
    try {
      await request({
        method: "patch",
        url: link.is_active ? endpoints.promoters.deactivate(link.id) : endpoints.promoters.activate(link.id),
      });
      setSuccess(link.is_active ? "Promoter link deactivated." : "Promoter link reactivated.");
      await Promise.all([reloadPromoterLinks(), reloadPromoterPerformance()]);
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  async function handleExportOrders() {
    if (!selectedEventId) return;
    setExporting(true);
    setError("");
    try {
      const pageSize = 100;
      const firstPage = await eventService.orders(selectedEventId, { page: 1, size: pageSize });
      const allOrders = [...(firstPage.items || [])];
      const totalPages = Math.ceil(Number(firstPage.total || allOrders.length) / pageSize);
      for (let page = 2; page <= totalPages; page += 1) {
        const nextPage = await eventService.orders(selectedEventId, { page, size: pageSize });
        allOrders.push(...(nextPage.items || []));
      }

      const columns = [
        "Order ID", "Event", "Attendee name", "Attendee email", "Ticket type",
        "Quantity", "Ticket subtotal (minor units)", "GateTix fee (minor units)",
        "Processing fee (minor units)", "Buyer total (minor units)", "Currency",
        "Order status", "Payment provider", "Payment reference", "Payment status",
        "Registration answers", "Ticket codes", "Ticket statuses", "Checked in at",
      ];
      const quote = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
      const rows = allOrders.map((order) => [
        order.id,
        managedEvent?.title || "",
        order.attendee_name,
        order.attendee_email,
        order.tier_name,
        order.quantity,
        order.total_minor,
        order.service_fee_minor || 0,
        order.processing_fee_minor || 0,
        order.buyer_total_minor ?? order.total_minor,
        order.currency,
        order.status,
        order.payment_provider || "",
        order.payment_reference || "",
        order.payment_status || "",
        JSON.stringify(order.registration_answers || []),
        (order.tickets || []).map((ticket) => ticket.code).join("; "),
        (order.tickets || []).map((ticket) => ticket.status).join("; "),
        (order.tickets || []).map((ticket) => ticket.checked_in_at || "").join("; "),
      ]);
      const csv = [columns, ...rows].map((row) => row.map(quote).join(",")).join("\r\n");
      const file = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(file);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `gatetix-event-${selectedEventId}-attendees.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
      setSuccess(`Exported ${allOrders.length} event orders and registrations.`);
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setExporting(false);
    }
  }

  async function handlePoster(file) {
    if (!selectedEventId) return;
    await eventService.uploadPoster(selectedEventId, file);
    await Promise.all([reloadManaged(), reloadEvents()]);
    setSuccess("Event artwork updated.");
  }

  async function handleRemovePoster() {
    if (!selectedEventId) return;
    await eventService.removePoster(selectedEventId);
    await Promise.all([reloadManaged(), reloadEvents()]);
    setSuccess("Event artwork removed.");
  }

  async function handleGalleryUpload(file) {
    if (!selectedEventId || !file) return;
    setError("");
    try {
      await eventService.uploadGalleryImage(selectedEventId, file);
      await Promise.all([reloadManaged(), reloadEvents()]);
      setSuccess("Additional event image uploaded.");
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  async function handleGalleryRemove(index) {
    if (!selectedEventId) return;
    if (!window.confirm("Remove this additional event image?")) return;
    setError("");
    try {
      await eventService.removeGalleryImage(selectedEventId, index);
      await Promise.all([reloadManaged(), reloadEvents()]);
      setSuccess("Additional event image removed.");
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  if (!user) {
    return (
      <section className="container section">
        <PageHeading title="Organiser studio" />
        <Alert tone="error">Please log in to access the organiser studio.</Alert>
      </section>
    );
  }

  if (user.role !== "organiser" && user.role !== "admin") {
    return (
      <section className="container section">
        <PageHeading title="Organiser studio" />
        <Alert tone="info">
          You are not an organiser yet.{" "}
          <Link to="/organiser/apply" className="text-link">Apply to become an organiser.</Link>
        </Alert>
        {application && <p className="muted">Application status: {application.status}</p>}
      </section>
    );
  }

  return (
    <section className="container section">
      <PageHeading eyebrow="ORGANISER" title="Organiser studio" description="Manage your events, tickets and sales." />

      {error && <Alert tone="error">{error}</Alert>}
      {success && <Alert tone="success">{success}</Alert>}

      <div className="studio-stats">
        <article className="studio-stat">
          <span className="studio-stat-icon">
            <BarChart3 size={19} />
          </span>
          <div>
            <strong>{events.length}</strong>
            <span>Events created</span>
          </div>
        </article>
        <article className="studio-stat">
          <span className="studio-stat-icon is-green">
            <Eye size={19} />
          </span>
          <div>
            <strong>{publishedCount}</strong>
            <span>Live right now</span>
          </div>
        </article>
        <article className="studio-stat">
          <span className="studio-stat-icon is-amber">
            <Ticket size={19} />
          </span>
          <div>
            <strong>{draftCount}</strong>
            <span>Drafts to finish</span>
          </div>
        </article>
      </div>

      <div className="tab-row">
        <button type="button" className={`tab ${tab === "events" ? "is-active" : ""}`} onClick={() => setTab("events")}>My events</button>
        <button type="button" className={`tab ${tab === "create" ? "is-active" : ""}`} onClick={() => { setEditingEvent(false); setTab("create"); }}>Create event</button>
        <button type="button" className={`tab ${tab === "manage" ? "is-active" : ""}`} onClick={() => setTab("manage")} disabled={!selectedEventId}>Manage</button>
        <button type="button" className={`tab ${tab === "analytics" ? "is-active" : ""}`} onClick={() => setTab("analytics")}>Analytics</button>
      </div>

      {tab === "events" && (
        <>
          {events.length === 0 ? (
            <EmptyState title="No events yet" description="Create your first event to get started." action={<button className="button button-primary" onClick={() => setTab("create")}>Create event</button>} />
          ) : (
            <div className="studio-event-grid">
              {events.map((e) => {
                const image = eventImage(e, 700);
                return (
                  <article className="studio-event-card" key={e.id}>
                    <div className="studio-event-media">
                      <img src={image.src} alt="" loading="lazy" />
                      <span className={`badge badge-${e.status}`}>{e.status}</span>
                    </div>
                    <div className="studio-event-body">
                      <span className="studio-event-date">
                        <CalendarDays size={12} /> {formatEventDate(e.starts_at)}
                      </span>
                      <h3>{e.title}</h3>
                      <p>
                        <MapPin size={12} /> {[e.venue, e.city].filter(Boolean).join(", ")}
                      </p>
                      <div className="studio-event-footer">
                        <span>
                          {e.tickets_remaining === 0
                            ? "Sold out"
                            : e.min_price_minor === 0
                              ? "Free event"
                              : e.min_price_minor
                                ? `From ${formatMoney(e.min_price_minor, e.currency)}`
                                : "No tiers yet"}
                        </span>
                        <button
                          type="button"
                          className="button button-primary button-small"
                          onClick={() => { setSelectedEventId(e.id); setTab("manage"); }}
                        >
                          Manage
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === "create" && (
        <form className="panel form-grid" onSubmit={editingEvent ? handleSaveEvent : handleCreate}>
          <div className="admin-section-header" style={{ gridColumn: "1 / -1" }}>
            <div><h2>{editingEvent ? "Edit your event" : "Create your event"}</h2><p className="muted">{editingEvent ? "Update the event information and registration form. Existing tickets and registrations are preserved." : "Start with the event details. Your event will be saved as a draft until you publish it."}</p></div>
          </div>
          <TextInput label="Event title" required maxLength={200} value={createForm.title} onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })} />
          <TextInput label="Short description" maxLength={280} value={createForm.short_description} onChange={(e) => setCreateForm({ ...createForm, short_description: e.target.value })} />
          <TextareaInput label="Full event description" required rows={5} value={createForm.description} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
          <SelectInput label="Event type" value={createForm.event_type} onChange={(e) => setCreateForm({ ...createForm, event_type: e.target.value })}>
            {EVENT_TYPES.map((type) => <option value={type.value} key={type.value}>{type.label}</option>)}
          </SelectInput>
          <TextInput label="Subcategory (optional)" maxLength={80} value={createForm.subcategory} onChange={(e) => setCreateForm({ ...createForm, subcategory: e.target.value })} />
          <SelectInput label="Category" value={createForm.category} onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}>
            {EVENT_CATEGORIES.map((category) => <option value={category.value} key={category.value}>{category.label}</option>)}
          </SelectInput>
          <SelectInput label="Format" value={createForm.event_format} onChange={(e) => setCreateForm({ ...createForm, event_format: e.target.value })}>
            <option value="physical">In person</option><option value="online">Online</option><option value="hybrid">Hybrid</option>
          </SelectInput>
          <TextInput label="Venue" required maxLength={200} value={createForm.venue} onChange={(e) => setCreateForm({ ...createForm, venue: e.target.value })} />
          <TextInput label="City" required maxLength={100} value={createForm.city} onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })} />
          <TextInput label="State" value={createForm.state} onChange={(e) => setCreateForm({ ...createForm, state: e.target.value })} />
          <SelectInput label="Currency" value={createForm.currency} onChange={(e) => setCreateForm({ ...createForm, currency: e.target.value })}>
            <option value="NGN">NGN</option><option value="USD">USD</option><option value="GBP">GBP</option><option value="EUR">EUR</option>
          </SelectInput>
          <TextInput label="Starts at" type="datetime-local" required value={createForm.starts_at} onChange={(e) => setCreateForm({ ...createForm, starts_at: e.target.value })} />
          <TextInput label="Ends at" type="datetime-local" required value={createForm.ends_at} onChange={(e) => setCreateForm({ ...createForm, ends_at: e.target.value })} />
          <SelectInput label="Visibility" value={createForm.visibility} onChange={(e) => setCreateForm({ ...createForm, visibility: e.target.value })}>
            <option value="public">Public</option><option value="unlisted">Unlisted link</option>
          </SelectInput>

          <div className="panel" style={{ gridColumn: "1 / -1" }}>
            <h3>Event contact and instructions</h3>
            <div className="form-grid">
              <TextInput label="Contact name" value={createForm.contact_name} onChange={(e) => setCreateForm({ ...createForm, contact_name: e.target.value })} />
              <TextInput label="Contact email" type="email" value={createForm.contact_email} onChange={(e) => setCreateForm({ ...createForm, contact_email: e.target.value })} />
              <TextInput label="Contact phone" type="tel" value={createForm.contact_phone} onChange={(e) => setCreateForm({ ...createForm, contact_phone: e.target.value })} />
              <TextareaInput label="Highlights (one per line, up to 8)" rows={3} value={createForm.highlights} onChange={(e) => setCreateForm({ ...createForm, highlights: e.target.value })} />
              <TextareaInput label="Important instructions" rows={4} value={createForm.instructions} onChange={(e) => setCreateForm({ ...createForm, instructions: e.target.value })} />
            </div>
          </div>

          <div className="panel" style={{ gridColumn: "1 / -1" }}>
            <div className="home-section-head">
              <div><span className="section-kicker">OPTIONAL REGISTRATION FORM</span><h3>Attendee questions</h3></div>
              <span className="muted">{createForm.registration_fields.length} / 20 questions</span>
            </div>
            <p className="muted">For free and paid events, collect the information you need from each ticket holder. A separate response is collected for every ticket.</p>
            <div className="form-grid">
              <TextInput label="Question or field label" value={registrationDraft.label} maxLength={100} onChange={(e) => setRegistrationDraft({ ...registrationDraft, label: e.target.value })} />
              <SelectInput label="Field type" value={registrationDraft.type} onChange={(e) => setRegistrationDraft({ ...registrationDraft, type: e.target.value })}>
                {REGISTRATION_FIELD_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </SelectInput>
              {["dropdown", "multiple_choice"].includes(registrationDraft.type) && (
                <TextareaInput label="Options (one per line)" rows={3} value={registrationDraft.options} onChange={(e) => setRegistrationDraft({ ...registrationDraft, options: e.target.value })} />
              )}
              <TextInput label="Helper text (optional)" maxLength={180} value={registrationDraft.help_text} onChange={(e) => setRegistrationDraft({ ...registrationDraft, help_text: e.target.value })} />
              <label className="checkbox-row">
                <input type="checkbox" checked={registrationDraft.required} onChange={(e) => setRegistrationDraft({ ...registrationDraft, required: e.target.checked })} />
                Required question
              </label>
              <button type="button" className="button button-ghost button-small" onClick={addRegistrationField} disabled={createForm.registration_fields.length >= 20}>
                <Plus size={14} /> Add question
              </button>
            </div>
            {createForm.registration_fields.length > 0 && (
              <div className="form-grid" style={{ marginTop: 18 }}>
                <h4>Form questions — edit, reorder or remove</h4>
                {createForm.registration_fields.map((field, index) => (
                  <article className="panel" key={field.id}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                      <strong>Question {index + 1}</strong>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button type="button" className="button button-ghost button-small" aria-label="Move question up" disabled={index === 0} onClick={() => moveRegistrationField(index, -1)}>↑</button>
                        <button type="button" className="button button-ghost button-small" aria-label="Move question down" disabled={index === createForm.registration_fields.length - 1} onClick={() => moveRegistrationField(index, 1)}>↓</button>
                        <button type="button" className="button button-ghost button-small" onClick={() => removeRegistrationField(index)}>Remove</button>
                      </div>
                    </div>
                    <div className="form-grid">
                      <TextInput label="Label" value={field.label} onChange={(e) => updateRegistrationField(index, { label: e.target.value })} />
                      <SelectInput label="Type" value={field.type} onChange={(e) => updateRegistrationField(index, { type: e.target.value, options: ["dropdown", "multiple_choice"].includes(e.target.value) ? field.options : [] })}>
                        {REGISTRATION_FIELD_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </SelectInput>
                      {["dropdown", "multiple_choice"].includes(field.type) && (
                        <TextareaInput label="Options (one per line)" rows={3} value={optionsForField(field)} onChange={(e) => updateRegistrationField(index, { options: e.target.value.split(/\\r?\\n/).map((item) => item.trim()).filter(Boolean) })} />
                      )}
                      <TextInput label="Helper text" value={field.help_text || ""} onChange={(e) => updateRegistrationField(index, { help_text: e.target.value })} />
                      <label className="checkbox-row">
                        <input type="checkbox" checked={field.required} onChange={(e) => updateRegistrationField(index, { required: e.target.checked })} />
                        Required
                      </label>
                    </div>
                    <small className="muted">Field ID: {field.id}</small>
                  </article>
                ))}
                <div className="panel">
                  <h4>Registration form preview</h4>
                  {createForm.registration_fields.map((field) => (
                    <div key={field.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                      <strong>{field.label}{field.required ? " *" : ""}</strong>
                      <p className="muted" style={{ margin: "3px 0" }}>{field.type.replace(/_/g, " ")}{field.options?.length ? ` · ${field.options.join(", ")}` : ""}</p>
                      {field.help_text && <small className="muted">{field.help_text}</small>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <p className="muted" style={{ gridColumn: "1 / -1" }}>{editingEvent ? "Saving these changes will not publish or unpublish your event." : "Your event will be saved as a draft. Add a poster, ticket types or free registration pass, review the event page, then publish when ready."}</p>
          <button className="button button-primary" type="submit" disabled={creating}>
            {creating ? (editingEvent ? "Saving…" : "Creating…") : (editingEvent ? "Save event changes" : <><Plus size={17} /> Create draft event</>)}
          </button>
          {editingEvent && <button type="button" className="button button-ghost" onClick={() => { setEditingEvent(false); setTab("manage"); }}>Cancel editing</button>}
        </form>
      )}

      {tab === "analytics" && (
        <section className="organiser-analytics">
          {insightsLoading ? <p className="muted">Loading organiser analytics…</p> : (
            <>
              <div className="studio-stats">
                <article className="studio-stat"><span className="studio-stat-icon"><BarChart3 size={19}/></span><div><strong>{insights?.totals?.paid_tickets_sold ?? 0}</strong><span>Paid tickets sold</span></div></article>
                <article className="studio-stat"><span className="studio-stat-icon is-amber"><Ticket size={19}/></span><div><strong>{insights?.totals?.free_registrations ?? 0}</strong><span>Free registrations</span></div></article>
                <article className="studio-stat"><span className="studio-stat-icon is-green"><Users size={19}/></span><div><strong>{insights?.totals?.tickets_checked_in ?? 0}</strong><span>Tickets checked in</span></div></article>
                <article className="studio-stat"><span className="studio-stat-icon is-amber"><Ticket size={19}/></span><div><strong>{insights?.totals?.reserved_tickets ?? 0}</strong><span>Tickets reserved</span></div></article>
                <article className="studio-stat"><span className="studio-stat-icon"><CalendarDays size={19}/></span><div><strong>{insights?.totals?.refunded_orders ?? 0}</strong><span>Refunded orders</span></div></article>
              </div>
              <div className="manage-grid">
                <div className="panel">
                  <h3>Revenue by currency</h3>
                  {(insights?.totals?.revenue_by_currency || []).length === 0
                    ? <p className="muted">No verified paid revenue yet.</p>
                    : <div className="notification-list">{insights.totals.revenue_by_currency.map((item) => (
                      <article className="notification-item" key={item.currency}>
                        <span>{item.currency}</span><strong>{formatMoney(item.amount_minor, item.currency)}</strong>
                      </article>
                    ))}</div>}
                  <p className="muted">Currencies are kept separate. Only verified paid orders are counted as revenue.</p>
                </div>
                <div className="panel">
                  <h3>Promoter performance</h3>
                  <p className="muted">{insights?.referrals?.attributed_orders ?? 0} attributed orders · {insights?.referrals?.active_links ?? 0} active links</p>
                  {(insights?.referrals?.commission_by_currency || []).map((item) => (
                    <p key={item.currency}><strong>{formatMoney(item.amount_minor, item.currency)}</strong> <span className="muted">commission recorded · {item.currency}</span></p>
                  ))}
                  <p className="muted">Commission figures may include pending promoter ledger entries; they are not organiser payout totals.</p>
                </div>
              </div>
              <div className="panel">
                <h3>Event performance</h3>
                {(insights?.by_event || []).length === 0 ? <p className="muted">Create an event to start seeing performance.</p> : (
                  <div className="table-wrap"><table className="data-table">
                    <thead><tr><th>Event</th><th>Status</th><th>Paid tickets</th><th>Free registrations</th><th>Total passes</th><th>Checked in</th><th>Paid orders</th><th>Refunded orders</th><th>Revenue</th><th>Manage</th></tr></thead>
                    <tbody>{insights.by_event.map((item) => (
                      <tr key={item.event_id}>
                        <td>{item.title}</td><td>{item.status}</td><td>{item.paid_tickets_sold}</td><td>{item.free_registrations}</td><td>{item.tickets_sold}</td><td>{item.tickets_checked_in}</td><td>{item.paid_orders}</td><td>{item.refunded_orders}</td>
                        <td>{formatMoney(item.revenue_minor, item.currency)}</td>
                        <td><button type="button" className="button button-ghost button-small" onClick={() => { setSelectedEventId(item.event_id); setTab("manage"); }}>Open</button></td>
                      </tr>
                    ))}</tbody>
                  </table></div>
                )}
              </div>
            </>
          )}
        </section>
      )}

      {tab === "manage" && managedEvent && (
        <div className="manage-grid">
          <div className="panel studio-manage-panel">
            <h3>{managedEvent.title}</h3>
            <p className="muted">{managedEvent.venue}, {managedEvent.city}</p>
            <p>Status: <span className={`badge badge-${managedEvent.status}`}>{managedEvent.status}</span></p>
            <button type="button" className="button button-ghost button-small" onClick={beginEventEdit}>
              Edit event details and registration form
            </button>
            <PosterUploader
              imageUrl={managedEvent.poster_url}
              onUpload={handlePoster}
              onRemove={handleRemovePoster}
            />
            <div className="panel" style={{ marginTop: 14 }}>
              <h4>Additional event photos ({(managedEvent.gallery_urls || []).length}/3)</h4>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                {(managedEvent.gallery_urls || []).map((url, index) => (
                  <div key={url} style={{ width: 120 }}>
                    <img src={url} alt={`Event gallery ${index + 1}`} style={{ width: "100%", height: 78, objectFit: "cover", borderRadius: 8 }} />
                    <button type="button" className="button button-ghost button-small" onClick={() => handleGalleryRemove(index)}>Remove</button>
                  </div>
                ))}
              </div>
              {(managedEvent.gallery_urls || []).length < 3 && (
                <label className="field">
                  <span>Add photo (JPEG, PNG or WebP)</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) handleGalleryUpload(file);
                    event.target.value = "";
                  }} />
                </label>
              )}
            </div>
            <div className="studio-actions">
              <Link to={`/events/${managedEvent.id}`} className="button button-ghost button-small">
                <Eye size={15} /> View public page
              </Link>
              <Link to={`/crew/${managedEvent.id}`} className="button button-ghost button-small">
                <Users size={15} /> Event crew
              </Link>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
              {managedEvent.status === "draft" && (
                <button type="button" className="button button-primary button-small" onClick={handlePublish}>
                  <Rocket size={15} /> Publish
                </button>
              )}
              {managedEvent.status === "published" && (
                <button type="button" className="button button-ghost button-small" onClick={handleUnpublish}>
                  <EyeOff size={15} /> Unpublish
                </button>
              )}
              <button type="button" className="button button-ghost button-small" onClick={handleCancel}>
                <XCircle size={15} /> Cancel event
              </button>
            </div>
          </div>

          <div className="panel">
            <h3>Ticket tiers</h3>
            {(managedEvent.tiers || []).length === 0 && <p className="muted">No tiers yet. Add one below.</p>}
            <div className="tier-list">
              {(managedEvent.tiers || []).map((tier) => (
                <div key={tier.id} className="form-grid">
                  <div className="tier-row">
                  <div className="tier-info">
                    <div className="tier-name-row">
                      <Ticket size={16} />
                      <strong>{tier.name}</strong>
                      <span className={`badge ${tier.price_minor === 0 ? "badge-green" : "badge-purple"}`}>
                        {tier.price_minor === 0 ? "Free" : formatMoney(tier.price_minor, managedEvent.currency)}
                      </span>
                    </div>
                    {tier.description && <p className="tier-meta">{tier.description}</p>}
                    {(tier.benefits || []).length > 0 && (
                      <ul className="tier-meta" style={{ margin: "4px 0", paddingLeft: 18 }}>
                        {tier.benefits.map((benefit) => <li key={benefit}>{benefit}</li>)}
                      </ul>
                    )}
                    <p className="tier-meta">{tier.remaining} of {tier.quantity} left · max {tier.max_per_order} per order · {tier.is_active ? "Active" : "Inactive"}</p>
                  </div>
                  <button type="button" className="button button-ghost button-small" onClick={() => beginTierEdit(tier)}>Edit tier</button>
                </div>
                  {editingTierId === tier.id && tierEditForm && (
                    <form className="panel form-grid" onSubmit={handleUpdateTier}>
                      <h4 style={{ gridColumn: "1 / -1", margin: 0 }}>Edit {tier.name}</h4>
                      <TextInput label="Ticket name" required value={tierEditForm.name} onChange={(e) => setTierEditForm({ ...tierEditForm, name: e.target.value })} />
                      <TextareaInput label="Description" rows={2} value={tierEditForm.description} onChange={(e) => setTierEditForm({ ...tierEditForm, description: e.target.value })} />
                      <TextareaInput label="Benefits (one per line)" rows={3} value={tierEditForm.benefits} onChange={(e) => setTierEditForm({ ...tierEditForm, benefits: e.target.value })} />
                      <TextInput label={`Price in ${managedEvent.currency}`} type="number" min="0" step="0.01" required value={tierEditForm.price_major} onChange={(e) => setTierEditForm({ ...tierEditForm, price_major: e.target.value })} />
                      <TextInput label="Total quantity" type="number" min={tier.sold + tier.reserved} required value={tierEditForm.quantity} onChange={(e) => setTierEditForm({ ...tierEditForm, quantity: e.target.value })} />
                      <TextInput label="Maximum per order" type="number" min="1" required value={tierEditForm.max_per_order} onChange={(e) => setTierEditForm({ ...tierEditForm, max_per_order: e.target.value })} />
                      <TextInput label="Sales start" type="datetime-local" required value={tierEditForm.sales_start} onChange={(e) => setTierEditForm({ ...tierEditForm, sales_start: e.target.value })} />
                      <TextInput label="Sales end" type="datetime-local" required value={tierEditForm.sales_end} onChange={(e) => setTierEditForm({ ...tierEditForm, sales_end: e.target.value })} />
                      <label className="checkbox-row"><input type="checkbox" checked={tierEditForm.is_active} onChange={(e) => setTierEditForm({ ...tierEditForm, is_active: e.target.checked })}/> Active for new reservations</label>
                      <div className="studio-actions">
                        <button type="button" className="button button-ghost button-small" onClick={() => { setEditingTierId(null); setTierEditForm(null); }}>Cancel</button>
                        <button className="button button-primary button-small" type="submit" disabled={savingTierEdit}>{savingTierEdit ? "Saving…" : "Save tier changes"}</button>
                      </div>
                      <p className="muted" style={{ gridColumn: "1 / -1" }}>Prices cannot be changed after tickets have been sold or reserved. Capacity cannot be reduced below the number already sold or reserved.</p>
                    </form>
                  )}
                </div>
              ))}
            </div>

            <h4 style={{ marginTop: 16 }}>Add a tier</h4>
            <form className="form-grid" onSubmit={handleCreateTier}>
              <TextInput label="Name" required value={tierForm.name} onChange={(e) => setTierForm({ ...tierForm, name: e.target.value })} />
              <TextareaInput label="Ticket description" rows={2} value={tierForm.description} onChange={(e) => setTierForm({ ...tierForm, description: e.target.value })} />
              <TextareaInput label="Benefits (one per line)" rows={3} value={tierForm.benefits} onChange={(e) => setTierForm({ ...tierForm, benefits: e.target.value })} />
              <TextInput label={`Ticket price in ${managedEvent.currency} (enter 0 for free)`} type="number" min="0" step="0.01" required value={tierForm.price_major} onChange={(e) => setTierForm({ ...tierForm, price_major: e.target.value })} />
              <TextInput label="Quantity" type="number" required value={tierForm.quantity} onChange={(e) => setTierForm({ ...tierForm, quantity: e.target.value })} />
              <TextInput label="Max per order" type="number" required value={tierForm.max_per_order} onChange={(e) => setTierForm({ ...tierForm, max_per_order: e.target.value })} />
              <TextInput label="Sales start" type="datetime-local" required value={tierForm.sales_start} onChange={(e) => setTierForm({ ...tierForm, sales_start: e.target.value })} />
              <TextInput label="Sales end" type="datetime-local" required value={tierForm.sales_end} onChange={(e) => setTierForm({ ...tierForm, sales_end: e.target.value })} />
              <label className="checkbox-row">
                <input type="checkbox" checked={tierForm.is_active} onChange={(e) => setTierForm({ ...tierForm, is_active: e.target.checked })} />
                Make this ticket tier active immediately
              </label>
              <button className="button button-primary button-small" type="submit" disabled={creatingTier}>
                {creatingTier ? "Adding…" : "Add tier"}
              </button>
            </form>
          </div>

          <div className="panel">
            <h3>Event attendance & ticket report</h3>
            {reportLoading ? <p className="muted">Loading event report…</p> : eventReport ? (
              <>
                <div className="studio-stats">
                  <article className="studio-stat"><div><strong>{eventReport.total_sold}</strong><span>Admission passes issued</span></div></article>
                  <article className="studio-stat"><div><strong>{eventReport.total_checked_in}</strong><span>Checked in</span></div></article>
                  <article className="studio-stat"><div><strong>{formatMoney(eventReport.total_revenue_minor, eventReport.currency)}</strong><span>Recorded revenue</span></div></article>
                </div>
                <div className="table-wrap"><table className="data-table">
                  <thead><tr><th>Ticket type</th><th>Sold</th><th>Checked in</th><th>Remaining</th><th>Revenue</th></tr></thead>
                  <tbody>{(eventReport.tiers || []).map((tier) => (
                    <tr key={tier.tier_id}><td>{tier.name}</td><td>{tier.sold}</td><td>{tier.checked_in}</td><td>{tier.remaining}</td><td>{formatMoney(tier.revenue_minor, eventReport.currency)}</td></tr>
                  ))}</tbody>
                </table></div>
              </>
            ) : <p className="muted">No report is available yet.</p>}
            <button type="button" className="button button-ghost button-small" onClick={() => { reloadReport(); reloadInsights(); }}>
              <RefreshCw size={14}/> Refresh report
            </button>
          </div>

          <div className="panel">
            <h3>Communicate with registered attendees</h3>
            <p className="muted">Send an in-app announcement to all confirmed registrants. Email updates are queued only for attendees who have opted in through their account Settings.</p>
            <form className="form-grid" onSubmit={handleSendAnnouncement}>
              <TextInput
                label="Announcement title"
                required
                minLength={3}
                maxLength={160}
                value={announcementDraft.title}
                onChange={(e) => setAnnouncementDraft({ ...announcementDraft, title: e.target.value })}
              />
              <TextareaInput
                label="Message"
                required
                minLength={3}
                rows={4}
                value={announcementDraft.body}
                onChange={(e) => setAnnouncementDraft({ ...announcementDraft, body: e.target.value })}
              />
              <button className="button button-primary button-small" type="submit" disabled={sendingAnnouncement}>
                {sendingAnnouncement ? "Sending…" : "Send event announcement"}
              </button>
            </form>
            <h4 style={{ marginTop: 20 }}>Announcement history</h4>
            {eventAnnouncements.length === 0 ? (
              <p className="muted">No announcements have been sent for this event yet.</p>
            ) : (
              <div className="notification-list">
                {eventAnnouncements.map((announcement) => (
                  <article className="notification-item" key={announcement.id}>
                    <div>
                      <strong>{announcement.title}</strong>
                      <p className="muted">{announcement.body}</p>
                      <small className="muted">{announcement.recipient_count} account(s) notified · {announcement.email_recipient_count || 0} opted-in email(s) queued · {new Date(announcement.created_at).toLocaleString()}</small>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="panel">
            <h3>Promoter referral links</h3>
            <form className="form-grid" onSubmit={handleCreatePromoterLink}>
              <SelectInput label="Approved promoter" required value={promoterDraft.promoter_id} onChange={(e) => setPromoterDraft({ ...promoterDraft, promoter_id: e.target.value })}>
                <option value="">Select a promoter</option>
                {approvedPromoters.map((promoter) => <option key={promoter.user_id} value={promoter.user_id}>{promoter.name} · Account #{promoter.user_id}</option>)}
              </SelectInput>
              <TextInput label="Commission (%)" type="number" min="0" max="100" step="0.01" required value={promoterDraft.commission_percent} onChange={(e) => setPromoterDraft({ ...promoterDraft, commission_percent: e.target.value })} />
              <TextInput label="Custom referral code (optional)" value={promoterDraft.code} maxLength={40} onChange={(e) => setPromoterDraft({ ...promoterDraft, code: e.target.value })} />
              <button className="button button-primary button-small" type="submit" disabled={creatingPromoterLink || approvedPromoters.length === 0}>
                {creatingPromoterLink ? "Creating…" : <><UserPlus size={14}/> Assign promoter</>}
              </button>
              {approvedPromoters.length === 0 && <p className="muted">No active approved promoters are available yet. Promoters must apply and receive admin approval first.</p>}
            </form>
            {(promoterLinks || []).length === 0 ? <p className="muted">No referral links have been assigned to this event yet.</p> : (
              <div className="notification-list">
                {promoterLinks.map((link) => (
                  <article className="notification-item" key={link.id}>
                    <div>
                      <strong>{link.code}</strong>
                      <p className="muted">Promoter account #{link.promoter_id} · {(link.commission_bps / 100).toFixed(2)}% commission · {link.is_active ? "Active" : "Inactive"}</p>
                    </div>
                    <button type="button" className="button button-ghost button-small" onClick={() => handleTogglePromoterLink(link)}>
                      {link.is_active ? "Deactivate" : "Reactivate"}
                    </button>
                  </article>
                ))}
              </div>
            )}
            {promoterPerformance && <p className="muted">{promoterPerformance.total_attributed_orders} attributed orders · {promoterPerformance.total_paid_orders} paid · {formatMoney(promoterPerformance.total_commission_minor, promoterPerformance.currency)} recorded commission</p>}
          </div>

          <div className="panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <h3>Registrations & orders ({ordersData?.total ?? orders.length})</h3>
              <button type="button" className="button button-ghost button-small" onClick={handleExportOrders} disabled={exporting || !ordersData}>
                <Download size={14}/> {exporting ? "Preparing export…" : "Export all attendee data"}
              </button>
            </div>
            <p className="muted">Free registrations and paid orders are listed together. Export loads all pages for this event.</p>
            {orders.length === 0 && <p className="muted">No orders yet.</p>}
            {orders.length > 0 && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order</th><th>Attendee</th><th>Tier</th><th>Qty</th>
                    <th>Ticket subtotal</th><th>GateTix fee</th><th>Processing fee</th>
                    <th>Buyer total</th><th>Payment reference</th><th>Payment status</th><th>Order status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td>#{o.id}</td>
                      <td>{o.attendee_name}<small>{o.attendee_email}</small></td>
                      <td>{o.tier_name}</td>
                      <td>{o.quantity}</td>
                      <td>
                        {Number(o.total_minor) === 0
                          ? <span className="badge badge-green">Free registration</span>
                          : formatMoney(o.total_minor, o.currency)}
                      </td>
                      <td>{formatMoney(o.service_fee_minor || 0, o.currency)}</td>
                      <td>{formatMoney(o.processing_fee_minor || 0, o.currency)}</td>
                      <td><strong>{formatMoney(o.buyer_total_minor ?? o.total_minor, o.currency)}</strong></td>
                      <td><small className="mono">{o.payment_reference || "—"}</small><small>{o.payment_provider || ""}</small></td>
                      <td>{o.payment_status ? <span className={`badge badge-${o.payment_status}`}>{o.payment_status}</span> : "—"}</td>
                      <td><span className={`badge badge-${o.status}`}>{o.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
