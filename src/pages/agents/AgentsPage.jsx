import { useCallback, useMemo, useState } from "react";
import { Check, Copy, Link2, Percent, TrendingUp } from "lucide-react";
import usePageTitle from "../../hooks/usePageTitle";
import useAsync from "../../hooks/useAsync";
import { request } from "../../services/gateTix";
import { endpoints } from "../../services/endpoints";
import { readErrorMessage } from "../../services/api";
import PageHeading from "../../components/common/PageHeading";
import EmptyState from "../../components/common/EmptyState";
import Alert from "../../components/common/Alert";
import { formatMoney } from "../../utils/format";

export default function AgentsPage() {
  usePageTitle("Agents & promoters");
  const [copied, setCopied] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [applying, setApplying] = useState(false);

  const statusLoader = useCallback(() => request({ method: "get", url: endpoints.promoters.status }), []);
  const { data: promoterStatus, loading: statusLoading, reload: reloadStatus } = useAsync(statusLoader, []);

  const linksLoader = useCallback(() => request({ method: "get", url: endpoints.promoters.myLinks }), []);
  const { data: links } = useAsync(linksLoader, []);
  const linkList = Array.isArray(links) ? links : links?.items || [];

  const commissionsLoader = useCallback(() => request({ method: "get", url: endpoints.promoters.myCommissions }), []);
  const { data: commissions } = useAsync(commissionsLoader, []);
  const commList = useMemo(() => Array.isArray(commissions) ? commissions : commissions?.items || [], [commissions]);

  const attributedLoader = useCallback(() => request({ method: "get", url: endpoints.promoters.attributedOrders }).catch(() => []), []);
  const { data: attributed } = useAsync(attributedLoader, []);
  const attributedList = Array.isArray(attributed) ? attributed : attributed?.items || [];

  const activeLinks = linkList.filter((link) => link.is_active).length;
  const commissionTotals = useMemo(() => {
    const totals = {};
    commList.forEach((entry) => {
      const currency = entry.currency || "NGN";
      totals[currency] = (totals[currency] || 0) + Number(entry.amount_minor || 0);
    });
    return totals;
  }, [commList]);
  const commissionLabel = Object.keys(commissionTotals).length
    ? Object.entries(commissionTotals).map(([currency, amount]) => formatMoney(amount, currency)).join(" · ")
    : "—";

  async function handleApply() {
    setError(""); setSuccess(""); setApplying(true);
    try {
      await request({ method: "post", url: endpoints.promoters.apply });
      setSuccess("Your promoter application has been submitted for admin review.");
      await reloadStatus();
    } catch (err) { setError(readErrorMessage(err)); }
    finally { setApplying(false); }
  }

  async function copyLink(link) {
    const url = new URL(`/events/${link.event_id}?ref=${encodeURIComponent(link.code)}`, window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(String(link.id));
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setError("Clipboard access was blocked. Copy the referral code instead: " + link.code);
    }
  }

  return (
    <section className="container section">
      <PageHeading eyebrow="GATETIX AGENTS" title="Promoter workspace" description="Apply to become a promoter, share event referral links and track attributed ticket sales and commissions." />
      {error && <Alert tone="error">{error}</Alert>}
      {success && <Alert tone="success">{success}</Alert>}

      {statusLoading ? <p className="muted">Checking your promoter status…</p> : (
        <section className="panel" style={{ marginBottom: 26 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
            <div>
              <span className="section-kicker">APPLICATION STATUS</span>
              <h2 style={{ margin: "6px 0" }}>
                {promoterStatus?.is_approved ? "Your promoter account is approved"
                  : promoterStatus?.status === "pending" ? "Your application is under review"
                    : promoterStatus?.status === "rejected" ? "Your previous application was not approved"
                      : "Become a GateTix promoter"}
              </h2>
              <p className="muted" style={{ margin: 0 }}>
                {promoterStatus?.is_approved ? "Organisers can now create event-specific referral links for you."
                  : promoterStatus?.status === "pending" ? "An administrator will review your application. You do not need to apply again."
                    : "Promoters help events reach more people and earn the commission agreed with each organiser."}
              </p>
            </div>
            {!promoterStatus?.is_approved && promoterStatus?.status !== "pending" && (
              <button className="button button-primary" type="button" onClick={handleApply} disabled={applying}>
                {applying ? "Submitting…" : promoterStatus?.status === "rejected" ? "Apply again" : "Apply to become a promoter"}
              </button>
            )}
            {promoterStatus?.is_approved && <span className="badge badge-green">Approved</span>}
            {promoterStatus?.status === "pending" && <span className="badge badge-amber">Pending review</span>}
          </div>
        </section>
      )}

      {promoterStatus?.is_approved && (
        <>
          <div className="studio-stats">
            <article className="studio-stat"><span className="studio-stat-icon"><Link2 size={19} /></span><div><strong>{linkList.length}</strong><span>Referral links</span></div></article>
            <article className="studio-stat"><span className="studio-stat-icon is-green"><TrendingUp size={19} /></span><div><strong>{activeLinks}</strong><span>Active links</span></div></article>
            <article className="studio-stat"><span className="studio-stat-icon is-amber"><Percent size={19} /></span><div><strong>{commissionLabel}</strong><span>Recorded commissions</span></div></article>
          </div>

          <div className="home-section-head"><div><span className="section-kicker">SHARE & EARN</span><h2>My referral links</h2></div></div>
          {linkList.length === 0 ? (
            <EmptyState title="No referral links yet" description="An organiser must create an event-specific referral link for your account before you can share it." />
          ) : (
            <div className="agent-link-grid">{linkList.map((link) => (
              <article className="agent-link-card" key={link.id}>
                <span className="agent-link-icon"><Link2 size={18} /></span>
                <div className="agent-link-copy"><strong>{link.event_title || `Event #${link.event_id}`}</strong><span className="mono">{link.code}</span><small>{link.is_active ? "Active" : "Inactive"} · {(Number(link.commission_bps || 0) / 100).toFixed(2)}% commission</small></div>
                <button type="button" className="button button-ghost button-small" onClick={() => copyLink(link)} disabled={!link.is_active}>
                  {copied === String(link.id) ? <Check size={14} /> : <Copy size={14} />}{copied === String(link.id) ? "Copied" : "Copy link"}
                </button>
              </article>
            ))}</div>
          )}

          <div className="home-section-head" style={{ marginTop: 34 }}><div><span className="section-kicker">PERFORMANCE</span><h2>Attributed orders</h2></div></div>
          {attributedList.length === 0 ? <EmptyState title="No attributed orders yet" description="Orders completed through your referral links will appear here." /> : (
            <div className="panel table-wrap"><table className="data-table">
              <thead><tr><th>Order</th><th>Event</th><th>Tickets</th><th>Total</th><th>Commission</th><th>Status</th></tr></thead>
              <tbody>{attributedList.map((entry) => (
                <tr key={entry.order_id}><td>#{entry.order_id}</td><td>{entry.event_title}</td><td>{entry.quantity}</td><td>{formatMoney(entry.total_minor, entry.currency)}</td><td>{entry.commission_amount_minor ? formatMoney(entry.commission_amount_minor, entry.currency) : "—"}</td><td><span className={`badge badge-${entry.order_status || "neutral"}`}>{entry.order_status}</span></td></tr>
              ))}</tbody>
            </table></div>
          )}

          <div className="home-section-head" style={{ marginTop: 34 }}><div><span className="section-kicker">EARNINGS</span><h2>Commissions</h2></div></div>
          {commList.length === 0 ? <EmptyState title="No commissions yet" description="Commission entries appear after an attributed order is paid and verified." /> : (
            <div className="panel table-wrap"><table className="data-table">
              <thead><tr><th>Order</th><th>Amount</th><th>Currency</th><th>Status</th></tr></thead>
              <tbody>{commList.map((entry) => (
                <tr key={entry.id}><td>#{entry.order_id}</td><td>{formatMoney(entry.amount_minor, entry.currency)}</td><td>{entry.currency}</td><td><span className={`badge badge-${entry.status || "neutral"}`}>{entry.status}</span></td></tr>
              ))}</tbody>
            </table></div>
          )}
        </>
      )}
    </section>
  );
}
