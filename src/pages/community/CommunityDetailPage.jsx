import { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Megaphone, Plus, Users } from "lucide-react";
import usePageTitle from "../../hooks/usePageTitle";
import useAsync from "../../hooks/useAsync";
import { request } from "../../services/gateTix";
import { endpoints } from "../../services/endpoints";
import { readErrorMessage } from "../../services/api";
import { useAuth } from "../../context/useAuth";
import PageHeading from "../../components/common/PageHeading";
import EmptyState from "../../components/common/EmptyState";
import Alert from "../../components/common/Alert";

export default function CommunityDetailPage() {
  usePageTitle("Community");
  const { communityId } = useParams();
  const { user } = useAuth();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [announcement, setAnnouncement] = useState({ title: "", body: "" });
  const [inviteUserId, setInviteUserId] = useState("");
  const [eventId, setEventId] = useState("");
  const [saving, setSaving] = useState(false);

  const loader = useCallback(() => request({ method: "get", url: endpoints.community.detail(communityId) }), [communityId]);
  const { data: community, loading, error: loadError } = useAsync(loader, [communityId]);

  const membershipLoader = useCallback(
    () => user ? request({ method: "get", url: endpoints.community.membership(communityId) }) : Promise.resolve(null),
    [user, communityId],
  );
  const { data: myMembership, reload: reloadMembership } = useAsync(membershipLoader, [user, communityId]);

  const annLoader = useCallback(() => request({ method: "get", url: endpoints.community.announcements(communityId) }).catch(() => []), [communityId]);
  const { data: announcements, reload: reloadAnnouncements } = useAsync(annLoader, [communityId]);

  const eventsLoader = useCallback(() => request({ method: "get", url: endpoints.community.events(communityId) }).catch(() => []), [communityId]);
  const { data: events, reload: reloadEvents } = useAsync(eventsLoader, [communityId]);

  const membersLoader = useCallback(() => request({ method: "get", url: endpoints.community.members(communityId), params: { page: 1, size: 100 } }).catch(() => null), [communityId]);
  const { data: memberData, reload: reloadMembers } = useAsync(membersLoader, [communityId]);

  const memberList = Array.isArray(memberData) ? memberData : memberData?.items || [];
  const eventList = Array.isArray(events) ? events : events?.items || [];
  const announcementList = Array.isArray(announcements) ? announcements : announcements?.items || [];
  const isOwner = Boolean(user && community && user.id === community.organiser_id);
  const isCommunityAdmin = isOwner || (
    myMembership?.role === "admin" && myMembership?.status === "active"
  );
  const announcementCount = announcementList.length;

  async function handleJoin() {
    setError("");
    setSuccess("");
    try {
      await request({ method: "post", url: endpoints.community.join(communityId) });
      setSuccess("You joined this community.");
      await Promise.all([reloadMembers(), reloadMembership()]);
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  async function handleAcceptInvitation() {
    setError("");
    setSuccess("");
    try {
      await request({
        method: "post",
        url: endpoints.community.acceptInvitation(communityId),
      });
      setSuccess("You are now a member of this community.");
      await Promise.all([reloadMembership(), reloadMembers()]);
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  async function handleAnnouncement(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await request({ method: "post", url: endpoints.community.createAnnouncement, data: { ...announcement, series_id: Number(communityId) } });
      setAnnouncement({ title: "", body: "" });
      setSuccess("Announcement published to your community.");
      await reloadAnnouncements();
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleInvite(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    try {
      await request({ method: "post", url: endpoints.community.members(communityId), data: { user_id: Number(inviteUserId), role: "member" } });
      setInviteUserId("");
      setSuccess("Community invitation sent.");
      await reloadMembers();
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  async function handleChangeMemberRole(memberId, role) {
    setError("");
    setSuccess("");
    try {
      await request({
        method: "patch",
        url: endpoints.community.memberRole(communityId, memberId),
        data: { role },
      });
      setSuccess("Community member role updated.");
      await Promise.all([reloadMembers(), reloadMembership()]);
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  async function handleRemoveMember(member) {
    if (!window.confirm(`Remove account #${member.user_id} from this community?`)) return;
    setError("");
    setSuccess("");
    try {
      await request({
        method: "delete",
        url: endpoints.community.removeMember(communityId, member.id),
      });
      setSuccess("Community member removed.");
      await Promise.all([reloadMembers(), reloadMembership()]);
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  async function handleAddEvent(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    try {
      await request({ method: "post", url: endpoints.community.associateEvent(communityId, eventId) });
      setEventId("");
      setSuccess("Event added to the community.");
      await reloadEvents();
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  if (loading) return <section className="container section"><p className="muted">Loading community…</p></section>;
  if (loadError || !community) return <section className="container section"><Alert tone="error">{loadError?.userMessage || "Community not found."}</Alert></section>;

  return (
    <section className="container section">
      <Link to="/community" className="text-link"><ArrowLeft size={15} /> Back to communities</Link>
      {error && <Alert tone="error">{error}</Alert>}
      {success && <Alert tone="success">{success}</Alert>}

      <div className="panel" style={{ marginTop: 18, marginBottom: 28 }}>
        {community.image_url && <img src={community.image_url} alt="" style={{ width: "100%", maxHeight: 270, objectFit: "cover", borderRadius: 14, marginBottom: 16 }} />}
        <PageHeading eyebrow="COMMUNITY" title={community.title} description={community.description} />
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", color: "var(--muted)" }}>
          <span><Users size={14} style={{ verticalAlign: "middle" }} /> {community.members_count ?? memberList.length} members</span>
          <span>{community.is_public ? "Public community" : "Private community"}</span>
          <span>{announcementCount} announcements</span>
          <span>{eventList.length} linked events</span>
        </div>
        {!isOwner && user && myMembership?.status === "invited" && (
          <button className="button button-primary button-small" type="button" onClick={handleAcceptInvitation} style={{ marginTop: 16 }}>
            Accept community invitation
          </button>
        )}
        {!isOwner && user && !myMembership && community.is_public && (
          <button className="button button-primary button-small" type="button" onClick={handleJoin} style={{ marginTop: 16 }}>
            Join community
          </button>
        )}
        {myMembership?.status === "active" && <span className="badge badge-green" style={{ marginTop: 16 }}>Community member</span>}
      </div>

      {isCommunityAdmin && (
        <section className="panel" style={{ marginBottom: 24 }}>
          <h2 style={{ marginTop: 0 }}>Community management</h2>
          <div className="manage-grid">
            <form className="form-grid" onSubmit={handleAnnouncement}>
              <h3><Megaphone size={17} /> Publish announcement</h3>
              <input value={announcement.title} onChange={(event) => setAnnouncement({ ...announcement, title: event.target.value })} placeholder="Announcement title" minLength={3} maxLength={180} required />
              <textarea rows={4} value={announcement.body} onChange={(event) => setAnnouncement({ ...announcement, body: event.target.value })} placeholder="Write an update for community members…" required />
              <button className="button button-primary button-small" disabled={saving} type="submit">{saving ? "Publishing…" : "Publish announcement"}</button>
            </form>
            <form className="form-grid" onSubmit={handleInvite}>
              <h3><Users size={17} /> Invite a member</h3>
              <input type="number" min="1" value={inviteUserId} onChange={(event) => setInviteUserId(event.target.value)} placeholder="GateTix user ID" required />
              <p className="muted">Use the member's GateTix account ID. They will receive an in-app invitation.</p>
              <button className="button button-ghost button-small" type="submit">Send invitation</button>
            </form>
            {isOwner && (
              <form className="form-grid" onSubmit={handleAddEvent}>
                <h3><Plus size={17} /> Add one of your events</h3>
                <input type="number" min="1" value={eventId} onChange={(event) => setEventId(event.target.value)} placeholder="Your event ID" required />
                <p className="muted">Only events owned by this community's organiser can be linked.</p>
                <button className="button button-ghost button-small" type="submit">Add event</button>
              </form>
            )}
          </div>
        </section>
      )}

      {isCommunityAdmin && (
        <section className="panel" style={{ marginBottom: 24 }}>
          <div className="home-section-head">
            <div><span className="section-kicker">COMMUNITY TEAM</span><h2>Members & permissions</h2></div>
            <span className="muted">{memberList.length} active members</span>
          </div>
          {memberList.length === 0 ? (
            <EmptyState title="No active members yet" description="When people accept invitations or join your public community, they will appear here." />
          ) : (
            <div className="notification-list">
              {memberList.map((member) => (
                <article className="notification-item" key={member.id}>
                  <div>
                    <strong>GateTix account #{member.user_id}</strong>
                    <p className="muted">{member.role === "admin" ? "Community administrator" : "Member"} · Joined {member.created_at ? new Date(member.created_at).toLocaleDateString() : "date unavailable"}</p>
                  </div>
                  {(isOwner || myMembership?.role === "admin") && (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                      <select
                        aria-label={`Role for account ${member.user_id}`}
                        value={member.role}
                        onChange={(event) => handleChangeMemberRole(member.id, event.target.value)}
                        disabled={user?.id === member.user_id}
                      >
                        <option value="member">Member</option>
                        <option value="admin">Community admin</option>
                      </select>
                      {user?.id !== member.user_id && (
                        <button type="button" className="button button-ghost button-small" onClick={() => handleRemoveMember(member)}>
                          Remove
                        </button>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <div className="manage-grid">
        <section>
          <h2>Announcements</h2>
          {announcementList.length === 0 ? <EmptyState title="No announcements yet" description="Community updates will appear here." /> : (
            <div className="notification-list">
              {announcementList.map((item) => (
                <article key={item.id} className="notification-item">
                  <div><strong>{item.title}</strong><p className="muted">{item.body}</p><small className="muted">{item.published_at ? new Date(item.published_at).toLocaleString() : "Not published"}</small></div>
                </article>
              ))}
            </div>
          )}
        </section>
        <section>
          <h2>Community events</h2>
          {eventList.length === 0 ? <EmptyState title="No linked events" description="Events shared with this community will appear here." /> : (
            <div className="notification-list">
              {eventList.map((item) => (
                <article key={item.id} className="notification-item">
                  <div><strong>{item.title}</strong><p className="muted">{item.venue}, {item.city}</p></div>
                  <Link className="text-link" to={`/events/${item.id}`}>View event</Link>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
