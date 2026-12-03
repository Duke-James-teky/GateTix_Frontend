import { useCallback } from "react";
import usePageTitle from "../hooks/usePageTitle";
import useAsync from "../hooks/useAsync";
import { notificationService } from "../services/gateTix";
import PageHeading from "../components/common/PageHeading";
import EmptyState from "../components/common/EmptyState";
import Alert from "../components/common/Alert";
import { useState } from "react";

export default function NotificationsPage() {
  usePageTitle("Notifications");
  const [error, setError] = useState("");
  const loader = useCallback(() => notificationService.list({ page: 1, size: 50 }), []);
  const { data, loading, reload } = useAsync(loader, []);
  const items = data?.items || [];

  async function handleMarkAll() {
    try {
      await notificationService.markAllRead();
      reload();
    } catch (e) {
      setError(e.userMessage || "Failed");
    }
  }

  async function handleMark(id) {
    try {
      await notificationService.markRead(id);
      reload();
    } catch (e) {
      setError(e.userMessage || "Failed");
    }
  }

  return (
    <section className="container section">
      <PageHeading
        eyebrow="ACCOUNT"
        title="Notifications"
        description="Updates about your tickets and events."
        action={
          items.length ? (
            <button type="button" className="button button-ghost button-small" onClick={handleMarkAll}>
              Mark all read
            </button>
          ) : null
        }
      />
      {error && <Alert tone="error">{error}</Alert>}
      {loading && <p className="muted">Loading…</p>}
      {!loading && items.length === 0 && (
        <EmptyState title="No notifications" description="You're all caught up." />
      )}
      <div className="notification-list">
        {items.map((n) => (
          <div key={n.id} className={`notification-item${n.read_at ? "" : " is-unread"}`}>
            <div>
              <strong>{n.title}</strong>
              <p className="muted">{n.body}</p>
              <small className="muted">{new Date(n.created_at).toLocaleString()}</small>
            </div>
            {!n.read_at && (
              <button type="button" className="button button-ghost button-small" onClick={() => handleMark(n.id)}>
                Mark read
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
