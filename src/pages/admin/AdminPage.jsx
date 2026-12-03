import { useCallback, useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  ExternalLink,
  Search,
  ShieldCheck,
} from "lucide-react";
import usePageTitle from "../../hooks/usePageTitle";
import useAsync from "../../hooks/useAsync";
import { readErrorMessage } from "../../services/api";
import { useAuth } from "../../context/useAuth";
import PageHeading from "../../components/common/PageHeading";
import EmptyState from "../../components/common/EmptyState";
import Alert from "../../components/common/Alert";
import { formatEventDate, formatMoney } from "../../utils/format";
import { eventImage } from "../../utils/eventMedia";

// adminService not defined in gateTix.js! Need to add. We'll use request/endpoints directly.
import { request } from "../../services/gateTix";
import { endpoints } from "../../services/endpoints";

const adminApi = {
  stats: () => request({ method: "get", url: endpoints.admin.stats }),
  activity: () => request({ method: "get", url: endpoints.admin.activity }),
  organisers: () => request({ method: "get", url: endpoints.admin.organisers }),
  decideOrganiser: (id, status) => request({ method: "patch", url: endpoints.admin.decideOrganiser(id), data: { status } }),
  events: () => request({ method: "get", url: `${endpoints.admin.events}?size=100` }),
  moderateEvent: (id, status) => request({ method: "patch", url: endpoints.admin.moderateEvent(id), data: { status } }),
  users: () => request({ method: "get", url: `${endpoints.admin.users}?size=100` }),
  updateUser: (id, is_active) => request({ method: "patch", url: endpoints.admin.updateUser(id), data: { is_active } }),
  orders: () => request({ method: "get", url: endpoints.admin.orders }),
  refunds: () => request({ method: "get", url: endpoints.admin.refunds }),
  decideRefund: (id, status) => request({ method: "patch", url: endpoints.admin.decideRefund(id), data: { status } }),
  insights: () => request({ method: "get", url: endpoints.insights.admin }),
};

export default function AdminPage() {
  usePageTitle("Admin");
  const { user } = useAuth();
  const [tab, setTab] = useState("overview");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [eventQuery, setEventQuery] = useState("");
  const [userQuery, setUserQuery] = useState("");

  const statsLoader = useCallback(() => adminApi.stats().catch(() => null), []);
  const { data: stats } = useAsync(statsLoader, []);

  const insightsLoader = useCallback(() => adminApi.insights().catch(() => null), []);
  const { data: insights } = useAsync(insightsLoader, []);
  const totals = insights?.totals || {};
  const revenueByCurrency = Object.entries(stats?.revenue_by_currency_minor || {});
  const revenueMinor = revenueByCurrency.reduce((sum, [, value]) => sum + Number(value || 0), 0);
  const revenueLabel = revenueByCurrency.length > 1
    ? revenueByCurrency.map(([currency, value]) => formatMoney(value, currency)).join(" · ")
    : formatMoney(revenueMinor, revenueByCurrency[0]?.[0] || "NGN");

  const organisersLoader = useCallback(() => adminApi.organisers(), []);
  const { data: orgsData, reload: reloadOrgs } = useAsync(organisersLoader, []);
  const orgs = orgsData?.items || orgsData || [];

  const eventsLoader = useCallback(() => adminApi.events(), []);
  const { data: adminEventsData, reload: reloadEvents } = useAsync(eventsLoader, []);
  const adminEvents = useMemo(
    () => adminEventsData?.items || adminEventsData || [],
    [adminEventsData],
  );

  const usersLoader = useCallback(() => adminApi.users(), []);
  const { data: usersData, reload: reloadUsers } = useAsync(usersLoader, []);
  const users = useMemo(() => usersData?.items || usersData || [], [usersData]);

  const ordersLoader = useCallback(() => adminApi.orders(), []);
  const { data: ordersData } = useAsync(ordersLoader, []);
  const adminOrders = ordersData?.items || ordersData || [];

  const refundsLoader = useCallback(() => adminApi.refunds(), []);
  const { data: refundsData, reload: reloadRefunds } = useAsync(refundsLoader, []);
  const refunds = refundsData?.items || refundsData || [];

  const activityLoader = useCallback(() => adminApi.activity(), []);
  const { data: activityData } = useAsync(activityLoader, []);
  const activity = activityData?.items || activityData || [];

  const pendingOrganisers = orgs.filter((item) => item.status === "pending").length;
  const pendingRefunds = refunds.filter((item) => item.status === "pending").length;
  const externalEvents = adminEvents.filter((item) => item.is_external);
  const unverifiedListings = externalEvents.filter(
    (item) => item.verification_status === "needs_verification",
  ).length;

  const filteredEvents = useMemo(() => {
    const term = eventQuery.trim().toLowerCase();
    if (!term) return adminEvents;
    return adminEvents.filter((item) =>
      [item.title, item.city, item.source_name, item.organiser_name, item.status]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [adminEvents, eventQuery]);

  const filteredUsers = useMemo(() => {
    const term = userQuery.trim().toLowerCase();
    if (!term) return users;
    return users.filter((item) =>
      [item.name, item.email, item.role].join(" ").toLowerCase().includes(term),
    );
  }, [users, userQuery]);

  if (!user || user.role !== "admin") {
    return (
      <section className="container section">
        <PageHeading title="Admin" />
        <Alert tone="error">Admin access required.</Alert>
      </section>
    );
  }

  async function decideOrg(id, status) {
    try {
      await adminApi.decideOrganiser(id, status);
      setSuccess(`Application ${status}.`);
      reloadOrgs();
    } catch (e) {
      setError(readErrorMessage(e));
    }
  }

  async function moderateEvent(id, status) {
    try {
      await adminApi.moderateEvent(id, status);
      setSuccess(`Event ${status}.`);
      reloadEvents();
    } catch (e) {
      setError(readErrorMessage(e));
    }
  }

  async function toggleUser(id, is_active) {
    try {
      await adminApi.updateUser(id, is_active);
      setSuccess("User updated.");
      reloadUsers();
    } catch (e) {
      setError(readErrorMessage(e));
    }
  }

  async function decideRefund(id, status) {
    try {
      await adminApi.decideRefund(id, status);
      setSuccess(`Refund ${status}.`);
      reloadRefunds();
    } catch (e) {
      setError(readErrorMessage(e));
    }
  }

  return (
    <section className="container section">
      <PageHeading eyebrow="ADMIN" title="Platform management" description="Review applications, moderate events and manage users." />

      {error && <Alert tone="error">{error}</Alert>}
      {success && <Alert tone="success">{success}</Alert>}

      <div className="tab-row">
        {["overview", "organisers", "events", "content", "users", "orders", "refunds", "activity"].map((t) => (
          <button
            key={t}
            type="button"
            className={`tab ${tab === t ? "is-active" : ""}`}
            onClick={() => setTab(t)}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
          <div className="dashboard-grid">
            <article className="stat-card"><span className="muted">Users</span><strong>{totals.users ?? users.length}</strong></article>
            <article className="stat-card"><span className="muted">Events</span><strong>{stats?.total_events ?? adminEvents.length}</strong></article>
            <article className="stat-card"><span className="muted">Tickets sold</span><strong>{stats?.tickets_sold ?? 0}</strong></article>
            <article className="stat-card"><span className="muted">Revenue</span><strong>{revenueLabel}</strong></article>
          </div>

          <div className="admin-attention">
            <article className="admin-attention-card">
              <span className="admin-attention-icon"><BadgeCheck size={18} /></span>
              <div><strong>{pendingOrganisers}</strong><span>Organiser applications waiting</span></div>
              <button type="button" className="text-link" onClick={() => setTab("organisers")}>Review</button>
            </article>
            <article className="admin-attention-card">
              <span className="admin-attention-icon is-amber"><AlertTriangle size={18} /></span>
              <div><strong>{unverifiedListings}</strong><span>Listings awaiting verification</span></div>
              <button type="button" className="text-link" onClick={() => setTab("content")}>Inspect</button>
            </article>
            <article className="admin-attention-card">
              <span className="admin-attention-icon is-green"><ShieldCheck size={18} /></span>
              <div><strong>{pendingRefunds}</strong><span>Refund requests waiting</span></div>
              <button type="button" className="text-link" onClick={() => setTab("refunds")}>Review</button>
            </article>
          </div>
        </>
      )}

      {tab === "organisers" && (
        <div className="panel">
          {orgs.length === 0 ? <EmptyState title="No applications" /> : (
            <table className="data-table">
              <thead><tr><th>ID</th><th>Org name</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {orgs.map((a) => (
                  <tr key={a.id}>
                    <td>#{a.id}</td>
                    <td>{a.organisation_name}</td>
                    <td><span className={`badge badge-${a.status}`}>{a.status}</span></td>
                    <td>
                      {a.status === "pending" && (
                        <>
                          <button className="text-link" onClick={() => decideOrg(a.id, "approved")}>Approve</button>
                          <button className="text-link" style={{ marginLeft: 12 }} onClick={() => decideOrg(a.id, "rejected")}>Reject</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === "events" && (
        <div className="panel admin-table-panel">
          <div className="admin-table-head">
            <div className="search-bar admin-search">
              <Search size={16} />
              <input
                aria-label="Search events"
                placeholder="Search events, cities or sources…"
                value={eventQuery}
                onChange={(event) => setEventQuery(event.target.value)}
              />
            </div>
            <span className="muted">{filteredEvents.length} events</span>
          </div>
          {filteredEvents.length === 0 ? <EmptyState title="No events match this search" /> : (
            <div className="table-wrap">
              <table className="data-table admin-table">
                <thead><tr><th>Event</th><th>Date</th><th>Type</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {filteredEvents.map((e) => {
                    const image = eventImage(e, 200);
                    return (
                      <tr key={e.id}>
                        <td>
                          <span className="admin-event-cell">
                            <img src={image.src} alt="" loading="lazy" />
                            <span>
                              <strong>{e.title}</strong>
                              <small>{[e.venue, e.city].filter(Boolean).join(", ")}</small>
                            </span>
                          </span>
                        </td>
                        <td>{formatEventDate(e.starts_at)}</td>
                        <td>
                          {e.is_external ? (
                            <span className="badge badge-neutral">External</span>
                          ) : (
                            <span className="badge badge-purple">GateTix</span>
                          )}
                        </td>
                        <td><span className={`badge badge-${e.status}`}>{e.status}</span></td>
                        <td>
                          <span className="admin-row-actions">
                            <a className="text-link" href={`/events/${e.id}`} target="_blank" rel="noreferrer">
                              View
                            </a>
                            {e.status !== "suspended" && (
                              <button className="text-link" onClick={() => moderateEvent(e.id, "suspended")}>Suspend</button>
                            )}
                            {e.status === "suspended" && (
                              <button className="text-link" onClick={() => moderateEvent(e.id, "published")}>Publish</button>
                            )}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "content" && (
        <div className="panel admin-table-panel">
          <div className="admin-content-intro">
            <div>
              <h3>Curated listing verification</h3>
              <p className="muted">
                Every external listing keeps its source, last-checked date and artwork status.
                GateTix does not issue tickets for these events.
              </p>
            </div>
            <span className="badge badge-green">{externalEvents.length} external listings</span>
          </div>
          {externalEvents.length === 0 ? <EmptyState title="No curated listings" /> : (
            <div className="table-wrap">
              <table className="data-table admin-table">
                <thead>
                  <tr><th>Listing</th><th>Source</th><th>Checked</th><th>Artwork</th><th>Verification</th></tr>
                </thead>
                <tbody>
                  {externalEvents.map((e) => (
                    <tr key={e.id}>
                      <td>
                        <strong>{e.title}</strong>
                        <small className="admin-subtle">{formatEventDate(e.starts_at)} · {e.city}</small>
                      </td>
                      <td>
                        <a className="text-link" href={e.source_url || e.external_url} target="_blank" rel="noreferrer">
                          {e.source_name || "Source"} <ExternalLink size={12} />
                        </a>
                      </td>
                      <td>{e.last_verified_at ? formatEventDate(e.last_verified_at) : "Not recorded"}</td>
                      <td>
                        {e.flyer_is_official
                          ? /photograph/i.test(e.flyer_credit || "")
                            ? "Official photo"
                            : "Official flyer"
                          : e.flyer_credit
                            ? "Illustrative"
                            : "Pending"}
                      </td>
                      <td>
                        <span className={`badge ${e.verification_status === "verified" ? "badge-green" : "badge-amber"}`}>
                          {e.verification_status === "verified" ? "Verified" : "Needs review"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "users" && (
        <div className="panel admin-table-panel">
          <div className="admin-table-head">
            <div className="search-bar admin-search">
              <Search size={16} />
              <input
                aria-label="Search users"
                placeholder="Search name, email or role…"
                value={userQuery}
                onChange={(event) => setUserQuery(event.target.value)}
              />
            </div>
            <span className="muted">{filteredUsers.length} users</span>
          </div>
          {filteredUsers.length === 0 ? <EmptyState title="No users match this search" /> : (
            <table className="data-table">
              <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Active</th><th></th></tr></thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td>#{u.id}</td>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{u.role}</td>
                    <td>{u.is_active ? "Yes" : "No"}</td>
                    <td>
                      <button className="text-link" onClick={() => toggleUser(u.id, !u.is_active)}>
                        {u.is_active ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === "orders" && (
        <div className="panel">
          {adminOrders.length === 0 ? <EmptyState title="No orders" /> : (
            <table className="data-table">
              <thead><tr><th>Order</th><th>Attendee</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                {adminOrders.map((o) => (
                  <tr key={o.id}>
                    <td>#{o.id}</td>
                    <td>{o.attendee_name || o.attendee_id}</td>
                    <td>{formatMoney(o.total_minor, o.currency)}</td>
                    <td><span className={`badge badge-${o.status}`}>{o.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === "refunds" && (
        <div className="panel">
          {refunds.length === 0 ? <EmptyState title="No refunds" /> : (
            <table className="data-table">
              <thead><tr><th>ID</th><th>Order</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {refunds.map((r) => (
                  <tr key={r.id}>
                    <td>#{r.id}</td>
                    <td>#{r.order_id}</td>
                    <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                    <td>
                      {r.status === "pending" && (
                        <>
                          <button className="text-link" onClick={() => decideRefund(r.id, "approved")}>Approve</button>
                          <button className="text-link" style={{ marginLeft: 12 }} onClick={() => decideRefund(r.id, "rejected")}>Reject</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === "activity" && (
        <div className="panel">
          {activity.length === 0 ? <EmptyState title="No activity" /> : (
            <ul className="activity-list">
              {activity.map((a, idx) => (
                <li key={a.id ?? idx} className="activity-item">
                  <strong>{a.action || a.event_type || "event"}</strong>
                  <span className="muted">
                    {a.target_type ? `${a.target_type} #${a.target_id}` : ""}
                    {a.details && Object.keys(a.details).length > 0
                      ? ` · ${Object.entries(a.details).map(([key, value]) => `${key}: ${value}`).join(", ")}`
                      : ""}
                  </span>
                  <small className="muted">{a.created_at ? new Date(a.created_at).toLocaleString() : ""}</small>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
