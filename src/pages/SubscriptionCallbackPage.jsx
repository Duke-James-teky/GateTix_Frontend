import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, CircleAlert, LoaderCircle } from "lucide-react";
import { subscriptionService } from "../services/gateTix";
import { readErrorMessage } from "../services/api";
import usePageTitle from "../hooks/usePageTitle";
import "../styles/subscriptions.css";

export default function SubscriptionCallbackPage() {
  usePageTitle("Confirm membership payment");
  const [params] = useSearchParams();
  const reference = params.get("reference") || params.get("trxref");
  const [status, setStatus] = useState(reference ? "checking" : "error");
  const [message, setMessage] = useState(reference
    ? "Confirming your payment with GateTix…"
    : "We could not find a payment reference. Check your membership page before trying again.");

  useEffect(() => {
    let active = true;
    if (!reference) return undefined;
    subscriptionService.verify(reference)
      .then(() => {
        if (!active) return;
        setStatus("success");
        setMessage("Your payment has been verified and your membership is active.");
      })
      .catch((error) => {
        if (!active) return;
        setStatus("error");
        setMessage(readErrorMessage(error));
      });
    return () => { active = false; };
  }, [reference]);

  return <main className="subscription-callback">
    {status === "checking" ? <LoaderCircle className="spin" size={38}/> :
      status === "success" ? <CheckCircle2 size={42}/> : <CircleAlert size={42}/>}
    <h1>{status === "success" ? "Payment confirmed" : status === "error" ? "We couldn't confirm that payment" : "Verifying your payment"}</h1>
    <p>{message}</p>
    <Link to="/premium">Return to membership</Link>
  </main>;
}
