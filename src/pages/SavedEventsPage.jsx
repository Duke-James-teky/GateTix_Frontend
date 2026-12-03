import { useCallback } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, Heart, MapPin, Ticket, Trash2 } from "lucide-react";
import usePageTitle from "../hooks/usePageTitle";
import useAsync from "../hooks/useAsync";
import { eventService } from "../services/gateTix";
import { useAuth } from "../context/useAuth";
import { readSavedEvents, removeSavedEvent } from "../utils/savedEvents";
import { formatEventDate, formatMoney, joinPlaces } from "../utils/format";

export default function SavedEventsPage() {
  usePageTitle("Saved events");
  const { user } = useAuth();

  const loader = useCallback(async () => {
    const entries = readSavedEvents(user?.id);
    const results = await Promise.all(
      entries.map(async (entry) => {
        try {
          const event = await eventService.detail(entry.id);
          return event;
        } catch {
          return entry;
        }
      }),
    );
    return results.filter(Boolean);
  }, [user?.id]);

  const { data, loading, error, reload } = useAsync(loader, [user?.id]);
  const events = data || [];

  function handleRemove(eventId) {
    removeSavedEvent(user?.id, eventId);
    reload();
  }

  return (
    <div className="dash-page">
      <header className="dash-page-head">
        <div>
          <span className="dash-eyebrow">YOUR LIBRARY</span>
          <h1>Saved events</h1>
          <p>Events you bookmarked. Saved events stay in this browser for your account.</p>
        </div>
        <Link to="/events" className="dash-primary-button">
          Find events <ArrowRight size={16} />
        </Link>
      </header>

      {error && !loading && (
        <div className="dash-alert dash-alert-error" role="alert">
          <div>
            <strong>Saved events could not be loaded.</strong>
            <span>{error.userMessage || "Please try again."}</span>
          </div>
          <button type="button" className="dash-outline-button" onClick={() => reload()}>
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <div className="dash-saved-grid" aria-label="Loading saved events">
          {[0, 1, 2].map((item) => (
            <div className="dash-card dash-skeleton-card dash-skeleton-saved" key={item} />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="dash-card dash-empty-card">
          <Heart size={30} />
          <h2>No saved events yet</h2>
          <p>Tap the heart on a recommended event to keep it here for later.</p>
          <Link to="/events" className="dash-primary-button">
            Explore events <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="dash-saved-grid">
          {events.map((event) => (
            <article className="dash-saved-card" key={event.id}>
              <Link to={`/events/${event.id}`} className="dash-saved-media" aria-label={`View ${event.title}`}>
                {event.poster_url ? (
                  <img src={event.poster_url} alt={`${event.title} poster`} loading="lazy" />
                ) : (
                  <span className="dash-saved-fallback">
                    <Ticket size={30} strokeWidth={1.3} />
                  </span>
                )}
              </Link>
              <div className="dash-saved-body">
                <Link to={`/events/${event.id}`} className="dash-saved-title">
                  {event.title}
                </Link>
                <span className="dash-rec-meta">
                  <CalendarDays size={13} /> {formatEventDate(event.starts_at)}
                </span>
                <span className="dash-rec-meta">
                  <MapPin size={13} /> {joinPlaces(event.venue, event.city) || "Venue to be confirmed"}
                </span>
                <div className="dash-saved-footer">
                  <span className="dash-rec-price">
                    {event.min_price_minor !== null && event.min_price_minor !== undefined
                      ? Number(event.min_price_minor) === 0
                        ? "Free"
                        : `From ${formatMoney(event.min_price_minor, event.currency)}`
                      : "Tickets available"}
                  </span>
                  <button
                    type="button"
                    className="dash-remove-button"
                    onClick={() => handleRemove(event.id)}
                    aria-label={`Remove ${event.title} from saved events`}
                  >
                    <Trash2 size={15} /> Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
