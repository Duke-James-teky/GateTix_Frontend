import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CalendarDays, Camera, CheckCircle2, MapPin, ShieldCheck, UserPlus, X } from "lucide-react";
import usePageTitle from "../../hooks/usePageTitle";
import useAsync from "../../hooks/useAsync";
import { eventService, request } from "../../services/gateTix";
import { endpoints } from "../../services/endpoints";
import { readErrorMessage } from "../../services/api";
import { useAuth } from "../../context/useAuth";
import PageHeading from "../../components/common/PageHeading";
import EmptyState from "../../components/common/EmptyState";
import Alert from "../../components/common/Alert";

function formatWhen(value) {
  if (!value) return "Date to be announced";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString();
}

function QrScanner({ onDetected, onError }) {
  const videoRef = useRef(null);
  useEffect(() => {
    const videoElement = videoRef.current;
    let cancelled = false;
    let stream = null;
    let frame = 0;
    async function start() {
      if (!navigator.mediaDevices?.getUserMedia || typeof window.BarcodeDetector !== "function") {
        onError("Camera QR scanning is unavailable in this browser. Enter the ticket code manually instead.");
        return;
      }
      let detector;
      try {
        detector = new window.BarcodeDetector({ formats: ["qr_code"] });
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" } } });
        if (cancelled) { stream.getTracks().forEach((track) => track.stop()); return; }
        const video = videoElement;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        const scan = async () => {
          if (cancelled || !videoElement) return;
          try {
            if (videoElement.readyState >= 2) {
              const codes = await detector.detect(videoElement);
              if (codes[0]?.rawValue) { onDetected(codes[0].rawValue); return; }
            }
          } catch {
            // Keep scanning; manual entry is available below.
          }
          frame = window.requestAnimationFrame(scan);
        };
        scan();
      } catch (error) {
        onError(error?.message || "Could not start the camera. Check browser camera permissions.");
      }
    }
    start();
    return () => {
      cancelled = true;
      if (frame) window.cancelAnimationFrame(frame);
      if (stream) stream.getTracks().forEach((track) => track.stop());
      if (videoElement) videoElement.srcObject = null;
    };
  }, [onDetected, onError]);
  return <video ref={videoRef} autoPlay muted playsInline style={{ width: "100%", maxHeight: 340, borderRadius: 14, background: "#090f1d" }} />;
}

export default function CrewPage() {
  usePageTitle("Crew workspace");
  const { eventId } = useParams();
  const { user } = useAuth();
  const isOrganiser = user?.role === "organiser";
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("checkin");
  const [ticketCode, setTicketCode] = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const invitationsLoader = useCallback(() => request({ method: "get", url: endpoints.crew.invitations }), []);
  const { data: invitationData, loading: invitationsLoading, reload: reloadInvitations } = useAsync(invitationsLoader, []);
  const invitations = Array.isArray(invitationData) ? invitationData : invitationData?.items || [];

  const assignmentsLoader = useCallback(() => request({ method: "get", url: endpoints.crew.myEvents }), []);
  const { data: assignmentData, loading: assignmentsLoading, reload: reloadAssignments } = useAsync(assignmentsLoader, []);
  const assignments = Array.isArray(assignmentData) ? assignmentData : assignmentData?.items || [];
  const selectedAssignment = assignments.find((item) => String(item.event_id) === String(eventId));

  const membersLoader = useCallback(
    () => eventId && isOrganiser ? request({ method: "get", url: endpoints.crew.members(eventId) }) : Promise.resolve([]),
    [eventId, isOrganiser],
  );
  const { data: memberData, loading: membersLoading, reload: reloadMembers } = useAsync(membersLoader, [eventId, isOrganiser]);
  const members = Array.isArray(memberData) ? memberData : memberData?.items || [];

  const handleCheckIn = useCallback(async (rawCode = ticketCode) => {
    const code = String(rawCode || "").trim();
    if (!eventId || !code) return;
    setError(""); setSuccess(""); setScanResult(null); setBusy(true);
    try {
      const result = await eventService.checkIn(eventId, code);
      setScanResult(result.ticket || result);
      setSuccess(result.message || "Ticket checked in successfully.");
      setTicketCode("");
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }, [eventId, ticketCode]);

  const handleDetected = useCallback((value) => {
    setCameraOpen(false);
    setTicketCode(value);
    handleCheckIn(value);
  }, [handleCheckIn]);
  const handleScannerError = useCallback((message) => { setError(message); setCameraOpen(false); }, []);

  async function handleInvite(event) {
    event.preventDefault(); setError(""); setSuccess(""); setBusy(true);
    try {
      await request({ method: "post", url: endpoints.crew.invite(eventId), data: { email: email.trim(), role } });
      setEmail(""); setSuccess("Crew invitation sent."); reloadMembers();
    } catch (err) { setError(readErrorMessage(err)); }
    finally { setBusy(false); }
  }

  async function handleRespond(id, status) {
    setError(""); setSuccess("");
    try {
      await request({ method: "post", url: endpoints.crew.respond(id), data: { status } });
      setSuccess(status === "accepted" ? "Crew invitation accepted." : "Crew invitation rejected.");
      await Promise.all([reloadInvitations(), reloadAssignments()]);
    } catch (err) { setError(readErrorMessage(err)); }
  }

  async function handleRoleChange(memberId, nextRole) {
    setError("");
    try {
      await request({ method: "patch", url: endpoints.crew.memberRole(eventId, memberId), data: { role: nextRole } });
      setSuccess("Crew permissions updated."); reloadMembers();
    } catch (err) { setError(readErrorMessage(err)); }
  }

  async function handleRemove(memberId) {
    if (!window.confirm("Remove this member from the event team?")) return;
    setError("");
    try {
      await request({ method: "delete", url: endpoints.crew.removeMember(eventId, memberId) });
      setSuccess("Crew member removed."); reloadMembers();
    } catch (err) { setError(readErrorMessage(err)); }
  }

  const eventCanCheckIn = Boolean((selectedAssignment && ["manager", "checkin"].includes(selectedAssignment.role)) || (isOrganiser && eventId));
  const canManageCrew = Boolean(eventId && isOrganiser);

  return (
    <section className="container section">
      <PageHeading eyebrow="GATETIX CREW" title={eventId ? (selectedAssignment?.event_title || `Event #${eventId} workspace`) : "Crew workspace"} description={eventId ? "Your event assignment, entry operations and team permissions." : "Review invitations and open the events where you have accepted a crew role."} />
      {error && <Alert tone="error">{error}</Alert>}
      {success && <Alert tone="success">{success}</Alert>}

      {!eventId && (
        <>
          <section style={{ marginBottom: 30 }}>
            <h2>Pending invitations</h2>
            {invitationsLoading && <p className="muted">Loading invitations…</p>}
            {!invitationsLoading && invitations.length === 0 && <EmptyState title="No pending invitations" description="When an organiser invites you to an event team, the invitation appears here." />}
            <div className="notification-list">{invitations.map((invitation) => (
              <article className="notification-item" key={invitation.id}>
                <div><strong>Event #{invitation.event_id}</strong><p className="muted">{invitation.role} role · Invited {formatWhen(invitation.created_at)}</p></div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button type="button" className="button button-primary button-small" onClick={() => handleRespond(invitation.id, "accepted")}>Accept</button>
                  <button type="button" className="button button-ghost button-small" onClick={() => handleRespond(invitation.id, "rejected")}>Decline</button>
                </div>
              </article>
            ))}</div>
          </section>
          <section>
            <h2>My event assignments</h2>
            {assignmentsLoading && <p className="muted">Loading assignments…</p>}
            {!assignmentsLoading && assignments.length === 0 && <EmptyState title="No accepted assignments yet" description="After you accept an invitation, the assigned event will appear here." />}
            <div className="community-grid">{assignments.map((assignment) => (
              <article className="panel" key={assignment.event_id}>
                <span className="badge badge-green">{assignment.role}</span>
                <h3>{assignment.event_title}</h3>
                <p className="muted"><CalendarDays size={14} /> {formatWhen(assignment.starts_at)}</p>
                <p className="muted"><MapPin size={14} /> {assignment.venue}, {assignment.city}</p>
                <p className="muted">Organiser: {assignment.organiser_name}</p>
                <Link className="button button-primary button-small" to={`/crew/${assignment.event_id}`}>Open event workspace</Link>
              </article>
            ))}</div>
          </section>
        </>
      )}

      {eventId && (
        <>
          {selectedAssignment && (
            <section className="panel" style={{ marginBottom: 24 }}>
              <span className="badge badge-green">{selectedAssignment.role} access</span>
              <h2>{selectedAssignment.event_title}</h2>
              <p className="muted">{formatWhen(selectedAssignment.starts_at)} · {selectedAssignment.venue}, {selectedAssignment.city}</p>
              <p className="muted">Organiser: {selectedAssignment.organiser_name}</p>
            </section>
          )}
          {eventCanCheckIn && (
            <section className="panel" style={{ marginBottom: 24 }}>
              <h3><ShieldCheck size={18} /> Ticket check-in</h3>
              <form className="form-grid" onSubmit={(event) => { event.preventDefault(); handleCheckIn(); }}>
                <label className="field"><span>Ticket code</span><input value={ticketCode} onChange={(event) => setTicketCode(event.target.value)} minLength={8} maxLength={64} placeholder="Enter or scan a ticket code" required /></label>
                <button className="button button-primary" type="submit" disabled={busy}>{busy ? "Validating…" : "Validate and check in"}</button>
              </form>
              <button type="button" className="button button-ghost button-small" style={{ marginTop: 10 }} onClick={() => { setError(""); setCameraOpen((value) => !value); }}><Camera size={15} /> {cameraOpen ? "Close camera" : "Scan QR with camera"}</button>
              {cameraOpen && <div style={{ maxWidth: 560, marginTop: 14 }}><QrScanner onDetected={handleDetected} onError={handleScannerError} /><button type="button" className="button button-ghost button-small" style={{ marginTop: 8 }} onClick={() => setCameraOpen(false)}><X size={14} /> Stop scanner</button></div>}
              {scanResult && <div className="panel" style={{ marginTop: 14, borderColor: "rgba(24,160,106,.35)" }}><p><CheckCircle2 size={16} /> {scanResult.status || "Ticket checked in"}</p><p className="muted">Ticket #{scanResult.id} · {scanResult.event_title || selectedAssignment?.event_title || `Event #${eventId}`}</p>{scanResult.checked_in_at && <p className="muted">Checked in: {formatWhen(scanResult.checked_in_at)}</p>}</div>}
            </section>
          )}
          {canManageCrew && (
            <section className="panel" style={{ marginBottom: 24 }}>
              <h2><UserPlus size={18} /> Manage event team</h2>
              <form className="form-grid" onSubmit={handleInvite}>
                <label className="field"><span>GateTix account email</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
                <label className="field"><span>Event role</span><select value={role} onChange={(event) => setRole(event.target.value)}><option value="manager">Manager</option><option value="checkin">Check-in staff</option><option value="finance">Finance</option><option value="marketing">Marketing</option><option value="support">Support</option></select></label>
                <button className="button button-primary" type="submit" disabled={busy}>Send crew invitation</button>
              </form>
              <h3 style={{ marginTop: 22 }}>Current team</h3>
              {membersLoading && <p className="muted">Loading team…</p>}
              {!membersLoading && members.length === 0 && <EmptyState title="No team members yet" description="Invite GateTix users to support this event." />}
              <div className="notification-list">{members.map((member) => (
                <article className="notification-item" key={member.id}>
                  <div><strong>Account #{member.user_id}</strong><p className="muted">{member.role} · {member.status}</p></div>
                  {member.status === "accepted" && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <select aria-label="Crew role" value={member.role} onChange={(event) => handleRoleChange(member.id, event.target.value)}><option value="manager">Manager</option><option value="checkin">Check-in</option><option value="finance">Finance</option><option value="marketing">Marketing</option><option value="support">Support</option></select>
                    <button type="button" className="button button-ghost button-small" onClick={() => handleRemove(member.id)}>Remove</button>
                  </div>}
                </article>
              ))}</div>
            </section>
          )}
          {selectedAssignment && !eventCanCheckIn && <Alert tone="info">Your current crew role is not authorised to check tickets in. Ask the organiser to update your permissions if your duties require it.</Alert>}
          {!selectedAssignment && !isOrganiser && !assignmentsLoading && <Alert tone="error">You do not have an accepted assignment for this event, or the invitation has not been accepted yet.</Alert>}
        </>
      )}
    </section>
  );
}
