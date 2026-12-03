import { useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import usePageTitle from "../../hooks/usePageTitle";
import useAsync from "../../hooks/useAsync";
import { request } from "../../services/gateTix";
import { endpoints } from "../../services/endpoints";
import PageHeading from "../../components/common/PageHeading";
import EmptyState from "../../components/common/EmptyState";
import Alert from "../../components/common/Alert";

export default function CommunityDetailPage() {
  usePageTitle("Community");
  const { communityId } = useParams();
  const loader = useCallback(() => request({ method: "get", url: endpoints.community.detail(communityId) }), [communityId]);
  const { data: community, loading, error } = useAsync(loader, [communityId]);

  const annLoader = useCallback(() => request({ method: "get", url: endpoints.community.announcements(communityId) }).catch(() => []), [communityId]);
  const { data: announcements } = useAsync(annLoader, [communityId]);

  const eventsLoader = useCallback(() => request({ method: "get", url: endpoints.community.events(communityId) }).catch(() => []), [communityId]);
  const { data: events } = useAsync(eventsLoader, [communityId]);

  const anns = (Array.isArray(announcements) ? announcements : announcements?.items) || [];
  const evs = (Array.isArray(events) ? events : events?.items) || [];

  if (loading) return <section className="container section"><p className="muted">Loading…</p></section>;
  if (error || !community) return <section className="container section"><Alert tone="error">{error?.userMessage || "Community not found."}</Alert></section>;

  return (
    <section className="container section">
      <PageHeading eyebrow="COMMUNITY" title={community.name} description={community.description} />
      <h3>Announcements</h3>
      {anns.length === 0 ? <EmptyState title="No announcements" /> : (
        <div className="notification-list">
          {anns.map((a) => (
            <div key={a.id} className="notification-item">
              <strong>{a.title}</strong>
              <p className="muted">{a.body}</p>
            </div>
          ))}
        </div>
      )}
      <h3 style={{ marginTop: 24 }}>Events</h3>
      {evs.length === 0 ? <EmptyState title="No events" /> : (
        <ul>
          {evs.map((e) => (
            <li key={e.id}><Link to={`/events/${e.id}`} className="text-link">{e.title}</Link></li>
          ))}
        </ul>
      )}
    </section>
  );
}
