import { useCallback, useState } from "react";
import { useParams } from "react-router-dom";
import usePageTitle from "../../hooks/usePageTitle";
import useAsync from "../../hooks/useAsync";
import { request } from "../../services/gateTix";
import { endpoints } from "../../services/endpoints";
import { readErrorMessage } from "../../services/api";
import PageHeading from "../../components/common/PageHeading";
import EmptyState from "../../components/common/EmptyState";
import Alert from "../../components/common/Alert";

export default function CrewPage() {
  usePageTitle("Crew");
  const { eventId } = useParams();
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("checkin");

  const membersLoader = useCallback(
    () => (eventId ? request({ method: "get", url: endpoints.crew.members(eventId) }) : Promise.resolve([])),
    [eventId],
  );
  const { data: members, loading, reload } = useAsync(membersLoader, [eventId]);
  const list = (Array.isArray(members) ? members : members?.items) || [];

  const invitationsLoader = useCallback(() => request({ method: "get", url: endpoints.crew.invitations }), []);
  const { data: invitations } = useAsync(invitationsLoader, []);
  const invs = (Array.isArray(invitations) ? invitations : invitations?.items) || [];

  async function handleInvite(e) {
    e.preventDefault();
    if (!eventId) return;
    try {
      await request({ method: "post", url: endpoints.crew.invite(eventId), data: { email, role } });
      setEmail("");
      reload();
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  async function handleRespond(id, status) {
    try {
      await request({ method: "post", url: endpoints.crew.respond(id), data: { status } });
      reload();
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  return (
    <section className="container section">
      <PageHeading eyebrow="CREW" title="Event crew" description={eventId ? `Managing crew for event #${eventId}` : "Your crew invitations."} />
      {error && <Alert tone="error">{error}</Alert>}

      {eventId && (
        <form className="panel" onSubmit={handleInvite} style={{ marginBottom: 16 }}>
          <h3>Invite a crew member</h3>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="checkin">Check-in</option>
              <option value="finance">Finance</option>
              <option value="marketing">Marketing</option>
            </select>
            <button type="submit" className="button button-primary button-small">Invite</button>
          </div>
        </form>
      )}

      <h3>Members</h3>
      {loading && <p className="muted">Loading…</p>}
      {!loading && list.length === 0 && <EmptyState title="No crew members" />}
      <div className="notification-list">
        {list.map((m) => (
          <div key={m.id} className="notification-item">
            <div>
              <strong>{m.name || m.email || `Member #${m.id}`}</strong>
              <p className="muted">{m.role}</p>
            </div>
          </div>
        ))}
      </div>

      <h3 style={{ marginTop: 24 }}>Invitations</h3>
      {invs.length === 0 ? <EmptyState title="No invitations" /> : (
        <div className="notification-list">
          {invs.map((inv) => (
            <div key={inv.id} className="notification-item">
              <div>
                <strong>Event #{inv.event_id}</strong>
                <p className="muted">{inv.role} · {inv.status}</p>
              </div>
              {inv.status === "pending" && (
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="button" className="button button-primary button-small" onClick={() => handleRespond(inv.id, "accepted")}>Accept</button>
                  <button type="button" className="button button-ghost button-small" onClick={() => handleRespond(inv.id, "declined")}>Decline</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
