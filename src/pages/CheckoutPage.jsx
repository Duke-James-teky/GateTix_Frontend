import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { CreditCard, ArrowLeft, ShieldCheck } from "lucide-react";
import useAsync from "../hooks/useAsync";
import { orderService } from "../services/gateTix";
import { readErrorMessage } from "../services/api";
import { useAuth } from "../context/useAuth";
import Alert from "../components/common/Alert";
import PageHeading from "../components/common/PageHeading";
import { formatMoney } from "../utils/format";

export default function CheckoutPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const simulatedPayments = import.meta.env.VITE_PAYMENT_MODE === "simulated";
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");

  const loader = async () => orderService.detail(orderId);
  const { data: order, loading, error: loadError } = useAsync(loader, [orderId]);

  useEffect(() => {
    if (!isAuthenticated) navigate("/login", { replace: true });
  }, [isAuthenticated, navigate]);

  async function handlePay() {
    setError("");
    setPaying(true);
    try {
      if (simulatedPayments) {
        await orderService.simulatePayment(orderId);
        navigate("/my-tickets?order=" + orderId);
        return;
      }
      const payment = await orderService.startPayment(orderId);
      if (payment?.authorization_url) {
        window.sessionStorage.setItem("gatetix.pending_order", String(orderId));
        window.location.href = payment.authorization_url;
        return;
      }
      if (payment?.status === "paid") {
        navigate(`/my-tickets?order=${orderId}`);
        return;
      }
      setError("No payment URL returned by the backend.");
    } catch (err) {
      // Simulated fallback only when backend payment mode is simulated
      const msg = readErrorMessage(err);
      if (/simulated/i.test(msg)) {
        try {
          await orderService.simulatePayment(orderId);
          navigate(`/my-tickets?order=${orderId}`);
          return;
        } catch (simErr) {
          setError(readErrorMessage(simErr));
        }
      } else {
        setError(msg);
      }
    } finally {
      setPaying(false);
    }
  }

  if (loading) {
    return (
      <section className="container section">
        <PageHeading title="Checkout" />
        <p className="muted">Loading order…</p>
      </section>
    );
  }

  if (loadError || !order) {
    return (
      <section className="container section">
        <Link to="/my-tickets" className="text-link"><ArrowLeft size={14} /> Back</Link>
        <Alert tone="error">{loadError?.userMessage || "Order not found."}</Alert>
      </section>
    );
  }

  return (
    <section className="container section checkout-wrap">
      <PageHeading eyebrow="CHECKOUT" title={simulatedPayments ? "Complete demo checkout" : "Complete your payment"} description={simulatedPayments ? "Local development only. This confirms a simulated payment and does not move money." : "You will be redirected to the Paystack test checkout."} />

      <div className="checkout-card">
        <div className="checkout-row">
          <span className="muted">Order</span>
          <strong>#{order.id}</strong>
        </div>
        <div className="checkout-row">
          <span className="muted">Event</span>
          <strong>{order.event_title}</strong>
        </div>
        <div className="checkout-row">
          <span className="muted">Ticket</span>
          <strong>{order.tier_name} × {order.quantity}</strong>
        </div>
        <div className="checkout-row">
          <span className="muted">Ticket subtotal</span>
          <strong>{formatMoney(order.total_minor, order.currency)}</strong>
        </div>
        {(
          <div className="checkout-row">
            <span className="muted">GateTix service fee</span>
            <strong>{formatMoney(order.service_fee_minor, order.currency)}</strong>
          </div>
        )}
        {(
          <div className="checkout-row">
            <span className="muted">Payment processing fee (estimated)</span>
            <strong>{formatMoney(order.processing_fee_minor, order.currency)}</strong>
          </div>
        )}
        <div className="checkout-row">
          <span className="muted">Total due</span>
          <strong className="checkout-total">
            {formatMoney(order.buyer_total_minor ?? order.total_minor, order.currency)}
          </strong>
        </div>
        <p className="muted checkout-note">
          The fee breakdown is calculated by GateTix and fixed for this order before you continue to payment.
        </p>

        {error && <Alert tone="error">{error}</Alert>}

        <button className="button button-primary button-full" type="button" onClick={handlePay} disabled={paying || order.status === "paid"}>
          {order.status === "paid"
            ? "Already paid"
            : paying
              ? "Redirecting…"
              : (<><CreditCard size={17} /> {simulatedPayments ? "Confirm demo payment" : "Pay with Paystack"}</>)}
        </button>

        <p className="muted checkout-note">
          <ShieldCheck size={14} /> Tickets are issued only after the backend verifies your payment.
        </p>
        <Link to={`/events/${order.event_id || ""}`} className="text-link">
          <ArrowLeft size={14} /> Back to event
        </Link>
      </div>
    </section>
  );
}
