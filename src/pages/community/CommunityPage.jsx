import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import usePageTitle from "../../hooks/usePageTitle";
import useAsync from "../../hooks/useAsync";
import { request } from "../../services/gateTix";
import { endpoints } from "../../services/endpoints";
import { readErrorMessage } from "../../services/api";
import { useAuth } from "../../context/useAuth";
import PageHeading from "../../components/common/PageHeading";
import EmptyState from "../../components/common/EmptyState";
import Alert from "../../components/common/Alert";

export default function CommunityPage() {
  usePageTitle("Communities");
  const { user } = useAuth();
  const [error, setError] = useState("");
  const loader = useCallback(() => request({ method: "get", url: endpoints.community.list }), []);
  const { data, loading, reload } = useAsync(loader, []);
  const items = (Array.isArray(data) ? data : data?.items) || [];

  async function handleJoin(id) {
    try {
      await request({ method: "post", url: endpoints.community.join(id) });
      reload();
    } catch (e) {
      setError(readErrorMessage(e));
    }
  }

  return (
    <section className="container section">
      <PageHeading eyebrow="COMMUNITY" title="Communities" description="Groups and clubs on GateTix." />
      {error && <Alert tone="error">{error}</Alert>}
      {loading && <p className="muted">Loading…</p>}
      {!loading && items.length === 0 && (
        <EmptyState title="No communities yet" description="Communities will appear here." />
      )}
      <div className="community-grid">
        {items.map((c) => (
          <div key={c.id} className="panel">
            <h3>{c.name}</h3>
            <p className="muted">{c.description}</p>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <Link to={`/community/${c.id}`} className="button button-ghost button-small">View</Link>
              {user && (
                <button type="button" className="button button-primary button-small" onClick={() => handleJoin(c.id)}>
                  Join
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
