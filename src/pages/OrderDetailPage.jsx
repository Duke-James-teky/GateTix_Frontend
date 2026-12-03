import { useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import usePageTitle from "../hooks/usePageTitle";
import useAsync from "../hooks/useAsync";
import { orderService } from "../services/gateTix";
import { readErrorMessage } from "../services/api";
import { useState } from "react";
import PageHeading from "../components/common/PageHeading";
import Alert from "../components/common/Alert";
import { formatMoney } from "../utils/format";

export default function OrderDetailPage() {
  usePageTitle("Order details");
  const { orderId } = useParams();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const loader = useCallback(() => orderService.detail(orderId), [orderId]);
  const { data: order, loading, reload } = useAsync(loader, [orderId]);

  async function handleRefund() {
    setError("");
    setSuccess("");
    try {
      await orderService.refund(orderId);
      setSuccess("Refund requested. An administrator will review it.");
      reload();
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  if (loading) return <section className="container section"><p className="muted">Loading order…</p></section>;
  if (!order) return <section className="container section"><Alert tone="error">Order not found.</Alert></section>;

  return (
    <section className="container section">
      <PageHeading eyebrow="ATTENDEE" title={`Order #${order.id}`} description={order.event_title} />
      {error && <Alert tone="error">{error}</Alert>}
      {success && <Alert tone="success">{success}</Alert>}

      <div className="panel">
        <div className="checkout-row"><span className="muted">Status</span><strong>{order.status}</strong></div>
        <div className="checkout-row"><span className="muted">Event</span><strong>{order.event_title}</strong></div>
        <div className="checkout-row"><span className="muted">Tier</span><strong>{order.tier_name}</strong></div>
        <div className="checkout-row"><span className="muted">Quantity</span><strong>{order.quantity}</strong></div>
        <div className="checkout-row"><span className="muted">Total</span><strong>{formatMoney(order.total_minor, order.currency)}</strong></div>
        <div className="checkout-row"><span className="muted">Paid at</span><strong>{order.paid_at ? new Date(order.paid_at).toLocaleString() : "—"}</strong></div>
      </div>

      <div style={{ marginTop: 16, display: "flex", gap: 12 }}>
        {order.status === "paid" && (
          <button type="button" className="button button-ghost" onClick={handleRefund}>
            Request refund
          </button>
        )}
        {order.status === "pending" && (
          <Link to={`/checkout/${order.id}`} className="button button-primary">Complete payment</Link>
        )}
        <Link to="/my-tickets" className="button button-ghost">My tickets</Link>
      </div>
    </section>
  );
}
