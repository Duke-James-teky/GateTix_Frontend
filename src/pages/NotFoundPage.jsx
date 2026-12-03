import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import usePageTitle from "../hooks/usePageTitle";

export default function NotFoundPage() {
  usePageTitle("Page not found");

  return (
    <section className="container section">
      <div className="empty-state not-found">
        <p className="eyebrow">404</p>
        <h1>This page isn't on the guest list.</h1>
        <p className="muted">
          The link may be old, or the event may have been unpublished. Try discovering something
          else worth showing up for.
        </p>
        <div className="hero-actions">
          <Link className="button button-primary" to="/events">
            <Compass size={16} /> Explore events
          </Link>
          <Link className="button button-ghost" to="/">
            Return home
          </Link>
        </div>
      </div>
    </section>
  );
}
