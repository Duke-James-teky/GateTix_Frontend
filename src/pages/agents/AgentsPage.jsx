import { useCallback, useMemo, useState } from "react";
import { Check, Copy, Link2, Percent, TrendingUp } from "lucide-react";
import usePageTitle from "../../hooks/usePageTitle";
import useAsync from "../../hooks/useAsync";
import { request } from "../../services/gateTix";
import { endpoints } from "../../services/endpoints";
import PageHeading from "../../components/common/PageHeading";
import EmptyState from "../../components/common/EmptyState";
import { formatMoney } from "../../utils/format";

export default function AgentsPage() {
  usePageTitle("Agents & promoters");
  const [copied, setCopied] = useState("");

  const linksLoader = useCallback(
    () => request({ method: "get", url: endpoints.promoters.myLinks }).catch(() => []),
    [],
  );
  const { data: links } = useAsync(linksLoader, []);
  const linkList = (Array.isArray(links) ? links : links?.items) || [];

  const commissionsLoader = useCallback(
    () => request({ method: "get", url: endpoints.promoters.myCommissions }).catch(() => []),
    [],
  );
  const { data: commissions } = useAsync(commissionsLoader, []);
  const commList = useMemo(
    () => (Array.isArray(commissions) ? commissions : commissions?.items) || [],
    [commissions],
  );

  const attributedLoader = useCallback(
    () =>
      request({ method: "get", url: endpoints.promoters.attributedOrders }).catch(() => []),
    [],
  );
  const { data: attributed } = useAsync(attributedLoader, []);
  const attributedList = (Array.isArray(attributed) ? attributed : attributed?.items) || [];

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
    ? Object.entries(commissionTotals)
        .map(([currency, amount]) => formatMoney(amount, currency))
        .join(" · ")
    : "—";

  async function copyLink(link) {
    const url = link.url || link.referral_url || link.link || link.code;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(String(link.id));
      setTimeout(() => setCopied(""), 1800);
    } catch {
      /* clipboard may be unavailable; the code remains selectable */
    }
  }

  return (
    <section className="container section">
      <PageHeading
        eyebrow="AGENTS"
        title="Agents & promoters"
        description="Your referral links, attributed orders and commission performance."
      />

      <div className="studio-stats">
        <article className="studio-stat">
          <span className="studio-stat-icon"><Link2 size={19} /></span>
          <div><strong>{linkList.length}</strong><span>Referral links</span></div>
        </article>
        <article className="studio-stat">
          <span className="studio-stat-icon is-green"><TrendingUp size={19} /></span>
          <div><strong>{activeLinks}</strong><span>Active links</span></div>
        </article>
        <article className="studio-stat">
          <span className="studio-stat-icon is-amber"><Percent size={19} /></span>
          <div><strong>{commissionLabel}</strong><span>Commission earned</span></div>
        </article>
      </div>

      <div className="home-section-head">
        <div>
          <span className="section-kicker">SHARE & EARN</span>
          <h2>My referral links</h2>
        </div>
      </div>
      {linkList.length === 0 ? (
        <EmptyState
          title="No referral links yet"
          description="When an organiser creates a referral link for you, it will appear here with its commission terms."
        />
      ) : (
        <div className="agent-link-grid">
          {linkList.map((link) => (
            <article className="agent-link-card" key={link.id}>
              <span className="agent-link-icon"><Link2 size={18} /></span>
              <div className="agent-link-copy">
                <strong>{link.event_title || `Event #${link.event_id}`}</strong>
                <span className="mono">{link.code}</span>
                <small>
                  {link.is_active ? "Active" : "Inactive"}
                  {link.commission_bps
                    ? ` · ${(Number(link.commission_bps) / 100).toFixed(2)}% commission`
                    : ""}
                </small>
              </div>
              <button
                type="button"
                className="button button-ghost button-small"
                onClick={() => copyLink(link)}
                disabled={!link.is_active}
              >
                {copied === String(link.id) ? <Check size={14} /> : <Copy size={14} />}
                {copied === String(link.id) ? "Copied" : "Copy"}
              </button>
            </article>
          ))}
        </div>
      )}

      <div className="home-section-head" style={{ marginTop: 34 }}>
        <div>
          <span className="section-kicker">PERFORMANCE</span>
          <h2>Attributed orders</h2>
        </div>
      </div>
      {attributedList.length === 0 ? (
        <EmptyState title="No attributed orders yet" description="Orders made through your links will appear here." />
      ) : (
        <div className="panel table-wrap">
          <table className="data-table">
            <thead><tr><th>Order</th><th>Event</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>
              {attributedList.map((entry) => (
                <tr key={entry.id || entry.order_id}>
                  <td>#{entry.order_id || entry.id}</td>
                  <td>{entry.event_title || entry.event_id || "—"}</td>
                  <td>{formatMoney(entry.total_minor ?? entry.amount_minor, entry.currency || "NGN")}</td>
                  <td><span className={`badge badge-${entry.status || "neutral"}`}>{entry.status || "—"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="home-section-head" style={{ marginTop: 34 }}>
        <div>
          <span className="section-kicker">EARNINGS</span>
          <h2>Commissions</h2>
        </div>
      </div>
      {commList.length === 0 ? (
        <EmptyState title="No commissions yet" description="Commission entries appear after attributed orders are paid." />
      ) : (
        <div className="panel table-wrap">
          <table className="data-table">
            <thead><tr><th>Order</th><th>Amount</th><th>Currency</th><th>Status</th></tr></thead>
            <tbody>
              {commList.map((entry) => (
                <tr key={entry.id}>
                  <td>#{entry.order_id}</td>
                  <td>{formatMoney(entry.amount_minor, entry.currency)}</td>
                  <td>{entry.currency}</td>
                  <td><span className={`badge badge-${entry.status || "neutral"}`}>{entry.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
