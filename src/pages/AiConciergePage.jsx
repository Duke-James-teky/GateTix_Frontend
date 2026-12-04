import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bot, LoaderCircle, Send, Sparkles, UserRound } from "lucide-react";
import { toast } from "sonner";
import usePageTitle from "../hooks/usePageTitle";
import { useAuth } from "../context/useAuth";
import { subscriptionService } from "../services/gateTix";
import { readErrorMessage } from "../services/api";
import "../styles/subscriptions.css";

export default function AiConciergePage() {
  usePageTitle("AI Concierge");
  const { user } = useAuth();
  const audience = user?.role === "organiser" ? "organiser" : "attendee";
  const [overview, setOverview] = useState(null);
  const [usage, setUsage] = useState([]);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [data, usageData] = await Promise.all([
        subscriptionService.overview(),
        subscriptionService.usage(8).catch(() => []),
      ]);
      setOverview(data);
      setUsage(usageData || []);
      setError("");
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const credits = overview?.credits?.[audience];
  const enabled = Boolean(overview?.ai_available && credits && credits.remaining > 0);
  const canSend = useMemo(() => input.trim().length >= 2 && !sending && enabled, [input, sending, enabled]);

  async function sendMessage(event) {
    event.preventDefault();
    const message = input.trim();
    if (!message || sending || !enabled) return;
    const history = messages.slice(-12).map(({ role, content }) => ({ role, content }));
    setMessages((items) => [...items, { role: "user", content: message }]);
    setInput("");
    setSending(true);
    try {
      const result = await subscriptionService.concierge(message, history, audience);
      setMessages((items) => [...items, { role: "assistant", content: result.reply }]);
      setOverview((old) => old ? {
        ...old,
        credits: { ...old.credits, [audience]: result.credits },
      } : old);
    } catch (err) {
      toast.error(readErrorMessage(err));
      setMessages((items) => [...items, { role: "assistant", content: "I couldn't complete that request. Please try again later." }]);
      await load();
    } finally {
      setSending(false);
    }
  }

  return <main className="ai-page">
    <header className="ai-header">
      <span className="membership-eyebrow"><Sparkles size={15}/> GATETIX AI</span>
      <h1>Your event companion.</h1>
      <p>Ask for help discovering events or understanding how to use GateTix. The assistant will not book tickets or confirm payments for you.</p>
      <Link to="/premium">View membership plans</Link>
    </header>
    <section className="ai-panel">
      <div className="ai-panel-head">
        <div className="ai-avatar"><Bot size={21}/></div>
        <div><strong>GateTix Concierge</strong><span>Event discovery and platform help</span></div>
        <div className="ai-credit-pill">{loading ? "…" : `${credits?.remaining ?? 0} credits left`}</div>
      </div>
      {error && <p className="membership-alert" role="alert">{error}</p>}
      {!loading && !overview?.ai_available && <div className="ai-unavailable">
        <Sparkles size={24}/><h2>AI is not available yet</h2>
        <p>The AI provider has not been enabled on the GateTix backend. The interface is ready, but no AI requests will be sent until the service is configured.</p>
      </div>}
      {!loading && overview?.ai_available && (!credits || credits.remaining < 1) && <div className="ai-unavailable">
        <h2>No AI credits available</h2><p>Your current plan has no remaining AI credits. Check the available plans for an option with AI access.</p><Link to="/premium">Explore plans</Link>
      </div>}
      <div className="ai-messages" aria-live="polite">
        {!messages.length && <div className="ai-welcome"><Bot size={28}/><strong>What would you like help with?</strong><p>Try asking about finding events, ticket types, or using your GateTix account.</p></div>}
        {messages.map((item, index) => <div className={`ai-message ${item.role}`} key={`${item.role}-${index}`}>
          <span className="ai-message-icon">{item.role === "user" ? <UserRound size={16}/> : <Bot size={16}/>}</span>
          <p>{item.content}</p>
        </div>)}
        {sending && <div className="ai-thinking"><LoaderCircle className="spin" size={16}/> GateTix is preparing a response…</div>}
      </div>
      <form className="ai-compose" onSubmit={sendMessage}>
        <textarea value={input} onChange={(event) => setInput(event.target.value)} placeholder={enabled ? "Ask GateTix Concierge…" : "AI chat is currently unavailable"} rows={2} maxLength={1000} disabled={!enabled || sending}/>
        <button type="submit" disabled={!canSend} aria-label="Send message"><Send size={18}/></button>
      </form>
      <p className="ai-disclaimer">AI responses can be inaccurate. Always check event details and payment status in GateTix before taking action.</p>
    </section>
    <section className="ai-usage">
      <div className="membership-section-heading"><div><span className="membership-kicker">YOUR AI ACTIVITY</span><h2>Recent usage</h2></div></div>
      {usage.length ? <div className="membership-table-wrap"><table className="membership-table">
        <thead><tr><th>Feature</th><th>Date</th><th>Credits</th><th>Status</th></tr></thead>
        <tbody>{usage.map((item) => <tr key={item.id}>
          <td>{item.feature}</td><td>{item.created_at ? new Date(item.created_at).toLocaleString() : "—"}</td>
          <td>{item.credits_used}</td><td>{item.status}</td>
        </tr>)}</tbody>
      </table></div> : <p className="membership-empty">Your AI activity will appear here when you start using AI features.</p>}
    </section>
  </main>;
}
