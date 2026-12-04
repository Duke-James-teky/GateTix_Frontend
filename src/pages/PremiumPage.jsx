import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, Check, Crown, LoaderCircle, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import usePageTitle from "../hooks/usePageTitle";
import { useAuth } from "../context/useAuth";
import { subscriptionService } from "../services/gateTix";
import { readErrorMessage } from "../services/api";
import "../styles/subscriptions.css";

const money = (minor, currency = "NGN") =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format((Number(minor) || 0) / 100);

const dateLabel = (value) => value
  ? new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(value))
  : "Not available";

export default function PremiumPage() {
  usePageTitle("Membership");
  const { user } = useAuth();
  const [audience, setAudience] = useState(user?.role === "organiser" ? "organiser" : "attendee");
  const [billingPeriod, setBillingPeriod] = useState("monthly");
  const [plans, setPlans] = useState([]);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [planData, membership] = await Promise.all([
        subscriptionService.plans(audience),
        subscriptionService.overview(),
      ]);
      setPlans(planData || []);
      setOverview(membership);
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [audience]);

  useEffect(() => { load(); }, [load]);

  const current = overview?.[audience] || overview?.history?.find((item) => item.audience === audience && ["active", "expired"].includes(item.status)) || null;
  const currentCredits = overview?.credits?.[audience] || null;
  const isOrganiser = user?.role === "organiser" || user?.role === "admin";
  const visiblePlans = useMemo(
    () => plans.filter((plan) => plan.is_active).sort((a, b) => a.sort_order - b.sort_order || a.rank - b.rank),
    [plans],
  );

  async function choosePlan(plan) {
    if (plan.audience === "organiser" && !isOrganiser) {
      toast.error("Organiser plans are available after your organiser account is approved.");
      return;
    }
    setBusy(plan.code);
    try {
      const result = await subscriptionService.start(plan.code, billingPeriod);
      if (result.checkout_url) {
        window.location.assign(result.checkout_url);
        return;
      }
      toast.success(result.activated ? "Your membership is active." : "Your request was received.");
      await load();
    } catch (err) {
      toast.error(readErrorMessage(err));
    } finally {
      setBusy("");
    }
  }

  async function cancelCurrent() {
    if (!current?.id) return;
    if (!window.confirm("Cancel this membership at the end of the current billing period?")) return;
    setBusy("cancel");
    try {
      await subscriptionService.cancel(current.id, false);
      toast.success("Cancellation scheduled. Your current access remains until the period ends.");
      await load();
    } catch (err) {
      toast.error(readErrorMessage(err));
    } finally {
      setBusy("");
    }
  }

  async function renewCurrent() {
    if (!current?.id) return;
    setBusy("renew");
    try {
      const result = await subscriptionService.renew(current.id);
      if (result.checkout_url) {
        window.location.assign(result.checkout_url);
        return;
      }
      toast.success("Membership renewal processed.");
      await load();
    } catch (err) {
      toast.error(readErrorMessage(err));
    } finally {
      setBusy("");
    }
  }

  const getPrice = (plan) => billingPeriod === "annual"
    ? (plan.annual_price_minor ?? plan.price_minor * 12)
    : plan.price_minor;

  return (
    <main className="membership-page">
      <section className="membership-hero">
        <span className="membership-eyebrow"><Crown size={15} /> GATETIX MEMBERSHIP</span>
        <h1>Make more of every event.</h1>
        <p>Manage your membership, understand your benefits and access the tools included in your plan.</p>
        <div className="membership-hero-links">
          <Link to="/ai-concierge"><Sparkles size={16} /> Explore AI Concierge</Link>
          <span>Plans and AI access are controlled by your account entitlements.</span>
        </div>
      </section>

      {error && <div className="membership-alert" role="alert">{error} <button onClick={load} type="button"><RefreshCw size={15}/> Retry</button></div>}

      <section className="membership-current">
        <div className="membership-section-heading">
          <div><span className="membership-kicker">YOUR ACCOUNT</span><h2>Current membership</h2></div>
          <button className="membership-refresh" type="button" onClick={load} disabled={loading}><RefreshCw size={15}/> Refresh</button>
        </div>
        {loading ? <div className="membership-loading"><LoaderCircle className="spin" /> Loading membership…</div> : current ? (
          <div className="membership-current-card">
            <div>
              <span className={`membership-status status-${current.status}`}>{current.status}</span>
              <h3>{current.plan_name}</h3>
              <p>{current.billing_period} billing · {money(current.price_minor, current.currency)}</p>
              <small>Access period ends: {dateLabel(current.current_period_end)}</small>
            </div>
            <div className="membership-credit-summary">
              <strong>{currentCredits?.remaining ?? current.ai_credits_monthly ?? 0}</strong>
              <span>AI credits remaining</span>
            </div>
            <div className="membership-current-actions">
              {current.status === "active" && !current.cancel_at_period_end && current.plan_code !== "attendee_free" && current.plan_code !== "organiser_starter" && (
                <button type="button" className="membership-secondary" onClick={cancelCurrent} disabled={busy === "cancel"}>{busy === "cancel" ? "Working…" : "Cancel at period end"}</button>
              )}
              {["active", "expired"].includes(current.status) && current.plan_code !== "attendee_free" && current.plan_code !== "organiser_starter" && (
                <button type="button" className="membership-primary" onClick={renewCurrent} disabled={busy === "renew"}>{busy === "renew" ? "Preparing…" : "Renew membership"}</button>
              )}
            </div>
          </div>
        ) : <p className="membership-empty">No membership record was found for this account.</p>}
      </section>

      <section className="membership-plans">
        <div className="membership-section-heading">
          <div><span className="membership-kicker">CHOOSE YOUR PLAN</span><h2>Plans built around you</h2>
            {!isOrganiser && <p className="membership-apply-note">Want organiser membership? <Link to="/organiser/apply">Apply to become an organiser</Link> first.</p>}
          </div>
          <div className="membership-controls">
            {isOrganiser && <div className="membership-toggle" aria-label="Plan audience">
              <button type="button" className={audience === "attendee" ? "selected" : ""} onClick={() => setAudience("attendee")}>Attendee</button>
              <button type="button" className={audience === "organiser" ? "selected" : ""} onClick={() => setAudience("organiser")}>Organiser</button>
            </div>}
            <div className="membership-toggle" aria-label="Billing period">
              <button type="button" className={billingPeriod === "monthly" ? "selected" : ""} onClick={() => setBillingPeriod("monthly")}>Monthly</button>
              <button type="button" className={billingPeriod === "annual" ? "selected" : ""} onClick={() => setBillingPeriod("annual")}>Annual</button>
            </div>
          </div>
        </div>

        {loading ? <div className="membership-loading"><LoaderCircle className="spin" /> Loading plans…</div> : visiblePlans.length ? (
          <div className="membership-plan-grid">
            {visiblePlans.map((plan) => {
              const selected = current?.plan_code === plan.code && current?.status === "active";
              const price = getPrice(plan);
              return <article className={`membership-plan-card ${plan.is_recommended ? "recommended" : ""}`} key={plan.code}>
                {plan.is_recommended && <span className="membership-recommended">RECOMMENDED</span>}
                <span className="membership-plan-tag">{plan.tagline || plan.audience}</span>
                <h3>{plan.name}</h3>
                <p className="membership-plan-description">{plan.description}</p>
                <div className="membership-price">{price === 0 ? "Free" : money(price, plan.currency)}{price > 0 && <small> / {billingPeriod === "annual" ? "year" : "month"}</small>}</div>
                <div className="membership-ai-credits"><Sparkles size={16}/>{plan.ai_credits_monthly} AI credits per month</div>
                <ul>{(plan.benefits || []).map((benefit) => <li key={benefit}><Check size={15}/>{benefit}</li>)}</ul>
                {selected ? <button className="membership-plan-button current" type="button" disabled><BadgeCheck size={16}/> Current plan</button> :
                  <button className="membership-plan-button" type="button" onClick={() => choosePlan(plan)} disabled={Boolean(busy)}>{busy === plan.code ? "Preparing…" : price === 0 ? "Choose free plan" : "Continue to secure checkout"}</button>}
              </article>;
            })}
          </div>
        ) : <p className="membership-empty">No active plans are available for this account type yet. An administrator may need to seed the free baseline plans.</p>}
      </section>

      <section className="membership-records">
        <div className="membership-section-heading"><div><span className="membership-kicker">ACCOUNT ACTIVITY</span><h2>Payment history</h2></div></div>
        {overview?.payments?.length ? <div className="membership-table-wrap"><table className="membership-table">
          <thead><tr><th>Reference</th><th>Date</th><th>Amount</th><th>Provider</th><th>Status</th></tr></thead>
          <tbody>{overview.payments.slice(0, 8).map((payment) => <tr key={payment.id}>
            <td>{payment.reference}</td><td>{dateLabel(payment.created_at)}</td>
            <td>{money(payment.amount_minor, payment.currency)}</td><td>{payment.provider}</td>
            <td><span className={`membership-status status-${payment.status}`}>{payment.status}</span></td>
          </tr>)}</tbody>
        </table></div> : <p className="membership-empty">No subscription payments have been recorded yet.</p>}
      </section>
      <p className="membership-footnote">Payments are initiated and verified by the GateTix backend. During this rollout, only simulated or Paystack test-mode payments are supported. A successful checkout is not confirmed until the backend verifies it.</p>
    </main>
  );
}
