import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, XCircle } from "lucide-react";
import { orderService } from "../../services/gateTix";
import { readErrorMessage } from "../../services/api";
import Alert from "../../components/common/Alert";

export default function PaymentCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState("verifying");
  const [message, setMessage] = useState("Verifying your payment…");

  useEffect(() => {
    const reference = params.get("reference") || params.get("trxref");
    const orderId =
      params.get("orderId") ||
      params.get("order_id") ||
      window.sessionStorage.getItem("gatetix.pending_order");
    if (!orderId || !reference) {
      setStatus("error");
      setMessage("Missing payment reference. Please check My tickets.");
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        await orderService.verifyPayment(orderId, reference);
        if (cancelled) return;
        window.sessionStorage.removeItem("gatetix.pending_order");
        setStatus("success");
        setMessage("Payment verified. Your tickets are ready.");
        setTimeout(() => navigate(`/my-tickets?order=${orderId}`), 1500);
      } catch (err) {
        if (cancelled) return;
        setStatus("error");
        setMessage(readErrorMessage(err));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [params, navigate]);

  return (
    <section className="container auth-wrap">
      <div className="auth-card" style={{ textAlign: "center" }}>
        {status === "verifying" && <div className="spinner" style={{ margin: "0 auto 16px" }} />}
        {status === "success" && <CheckCircle2 size={48} color="var(--green)" style={{ margin: "0 auto 16px" }} />}
        {status === "error" && <XCircle size={48} color="#ff6b6b" style={{ margin: "0 auto 16px" }} />}
        <h1>{status === "verifying" ? "Verifying payment" : status === "success" ? "Payment successful" : "Payment not verified"}</h1>
        <p className="muted">{message}</p>
        {status === "error" && (
          <button className="button button-primary button-full" type="button" onClick={() => navigate("/my-tickets")}>
            Go to my tickets
          </button>
        )}
      </div>
    </section>
  );
}
