import { useCallback } from "react";
import usePageTitle from "../hooks/usePageTitle";
import useAsync from "../hooks/useAsync";
import { waitlistService } from "../services/gateTix";
import { readErrorMessage } from "../services/api";
import PageHeading from "../components/common/PageHeading";
import EmptyState from "../components/common/EmptyState";
import Alert from "../components/common/Alert";
import { useState } from "react";

export default function WaitlistPage() {
  usePageTitle("My waitlist");
  const [error, setError] = useState("");
  const loader = useCallback(() => waitlistService.mine(), []);
  const { data, loading, reload } = useAsync(loader, []);
  const items = (Array.isArray(data) ? data : data?.items) || [];

  async function handleLeave(id) {
    try {
      await waitlistService.leave(id);
      reload();
    } catch (e) {
      setError(readErrorMessage(e));
    }
  }

  async function handleClaim(id) {
    try {
      await waitlistService.claim(id);
      reload();
    } catch (e) {
      setError(readErrorMessage(e));
    }
  }

  return (
    <section className="container section">
      <PageHeading eyebrow="ATTENDEE" title="My waitlist" description="Tiers you're waiting on." />
      {error && <Alert tone="error">{error}</Alert>}
      {loading && <p className="muted">Loading…</p>}
      {!loading && items.length === 0 && (
        <EmptyState title="No waitlist entries" description="Join a waitlist from a sold-out event page." />
      )}
      <div className="notification-list">
        {items.map((entry) => (
          <div key={entry.id} className="notification-item">
            <div>
              <strong>Event #{entry.event_id}</strong>
              <p className="muted">Tier #{entry.tier_id} · status: {entry.status}</p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {entry.status === "offered" && (
                <button type="button" className="button button-primary button-small" onClick={() => handleClaim(entry.id)}>
                  Claim
                </button>
              )}
              <button type="button" className="button button-ghost button-small" onClick={() => handleLeave(entry.id)}>
                Leave
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
