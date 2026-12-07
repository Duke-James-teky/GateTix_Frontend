import { createElement, useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, BadgeCheck, Building2, CalendarDays, CheckCircle2,
  ChevronRight, CreditCard, ExternalLink, FileImage, Filter, LayoutDashboard,
  LoaderCircle, Megaphone, RefreshCw, Search, ShieldCheck, Ticket, Users,
  Wallet, XCircle, Sparkles, Image as ImageIcon, Mail,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import usePageTitle from "../../hooks/usePageTitle";
import { useAuth } from "../../context/useAuth";
import { request } from "../../services/gateTix";
import { endpoints } from "../../services/endpoints";
import { readErrorMessage } from "../../services/api";
import { formatMoney } from "../../utils/format";
import { eventImage } from "../../utils/eventMedia";
import "../../styles/admin.css";

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "events", label: "Events", icon: CalendarDays },
  { id: "organisers", label: "Organisers", icon: Building2 },
  { id: "users", label: "Users & attendees", icon: Users },
  { id: "orders", label: "Orders & payments", icon: CreditCard },
  { id: "refunds", label: "Refunds", icon: Wallet },
  { id: "promoters", label: "Promoters", icon: Megaphone },
  { id: "subscriptions", label: "Subscriptions & AI", icon: Sparkles },
  { id: "communities", label: "Communities", icon: Users },
  { id: "checkin", label: "Check-in devices", icon: Ticket },
  { id: "content", label: "Content & listings", icon: ImageIcon },
  { id: "security", label: "Security & sessions", icon: ShieldCheck },
  { id: "email", label: "Email delivery", icon: Mail },
  { id: "activity", label: "Audit activity", icon: Activity },
];

const EMPTY = {
  stats: null, insights: null, analytics: null, organisers: [], events: [],
  users: [], orders: [], refunds: [], promoters: [], subscriptions: [],
  plans: [], subscriptionRevenue: null, activity: [], communities: [],
  devices: [], sessions: [],
};

const unwrap = (value) => value?.items || value || [];
const dateLabel = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(parsed);
};
const dateTimeLabel = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(parsed);
};
const money = (amount, currency = "NGN") => formatMoney(Number(amount || 0), currency);
const chartDay = (value) => new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short" })
  .format(new Date(`${value}T00:00:00`));

function StatusPill({ value }) {
  const safe = String(value || "unknown").toLowerCase().replace(/[^a-z0-9_-]/g, "-");
  return <span className={`admin-status admin-status--${safe}`}>{value || "Unknown"}</span>;
}

function StatCard({ label, value, note, icon: Icon, tone = "blue" }) {
  return (
    <article className="admin-stat-card">
      <span className={`admin-stat-icon admin-stat-icon--${tone}`}>{createElement(Icon, { size: 19 })}</span>
      <div className="admin-stat-copy">
        <span>{label}</span>
        <strong>{value ?? "—"}</strong>
        {note && <small>{note}</small>}
      </div>
    </article>
  );
}

function SectionHeader({ eyebrow, title, description, right }) {
  return (
    <div className="admin-section-header">
      <div>
        {eyebrow && <span className="admin-eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {right}
    </div>
  );
}

function SearchField({ value, onChange, placeholder }) {
  return (
    <label className="admin-search">
      <Search size={17} />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </label>
  );
}

function OrganiserApplicationDetails({ application }) {
  const details = application.application_details || {};
  const prettyValue = (value) => String(value || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
  const items = [
    ["Primary contact", details.contact_name],
    ["Role", details.contact_role],
    ["Email", details.contact_email],
    ["Phone / WhatsApp", details.contact_phone],
    ["Location", [details.city, details.state].filter(Boolean).join(", ")],
    ["Organisation type", details.organisation_type],
    ["Registration", details.registration_status],
    ["Event categories", (details.event_categories || []).join(", ")],
    ["Event frequency", details.event_frequency],
    ["Expected audience", details.expected_audience],
    ["Previous events", details.past_events],
    ["Plans for GateTix", details.about_events],
  ];
  const links = [
    ["Website", details.website],
    ["Instagram", details.instagram_url],
    ["Facebook", details.facebook_url],
    ["LinkedIn", details.linkedin_url],
  ].filter(([, url]) => Boolean(url));

  return (
    <details className="admin-application-details">
      <summary>Review full application</summary>
      <div className="admin-application-details-grid">
        {items.filter(([, value]) => Boolean(value)).map(([label, value]) => {
          const isNarrative = ["Previous events", "Plans for GateTix"].includes(label);
          return (
            <div className="admin-application-detail" key={label}>
              <span>{label}</span>
              <strong>{isNarrative ? value : (Array.isArray(value) ? value.map(prettyValue).join(", ") : prettyValue(value))}</strong>
            </div>
          );
        })}
        {links.length > 0 && (
          <div className="admin-application-detail admin-application-links">
            <span>Public pages</span>
            <div>{links.map(([label, url]) => (
              <a key={label} href={url} target="_blank" rel="noreferrer">{label}</a>
            ))}</div>
          </div>
        )}
        <div className="admin-application-detail">
          <span>Accuracy declaration</span>
          <strong>{details.accepted_terms ? "Confirmed" : "Not recorded"}</strong>
        </div>
      </div>
    </details>
  );
}

function TableEmpty({ title = "Nothing to show yet", description = "Records will appear here when the platform has activity." }) {
  return (
    <div className="admin-empty">
      <span><Activity size={22} /></span>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}

function LoadMoreRows({ meta, busy, onClick }) {
  if (!meta || meta.loaded >= meta.total) return null;
  const remaining = Math.max(0, meta.total - meta.loaded);
  return (
    <div className="admin-load-more">
      <span>Showing {meta.loaded.toLocaleString("en-NG")} of {meta.total.toLocaleString("en-NG")} records</span>
      <button type="button" className="admin-button admin-button--secondary" onClick={onClick} disabled={busy}>
        {busy ? "Loading…" : `Load next page · ${Math.min(meta.size, remaining)} more`}
      </button>
    </div>
  );
}

function Panel({ children, className = "" }) {
  return <section className={`admin-panel ${className}`}>{children}</section>;
}

function TableShell({ children }) {
  return <div className="admin-table-scroll"><table className="admin-table">{children}</table></div>;
}

export default function AdminPage() {
  usePageTitle("Admin control centre");
  const { user } = useAuth();
  const [section, setSection] = useState("overview");

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [section]);
  const [days, setDays] = useState(30);
  const [data, setData] = useState(EMPTY);
  const [listMeta, setListMeta] = useState({});
  const [moreBusy, setMoreBusy] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadIssues, setLoadIssues] = useState([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [notice, setNotice] = useState({ type: "", message: "" });
  const [busyKey, setBusyKey] = useState("");
  const [emailStatus, setEmailStatus] = useState(null);
  const [emailStatusLoading, setEmailStatusLoading] = useState(false);
  const [emailStatusError, setEmailStatusError] = useState("");
  const [emailTestBusy, setEmailTestBusy] = useState(false);
  const [emailTestResult, setEmailTestResult] = useState(null);
  const [artworkEvent, setArtworkEvent] = useState(null);
  const [artworkDraft, setArtworkDraft] = useState({});
  const [artworkFile, setArtworkFile] = useState(null);
  const [editingPlan, setEditingPlan] = useState(null);
  const [planDraft, setPlanDraft] = useState({});
  const [creditDraft, setCreditDraft] = useState({
    user_id: "", audience: "attendee", delta: "", reason: "",
  });
  const [newPlan, setNewPlan] = useState({
    code: "", audience: "attendee", name: "", tagline: "", description: "",
    price_minor: "0", annual_price_minor: "0", currency: "NGN",
    ai_credits_monthly: "0", rank: "1", sort_order: "0",
    benefits: "", capabilities: "", is_active: true, is_recommended: false,
  });

  const loadData = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    const jobs = [
      ["stats", () => request({ method: "get", url: endpoints.admin.stats })],
      ["insights", () => request({ method: "get", url: endpoints.insights.admin })],
      ["analytics", () => request({ method: "get", url: endpoints.admin.analytics, params: { days } })],
      ["organisers", () => request({ method: "get", url: endpoints.admin.organisers, params: { page: 1, size: 100 } })],
      ["events", () => request({ method: "get", url: endpoints.admin.events, params: { page: 1, size: 100 } })],
      ["users", () => request({ method: "get", url: endpoints.admin.users, params: { page: 1, size: 100 } })],
      ["orders", () => request({ method: "get", url: endpoints.admin.orders, params: { page: 1, size: 100 } })],
      ["refunds", () => request({ method: "get", url: endpoints.admin.refunds, params: { page: 1, size: 100 } })],
      ["promoters", () => request({ method: "get", url: endpoints.promoters.applications, params: { page: 1, size: 100 } })],
      ["subscriptions", () => request({ method: "get", url: endpoints.adminSubscriptions.subscriptions, params: { limit: 200 } })],
      ["plans", () => request({ method: "get", url: endpoints.adminSubscriptions.plans })],
      ["subscriptionRevenue", () => request({ method: "get", url: endpoints.adminSubscriptions.revenue })],
      ["communities", () => request({ method: "get", url: endpoints.admin.communities, params: { page: 1, size: 100 } })],
      ["devices", () => request({ method: "get", url: endpoints.admin.checkinDevices, params: { page: 1, size: 100 } })],
      ["sessions", () => request({ method: "get", url: endpoints.admin.sessions, params: { page: 1, size: 100 } })],
      ["activity", () => request({ method: "get", url: endpoints.admin.activity, params: { limit: 100 } })],
    ];
    const settled = await Promise.allSettled(jobs.map(([, run]) => run()));
    const next = {};
    const nextMeta = {};
    const issues = [];
    const pagedKeys = new Set([
      "organisers", "events", "users", "orders", "refunds",
      "promoters", "communities", "devices", "sessions",
    ]);
    settled.forEach((result, index) => {
      const [key] = jobs[index];
      if (result.status === "fulfilled") {
        if (pagedKeys.has(key)) {
          const items = unwrap(result.value);
          next[key] = items;
          nextMeta[key] = {
            total: Number(result.value?.total ?? items.length),
            size: Number(result.value?.size ?? 100),
            loaded: items.length,
            nextPage: 2,
          };
        } else {
          next[key] = key === "activity" ? unwrap(result.value) : result.value;
        }
      } else {
        issues.push({ key, message: readErrorMessage(result.reason) });
      }
    });
    setData((current) => ({ ...current, ...next }));
    setListMeta((current) => ({ ...current, ...nextMeta }));
    setLoadIssues(issues);
    setLoading(false);
    setRefreshing(false);
  }, [days]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function loadEmailStatus() {
    setEmailStatusLoading(true);
    setEmailStatusError("");
    try {
      const result = await request({ method: "get", url: endpoints.admin.emailStatus });
      setEmailStatus(result);
    } catch (error) {
      setEmailStatusError(readErrorMessage(error));
    } finally {
      setEmailStatusLoading(false);
    }
  }

  async function sendEmailTest() {
    setEmailTestBusy(true);
    setEmailTestResult(null);
    try {
      const result = await request({ method: "post", url: endpoints.admin.emailTest });
      setEmailTestResult({
        type: "success",
        message: result.message || "The provider accepted the test email for delivery.",
      });
    } catch (error) {
      setEmailTestResult({ type: "error", message: readErrorMessage(error) });
    } finally {
      setEmailTestBusy(false);
    }
  }

  const counts = data.insights?.totals || {};
  const pendingOrganisers = data.organisers.filter((item) => item.status === "pending").length;
  const activeSessions = data.sessions.length;
  const visibleCommunities = data.communities.filter((item) => item.is_public).length;
  const activeCheckinDevices = data.devices.filter((item) => item.is_active).length;
  const pendingRefunds = data.refunds.filter((item) => item.status === "pending").length;
  const pendingPromoters = data.promoters.filter((item) => item.status === "pending").length;
  const externalEvents = data.events.filter((item) => item.is_external);
  const unverifiedEvents = externalEvents.filter((item) =>
    ["needs_verification", "unverified"].includes(item.verification_status),
  );

  const salesChart = useMemo(() => (data.analytics?.sales_by_day || []).map((item) => ({
    day: chartDay(item.day),
    tickets: item.tickets_sold,
    orders: item.paid_orders,
  })), [data.analytics]);
  const checkinChart = useMemo(() => (data.analytics?.checkins_by_day || []).map((item) => ({
    day: chartDay(item.day),
    checkins: item.checkins,
  })), [data.analytics]);

  const revenueCurrencies = useMemo(() => [...new Set(
    (data.analytics?.sales_by_day || []).flatMap((item) =>
      (item.revenue_by_currency || []).map((entry) => entry.currency)
    ),
  )], [data.analytics]);
  const revenueChart = useMemo(() => (data.analytics?.sales_by_day || []).map((item) => {
    const row = { day: chartDay(item.day) };
    (item.revenue_by_currency || []).forEach((entry) => {
      row[entry.currency] = Number(entry.amount_minor || 0);
    });
    return row;
  }), [data.analytics]);

  const filteredEvents = useMemo(() => data.events.filter((item) => {
    const term = query.trim().toLowerCase();
    const matchesTerm = !term || [
      item.title, item.city, item.venue, item.organiser_name, item.source_name, item.status,
    ].filter(Boolean).join(" ").toLowerCase().includes(term);
    const matchesStatus = statusFilter === "all" || item.status === statusFilter;
    return matchesTerm && matchesStatus;
  }), [data.events, query, statusFilter]);

  const filteredUsers = useMemo(() => data.users.filter((item) => {
    const term = query.trim().toLowerCase();
    const matchesTerm = !term || [item.name, item.email, item.role].filter(Boolean)
      .join(" ").toLowerCase().includes(term);
    const matchesStatus = statusFilter === "all"
      || (statusFilter === "active" ? item.is_active : !item.is_active);
    return matchesTerm && matchesStatus;
  }), [data.users, query, statusFilter]);

  const filteredOrganisers = useMemo(() => data.organisers.filter((item) => {
    const term = query.trim().toLowerCase();
    const matchesTerm = !term || [item.organisation_name, item.user_id, item.status]
      .filter(Boolean).join(" ").toLowerCase().includes(term);
    return matchesTerm && (statusFilter === "all" || item.status === statusFilter);
  }), [data.organisers, query, statusFilter]);

  const filteredOrders = useMemo(() => data.orders.filter((item) => {
    const term = query.trim().toLowerCase();
    const matchesTerm = !term || [item.id, item.attendee_name, item.event_title, item.status]
      .filter(Boolean).join(" ").toLowerCase().includes(term);
    return matchesTerm && (statusFilter === "all" || item.status === statusFilter);
  }), [data.orders, query, statusFilter]);

  const filteredRefunds = useMemo(() => data.refunds.filter((item) => {
    const term = query.trim().toLowerCase();
    const matchesTerm = !term || [item.id, item.order_id, item.reason, item.status]
      .filter(Boolean).join(" ").toLowerCase().includes(term);
    return matchesTerm && (statusFilter === "all" || item.status === statusFilter);
  }), [data.refunds, query, statusFilter]);

  const filteredPromoters = useMemo(() => data.promoters.filter((item) =>
    statusFilter === "all" || item.status === statusFilter
  ), [data.promoters, statusFilter]);

  async function perform(key, action, successMessage) {
    setBusyKey(key);
    setNotice({ type: "", message: "" });
    try {
      await action();
      setNotice({ type: "success", message: successMessage });
      await loadData(true);
      return true;
    } catch (error) {
      setNotice({ type: "error", message: readErrorMessage(error) });
      return false;
    } finally {
      setBusyKey("");
    }
  }

  const loadMore = async (key) => {
    const meta = listMeta[key];
    const urls = {
      organisers: endpoints.admin.organisers,
      events: endpoints.admin.events,
      users: endpoints.admin.users,
      orders: endpoints.admin.orders,
      refunds: endpoints.admin.refunds,
      promoters: endpoints.promoters.applications,
      communities: endpoints.admin.communities,
      devices: endpoints.admin.checkinDevices,
      sessions: endpoints.admin.sessions,
    };
    const url = urls[key];
    if (!meta || !url || meta.loaded >= meta.total || moreBusy) return;
    setMoreBusy(key);
    try {
      const response = await request({
        method: "get",
        url,
        params: { page: meta.nextPage, size: meta.size },
      });
      const items = unwrap(response);
      setData((current) => ({
        ...current,
        [key]: [...(current[key] || []), ...items],
      }));
      setListMeta((current) => ({
        ...current,
        [key]: {
          ...current[key],
          loaded: Math.min(current[key].total, current[key].loaded + items.length),
          nextPage: current[key].nextPage + 1,
        },
      }));
    } catch (error) {
      setNotice({ type: "error", message: readErrorMessage(error) });
    } finally {
      setMoreBusy("");
    }
  };

  const decideOrganiser = (id, status) => perform(
    `organiser-${id}`,
    () => request({ method: "patch", url: endpoints.admin.decideOrganiser(id), data: { status } }),
    `Organiser application ${status}.`,
  );
  const moderateEvent = (event, status) => perform(
    `event-${event.id}`,
    () => request({ method: "patch", url: endpoints.admin.moderateEvent(event.id), data: { status } }),
    `Event ${status}.`,
  );
  const updateUser = (target, is_active) => perform(
    `user-${target.id}`,
    () => request({ method: "patch", url: endpoints.admin.updateUser(target.id), data: { is_active } }),
    "User account updated.",
  );
  const decideRefund = (refund, status) => perform(
    `refund-${refund.id}`,
    () => request({ method: "patch", url: endpoints.admin.decideRefund(refund.id), data: { status } }),
    `Refund request ${status}.`,
  );
  const decidePromoter = (application, status) => perform(
    `promoter-${application.id}`,
    () => request({ method: "patch", url: `${endpoints.promoters.applications}/${application.id}`, data: { status } }),
    `Promoter application ${status}.`,
  );
  const setCommunityPublic = (community, is_public) => perform(
    `community-${community.id}`,
    () => request({ method: "patch", url: endpoints.admin.communityVisibility(community.id), data: { is_public } }),
    is_public ? "Community restored to public discovery." : "Community hidden from public discovery.",
  );
  const setDeviceActive = (device, is_active) => perform(
    `device-${device.id}`,
    () => request({ method: "patch", url: endpoints.admin.updateCheckinDevice(device.id), data: { is_active } }),
    is_active ? "Check-in device reactivated." : "Check-in device revoked.",
  );
  const revokeSessions = (target) => perform(
    `sessions-${target.id}`,
    () => request({ method: "post", url: endpoints.admin.revokeUserSessions(target.id) }),
    "All active sessions for this account have been revoked.",
  );

  function openArtwork(event) {
    setArtworkEvent(event);
    setArtworkDraft({
      poster_credit: event.flyer_credit || "",
      flyer_is_official: Boolean(event.flyer_is_official),
      verification_status: event.verification_status || "needs_verification",
    });
    setArtworkFile(null);
  }

  async function saveArtwork(event) {
    event.preventDefault();
    if (!artworkEvent) return;
    const form = new FormData();
    form.append("poster_credit", artworkDraft.poster_credit || "");
    form.append("flyer_is_official", String(Boolean(artworkDraft.flyer_is_official)));
    form.append("verification_status", artworkDraft.verification_status);
    if (artworkFile) form.append("file", artworkFile);
    const saved = await perform(
      `artwork-${artworkEvent.id}`,
      () => request({
        method: "put",
        url: `/admin/events/${artworkEvent.id}/artwork`,
        data: form,
        headers: { "Content-Type": "multipart/form-data" },
      }),
      "Event artwork and verification details saved.",
    );
    if (saved) setArtworkEvent(null);
  }

  function startPlanEdit(plan) {
    setEditingPlan(plan.id);
    setPlanDraft({
      name: plan.name,
      tagline: plan.tagline || "",
      description: plan.description || "",
      price_minor: String(plan.price_minor),
      annual_price_minor: String(plan.annual_price_minor),
      ai_credits_monthly: String(plan.ai_credits_monthly),
      rank: String(plan.rank),
      sort_order: String(plan.sort_order),
      is_active: Boolean(plan.is_active),
      is_recommended: Boolean(plan.is_recommended),
    });
  }

  async function savePlan(event) {
    event.preventDefault();
    const plan = data.plans.find((item) => item.id === editingPlan);
    if (!plan) return;
    const payload = {
      ...planDraft,
      price_minor: Number(planDraft.price_minor),
      annual_price_minor: Number(planDraft.annual_price_minor),
      ai_credits_monthly: Number(planDraft.ai_credits_monthly),
      rank: Number(planDraft.rank),
      sort_order: Number(planDraft.sort_order),
    };
    const saved = await perform(
      `plan-${plan.id}`,
      () => request({ method: "patch", url: `${endpoints.adminSubscriptions.plans}/${plan.id}`, data: payload }),
      "Subscription plan updated.",
    );
    if (saved) setEditingPlan(null);
  }

  async function createPlan(event) {
    event.preventDefault();
    const payload = {
      ...newPlan,
      price_minor: Number(newPlan.price_minor),
      annual_price_minor: Number(newPlan.annual_price_minor),
      ai_credits_monthly: Number(newPlan.ai_credits_monthly),
      rank: Number(newPlan.rank),
      sort_order: Number(newPlan.sort_order),
      benefits: newPlan.benefits.split("\n").map((x) => x.trim()).filter(Boolean),
      capabilities: newPlan.capabilities.split(",").map((x) => x.trim()).filter(Boolean),
    };
    const saved = await perform(
      "create-plan",
      () => request({ method: "post", url: endpoints.adminSubscriptions.plans, data: payload }),
      "Subscription plan created.",
    );
    if (!saved) return;
    setNewPlan({
      code: "", audience: "attendee", name: "", tagline: "", description: "",
      price_minor: "0", annual_price_minor: "0", currency: "NGN",
      ai_credits_monthly: "0", rank: "1", sort_order: "0",
      benefits: "", capabilities: "", is_active: true, is_recommended: false,
    });
  }

  async function adjustCredits(event) {
    event.preventDefault();
    const saved = await perform(
      "adjust-credits",
      () => request({
        method: "post",
        url: endpoints.adminSubscriptions.adjustCredits,
        data: {
          user_id: Number(creditDraft.user_id),
          audience: creditDraft.audience,
          delta: Number(creditDraft.delta),
          reason: creditDraft.reason,
        },
      }),
      "AI credit balance adjusted and recorded.",
    );
    if (saved) setCreditDraft({ user_id: "", audience: "attendee", delta: "", reason: "" });
  }

  const activeNav = NAV_ITEMS.find((item) => item.id === section) || NAV_ITEMS[0];
  const formattedRevenue = data.stats?.revenue_by_currency_minor || {};
  const revenueEntries = Object.entries(formattedRevenue);
  const statusBars = (data.insights?.events_by_status || []).map((item) => ({
    status: item.key, count: item.count,
  }));

  if (!user || user.role !== "admin") {
    return (
      <section className="container section">
        <div className="admin-access-denied">
          <ShieldCheck size={28} />
          <h2>Administrator access required</h2>
          <p>This area is restricted to authorised GateTix administrators.</p>
        </div>
      </section>
    );
  }

  return (
    <div className="admin-workspace">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <span className="admin-brand-mark"><ShieldCheck size={21} /></span>
          <span><strong>GateTix</strong><small>CONTROL CENTRE</small></span>
        </div>
        <div className="admin-workspace-label">WORKSPACE</div>
        <nav className="admin-nav" aria-label="Admin navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            const badgeCount = item.id === "organisers" ? pendingOrganisers
              : item.id === "refunds" ? pendingRefunds
                : item.id === "promoters" ? pendingPromoters
                  : item.id === "content" ? unverifiedEvents.length : 0;
            return (
              <button
                key={item.id}
                type="button"
                className={`admin-nav-link ${active ? "is-active" : ""}`}
                onClick={() => {
                  setSection(item.id);
                  setQuery("");
                  setStatusFilter("all");
                  if (item.id === "email") loadEmailStatus();
                }}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {badgeCount > 0 && <em>{badgeCount > 99 ? "99+" : badgeCount}</em>}
              </button>
            );
          })}
        </nav>
        <div className="admin-sidebar-bottom">
          <div className="admin-security-note"><ShieldCheck size={16} /><span>Protected admin session</span></div>
          <div className="admin-account-mini">
            <span className="admin-avatar">{(user.name || "A").split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>
            <span><strong>{user.name}</strong><small>{user.email}</small></span>
          </div>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-breadcrumb">
            <span>GateTix</span><ChevronRight size={14} /><strong>{activeNav.label}</strong>
          </div>
          <div className="admin-top-actions">
            <span className="admin-live-indicator"><i /> Platform administration</span>
            <button type="button" className="admin-icon-button" onClick={() => loadData(true)} disabled={refreshing} aria-label="Refresh dashboard">
              {refreshing ? <LoaderCircle className="spin" size={18} /> : <RefreshCw size={18} />}
            </button>
          </div>
        </header>

        <div className="admin-content">
          {notice.message && (
            <div className={`admin-notice admin-notice--${notice.type}`}>
              {notice.type === "success" ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />}
              <span>{notice.message}</span>
              <button type="button" onClick={() => setNotice({ type: "", message: "" })} aria-label="Dismiss message"><XCircle size={17} /></button>
            </div>
          )}
          {loadIssues.length > 0 && (
            <div className="admin-notice admin-notice--warning">
              <AlertTriangle size={17} />
              <span>Some dashboard modules could not load: {loadIssues.map((item) => item.key).join(", ")}. Refresh to retry; unavailable data is not presented as zero.</span>
            </div>
          )}
          {loading ? (
            <div className="admin-loading"><LoaderCircle className="spin" size={27} /><span>Loading platform administration data…</span></div>
          ) : (
            <>
              {section === "overview" && (
                <>
                  <SectionHeader
                    eyebrow="PLATFORM OVERVIEW"
                    title="Good day, administrator"
                    description="A live operational view of GateTix events, ticket sales, users and platform activity."
                    right={
                      <label className="admin-period-select">
                        <Filter size={15} />
                        <select value={days} onChange={(event) => setDays(Number(event.target.value))}>
                          <option value={7}>Last 7 days</option>
                          <option value={30}>Last 30 days</option>
                          <option value={90}>Last 90 days</option>
                          <option value={180}>Last 180 days</option>
                          <option value={365}>Last 365 days</option>
                        </select>
                      </label>
                    }
                  />
                  <div className="admin-stats-grid">
                    <StatCard label="Total users" value={counts.users} note={`${counts.active_users ?? 0} active accounts`} icon={Users} tone="blue" />
                    <StatCard label="Total events" value={counts.events} note={`${counts.published_events ?? 0} published`} icon={CalendarDays} tone="purple" />
                    <StatCard label="Paid tickets sold" value={counts.paid_tickets_sold ?? 0} note={`${counts.tickets_checked_in ?? 0} checked in`} icon={Ticket} tone="green" />
                    <StatCard label="Free registrations" value={counts.free_registrations ?? 0} note={`${counts.free_registration_orders ?? 0} free registration orders`} icon={Ticket} tone="purple" />
                    <StatCard label="Paid orders" value={counts.paid_orders} note={`${counts.refunded_orders ?? 0} refunded orders`} icon={CreditCard} tone="orange" />
                  </div>
                  <div className="admin-attention-grid">
                    <button type="button" onClick={() => setSection("organisers")} className="admin-attention-card">
                      <span className="attention-icon attention-icon--purple"><Building2 size={18} /></span>
                      <span><strong>{pendingOrganisers}</strong><small>Organiser applications awaiting review</small></span><ChevronRight size={17} />
                    </button>
                    <button type="button" onClick={() => setSection("refunds")} className="admin-attention-card">
                      <span className="attention-icon attention-icon--orange"><Wallet size={18} /></span>
                      <span><strong>{pendingRefunds}</strong><small>Refund requests awaiting a decision</small></span><ChevronRight size={17} />
                    </button>
                    <button type="button" onClick={() => setSection("promoters")} className="admin-attention-card">
                      <span className="attention-icon attention-icon--blue"><Megaphone size={18} /></span>
                      <span><strong>{pendingPromoters}</strong><small>Promoter applications awaiting review</small></span><ChevronRight size={17} />
                    </button>
                    <button type="button" onClick={() => setSection("content")} className="admin-attention-card">
                      <span className="attention-icon attention-icon--green"><FileImage size={18} /></span>
                      <span><strong>{unverifiedEvents.length}</strong><small>External listings needing verification</small></span><ChevronRight size={17} />
                    </button>
                  </div>
                  <div className="admin-chart-grid">
                    <Panel>
                      <div className="admin-panel-heading"><div><h3>Ticket sales</h3><p>Paid tickets per day · {data.analytics?.days || days} day window</p></div><span className="admin-chart-tag">Verified paid orders</span></div>
                      {salesChart.length ? (
                        <div className="admin-chart">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={salesChart} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}>
                              <defs><linearGradient id="ticketFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7055e8" stopOpacity={0.28}/><stop offset="95%" stopColor="#7055e8" stopOpacity={0.02}/></linearGradient></defs>
                              <CartesianGrid stroke="#edf0f6" strokeDasharray="4 4" vertical={false}/>
                              <XAxis dataKey="day" tick={{ fill: "#8991a5", fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24}/>
                              <YAxis allowDecimals={false} tick={{ fill: "#8991a5", fontSize: 11 }} axisLine={false} tickLine={false}/>
                              <Tooltip />
                              <Area type="monotone" dataKey="tickets" name="Tickets sold" stroke="#7055e8" strokeWidth={2.5} fill="url(#ticketFill)" />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      ) : <TableEmpty title="No sales data for this period" />}
                    </Panel>
                    <Panel>
                      <div className="admin-panel-heading"><div><h3>Event check-ins</h3><p>Tickets successfully scanned per day</p></div><span className="admin-chart-tag">Used tickets</span></div>
                      {checkinChart.length ? (
                        <div className="admin-chart">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={checkinChart} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}>
                              <CartesianGrid stroke="#edf0f6" strokeDasharray="4 4" vertical={false}/>
                              <XAxis dataKey="day" tick={{ fill: "#8991a5", fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24}/>
                              <YAxis allowDecimals={false} tick={{ fill: "#8991a5", fontSize: 11 }} axisLine={false} tickLine={false}/>
                              <Tooltip />
                              <Bar dataKey="checkins" name="Check-ins" fill="#16a879" radius={[5, 5, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      ) : <TableEmpty title="No check-in data for this period" />}
                    </Panel>
                  </div>
                  <div className="admin-lower-grid">
                    <Panel>
                      <div className="admin-panel-heading"><div><h3>Revenue trend by currency</h3><p>Each currency is charted independently; amounts are never combined.</p></div></div>
                      {revenueChart.length && revenueCurrencies.length ? <div className="admin-chart">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={revenueChart} margin={{ top: 12, right: 8, left: -12, bottom: 0 }}>
                            <CartesianGrid stroke="#edf0f6" strokeDasharray="4 4" vertical={false}/>
                            <XAxis dataKey="day" tick={{ fill: "#8991a5", fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24}/>
                            <YAxis tick={{ fill: "#8991a5", fontSize: 10 }} axisLine={false} tickLine={false}/>
                            <Tooltip formatter={(value, name) => [money(value, name), name]}/>
                            <Legend/>
                            {revenueCurrencies.map((currency, index) => <Area key={currency} type="monotone" dataKey={currency} name={currency} stroke={["#6657d5","#169b74","#d68b3b","#3978d2","#b05dbd"][index % 5]} fill="none" strokeWidth={2.2} connectNulls/>)}
                          </AreaChart>
                        </ResponsiveContainer>
                      </div> : <TableEmpty title="No paid revenue recorded for this period"/>}
                      <div className="admin-revenue-list">{revenueEntries.map(([currency, amount]) => (
                        <div key={currency}><span>All-time paid revenue · {currency}</span><strong>{money(amount, currency)}</strong></div>
                      ))}</div>
                    </Panel>
                    <Panel>
                      <div className="admin-panel-heading"><div><h3>Event status distribution</h3><p>Current event catalogue</p></div></div>
                      {statusBars.length ? <div className="admin-chart admin-chart--compact">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={statusBars} layout="vertical" margin={{ top: 0, right: 12, left: 4, bottom: 0 }}>
                            <CartesianGrid stroke="#edf0f6" strokeDasharray="4 4" horizontal={false}/>
                            <XAxis type="number" allowDecimals={false} hide/>
                            <YAxis type="category" dataKey="status" width={78} tick={{ fill: "#667085", fontSize: 11 }} axisLine={false} tickLine={false}/>
                            <Tooltip/>
                            <Bar dataKey="count" name="Events" fill="#4778d8" radius={[0, 5, 5, 0]}/>
                          </BarChart>
                        </ResponsiveContainer>
                      </div> : <TableEmpty title="No event status data" />}
                    </Panel>
                  </div>
                  <Panel>
                    <div className="admin-panel-heading"><div><h3>Top events</h3><p>Highest paid ticket revenue in the platform analytics snapshot</p></div><button className="admin-link-button" onClick={() => setSection("events")}>Manage events <ChevronRight size={15}/></button></div>
                    {(data.insights?.top_events || []).length ? (
                      <TableShell><thead><tr><th>Event</th><th>Status</th><th>Tickets sold</th><th>Check-ins</th><th>Revenue</th></tr></thead><tbody>
                        {data.insights.top_events.map((event) => <tr key={event.event_id}><td><strong>{event.title}</strong><small>Event #{event.event_id}</small></td><td><StatusPill value={event.status}/></td><td>{event.paid_tickets_sold}</td><td>{event.free_registrations}</td><td>{event.tickets_sold}</td><td>{event.tickets_checked_in}</td><td>{money(event.revenue_minor, event.currency)}</td></tr>)}
                      </tbody></TableShell>
                    ) : <TableEmpty title="No event performance data yet"/>}
                  </Panel>
                </>
              )}

              {section === "organisers" && (
                <>
                  <SectionHeader eyebrow="PARTNER MANAGEMENT" title="Organiser applications" description="Review organiser applications before granting access to event creation and management." />
                  <div className="admin-toolbar"><SearchField value={query} onChange={setQuery} placeholder="Search organisation or application ID…"/><select className="admin-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select><span className="admin-result-count">{filteredOrganisers.length} records loaded</span></div>
                  <Panel>{filteredOrganisers.length ? <TableShell><thead><tr><th>Application</th><th>Organisation</th><th>Applicant ID</th><th>Submitted</th><th>Status</th><th>Actions</th></tr></thead><tbody>
                    {filteredOrganisers.map((item) => <tr key={item.id}><td>#{item.id}</td><td><strong>{item.organisation_name}</strong><OrganiserApplicationDetails application={item}/></td><td>{item.user_id}</td><td>{dateLabel(item.created_at)}</td><td><StatusPill value={item.status}/></td><td>{item.status === "pending" ? <div className="admin-row-actions"><button className="admin-button admin-button--success" onClick={() => decideOrganiser(item.id, "approved")} disabled={busyKey === `organiser-${item.id}`}>Approve</button><button className="admin-button admin-button--danger" onClick={() => decideOrganiser(item.id, "rejected")} disabled={busyKey === `organiser-${item.id}`}>Reject</button></div> : "Reviewed"}</td></tr>)}
                  </tbody></TableShell> : <TableEmpty title="No organiser applications match"/>}</Panel>
                  <LoadMoreRows meta={listMeta.organisers} busy={moreBusy === "organisers"} onClick={() => loadMore("organisers")} />
                </>
              )}

              {section === "events" && (
                <>
                  <SectionHeader eyebrow="EVENT OPERATIONS" title="Event management" description="Monitor the event catalogue, moderate published events and inspect event performance." />
                  <div className="admin-toolbar"><SearchField value={query} onChange={setQuery} placeholder="Search title, venue, city or organiser…"/><select className="admin-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option>{["draft","published","suspended","cancelled"].map((item) => <option key={item} value={item}>{item}</option>)}</select><span className="admin-result-count">{filteredEvents.length} records loaded</span></div>
                  <Panel>{filteredEvents.length ? <TableShell><thead><tr><th>Event</th><th>Type</th><th>Date</th><th>Status</th><th>Verification</th><th>Actions</th></tr></thead><tbody>
                    {filteredEvents.map((event) => { const image = eventImage(event, 180); return <tr key={event.id}><td><div className="admin-event-cell"><img src={image.src} alt="" loading="lazy"/><span><strong>{event.title}</strong><small>{[event.venue,event.city].filter(Boolean).join(" · ")}</small></span></div></td><td><StatusPill value={event.is_external ? "External" : "GateTix"}/></td><td>{dateLabel(event.starts_at)}</td><td><StatusPill value={event.status}/></td><td>{event.is_external ? <StatusPill value={event.verification_status}/> : "—"}</td><td><div className="admin-row-actions"><a className="admin-link-button" href={`/events/${event.id}`} target="_blank" rel="noreferrer">View <ExternalLink size={13}/></a><button className="admin-button admin-button--secondary" onClick={() => openArtwork(event)}>Artwork</button>{event.status === "published" && <button className="admin-button admin-button--danger" onClick={() => moderateEvent(event,"suspended")}>Suspend</button>}{event.status === "suspended" && <button className="admin-button admin-button--success" onClick={() => moderateEvent(event,"published")}>Restore</button>}</div></td></tr>;})}
                  </tbody></TableShell> : <TableEmpty title="No events match"/>}</Panel>
                  <LoadMoreRows meta={listMeta.events} busy={moreBusy === "events"} onClick={() => loadMore("events")} />
                </>
              )}

              {section === "users" && (
                <>
                  <SectionHeader eyebrow="ACCOUNT MANAGEMENT" title="Users & attendees" description="Search accounts, review roles and control attendee or organiser access. Administrator accounts have separate safeguards."/>
                  <div className="admin-toolbar"><SearchField value={query} onChange={setQuery} placeholder="Search name, email or role…"/><select className="admin-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All accounts</option><option value="active">Active</option><option value="inactive">Deactivated</option></select><span className="admin-result-count">{filteredUsers.length} records loaded</span></div>
                  <Panel>{filteredUsers.length ? <TableShell><thead><tr><th>User</th><th>Role</th><th>Email verified</th><th>Account</th><th>Access control</th></tr></thead><tbody>
                    {filteredUsers.map((target) => <tr key={target.id}><td><strong>{target.name}</strong><small>{target.email} · #{target.id}</small></td><td><StatusPill value={target.role}/></td><td>{target.is_email_verified ? "Verified" : "Unverified"}</td><td><StatusPill value={target.is_active ? "active" : "inactive"}/></td><td><div className="admin-row-actions">{target.role === "admin" ? <span className="admin-muted-note">Protected administrator</span> : <button className={`admin-button ${target.is_active ? "admin-button--danger" : "admin-button--success"}`} onClick={() => updateUser(target,!target.is_active)} disabled={busyKey === `user-${target.id}`}>{target.is_active ? "Deactivate" : "Reactivate"}</button>}<button className="admin-button admin-button--secondary" onClick={() => revokeSessions(target)} disabled={busyKey === `sessions-${target.id}`}>Sign out devices</button></div></td></tr>)}
                  </tbody></TableShell> : <TableEmpty title="No users match"/>}</Panel>
                  <LoadMoreRows meta={listMeta.users} busy={moreBusy === "users"} onClick={() => loadMore("users")} />
                </>
              )}

              {section === "orders" && (
                <>
                  <SectionHeader eyebrow="COMMERCE" title="Orders & payments" description="Review ticket orders, payment status and fulfilment. This list is read-only; payment status must be verified through the payment workflow."/>
                  <div className="admin-toolbar"><SearchField value={query} onChange={setQuery} placeholder="Search order, attendee or event…"/><select className="admin-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option>{["pending","paid","expired","refunded"].map((item) => <option key={item}>{item}</option>)}</select><span className="admin-result-count">{filteredOrders.length} records loaded</span></div>
                  <Panel>{filteredOrders.length ? <TableShell><thead><tr><th>Order</th><th>Attendee</th><th>Event</th><th>Quantity</th><th>Amount</th><th>Status</th><th>Created</th></tr></thead><tbody>
                    {filteredOrders.map((order) => <tr key={order.id}><td>#{order.id}</td><td><strong>{order.attendee_name || `User #${order.attendee_id}`}</strong></td><td>{order.event_title || `Event #${order.event_id}`}</td><td>{order.quantity}</td><td>{money(order.total_minor,order.currency)}</td><td><StatusPill value={order.status}/></td><td>{dateTimeLabel(order.created_at)}</td></tr>)}
                  </tbody></TableShell> : <TableEmpty title="No orders match"/>}</Panel>
                  <LoadMoreRows meta={listMeta.orders} busy={moreBusy === "orders"} onClick={() => loadMore("orders")} />
                </>
              )}

              {section === "refunds" && (
                <>
                  <SectionHeader eyebrow="PAYMENT OPERATIONS" title="Refund management" description="Inspect refund reasons and provider state. Approval triggers the backend refund workflow; the dashboard never marks a provider refund successful by itself."/>
                  <div className="admin-toolbar"><SearchField value={query} onChange={setQuery} placeholder="Search refund or order ID…"/><select className="admin-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option>{["pending","approved","rejected","processing","successful","failed"].map((item) => <option key={item}>{item}</option>)}</select><span className="admin-result-count">{filteredRefunds.length} records loaded</span></div>
                  <Panel>{filteredRefunds.length ? <TableShell><thead><tr><th>Refund</th><th>Order</th><th>Reason</th><th>Amount</th><th>Provider</th><th>Status</th><th>Decision</th></tr></thead><tbody>
                    {filteredRefunds.map((refund) => <tr key={refund.id}><td>#{refund.id}<small>{dateLabel(refund.created_at)}</small></td><td>#{refund.order_id}</td><td className="admin-reason-cell">{refund.reason || "No reason supplied"}</td><td>{money(refund.amount_minor,refund.currency)}</td><td><span>{refund.provider_status || "—"}</span><small>{refund.provider_reference || ""}</small></td><td><StatusPill value={refund.status}/></td><td>{refund.status === "pending" ? <div className="admin-row-actions"><button className="admin-button admin-button--success" onClick={() => decideRefund(refund,"approved")}>Approve</button><button className="admin-button admin-button--danger" onClick={() => decideRefund(refund,"rejected")}>Reject</button></div> : "Final / processing"}</td></tr>)}
                  </tbody></TableShell> : <TableEmpty title="No refund requests match"/>}</Panel>
                  <LoadMoreRows meta={listMeta.refunds} busy={moreBusy === "refunds"} onClick={() => loadMore("refunds")} />
                </>
              )}

              {section === "promoters" && (
                <>
                  <SectionHeader eyebrow="GATETIX AGENTS" title="Promoter applications" description="Approve or reject promoter applications. Approval grants referral eligibility without changing the user's global account role."/>
                  <div className="admin-toolbar"><select className="admin-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select><span className="admin-result-count">{filteredPromoters.length} records loaded</span></div>
                  <Panel>{filteredPromoters.length ? <TableShell><thead><tr><th>Application</th><th>User ID</th><th>Submitted</th><th>Reviewed</th><th>Status</th><th>Actions</th></tr></thead><tbody>
                    {filteredPromoters.map((item) => <tr key={item.id}><td>#{item.id}</td><td>#{item.user_id}</td><td>{dateTimeLabel(item.created_at)}</td><td>{item.reviewed_at ? dateTimeLabel(item.reviewed_at) : "—"}</td><td><StatusPill value={item.status}/></td><td>{item.status === "pending" ? <div className="admin-row-actions"><button className="admin-button admin-button--success" onClick={() => decidePromoter(item,"approved")}>Approve</button><button className="admin-button admin-button--danger" onClick={() => decidePromoter(item,"rejected")}>Reject</button></div> : "Reviewed"}</td></tr>)}
                  </tbody></TableShell> : <TableEmpty title="No promoter applications match"/>}</Panel>
                  <LoadMoreRows meta={listMeta.promoters} busy={moreBusy === "promoters"} onClick={() => loadMore("promoters")} />
                </>
              )}

              {section === "subscriptions" && (
                <>
                  <SectionHeader eyebrow="MEMBERSHIP & AI" title="Subscriptions and AI operations" description="Manage plans and subscription status, inspect subscription revenue and adjust AI credits with a recorded reason."/>
                  <div className="admin-stats-grid admin-stats-grid--three">
                    <StatCard label="Active subscriptions" value={data.subscriptionRevenue?.active_subscriptions ?? "—"} note="Current platform total" icon={BadgeCheck} tone="green"/>
                    <StatCard label="Successful payments" value={data.subscriptionRevenue?.successful_payments ?? "—"} note="Subscription payments" icon={CreditCard} tone="purple"/>
                    <StatCard label="AI requests" value={data.subscriptionRevenue?.ai_requests ?? "—"} note={`${data.subscriptionRevenue?.ai_credits_used ?? 0} credits used`} icon={Sparkles} tone="blue"/>
                  </div>
                  <div className="admin-plan-grid">
                    {data.plans.map((plan) => <article className="admin-plan-card" key={plan.id}>
                      <div className="admin-plan-top"><span className="admin-plan-audience">{plan.audience}</span><StatusPill value={plan.is_active ? "active" : "inactive"}/></div>
                      <h3>{plan.name}</h3><p>{plan.tagline || plan.description || plan.code}</p>
                      <strong>{money(plan.price_minor,plan.currency)} <small>/ month</small></strong>
                      <div className="admin-plan-meta"><span>Annual: {money(plan.annual_price_minor,plan.currency)}</span><span>{plan.ai_credits_monthly} AI credits / month</span></div>
                      <div className="admin-row-actions"><button className="admin-button admin-button--secondary" onClick={() => startPlanEdit(plan)}>Edit plan</button><button className={`admin-button ${plan.is_active ? "admin-button--danger" : "admin-button--success"}`} onClick={() => perform(`plan-state-${plan.id}`,() => request({method:"patch",url:`${endpoints.adminSubscriptions.plans}/${plan.id}`,data:{is_active:!plan.is_active}}),`Plan ${plan.is_active ? "deactivated" : "activated"}.`)}>{plan.is_active ? "Deactivate" : "Activate"}</button></div>
                    </article>)}
                  </div>
                  {editingPlan !== null && <Panel className="admin-form-panel"><div className="admin-panel-heading"><div><h3>Edit subscription plan</h3><p>Changes affect future purchases. Existing subscription price snapshots are preserved.</p></div><button className="admin-icon-button" onClick={() => setEditingPlan(null)} aria-label="Close editor"><X size={17}/></button></div>
                    <form className="admin-form-grid" onSubmit={savePlan}>
                      <label>Plan name<input value={planDraft.name || ""} onChange={(e) => setPlanDraft({...planDraft,name:e.target.value})} required/></label>
                      <label>Tagline<input value={planDraft.tagline || ""} onChange={(e) => setPlanDraft({...planDraft,tagline:e.target.value})}/></label>
                      <label>Monthly price (minor units)<input type="number" min="0" value={planDraft.price_minor || ""} onChange={(e) => setPlanDraft({...planDraft,price_minor:e.target.value})} required/></label>
                      <label>Annual price (minor units)<input type="number" min="0" value={planDraft.annual_price_minor || ""} onChange={(e) => setPlanDraft({...planDraft,annual_price_minor:e.target.value})} required/></label>
                      <label>Monthly AI credits<input type="number" min="0" value={planDraft.ai_credits_monthly || ""} onChange={(e) => setPlanDraft({...planDraft,ai_credits_monthly:e.target.value})}/></label>
                      <label>Rank<input type="number" min="0" value={planDraft.rank || ""} onChange={(e) => setPlanDraft({...planDraft,rank:e.target.value})}/></label>
                      <label className="admin-check-label"><input type="checkbox" checked={Boolean(planDraft.is_active)} onChange={(e) => setPlanDraft({...planDraft,is_active:e.target.checked})}/> Active</label>
                      <label className="admin-check-label"><input type="checkbox" checked={Boolean(planDraft.is_recommended)} onChange={(e) => setPlanDraft({...planDraft,is_recommended:e.target.checked})}/> Recommended</label>
                      <label className="admin-form-full">Description<textarea rows="2" value={planDraft.description || ""} onChange={(e) => setPlanDraft({...planDraft,description:e.target.value})}/></label>
                      <div className="admin-form-actions"><button className="admin-button admin-button--secondary" type="button" onClick={() => setEditingPlan(null)}>Cancel</button><button className="admin-button admin-button--primary" type="submit" disabled={Boolean(busyKey)}>Save plan</button></div>
                    </form>
                  </Panel>}
                  <Panel className="admin-form-panel"><div className="admin-panel-heading"><div><h3>Create a subscription plan</h3><p>Plan prices are supplied in currency minor units, not decimal naira amounts.</p></div></div>
                    <form className="admin-form-grid" onSubmit={createPlan}>
                      <label>Plan code<input value={newPlan.code} onChange={(e) => setNewPlan({...newPlan,code:e.target.value.toLowerCase().replace(/[^a-z0-9_]/g,"_")})} placeholder="attendee_plus" required minLength="3"/></label>
                      <label>Plan name<input value={newPlan.name} onChange={(e) => setNewPlan({...newPlan,name:e.target.value})} required/></label>
                      <label>Audience<select value={newPlan.audience} onChange={(e) => setNewPlan({...newPlan,audience:e.target.value})}><option value="attendee">Attendee</option><option value="organiser">Organiser</option></select></label>
                      <label>Currency<input value={newPlan.currency} maxLength="3" onChange={(e) => setNewPlan({...newPlan,currency:e.target.value.toUpperCase()})}/></label>
                      <label>Monthly price (minor units)<input type="number" min="0" value={newPlan.price_minor} onChange={(e) => setNewPlan({...newPlan,price_minor:e.target.value})}/></label>
                      <label>Annual price (minor units)<input type="number" min="0" value={newPlan.annual_price_minor} onChange={(e) => setNewPlan({...newPlan,annual_price_minor:e.target.value})}/></label>
                      <label>Monthly AI credits<input type="number" min="0" value={newPlan.ai_credits_monthly} onChange={(e) => setNewPlan({...newPlan,ai_credits_monthly:e.target.value})}/></label>
                      <label>Rank<input type="number" min="0" value={newPlan.rank} onChange={(e) => setNewPlan({...newPlan,rank:e.target.value})}/></label>
                      <label className="admin-form-full">Tagline<input value={newPlan.tagline} onChange={(e) => setNewPlan({...newPlan,tagline:e.target.value})}/></label>
                      <label className="admin-form-full">Description<textarea rows="2" value={newPlan.description} onChange={(e) => setNewPlan({...newPlan,description:e.target.value})}/></label>
                      <label className="admin-form-full">Benefits (one per line)<textarea rows="3" value={newPlan.benefits} onChange={(e) => setNewPlan({...newPlan,benefits:e.target.value})}/></label>
                      <label className="admin-form-full">Capabilities (comma separated)<input value={newPlan.capabilities} onChange={(e) => setNewPlan({...newPlan,capabilities:e.target.value})}/></label>
                      <label className="admin-check-label"><input type="checkbox" checked={newPlan.is_active} onChange={(e) => setNewPlan({...newPlan,is_active:e.target.checked})}/> Active</label>
                      <label className="admin-check-label"><input type="checkbox" checked={newPlan.is_recommended} onChange={(e) => setNewPlan({...newPlan,is_recommended:e.target.checked})}/> Recommended</label>
                      <div className="admin-form-actions"><button className="admin-button admin-button--primary" type="submit" disabled={Boolean(busyKey)}>Create plan</button></div>
                    </form>
                  </Panel>
                  <Panel><div className="admin-panel-heading"><div><h3>Subscription revenue & AI usage</h3><p>{data.subscriptionRevenue?.estimated_cost_note || ""}</p></div></div>
                    <div className="admin-revenue-list">{Object.entries(data.subscriptionRevenue?.by_currency_minor || {}).map(([currency,amount]) => <div key={currency}><span>Subscription revenue · {currency}</span><strong>{money(amount,currency)}</strong></div>)}</div>
                    <div className="admin-inline-metrics"><span>Estimated AI cost: <strong>{money(data.subscriptionRevenue?.estimated_ai_cost_minor,"NGN")}</strong></span><span>Active subscriptions: <strong>{data.subscriptionRevenue?.active_subscriptions ?? 0}</strong></span></div>
                  </Panel>
                  <Panel><div className="admin-panel-heading"><div><h3>Customer subscriptions</h3><p>Search is limited to the latest 200 records returned by the API.</p></div></div>
                    <TableShell><thead><tr><th>Customer</th><th>Plan</th><th>Audience</th><th>Billing</th><th>Amount</th><th>Period end</th><th>Status</th><th>Action</th></tr></thead><tbody>
                      {data.subscriptions.map((sub) => <tr key={sub.id}><td><strong>{sub.user_name}</strong><small>{sub.user_email} · #{sub.user_id}</small></td><td>{sub.plan_name}</td><td>{sub.audience}</td><td>{sub.billing_period}</td><td>{money(sub.price_minor,sub.currency)}</td><td>{dateLabel(sub.current_period_end)}</td><td><StatusPill value={sub.status}/></td><td>{["active","suspended"].includes(sub.status) ? <button className="admin-button admin-button--secondary" onClick={() => perform(`subscription-${sub.id}`,() => request({method:"patch",url:endpoints.adminSubscriptions.subscriptionStatus(sub.id),data:{status:sub.status === "active" ? "suspended" : "active"}}),`Subscription ${sub.status === "active" ? "suspended" : "resumed"}.`)}>{sub.status === "active" ? "Suspend" : "Resume"}</button> : "—"}</td></tr>)}
                    </tbody></TableShell>
                  </Panel>
                  <Panel className="admin-form-panel"><div className="admin-panel-heading"><div><h3>Adjust AI credits</h3><p>Every adjustment requires a reason and is written to the credit ledger and admin audit log.</p></div></div>
                    <form className="admin-form-grid" onSubmit={adjustCredits}>
                      <label>User ID<input type="number" min="1" value={creditDraft.user_id} onChange={(e) => setCreditDraft({...creditDraft,user_id:e.target.value})} required/></label>
                      <label>Audience<select value={creditDraft.audience} onChange={(e) => setCreditDraft({...creditDraft,audience:e.target.value})}><option value="attendee">Attendee</option><option value="organiser">Organiser</option></select></label>
                      <label>Credit change (+ or −)<input type="number" min="-100000" max="100000" value={creditDraft.delta} onChange={(e) => setCreditDraft({...creditDraft,delta:e.target.value})} required/></label>
                      <label>Reason<input value={creditDraft.reason} onChange={(e) => setCreditDraft({...creditDraft,reason:e.target.value})} minLength="3" maxLength="200" required/></label>
                      <div className="admin-form-actions"><button className="admin-button admin-button--primary" type="submit" disabled={Boolean(busyKey)}>Apply adjustment</button></div>
                    </form>
                  </Panel>
                </>
              )}

              {section === "content" && (
                <>
                  <SectionHeader eyebrow="CONTENT QUALITY" title="Content & external listings" description="Check curated event sources, artwork credits and verification labels. External listings do not issue GateTix tickets."/>
                  <div className="admin-toolbar"><span className="admin-result-count">{externalEvents.length} external listings · {unverifiedEvents.length} need verification</span><button className="admin-button admin-button--secondary" onClick={() => {setSection("events");setStatusFilter("all");}}>Open full event list</button></div>
                  <Panel>{externalEvents.length ? <TableShell><thead><tr><th>Listing</th><th>Source</th><th>Artwork</th><th>Verification</th><th>Last checked</th><th>Manage</th></tr></thead><tbody>
                    {externalEvents.map((event) => <tr key={event.id}><td><strong>{event.title}</strong><small>{dateLabel(event.starts_at)} · {event.city}</small></td><td>{event.source_url || event.external_url ? <a className="admin-link-button" href={event.source_url || event.external_url} target="_blank" rel="noreferrer">{event.source_name || "Open source"} <ExternalLink size={12}/></a> : "No source link"}</td><td>{event.flyer_is_official ? "Official artwork" : event.flyer_credit || "Uncredited"}</td><td><StatusPill value={event.verification_status}/></td><td>{dateLabel(event.last_verified_at)}</td><td><button className="admin-button admin-button--secondary" onClick={() => openArtwork(event)}>Edit artwork</button></td></tr>)}
                  </tbody></TableShell> : <TableEmpty title="No external listings"/>}</Panel>
                </>
              )}

              {section === "communities" && (
                <>
                  <SectionHeader eyebrow="COMMUNITY GOVERNANCE" title="Communities & event series" description="Review community visibility, ownership and active memberships. Hiding a community preserves its members and content." />
                  <div className="admin-toolbar">
                    <SearchField value={query} onChange={setQuery} placeholder="Search community title or owner…" />
                    <select className="admin-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                      <option value="all">All visibility</option><option value="public">Public</option><option value="hidden">Hidden</option>
                    </select>
                    <span className="admin-result-count">{visibleCommunities} public · {data.communities.length - visibleCommunities} hidden</span>
                  </div>
                  <Panel>{data.communities.filter((item) => {
                    const term = query.trim().toLowerCase();
                    const matches = !term || [item.title,item.organiser_name,item.description].filter(Boolean).join(" ").toLowerCase().includes(term);
                    const visibility = statusFilter === "all" || (statusFilter === "public" ? item.is_public : !item.is_public);
                    return matches && visibility;
                  }).length ? <TableShell><thead><tr><th>Community</th><th>Owner</th><th>Members</th><th>Created</th><th>Visibility</th><th>Moderation</th></tr></thead><tbody>
                    {data.communities.filter((item) => {
                      const term = query.trim().toLowerCase();
                      const matches = !term || [item.title,item.organiser_name,item.description].filter(Boolean).join(" ").toLowerCase().includes(term);
                      const visibility = statusFilter === "all" || (statusFilter === "public" ? item.is_public : !item.is_public);
                      return matches && visibility;
                    }).map((item) => <tr key={item.id}><td><strong>{item.title}</strong><small>Community #{item.id}</small></td><td>{item.organiser_name}<small>Account #{item.organiser_id}</small></td><td>{item.member_count}</td><td>{dateLabel(item.created_at)}</td><td><StatusPill value={item.is_public ? "public" : "hidden"}/></td><td><button className={`admin-button ${item.is_public ? "admin-button--danger" : "admin-button--success"}`} onClick={() => setCommunityPublic(item,!item.is_public)}>{item.is_public ? "Hide community" : "Restore visibility"}</button></td></tr>)}
                  </tbody></TableShell> : <TableEmpty title="No communities match"/>}</Panel>
                  <LoadMoreRows meta={listMeta.communities} busy={moreBusy === "communities"} onClick={() => loadMore("communities")} />
                </>
              )}

              {section === "checkin" && (
                <>
                  <SectionHeader eyebrow="VENUE OPERATIONS" title="Check-in devices" description="Monitor registered event gate devices. Revoking a device blocks future syncs; previously synced scan records are preserved." />
                  <div className="admin-toolbar">
                    <select className="admin-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                      <option value="all">All devices</option><option value="active">Active</option><option value="revoked">Revoked</option>
                    </select>
                    <span className="admin-result-count">{activeCheckinDevices} active · {data.devices.length - activeCheckinDevices} revoked</span>
                  </div>
                  <Panel>{data.devices.filter((device) => statusFilter === "all" || (statusFilter === "active" ? device.is_active : !device.is_active)).length ? <TableShell><thead><tr><th>Device</th><th>Event</th><th>Registered user</th><th>Registered</th><th>Last sync</th><th>Status</th><th>Action</th></tr></thead><tbody>
                    {data.devices.filter((device) => statusFilter === "all" || (statusFilter === "active" ? device.is_active : !device.is_active)).map((device) => <tr key={device.id}><td><strong>{device.label}</strong><small>Device #{device.id}</small></td><td>Event #{device.event_id}</td><td>User #{device.user_id}</td><td>{dateTimeLabel(device.created_at)}</td><td>{dateTimeLabel(device.last_synced_at)}</td><td><StatusPill value={device.is_active ? "active" : "revoked"}/></td><td><button className={`admin-button ${device.is_active ? "admin-button--danger" : "admin-button--success"}`} onClick={() => setDeviceActive(device,!device.is_active)}>{device.is_active ? "Revoke device" : "Reactivate"}</button></td></tr>)}
                  </tbody></TableShell> : <TableEmpty title="No check-in devices match"/>}</Panel>
                  <LoadMoreRows meta={listMeta.devices} busy={moreBusy === "devices"} onClick={() => loadMore("devices")} />
                </>
              )}

              {section === "email" && (
                <>
                  <SectionHeader
                    eyebrow="DELIVERY HEALTH"
                    title="Transactional email"
                    description="Check the live provider configuration and send one diagnostic message to your own administrator account."
                    right={
                      <button
                        type="button"
                        className="admin-button admin-button--secondary"
                        onClick={loadEmailStatus}
                        disabled={emailStatusLoading}
                      >
                        {emailStatusLoading ? "Checking…" : "Refresh status"}
                      </button>
                    }
                  />
                  {emailStatusError && (
                    <div className="admin-notice admin-notice--error">
                      <AlertTriangle size={17} /><span>{emailStatusError}</span>
                    </div>
                  )}
                  {emailStatusLoading && !emailStatus && (
                    <Panel><TableEmpty title="Checking email configuration…" description="Reading provider readiness from the backend. Secret values are never returned." /></Panel>
                  )}
                  {emailStatus && (
                    <>
                      <div className="admin-stats-grid admin-stats-grid--three">
                        <StatCard
                          label="Selected provider"
                          value={emailStatus.provider === "brevo" ? "Brevo" : emailStatus.provider === "smtp" ? "SMTP" : "Not configured"}
                          note="Provider selected by the backend"
                          icon={Mail}
                          tone="purple"
                        />
                        <StatCard
                          label="Configuration"
                          value={emailStatus.configured ? "Ready" : "Incomplete"}
                          note="Presence checks only; no credentials are exposed"
                          icon={emailStatus.configured ? BadgeCheck : AlertTriangle}
                          tone={emailStatus.configured ? "green" : "orange"}
                        />
                        <StatCard
                          label="Environment"
                          value={emailStatus.environment || "Unknown"}
                          note="Production requires Brevo"
                          icon={ShieldCheck}
                          tone="blue"
                        />
                      </div>
                      <Panel>
                        <SectionHeader
                          eyebrow="CONFIGURATION"
                          title="Provider readiness"
                          description="These checks confirm that the expected setting names have non-empty values. They do not reveal or validate secret contents."
                        />
                        <div className="admin-application-details-grid">
                          <div className="admin-application-detail">
                            <span>Brevo API key</span>
                            <strong>{emailStatus.brevo?.api_key_present ? "Present" : "Missing"}</strong>
                          </div>
                          <div className="admin-application-detail">
                            <span>Brevo sender address</span>
                            <strong>{emailStatus.brevo?.sender_email_present ? "Present" : "Missing"}</strong>
                          </div>
                          <div className="admin-application-detail">
                            <span>SMTP username</span>
                            <strong>{emailStatus.smtp?.username_present ? "Present" : "Missing"}</strong>
                          </div>
                          <div className="admin-application-detail">
                            <span>SMTP password</span>
                            <strong>{emailStatus.smtp?.password_present ? "Present" : "Missing"}</strong>
                          </div>
                          <div className="admin-application-detail">
                            <span>SMTP from address</span>
                            <strong>{emailStatus.smtp?.from_address_present ? "Present" : "Missing"}</strong>
                          </div>
                        </div>
                        {emailStatus.missing_configuration?.length > 0 && (
                          <div className="admin-notice admin-notice--warning">
                            <AlertTriangle size={17} />
                            <span>Missing configuration: {emailStatus.missing_configuration.join(", ")}</span>
                          </div>
                        )}
                        <div className="admin-form-actions">
                          <button
                            type="button"
                            className="admin-button admin-button--primary"
                            onClick={sendEmailTest}
                            disabled={!emailStatus.configured || emailTestBusy}
                          >
                            {emailTestBusy ? "Sending test…" : "Send test email to my admin address"}
                          </button>
                          <span className="admin-result-count">Recipient: {user.email}</span>
                        </div>
                        <p className="admin-footnote">
                          A successful test means the provider accepted the message for delivery. It does not guarantee inbox placement; also check spam and sender-domain authentication.
                        </p>
                        {emailTestResult && (
                          <div className={`admin-notice admin-notice--${emailTestResult.type === "success" ? "success" : "error"}`}>
                            {emailTestResult.type === "success" ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />}
                            <span>{emailTestResult.message}</span>
                          </div>
                        )}
                      </Panel>
                    </>
                  )}
                </>
              )}

              {section === "security" && (
                <>
                  <SectionHeader eyebrow="ACCOUNT SECURITY" title="Active sessions" description="Review active login sessions and end all sessions belonging to a user. Refresh-token values and hashes are never exposed." />
                  <div className="admin-stats-grid admin-stats-grid--three">
                    <StatCard label="Active sessions" value={activeSessions} note="Unrevoked and unexpired sessions" icon={ShieldCheck} tone="green"/>
                    <StatCard label="Registered users" value={data.users.length} note="Latest account page loaded" icon={Users} tone="blue"/>
                    <StatCard label="Active gate devices" value={activeCheckinDevices} note="Check-in devices currently trusted" icon={Ticket} tone="purple"/>
                  </div>
                  <Panel>{data.sessions.length ? <TableShell><thead><tr><th>Session</th><th>User account</th><th>Session type</th><th>Created</th><th>Last used</th><th>Expires</th><th>Action</th></tr></thead><tbody>
                    {data.sessions.map((session) => {
                      const target = data.users.find((item) => item.id === session.user_id);
                      return <tr key={session.id}><td>#{session.id}</td><td><strong>{target?.name || `User #${session.user_id}`}</strong><small>{target?.email || "User details not on this page"}</small></td><td>{session.remember_me ? "Remember me · 90 days" : "Standard · 7 days"}</td><td>{dateTimeLabel(session.created_at)}</td><td>{dateTimeLabel(session.last_used_at)}</td><td>{dateTimeLabel(session.expires_at)}</td><td><button className="admin-button admin-button--danger" onClick={() => target && revokeSessions(target)} disabled={!target || busyKey === `sessions-${session.user_id}`}>Sign out user</button></td></tr>;
                    })}
                  </tbody></TableShell> : <TableEmpty title="No active sessions" description="No unrevoked, unexpired sessions were returned by the API."/>}</Panel>
                  <LoadMoreRows meta={listMeta.sessions} busy={moreBusy === "sessions"} onClick={() => loadMore("sessions")} />
                </>
              )}

              {section === "activity" && (
                <>
                  <SectionHeader eyebrow="GOVERNANCE" title="Administrative audit activity" description="A record of administrator decisions and platform-management actions. Treat this history as operational evidence, not as a security-event feed."/>
                  <Panel>{data.activity.length ? <div className="admin-timeline">{data.activity.map((item) => <article className="admin-timeline-item" key={item.id}><span className="admin-timeline-dot"><Activity size={14}/></span><div><div className="admin-timeline-head"><strong>{item.action}</strong><small>{dateTimeLabel(item.created_at)}</small></div><p>{item.target_type}{item.target_id ? ` #${item.target_id}` : ""} · Administrator #{item.actor_id}</p>{item.details && Object.keys(item.details).length > 0 && <pre>{JSON.stringify(item.details,null,2)}</pre>}</div></article>)}</div> : <TableEmpty title="No admin activity recorded"/>}</Panel>
                </>
              )}
            </>
          )}
        </div>
      </main>

      {artworkEvent && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => {if(event.target === event.currentTarget)setArtworkEvent(null);}}>
        <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="artwork-title">
          <div className="admin-modal-heading"><div><span className="admin-eyebrow">CONTENT REVIEW</span><h2 id="artwork-title">Manage event artwork</h2><p>{artworkEvent.title}</p></div><button className="admin-icon-button" onClick={() => setArtworkEvent(null)} aria-label="Close"><X size={18}/></button></div>
          <form className="admin-form-grid" onSubmit={saveArtwork}>
            <label className="admin-form-full">Artwork credit<input value={artworkDraft.poster_credit || ""} onChange={(e) => setArtworkDraft({...artworkDraft,poster_credit:e.target.value})} maxLength="255" placeholder="Photographer, organiser or source"/></label>
            <label>Verification status<select value={artworkDraft.verification_status || "needs_verification"} onChange={(e) => setArtworkDraft({...artworkDraft,verification_status:e.target.value})}><option value="needs_verification">Needs verification</option><option value="verified">Verified</option><option value="checked">Checked</option><option value="unverified">Unverified</option></select></label>
            <label className="admin-check-label"><input type="checkbox" checked={Boolean(artworkDraft.flyer_is_official)} onChange={(e) => setArtworkDraft({...artworkDraft,flyer_is_official:e.target.checked})}/> This is the official flyer or photo</label>
            <label className="admin-form-full">Replace artwork (optional)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setArtworkFile(e.target.files?.[0] || null)}/><small>Images are validated and stored by the backend media service. Maximum upload size is controlled by the server.</small></label>
            <div className="admin-form-actions"><button type="button" className="admin-button admin-button--secondary" onClick={() => setArtworkEvent(null)}>Cancel</button><button className="admin-button admin-button--primary" type="submit" disabled={Boolean(busyKey)}>Save artwork details</button></div>
          </form>
        </section>
      </div>}
    </div>
  );
}
