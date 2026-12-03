import { useCallback } from "react";
import { Link } from "react-router-dom";
import { Receipt } from "lucide-react";
import usePageTitle from "../hooks/usePageTitle";
import useAsync from "../hooks/useAsync";
import { orderService } from "../services/gateTix";
import { readErrorMessage } from "../services/api";
import PageHeading from "../components/common/PageHeading";
import EmptyState from "../components/common/EmptyState";
import { formatMoney } from "../utils/format";
import Alert from "../components/common/Alert";
import { useState } from "react";

export default function OrdersPage() {
  usePageTitle("My orders");
  const [error, setError] = useState("");
  const loader = useCallback(() => orderService.list({ page: 1, size: 50 }), []);
  const { data, loading, reload } = useAsync(loader, []);
  const orders = data?.items || [];

  async function handleRefund(orderId) {
    setError("");
    try {
      await orderService.refund(orderId);
      reload();
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  return (
    <section className="container section">
      <PageHeading eyebrow="ATTENDEE" title="My orders" description="Every order you've placed on GateTix." />

      {error && <Alert tone="error">{error}</Alert>}

      {loading && <p className="muted">Loading orders…</p>}

      {!loading && orders.length === 0 && (
        <EmptyState
          title="No orders yet"
          description="When you book an event, your order will appear here."
          action={<Link to="/events" className="button button-primary">Explore events</Link>}
        />
      )}

      {orders.length > 0 && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Event</th>
                <th>Tier</th>
                <th>Qty</th>
                <th>Total</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>#{order.id}</td>
                  <td>{order.event_title}</td>
                  <td>{order.tier_name}</td>
                  <td>{order.quantity}</td>
                  <td>{formatMoney(order.total_minor, order.currency)}</td>
                  <td><span className={`badge badge-${order.status}`}>{order.status}</span></td>
                  <td>
                    <Link to={`/orders/${order.id}`} className="text-link">View</Link>
                    {order.status === "paid" && (
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => handleRefund(order.id)}
                        style={{ marginLeft: 12 }}
                      >
                        Refund
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
