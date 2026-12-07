import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Plus, Users } from "lucide-react";
import usePageTitle from "../../hooks/usePageTitle";
import useAsync from "../../hooks/useAsync";
import { request } from "../../services/gateTix";
import { endpoints } from "../../services/endpoints";
import { readErrorMessage } from "../../services/api";
import { useAuth } from "../../context/useAuth";
import PageHeading from "../../components/common/PageHeading";
import EmptyState from "../../components/common/EmptyState";
import Alert from "../../components/common/Alert";

function CommunityCard({ community, action }) {
  return (
    <article className="panel" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {community.image_url ? (
        <img src={community.image_url} alt="" loading="lazy" style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 12 }} />
      ) : (
        <div style={{ minHeight: 90, display: "grid", placeItems: "center", borderRadius: 12, background: "rgba(124,92,255,.10)", color: "var(--brand-lavender)" }}>
          <Users size={28} />
        </div>
      )}
      <div>
        <h3 style={{ margin: "0 0 5px" }}>{community.title}</h3>
        <p className="muted" style={{ margin: 0, lineHeight: 1.6 }}>{community.description || "A GateTix community."}</p>
      </div>
      <span className="muted" style={{ fontSize: 13 }}>{community.members_count ?? "—"} members · {community.is_public ? "Public" : "Private"}</span>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: "auto" }}>
        <Link to={`/community/${community.id}`} className="button button-ghost button-small">Open community <ArrowRight size={14} /></Link>
        {action}
      </div>
    </article>
  );
}

export default function CommunityPage() {
  usePageTitle("Communities");
  const { user } = useAuth();
  const navigate = useNavigate();
  const isOrganiser = user?.role === "organiser";
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({ title: "", description: "", is_public: true });

  const publicLoader = useCallback(
    () => request({ method: "get", url: endpoints.community.list }),
    [],
  );
  const { data: publicData, loading, reload: reloadPublic } = useAsync(publicLoader, []);
  const publicItems = Array.isArray(publicData) ? publicData : publicData?.items || [];

  const ownedLoader = useCallback(
    () => isOrganiser ? request({ method: "get", url: endpoints.community.myOwned }) : Promise.resolve([]),
    [isOrganiser],
  );
  const { data: ownedData, reload: reloadOwned } = useAsync(ownedLoader, [isOrganiser]);
  const ownedItems = Array.isArray(ownedData) ? ownedData : ownedData?.items || [];

  const invitationsLoader = useCallback(
    () => user ? request({ method: "get", url: endpoints.community.myCommunityInvitations }) : Promise.resolve([]),
    [user],
  );
  const { data: invitationData, reload: reloadInvitations } = useAsync(invitationsLoader, [user]);
  const communityInvitations = Array.isArray(invitationData) ? invitationData : invitationData?.items || [];

  const joinedLoader = useCallback(
    () => user ? request({ method: "get", url: endpoints.community.myJoined }) : Promise.resolve([]),
    [user],
  );
  const { data: joinedData, reload: reloadJoined } = useAsync(joinedLoader, [user]);
  const joinedItems = Array.isArray(joinedData) ? joinedData : joinedData?.items || [];

  async function handleJoin(id) {
    setError("");
    setSuccess("");
    try {
      await request({ method: "post", url: endpoints.community.join(id) });
      setSuccess("You have joined the community.");
      await Promise.all([reloadPublic(), reloadJoined()]);
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  async function handleAcceptCommunityInvitation(invitation) {
    setError("");
    setSuccess("");
    try {
      await request({
        method: "post",
        url: endpoints.community.acceptInvitation(invitation.community_id),
      });
      setSuccess(`You joined ${invitation.community_title}.`);
      await Promise.all([reloadInvitations(), reloadJoined(), reloadPublic()]);
    } catch (err) {
      setError(readErrorMessage(err));
    }
  }

  async function handleCreate(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setCreating(true);
    try {
      const created = await request({ method: "post", url: endpoints.community.create, data: draft });
      setDraft({ title: "", description: "", is_public: true });
      setShowCreate(false);
      setSuccess("Your community has been created.");
      await Promise.all([reloadOwned(), reloadPublic()]);
      if (created?.id) navigate(`/community/${created.id}`);
    } catch (err) {
      setError(readErrorMessage(err));
    } finally {
      setCreating(false);
    }
  }

  const joinedIds = new Set(joinedItems.map((item) => item.id));
  const ownedIds = new Set(ownedItems.map((item) => item.id));

  return (
    <section className="container section">
      <PageHeading
        eyebrow="GATETIX COMMUNITY"
        title="Communities"
        description="Find people around shared interests, follow community updates and discover events together."
        action={isOrganiser ? (
          <button className="button button-primary" type="button" onClick={() => setShowCreate((value) => !value)}>
            <Plus size={16} /> Create community
          </button>
        ) : null}
      />
      {error && <Alert tone="error">{error}</Alert>}
      {success && <Alert tone="success">{success}</Alert>}

      {showCreate && isOrganiser && (
        <form className="panel form-grid" onSubmit={handleCreate} style={{ marginBottom: 24 }}>
          <h2 style={{ margin: 0 }}>Create a community</h2>
          <label className="field"><span>Community name</span><input value={draft.title} minLength={3} maxLength={180} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required /></label>
          <label className="field"><span>Description</span><textarea rows={4} maxLength={5000} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="What brings this community together?" /></label>
          <label className="checkbox-row"><input type="checkbox" checked={draft.is_public} onChange={(event) => setDraft({ ...draft, is_public: event.target.checked })} /> Make this community discoverable to everyone</label>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="button button-primary" type="submit" disabled={creating}>{creating ? "Creating…" : "Create community"}</button>
            <button className="button button-ghost" type="button" onClick={() => setShowCreate(false)}>Cancel</button>
          </div>
        </form>
      )}

      {!isOrganiser && user && (
        <div className="panel" style={{ marginBottom: 24 }}>
          <h3 style={{ marginTop: 0 }}>Want to build a community?</h3>
          <p className="muted">Community creation is available to approved GateTix organisers. Apply for organiser access first, then create and manage your community here.</p>
          <Link className="button button-primary button-small" to="/organiser/apply">Apply to become an organiser</Link>
        </div>
      )}

      {user && communityInvitations.length > 0 && (
        <section style={{ marginBottom: 34 }}>
          <div className="home-section-head">
            <div><span className="section-kicker">INVITATIONS</span><h2>Community invitations</h2></div>
            <span className="badge badge-amber">{communityInvitations.length} pending</span>
          </div>
          <div className="community-grid">
            {communityInvitations.map((invitation) => (
              <article className="panel" key={invitation.id} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {invitation.community_image_url && (
                  <img src={invitation.community_image_url} alt="" loading="lazy" style={{ width: "100%", height: 130, objectFit: "cover", borderRadius: 10 }} />
                )}
                <div>
                  <h3>{invitation.community_title}</h3>
                  <p className="muted">{invitation.community_description || "A GateTix community."}</p>
                  <small className="muted">Invited by {invitation.organiser_name} · {invitation.role} access</small>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: "auto" }}>
                  <Link to={`/community/${invitation.community_id}`} className="button button-ghost button-small">View community</Link>
                  <button type="button" className="button button-primary button-small" onClick={() => handleAcceptCommunityInvitation(invitation)}>Accept invitation</button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {isOrganiser && (
        <section style={{ marginBottom: 34 }}>
          <div className="home-section-head"><div><span className="section-kicker">YOUR WORKSPACE</span><h2>My communities</h2></div><span className="muted">{ownedItems.length} owned</span></div>
          {ownedItems.length === 0
            ? <EmptyState title="You haven't created a community yet" description="Create one to gather members, publish announcements and connect your events." />
            : <div className="community-grid">{ownedItems.map((community) => <CommunityCard key={community.id} community={community} />)}</div>}
        </section>
      )}

      {user && joinedItems.length > 0 && (
        <section style={{ marginBottom: 34 }}>
          <div className="home-section-head"><div><span className="section-kicker">YOUR MEMBERSHIPS</span><h2>Communities you joined</h2></div><span className="muted">{joinedItems.length} joined</span></div>
          <div className="community-grid">{joinedItems.map((community) => <CommunityCard key={community.id} community={community} />)}</div>
        </section>
      )}

      <section>
        <div className="home-section-head"><div><span className="section-kicker">EXPLORE</span><h2>Discover communities</h2></div><span className="muted">{publicItems.length} available</span></div>
        {loading && <p className="muted">Loading communities…</p>}
        {!loading && publicItems.length === 0 && <EmptyState title="No public communities yet" description="When communities are created and made public, they will appear here." />}
        <div className="community-grid">
          {publicItems.map((community) => {
            const own = ownedIds.has(community.id);
            const joined = joinedIds.has(community.id);
            return <CommunityCard key={community.id} community={community} action={user && !own
              ? joined ? <span className="badge badge-green">Joined</span>
                : <button type="button" className="button button-primary button-small" onClick={() => handleJoin(community.id)}>Join community</button>
              : null} />;
          })}
        </div>
      </section>
    </section>
  );
}
