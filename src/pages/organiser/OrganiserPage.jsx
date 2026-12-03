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
} from "lucide-react";
import usePageTitle from "../../hooks/usePageTitle";
import useAsync from "../../hooks/useAsync";
import { eventService, tierService, organiserService } from "../../services/gateTix";
import { readErrorMessage } from "../../services/api";
import { useAuth } from "../../context/useAuth";
import PageHeading from "../../components/common/PageHeading";
import EmptyState from "../../components/common/EmptyState";
import Alert from "../../components/common/Alert";
import { TextInput, TextareaInput, SelectInput } from "../../components/common/Field";
import { formatEventDate, formatMoney, EVENT_CATEGORIES } from "../../utils/format";
import { eventImage } from "../../utils/eventMedia";
import PosterUploader from "../../components/common/PosterUploader";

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


  const manageLoader = useCallback(
    () => (selectedEventId ? eventService.manage(selectedEventId) : Promise.resolve(null)),
    [selectedEventId],
  );
  const { data: managedEvent, reload: reloadManaged } = useAsync(manageLoader, [selectedEventId]);

  const ordersLoader = useCallback(
    () => (selectedEventId ? eventService.orders(selectedEventId, { page: 1, size: 50 }) : Promise.resolve(null)),
    [selectedEventId],
  );
  const { data: ordersData } = useAsync(ordersLoader, [selectedEventId]);
  const orders = ordersData?.items || [];

  // Create event form state
  const [createForm, setCreateForm] = useState({
    title: "",
    description: "",
    venue: "",
    city: "",
    category: "music",
    currency: "NGN",
    state: "Rivers",
    event_format: "physical",
    starts_at: "",
    ends_at: "",
    visibility: "public",
  });
  const [creating, setCreating] = useState(false);

  async function handleCreate(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setCreating(true);
    try {
      const payload = {
        ...createForm,
        starts_at: new Date(createForm.starts_at).toISOString(),
        ends_at: new Date(createForm.ends_at).toISOString(),
      };
      const created = await eventService.create(payload);
      setSuccess(`Event "${created.title}" created as draft.`);
      setCreateForm({ title: "", description: "", venue: "", city: "", category: "music", currency: "NGN", state: "Rivers", event_format: "physical", starts_at: "", ends_at: "", visibility: "public" });
      reloadEvents();
      setSelectedEventId(created.id);
      setTab("manage");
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
    price_minor: 0,
    quantity: 10,
    sales_start: "",
    sales_end: "",
    max_per_order: 5,
    is_active: true,
  });
  const [creatingTier, setCreatingTier] = useState(false);

  async function handleCreateTier(event) {
    event.preventDefault();
    if (!selectedEventId) return;
    setError("");
    setSuccess("");
    setCreatingTier(true);
    try {
      await tierService.create(selectedEventId, {
        ...tierForm,
        price_minor: Number(tierForm.price_minor),
        quantity: Number(tierForm.quantity),
        max_per_order: Number(tierForm.max_per_order),
        sales_start: new Date(tierForm.sales_start).toISOString(),
        sales_end: new Date(tierForm.sales_end).toISOString(),
      });
      setSuccess("Tier added.");
      setTierForm({ name: "", price_minor: 0, quantity: 10, sales_start: "", sales_end: "", max_per_order: 5, is_active: true });
      reloadManaged();
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setCreatingTier(false);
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
        <button type="button" className={`tab ${tab === "create" ? "is-active" : ""}`} onClick={() => setTab("create")}>Create event</button>
        <button type="button" className={`tab ${tab === "manage" ? "is-active" : ""}`} onClick={() => setTab("manage")} disabled={!selectedEventId}>Manage</button>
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
        <form className="panel form-grid" onSubmit={handleCreate}>
          <TextInput label="Title" required value={createForm.title} onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })} />
          <TextareaInput label="Description" required value={createForm.description} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
          <TextInput label="Venue" required value={createForm.venue} onChange={(e) => setCreateForm({ ...createForm, venue: e.target.value })} />
          <TextInput label="City" required value={createForm.city} onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })} />
          <TextInput label="State" value={createForm.state} onChange={(e) => setCreateForm({ ...createForm, state: e.target.value })} />
          <SelectInput label="Format" value={createForm.event_format} onChange={(e) => setCreateForm({ ...createForm, event_format: e.target.value })}>
            <option value="physical">In person</option>
            <option value="online">Online</option>
            <option value="hybrid">Hybrid</option>
          </SelectInput>
          <SelectInput label="Category" value={createForm.category} onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}>
            {EVENT_CATEGORIES.map((c) => (<option value={c.value} key={c.value}>{c.label}</option>))}
          </SelectInput>
          <SelectInput label="Currency" value={createForm.currency} onChange={(e) => setCreateForm({ ...createForm, currency: e.target.value })}>
            <option value="NGN">NGN</option>
            <option value="USD">USD</option>
            <option value="GBP">GBP</option>
            <option value="EUR">EUR</option>
          </SelectInput>
          <TextInput label="Starts at" type="datetime-local" required value={createForm.starts_at} onChange={(e) => setCreateForm({ ...createForm, starts_at: e.target.value })} />
          <TextInput label="Ends at" type="datetime-local" required value={createForm.ends_at} onChange={(e) => setCreateForm({ ...createForm, ends_at: e.target.value })} />
          <SelectInput label="Visibility" value={createForm.visibility} onChange={(e) => setCreateForm({ ...createForm, visibility: e.target.value })}>
            <option value="public">Public</option>
            <option value="unlisted">Unlisted</option>
          </SelectInput>
          <button className="button button-primary" type="submit" disabled={creating}>
            {creating ? "Creating…" : (<><Plus size={17} /> Create draft event</>)}
          </button>
        </form>
      )}

      {tab === "manage" && managedEvent && (
        <div className="manage-grid">
          <div className="panel studio-manage-panel">
            <h3>{managedEvent.title}</h3>
            <p className="muted">{managedEvent.venue}, {managedEvent.city}</p>
            <p>Status: <span className={`badge badge-${managedEvent.status}`}>{managedEvent.status}</span></p>
            <PosterUploader
              imageUrl={managedEvent.poster_url}
              onUpload={handlePoster}
              onRemove={handleRemovePoster}
            />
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
                <div key={tier.id} className="tier-row">
                  <div className="tier-info">
                    <div className="tier-name-row">
                      <Ticket size={16} />
                      <strong>{tier.name}</strong>
                      <span className={`badge ${tier.price_minor === 0 ? "badge-green" : "badge-purple"}`}>
                        {tier.price_minor === 0 ? "Free" : formatMoney(tier.price_minor, managedEvent.currency)}
                      </span>
                    </div>
                    <p className="tier-meta">{tier.remaining} of {tier.quantity} left · max {tier.max_per_order} per order</p>
                  </div>
                </div>
              ))}
            </div>

            <h4 style={{ marginTop: 16 }}>Add a tier</h4>
            <form className="form-grid" onSubmit={handleCreateTier}>
              <TextInput label="Name" required value={tierForm.name} onChange={(e) => setTierForm({ ...tierForm, name: e.target.value })} />
              <TextInput label="Price (minor units)" type="number" required value={tierForm.price_minor} onChange={(e) => setTierForm({ ...tierForm, price_minor: e.target.value })} />
              <TextInput label="Quantity" type="number" required value={tierForm.quantity} onChange={(e) => setTierForm({ ...tierForm, quantity: e.target.value })} />
              <TextInput label="Max per order" type="number" required value={tierForm.max_per_order} onChange={(e) => setTierForm({ ...tierForm, max_per_order: e.target.value })} />
              <TextInput label="Sales start" type="datetime-local" required value={tierForm.sales_start} onChange={(e) => setTierForm({ ...tierForm, sales_start: e.target.value })} />
              <TextInput label="Sales end" type="datetime-local" required value={tierForm.sales_end} onChange={(e) => setTierForm({ ...tierForm, sales_end: e.target.value })} />
              <button className="button button-primary button-small" type="submit" disabled={creatingTier}>
                {creatingTier ? "Adding…" : "Add tier"}
              </button>
            </form>
          </div>

          <div className="panel">
            <h3>Orders ({orders.length})</h3>
            {orders.length === 0 && <p className="muted">No orders yet.</p>}
            {orders.length > 0 && (
              <table className="data-table">
                <thead>
                  <tr><th>Order</th><th>Attendee</th><th>Tier</th><th>Qty</th><th>Type</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td>#{o.id}</td>
                      <td>{o.attendee_name}</td>
                      <td>{o.tier_name}</td>
                      <td>{o.quantity}</td>
                      <td>
                        {Number(o.total_minor) === 0 ? (
                          <span className="badge badge-green">Free registration</span>
                        ) : (
                          formatMoney(o.total_minor, o.currency)
                        )}
                      </td>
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
