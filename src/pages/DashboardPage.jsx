import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Heart,
  MapPin,
  Search,
  Star,
  Ticket as TicketIcon,
  UserPlus,
  Wallet,
} from "lucide-react";
import usePageTitle from "../hooks/usePageTitle";
import useAsync from "../hooks/useAsync";
import { ticketService, orderService, notificationService } from "../services/gateTix";
import { loadAllEvents } from "../utils/events";
import { readSavedEvents, toggleSavedEvent } from "../utils/savedEvents";
import { useAuth } from "../context/useAuth";
import { categoryIcon } from "../utils/categories";
import {
  categoryLabel,
  formatEventDate,
  formatMoney,
  formatRelative,
  formatTimeRange,
  isEventPast,
  joinPlaces,
} from "../utils/format";
import { categoryImage, eventImage } from "../utils/eventMedia";

function registrationLabel(order) {
  if (!order) return "Confirmed";
  if (Number(order.total_minor) === 0) return "Free registration";
  return formatMoney(order.total_minor, order.currency);
}

function EventThumb({ event, size = "md" }) {
  const image = eventImage(event, size === "sm" ? 300 : 800);
  return (
    <span className={`dash-thumb dash-thumb-${size}`} aria-hidden="true">
      <img src={image.src} alt="" loading="lazy" />
    </span>
  );
}

function DashboardSkeleton() {
  return (
    <div className="dash-loading" aria-label="Loading your dashboard">
      <div className="dash-stats">
        {[0, 1, 2].map((item) => (
          <div className="dash-stat dash-skeleton-card" key={item}>
            <span className="dash-skeleton dash-skeleton-icon" />
            <div>
              <span className="dash-skeleton dash-skeleton-line w-60" />
              <span className="dash-skeleton dash-skeleton-number" />
            </div>
          </div>
        ))}
      </div>
      <div className="dash-grid">
        <div className="dash-col">
          <div className="dash-card dash-skeleton-card dash-skeleton-feature" />
          <div className="dash-card dash-skeleton-card dash-skeleton-list" />
        </div>
        <div className="dash-card dash-skeleton-card dash-skeleton-side" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  usePageTitle("Overview");
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mobileQuery, setMobileQuery] = useState("");
  const [saved, setSaved] = useState(() => readSavedEvents(user?.id));

  useEffect(() => {
    setSaved(readSavedEvents(user?.id));
    function onChange() {
      setSaved(readSavedEvents(user?.id));
    }
    window.addEventListener("gatetix:saved-changed", onChange);
    return () => window.removeEventListener("gatetix:saved-changed", onChange);
  }, [user?.id]);

  const loader = useCallback(async () => {
    const [ticketPage, orderPage, eventsData, notifPage] = await Promise.all([
      ticketService.list({ page: 1, size: 100 }),
      orderService.list({ page: 1, size: 100 }),
      loadAllEvents(),
      notificationService.list({ page: 1, size: 6 }).catch(() => ({ items: [] })),
    ]);

    return {
      tickets: ticketPage?.items || [],
      orders: orderPage?.items || [],
      events: eventsData?.items || [],
      notifications: notifPage?.items || [],
    };
  }, []);

  const { data, loading, error, reload } = useAsync(loader, []);

  const tickets = useMemo(() => data?.tickets || [], [data]);
  const orders = useMemo(() => data?.orders || [], [data]);
  const events = useMemo(() => data?.events || [], [data]);
  const notifications = useMemo(() => data?.notifications || [], [data]);

  const ordersById = useMemo(() => {
    const map = new Map();
    orders.forEach((order) => map.set(order.id, order));
    return map;
  }, [orders]);

  const eventsById = useMemo(() => {
    const map = new Map();
    events.forEach((event) => map.set(event.id, event));
    return map;
  }, [events]);

  const upcomingRegistrations = useMemo(() => {
    const now = Date.now();
    const seen = new Set();
    return tickets
      .filter((ticket) => {
        if (ticket.status !== "valid") return false;
        if (!ticket.event_starts_at) return false;
        if (new Date(ticket.event_starts_at).getTime() <= now) return false;
        if (!ticket.event_id || seen.has(ticket.event_id)) return false;
        seen.add(ticket.event_id);
        return true;
      })
      .sort((a, b) => new Date(a.event_starts_at) - new Date(b.event_starts_at))
      .map((ticket) => {
        const meta = eventsById.get(ticket.event_id) || null;
        const order = ordersById.get(ticket.order_id) || null;
        return {
          ticket,
          order,
          meta,
          event: {
            id: ticket.event_id,
            title: ticket.event_title || meta?.title || "GateTix event",
            starts_at: ticket.event_starts_at,
            ends_at: ticket.event_ends_at || meta?.ends_at || null,
            venue: ticket.event_venue || meta?.venue || "",
            city: ticket.event_city || meta?.city || "",
            poster_url: meta?.poster_url || null,
            category: meta?.category || "other",
            description: meta?.description || "",
            currency: order?.currency || meta?.currency || "NGN",
          },
        };
      });
  }, [tickets, ordersById, eventsById]);

  const paidOrders = useMemo(
    () => orders.filter((order) => order.status === "paid"),
    [orders],
  );
  const freeCount = paidOrders.filter((order) => Number(order.total_minor) === 0).length;
  const paidCount = paidOrders.filter((order) => Number(order.total_minor) > 0).length;

  const savedEvents = useMemo(() => saved.filter((item) => item?.id), [saved]);
  const featured = upcomingRegistrations[0] || null;

  const registeredEventIds = useMemo(
    () => new Set(upcomingRegistrations.map((item) => Number(item.event.id))),
    [upcomingRegistrations],
  );

  const recommended = useMemo(
    () =>
      events
        .filter((event) => !isEventPast(event.starts_at))
        .filter((event) => !registeredEventIds.has(Number(event.id)))
        .slice(0, 3),
    [events, registeredEventIds],
  );

  const savedEventIds = useMemo(
    () => new Set(savedEvents.map((item) => Number(item.id))),
    [savedEvents],
  );

  const activity = useMemo(() => {
    const fromNotifications = notifications.map((item) => ({
      key: `notification-${item.id}`,
      title: item.title,
      detail: item.body,
      at: item.created_at,
      type: item.notification_type || "",
      to: "/notifications",
    }));

    const fromSaved = savedEvents.map((item) => ({
      key: `saved-${item.id}`,
      title: `You saved ${item.title}`,
      detail: "Saved events",
      at: item.savedAt,
      type: "saved",
      to: `/events/${item.id}`,
    }));

    return [...fromNotifications, ...fromSaved]
      .filter((item) => item.at)
      .sort((a, b) => new Date(b.at) - new Date(a.at))
      .slice(0, 5);
  }, [notifications, savedEvents]);

  function handleMobileSearch(event) {
    event.preventDefault();
    const term = mobileQuery.trim();
    navigate(term ? `/events?search=${encodeURIComponent(term)}` : "/events");
  }

  function handleToggleSave(event) {
    toggleSavedEvent(user?.id, event);
  }

  const heroImage = featured?.event
    ? eventImage(featured.event, 1600)
    : { src: categoryImage("music", 3, 1600) };

  return (
    <div className="dash-page">
      <section className="dash-hero">
        <img src={heroImage.src} alt="" className="dash-hero-photo" aria-hidden="true" />
        <span className="dash-hero-shade" aria-hidden="true" />
        <div className="dash-hero-content">
          <span className="dash-hero-pill">
            {featured ? "Your next event" : "Discover GateTix"}
          </span>
          <h1>
            {featured ? "Your next event is already waiting." : "Find something worth going out for."}
          </h1>
          <p>
            {featured
              ? `${featured.event.title} · ${formatEventDate(featured.event.starts_at)}. Your pass is ready when you are.`
              : "Explore concerts, conferences and community events across Bonny Island, Rivers State and Nigeria."}
          </p>
          <div className="dash-hero-actions">
            <Link to="/events" className="dash-hero-button">
              Explore events <ArrowRight size={16} />
            </Link>
            {featured && (
              <Link to={`/my-tickets?order=${featured.ticket.order_id}`} className="dash-hero-ghost">
                Open my ticket
              </Link>
            )}
          </div>
        </div>
      </section>

      <form className="dash-mobile-search" role="search" onSubmit={handleMobileSearch}>
        <Search size={18} />
        <input
          aria-label="Search events"
          placeholder="Search events, venues or organisers…"
          value={mobileQuery}
          onChange={(event) => setMobileQuery(event.target.value)}
        />
      </form>

      {error && !loading && (
        <div className="dash-alert dash-alert-error" role="alert">
          <div>
            <strong>We could not load your dashboard.</strong>
            <span>{error.userMessage || error.message || "Please try again."}</span>
          </div>
          <button type="button" className="dash-outline-button" onClick={() => reload()}>
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <DashboardSkeleton />
      ) : (
        <>
          <section className="dash-stats" aria-label="Your overview">
            <article className="dash-stat">
              <span className="dash-stat-icon dash-stat-icon-blue">
                <CalendarDays size={22} />
              </span>
              <div>
                <span className="dash-stat-label">Upcoming Events</span>
                <strong>{upcomingRegistrations.length}</strong>
                <span className="dash-stat-note">
                  {featured ? `Next ${formatEventDate(featured.event.starts_at)}` : "Nothing booked yet"}
                </span>
              </div>
            </article>

            <article className="dash-stat">
              <span className="dash-stat-icon dash-stat-icon-purple">
                <TicketIcon size={22} />
              </span>
              <div>
                <span className="dash-stat-label">My Registrations</span>
                <strong>{paidOrders.length}</strong>
                <span className="dash-stat-note">
                  {paidOrders.length > 0 ? `${freeCount} free · ${paidCount} paid` : "Free and paid tickets"}
                </span>
              </div>
            </article>

            <article className="dash-stat">
              <span className="dash-stat-icon dash-stat-icon-pink">
                <Heart size={22} />
              </span>
              <div>
                <span className="dash-stat-label">Saved Events</span>
                <strong>{savedEvents.length}</strong>
                <span className="dash-stat-note">
                  {savedEvents.length > 0 ? "Ready when you are" : "Save events to revisit"}
                </span>
              </div>
            </article>
          </section>

          <section className="dash-categories" aria-labelledby="dash-categories-title">
            <div className="dash-card-head">
              <h2 id="dash-categories-title">Explore by category</h2>
              <Link to="/categories" className="dash-view-all">
                All categories <ArrowRight size={14} />
              </Link>
            </div>
            <div className="dash-category-rail">
              {["music", "technology", "business", "arts", "sports", "community"].map(
                (category, index) => (
                  <Link
                    to={`/events?category=${category}`}
                    className="dash-category-tile"
                    key={category}
                  >
                    <img src={categoryImage(category, index + 2, 500)} alt="" loading="lazy" />
                    <span>{categoryLabel(category)}</span>
                  </Link>
                ),
              )}
            </div>
          </section>

          <div className="dash-grid">
            <div className="dash-col">
              <section className="dash-card dash-featured" aria-labelledby="dash-featured-title">
                <div className="dash-card-head">
                  <h2 id="dash-featured-title">
                    <CalendarDays size={18} /> Your Upcoming Event
                  </h2>
                  <Link to="/my-tickets" className="dash-view-all">
                    View all <ArrowRight size={14} />
                  </Link>
                </div>

                {featured ? (
                  <div className="dash-featured-body">
                    <Link to={`/events/${featured.event.id}`} className="dash-featured-media">
                      {featured.event.poster_url ? (
                        <img src={featured.event.poster_url} alt={`${featured.event.title} poster`} />
                      ) : (
                        <span className="dash-featured-fallback">
                          {(() => {
                            const Icon = categoryIcon(featured.event.category);
                            return <Icon size={54} strokeWidth={1.1} />;
                          })()}
                          <span>{categoryLabel(featured.event.category)}</span>
                          <span className="dash-featured-date">
                            <strong>{new Date(featured.event.starts_at).getDate()}</strong>
                            <small>
                              {new Date(featured.event.starts_at).toLocaleString("en-GB", { month: "short" })}
                            </small>
                          </span>
                        </span>
                      )}
                    </Link>

                    <div className="dash-featured-content">
                      <span className="dash-confirmed">
                        <CheckCircle2 size={14} /> Confirmed
                      </span>
                      <h3>{featured.event.title}</h3>
                      {featured.event.description && (
                        <p className="dash-featured-desc">{featured.event.description}</p>
                      )}
                      <ul className="dash-featured-meta">
                        <li>
                          <MapPin size={15} />
                          {[featured.event.venue, featured.event.city].filter(Boolean).join(", ") ||
                            "Venue to be confirmed"}
                        </li>
                        <li>
                          <Clock size={15} />
                          {formatEventDate(featured.event.starts_at)}
                          {featured.event.starts_at &&
                            ` · ${formatTimeRange(featured.event.starts_at, featured.event.ends_at)}`}
                        </li>
                        <li>
                          <BadgeCheck size={15} />
                          {registrationLabel(featured.order)}
                          {featured.ticket.tier_name ? ` · ${featured.ticket.tier_name}` : ""}
                        </li>
                      </ul>
                      <div className="dash-featured-actions">
                        <Link to={`/my-tickets?order=${featured.ticket.order_id}`} className="dash-primary-button">
                          View Ticket <ArrowRight size={16} />
                        </Link>
                        <Link to={`/events/${featured.event.id}`} className="dash-outline-button">
                          Event Details <ArrowRight size={16} />
                        </Link>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="dash-featured-empty">
                    <TicketIcon size={30} />
                    <div>
                      <strong>No upcoming registrations yet</strong>
                      <p>Your next confirmed event will appear here once you register.</p>
                    </div>
                    <Link to="/events" className="dash-primary-button">
                      Explore events <ArrowRight size={16} />
                    </Link>
                  </div>
                )}
              </section>

              <section className="dash-card" aria-labelledby="dash-upcoming-title">
                <div className="dash-card-head">
                  <h2 id="dash-upcoming-title">
                    <CalendarDays size={18} /> Upcoming Events
                  </h2>
                  <Link to="/my-tickets" className="dash-view-all">
                    View all <ArrowRight size={14} />
                  </Link>
                </div>

                {upcomingRegistrations.length === 0 ? (
                  <div className="dash-inline-empty">
                    <p>No upcoming events yet. Explore what is on around you.</p>
                    <Link to="/events" className="dash-view-all">
                      Browse events <ArrowUpRight size={14} />
                    </Link>
                  </div>
                ) : (
                  <ul className="dash-upcoming-list">
                    {upcomingRegistrations.slice(0, 3).map((item) => (
                      <li key={item.ticket.id}>
                        <Link to={`/events/${item.event.id}`} className="dash-upcoming-item">
                          <EventThumb event={item.event} size="sm" />
                          <div className="dash-upcoming-info">
                            <strong>{item.event.title}</strong>
                            <span>
                              <CalendarDays size={13} /> {formatEventDate(item.event.starts_at)}
                            </span>
                            <span>
                              <MapPin size={13} />{" "}
                              {[item.event.venue, item.event.city].filter(Boolean).join(", ") || "Venue to be confirmed"}
                            </span>
                          </div>
                          <span className="dash-pill dash-pill-green">
                            {registrationLabel(item.order)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="dash-card" aria-labelledby="dash-recommended-title">
                <div className="dash-card-head">
                  <h2 id="dash-recommended-title">
                    <Compass size={18} /> Recommended Events
                  </h2>
                  <Link to="/events" className="dash-view-all">
                    View all <ArrowRight size={14} />
                  </Link>
                </div>

                {recommended.length === 0 ? (
                  <div className="dash-inline-empty">
                    <p>There are no new published events to recommend right now.</p>
                  </div>
                ) : (
                  <div className="dash-rec-grid">
                    {recommended.map((event) => (
                      <article className="dash-rec-card" key={event.id}>
                        <div className="dash-rec-media">
                          <Link to={`/events/${event.id}`} aria-label={`View ${event.title}`}>
                            <EventThumb event={event} size="lg" />
                          </Link>
                          <button
                            type="button"
                            className={`dash-save-button${savedEventIds.has(Number(event.id)) ? " is-saved" : ""}`}
                            onClick={() => handleToggleSave(event)}
                            aria-pressed={savedEventIds.has(Number(event.id))}
                            aria-label={
                              savedEventIds.has(Number(event.id)) ? "Remove from saved events" : "Save event"
                            }
                          >
                            <Heart size={16} />
                          </button>
                        </div>
                        <div className="dash-rec-body">
                          <Link to={`/events/${event.id}`} className="dash-rec-title">
                            {event.title}
                          </Link>
                          <span className="dash-rec-meta">
                            <CalendarDays size={13} /> {formatEventDate(event.starts_at)}
                          </span>
                          <span className="dash-rec-meta">
                            <MapPin size={13} /> {joinPlaces(event.venue, event.city)}
                          </span>
                          <span className="dash-rec-price">
                            {event.min_price_minor !== null && event.min_price_minor !== undefined
                              ? Number(event.min_price_minor) === 0
                                ? "Free"
                                : `From ${formatMoney(event.min_price_minor, event.currency)}`
                              : "Tickets available"}
                          </span>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <aside className="dash-col dash-col-side">
              <section className="dash-organiser-card">
                <span className="dash-organiser-icon">
                  <Building2 size={20} />
                </span>
                <span className="dash-organiser-eyebrow">FOR ORGANISERS</span>
                <h2>Run your own events.</h2>
                <p>Publish an event, manage ticket tiers and track every sale from one studio.</p>
                <Link
                  to={user?.role === "organiser" || user?.role === "admin" ? "/organiser" : "/organiser/apply"}
                  className="dash-organiser-button"
                >
                  {user?.role === "organiser" || user?.role === "admin"
                    ? "Open organiser studio"
                    : "Become an organiser"}{" "}
                  <ArrowRight size={15} />
                </Link>
              </section>

              <section className="dash-card" aria-labelledby="dash-quick-title">
                <div className="dash-card-head">
                  <h2 id="dash-quick-title">Quick Actions</h2>
                </div>
                <div className="dash-quick-list">
                  <Link to="/events" className="dash-quick-item">
                    <span className="dash-quick-icon">
                      <Compass size={17} />
                    </span>
                    Browse Events
                    <ArrowRight size={15} />
                  </Link>
                  <Link to="/events?price=free" className="dash-quick-item">
                    <span className="dash-quick-icon">
                      <Star size={17} />
                    </span>
                    Find Free Events
                    <ArrowRight size={15} />
                  </Link>
                  <Link to="/agents" className="dash-quick-item">
                    <span className="dash-quick-icon">
                      <UserPlus size={17} />
                    </span>
                    Refer a Friend
                    <ArrowRight size={15} />
                  </Link>
                  <Link to="/my-tickets" className="dash-quick-item">
                    <span className="dash-quick-icon">
                      <TicketIcon size={17} />
                    </span>
                    View My Tickets
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </section>

              <section className="dash-card" aria-labelledby="dash-activity-title">
                <div className="dash-card-head">
                  <h2 id="dash-activity-title">Recent Activity</h2>
                  <Link to="/notifications" className="dash-view-all">
                    View all <ArrowRight size={14} />
                  </Link>
                </div>

                {activity.length === 0 ? (
                  <div className="dash-inline-empty">
                    <p>Your ticket confirmations and saved events will appear here.</p>
                  </div>
                ) : (
                  <ul className="dash-activity-list">
                    {activity.map((item) => (
                      <li key={item.key}>
                        <Link to={item.to} className="dash-activity-item">
                          <span className={`dash-activity-icon${item.type === "saved" ? " is-saved" : ""}`}>
                            {item.type.includes("payment") ? (
                              <Wallet size={15} />
                            ) : item.type.includes("ticket") ? (
                              <TicketIcon size={15} />
                            ) : item.type === "saved" ? (
                              <Heart size={15} />
                            ) : item.type.includes("organiser") || item.type.includes("promoter") ? (
                              <Check size={15} />
                            ) : (
                              <Bell size={15} />
                            )}
                          </span>
                          <span className="dash-activity-text">
                            <strong>{item.title}</strong>
                            <small>{formatRelative(item.at)}</small>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
