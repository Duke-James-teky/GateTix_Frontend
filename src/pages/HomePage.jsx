import { useCallback, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  ChevronRight,
  Compass,
  CreditCard,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  TrendingUp,
  Users,
} from "lucide-react";
import usePageTitle from "../hooks/usePageTitle";
import useAsync from "../hooks/useAsync";
import { loadAllEvents } from "../utils/events";
import { formatEventDate, joinPlaces } from "../utils/format";
import { EventCard } from "../components/common/EventCard";
import { categoryIcon } from "../utils/categories";
import { EventGridSkeleton } from "../components/common/States";
import EmptyState from "../components/common/EmptyState";
import { categoryImage, eventImage } from "../utils/eventMedia";

const CATEGORY_TILES = [
  { value: "music", label: "Music & concerts", copy: "Live sound, big nights" },
  { value: "technology", label: "Tech & innovation", copy: "Builders and ideas" },
  { value: "business", label: "Business", copy: "Rooms that move careers" },
  { value: "arts", label: "Arts & culture", copy: "Stories worth seeing" },
  { value: "sports", label: "Sports", copy: "Game on" },
  { value: "education", label: "Learning", copy: "Skills for what's next" },
];

const STEPS = [
  {
    icon: Compass,
    title: "Find what's on",
    text: "Search by city, category or date and see the events people are talking about.",
  },
  {
    icon: Ticket,
    title: "Choose your access",
    text: "Free registration or paid tiers — the price and availability are always clear.",
  },
  {
    icon: CreditCard,
    title: "Pay securely",
    text: "Paid tickets check out with Paystack. Free events never touch a payment page.",
  },
  {
    icon: BadgeCheck,
    title: "Walk right in",
    text: "Your QR pass lives in your GateTix account, ready for the gate.",
  },
];

const FAQS = [
  {
    question: "How do I get my ticket after paying?",
    answer:
      "Tickets appear in My Tickets as soon as the GateTix backend verifies your payment with Paystack. Each ticket carries its own QR code and unique ticket ID.",
  },
  {
    question: "Can I get a refund?",
    answer:
      "Paid orders can be refunded until 48 hours before the event starts. Request a refund from the order page and an administrator reviews it. Unused, paid tickets only.",
  },
  {
    question: "What happens if an event sells out?",
    answer:
      "Join the waitlist for the tier you want. If a seat is released you receive an offer with a limited window to claim it.",
  },
  {
    question: "How do I start selling tickets?",
    answer:
      "Create an attendee account, apply to become an organiser, and once approved you can publish events, create ticket tiers and track sales in the organiser studio.",
  },
];

export default function HomePage() {
  usePageTitle("Discover events");
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const loader = useCallback(() => loadAllEvents(), []);
  const { data, loading, error, reload } = useAsync(loader, []);
  const events = useMemo(() => data?.items || [], [data]);

  // Load Bonny listings independently so an unrelated event-list request
  // cannot silently hide the local spotlight.
  const bonnyLoader = useCallback(
    () => loadAllEvents({ city: "Bonny Island", period: "upcoming" }),
    [],
  );
  const {
    data: bonnyData,
    loading: bonnyLoading,
    error: bonnyError,
    reload: reloadBonny,
  } = useAsync(bonnyLoader, []);
  const bonnySpotlight = useMemo(
    () => (bonnyData?.items || [])
      .filter((event) => /bonny/i.test(String(event.city || "") + " " + String(event.venue || "")))
      .sort((left, right) => new Date(left.starts_at) - new Date(right.starts_at))
      .slice(0, 4),
    [bonnyData],
  );

  const upcoming = useMemo(
    () => events
      .filter((event) => new Date(event.starts_at).getTime() > Date.now() - 3600000)
      .sort((left, right) => new Date(left.starts_at) - new Date(right.starts_at)),
    [events],
  );
  const featured = upcoming.slice(0, 4);
  const freeEvents = upcoming.filter((event) => event.min_price_minor === 0).slice(0, 4);
  const localEvents = upcoming
    .filter((event) => /bonny|port harcourt|rivers/i.test(`${event.city} ${event.venue}`))
    .slice(0, 4);
  const localFallback = localEvents.length ? localEvents : upcoming.slice(0, 4);
  const cities = [...new Set(events.map((event) => event.city).filter(Boolean))].slice(0, 6);

  function search(event) {
    event.preventDefault();
    navigate(query.trim() ? `/events?search=${encodeURIComponent(query.trim())}` : "/events");
  }

  return (
    <>
      <section className="home-hero">
        <div className="home-hero-glow" aria-hidden="true" />
        <div className="container home-hero-grid">
          <div className="home-hero-copy">
            <span className="hero-kicker">
              <span className="hero-kicker-dot" /> BONNY ISLAND · RIVERS STATE · NIGERIA
            </span>
            <h1>
              Find your next
              <br />
              <em>unforgettable</em> event.
            </h1>
            <p className="home-hero-lede">
              Concerts, conferences, community meetups and the nights everyone will be talking
              about. Real events, real tickets, one place to find them.
            </p>

            <form className="hero-search" onSubmit={search}>
              <Search size={19} />
              <input
                aria-label="Search events"
                placeholder="Search events, venues, artists or cities…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <button type="submit" className="button button-primary">
                Search
              </button>
            </form>

            <div className="hero-actions">
              <Link to="/events" className="button button-primary">
                Explore events <ArrowRight size={17} />
              </Link>
              <Link to="/organiser/apply" className="button button-ghost">
                List your event
              </Link>
            </div>

            <div className="hero-trust">
              <span>
                <ShieldCheck size={15} /> Paystack-verified
              </span>
              <span>
                <Ticket size={15} /> Instant QR passes
              </span>
              <span>
                <MapPin size={15} /> Island-first discovery
              </span>
            </div>
          </div>

          <div className="hero-collage" aria-label="Featured events">
            {featured.length ? (
              featured.slice(0, 3).map((event, index) => {
                const image = eventImage(event, 900);
                return (
                  <Link
                    to={`/events/${event.id}`}
                    className={`hero-poster hero-poster-${index + 1}`}
                    key={event.id}
                  >
                    <img src={image.src} alt="" loading={index === 0 ? "eager" : "lazy"} />
                    <span className="hero-poster-scrim" aria-hidden="true" />
                    <span className="hero-poster-content">
                      <span className="hero-poster-date">{formatEventDate(event.starts_at)}</span>
                      <strong>{event.title}</strong>
                      <small>
                        <MapPin size={12} /> {event.city}
                      </small>
                    </span>
                  </Link>
                );
              })
            ) : (
              CATEGORY_TILES.slice(0, 3).map((category, index) => (
                <Link
                  to={`/events?category=${category.value}`}
                  className={`hero-poster hero-poster-${index + 1}`}
                  key={category.value}
                >
                  <img src={categoryImage(category.value, index + 2, 900)} alt="" />
                  <span className="hero-poster-scrim" aria-hidden="true" />
                  <span className="hero-poster-content">
                    <span className="hero-poster-date">GATETIX</span>
                    <strong>{category.label}</strong>
                    <small>{category.copy}</small>
                  </span>
                </Link>
              ))
            )}
            <span className="hero-collage-label">
              <Sparkles size={14} /> Events worth leaving home for
            </span>
          </div>
        </div>
      </section>

      <section className="home-proof">
        <div className="container home-proof-inner">
          <span>
            <ShieldCheck size={16} /> Secure Paystack checkout
          </span>
          <span>
            <Ticket size={16} /> Digital tickets with QR
          </span>
          <span>
            <Users size={16} /> Organisers across Nigeria
          </span>
          <span>
            <BadgeCheck size={16} /> Verified listings
          </span>
        </div>
      </section>

      <section className="home-section bonny-spotlight-section" aria-labelledby="bonny-spotlight-title">
        <div className="container">
          <div className="home-section-head bonny-spotlight-heading">
            <div>
              <span className="section-kicker">BONNY ISLAND · LOCAL EVENT GUIDE</span>
              <h2 id="bonny-spotlight-title">Coming up on the island</h2>
              <p className="home-section-sub">
                Curated local listings, with organiser links and clear labels whenever a time or venue is still to be confirmed.
              </p>
            </div>
            <Link to="/events?city=Bonny%20Island" className="home-text-link">
              All Bonny events <ChevronRight size={15} />
            </Link>
          </div>

          {bonnyLoading ? (
            <EventGridSkeleton count={4} />
          ) : bonnyError ? (
            <EmptyState
              icon={Compass}
              title="Bonny events could not be loaded"
              description="The local event feed did not respond. You can retry without affecting the general event listings."
              action={
                <button type="button" className="button button-ghost" onClick={() => reloadBonny()}>
                  Retry Bonny events
                </button>
              }
            />
          ) : bonnySpotlight.length ? (
            <div className="bonny-spotlight-grid">
              {bonnySpotlight.map((event) => <EventCard event={event} key={event.id} />)}
            </div>
          ) : (
            <EmptyState
              icon={CalendarDays}
              title="No upcoming Bonny events are published yet"
              description="The local spotlight stays visible even when the Bonny feed is empty. Check all local listings or come back after the next event is added."
              action={
                <Link to="/events?city=Bonny%20Island" className="button button-ghost">
                  Browse Bonny listings
                </Link>
              }
            />
          )}

          <div className="bonny-promotion-cta">
            <div>
              <span className="section-kicker">FOR LOCAL EVENT TEAMS</span>
              <strong>Want your event in the GateTix spotlight?</strong>
              <p>Request a featured placement. Our team will confirm availability, requirements and pricing before anything is booked or paid for.</p>
            </div>
            <Link to="/contact#event-promotion" className="button button-ghost">
              Request a placement <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="container home-section">
        <div className="home-section-head">
          <div>
            <span className="section-kicker">BROWSE THE SCENE</span>
            <h2>What are you into?</h2>
          </div>
          <Link to="/categories" className="home-text-link">
            All categories <ChevronRight size={15} />
          </Link>
        </div>

        <div className="category-rail">
          {CATEGORY_TILES.map((category, index) => {
            const present = events.some(
              (event) => String(event.category).toLowerCase() === category.value,
            );
            return (
              <Link
                to={`/events?category=${category.value}`}
                className="category-card"
                key={category.value}
              >
                <img src={categoryImage(category.value, index + 1, 700)} alt="" loading="lazy" />
                <span className="category-card-scrim" aria-hidden="true" />
                <span className="category-card-content">
                  <span className="category-card-icon">
                    {(() => {
                      const Icon = categoryIcon(category.value);
                      return <Icon size={17} />;
                    })()}
                  </span>
                  <strong>{category.label}</strong>
                  <small>{present ? category.copy : "Explore listings"}</small>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="home-section home-feature-band">
        <div className="container">
          <div className="home-section-head">
            <div>
              <span className="section-kicker">COMING UP NEXT</span>
              <h2>Upcoming events</h2>
              <p className="home-section-sub">
                {upcoming.length > 0
                  ? `${upcoming.length} published event${upcoming.length === 1 ? "" : "s"} live on GateTix right now.`
                  : "New events land here as soon as organisers publish them."}
              </p>
            </div>
            <Link to="/events" className="home-text-link">
              See everything <ChevronRight size={15} />
            </Link>
          </div>

          {loading ? (
            <EventGridSkeleton count={3} />
          ) : error ? (
            <EmptyState
              icon={Compass}
              title="Events could not be loaded"
              description="The GateTix API may be offline. Check the backend and try again."
              action={
                <button type="button" className="button button-ghost" onClick={() => reload()}>
                  Retry
                </button>
              }
            />
          ) : featured.length ? (
            <div className="featured-layout">
              <EventCard event={featured[0]} editorial />
              <div className="featured-list">
                {featured.slice(1, 4).map((event) => {
                  const image = eventImage(event, 700);
                  return (
                    <Link to={`/events/${event.id}`} className="featured-row" key={event.id}>
                      <span className="featured-row-media">
                        <img src={image.src} alt="" loading="lazy" />
                      </span>
                      <span className="featured-row-copy">
                        <span className="featured-row-date">{formatEventDate(event.starts_at)}</span>
                        <strong>{event.title}</strong>
                        <small>
                          <MapPin size={12} /> {event.city || event.venue}
                        </small>
                        <span className="featured-row-price">
                          {event.min_price_minor === 0
                            ? "Free"
                            : event.min_price_minor
                              ? "Paid tickets"
                              : "See event"}
                        </span>
                      </span>
                      <ChevronRight size={16} className="featured-row-arrow" />
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : (
            <EmptyState
              icon={CalendarDays}
              title="No published events yet"
              description="Once organisers publish their events they will appear here. Check back soon."
              action={
                <Link to="/organiser/apply" className="button button-primary">
                  Host the first event
                </Link>
              }
            />
          )}
        </div>
      </section>

      <section className="container home-section">
        <div className="home-two-col">
          <div>
            <div className="home-section-head">
              <div>
                <span className="section-kicker">ON THE ISLAND</span>
                <h2>Bonny Island & Rivers</h2>
              </div>
              <Link to="/events?city=Bonny%20Island" className="home-text-link">
                See local <ChevronRight size={15} />
              </Link>
            </div>

            <div className="home-local-list">
              {localFallback.length ? (
                localFallback.map((event) => {
                  const image = eventImage(event, 500);
                  return (
                    <Link className="home-local-row" to={`/events/${event.id}`} key={event.id}>
                      <span className="home-local-thumb">
                        <img src={image.src} alt="" loading="lazy" />
                      </span>
                      <span className="home-local-copy">
                        <span className="home-local-date">{formatEventDate(event.starts_at)}</span>
                        <strong>{event.title}</strong>
                        <small>
                          <MapPin size={12} /> {joinPlaces(event.venue, event.city)}
                        </small>
                      </span>
                      <span className={`home-local-price${event.min_price_minor === 0 ? " is-free" : ""}`}>
                        {event.min_price_minor === 0
                          ? "Free"
                          : event.min_price_minor
                            ? "Ticketed"
                            : "Details"}
                      </span>
                    </Link>
                  );
                })
              ) : (
                <p className="home-empty-copy">
                  No local events are listed yet.{" "}
                  <Link to="/organiser/apply" className="home-text-link">
                    Bring your event to GateTix
                  </Link>
                  .
                </p>
              )}
            </div>
          </div>

          <div className="home-free-panel">
            <span className="section-kicker">NO TICKET FEE</span>
            <h2>Free to attend</h2>
            <p className="home-section-sub">
              Community meetups, open days and programmes that cost nothing to join.
            </p>
            {freeEvents.length ? (
              <div className="home-free-list">
                {freeEvents.map((event) => (
                  <Link to={`/events/${event.id}`} key={event.id} className="home-free-row">
                    <span>
                      <strong>{event.title}</strong>
                      <small>
                        {formatEventDate(event.starts_at)} · {event.city}
                      </small>
                    </span>
                    <span className="badge badge-green">Free</span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="home-empty-copy">
                No free events right now.{" "}
                <Link to="/events?price=free" className="home-text-link">
                  Check discovery
                </Link>
                .
              </p>
            )}
            {cities.length > 0 && (
              <div className="home-city-chips">
                {cities.map((city) => (
                  <Link to={`/events?city=${encodeURIComponent(city)}`} key={city}>
                    <MapPin size={13} /> {city}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {upcoming.length > 4 && (
        <section className="home-section home-grid-band">
          <div className="container">
            <div className="home-section-head">
              <div>
                <span className="section-kicker">DON'T MISS OUT</span>
                <h2>More events for you</h2>
              </div>
              <Link to="/events" className="home-text-link">
                Browse all <ChevronRight size={15} />
              </Link>
            </div>
            <div className="event-grid event-grid-four">
              {upcoming.slice(4, 8).map((event) => (
                <EventCard event={event} key={event.id} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="container home-section">
        <div className="organiser-cta">
          <img
            src={categoryImage("business", 7, 1600)}
            alt=""
            className="organiser-cta-image"
            loading="lazy"
          />
          <div className="organiser-cta-scrim" aria-hidden="true" />
          <div className="organiser-cta-copy">
            <span className="section-kicker">FOR ORGANISERS</span>
            <h2>Run events people talk about.</h2>
            <p>
              Publish a beautiful event page, manage tiered tickets, track sales and check guests
              in — all from one studio.
            </p>
            <ul>
              <li>
                <TrendingUp size={15} /> Live sales and revenue insights
              </li>
              <li>
                <Users size={15} /> Crew and promoter tools
              </li>
              <li>
                <Ticket size={15} /> Free and paid ticket tiers
              </li>
            </ul>
            <div className="hero-actions">
              <Link to="/organiser/apply" className="button button-primary">
                Become an organiser
              </Link>
              <Link to="/organiser" className="button button-ghost">
                Organiser studio
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="home-section home-steps-band">
        <div className="container">
          <div className="home-section-head">
            <div>
              <span className="section-kicker">HOW GATETIX WORKS</span>
              <h2>From discovery to the gate</h2>
            </div>
          </div>
          <div className="step-grid">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <article className="step-card" key={step.title}>
                  <span className="step-number">{String(index + 1).padStart(2, "0")}</span>
                  <span className="feature-icon">
                    <Icon size={20} />
                  </span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="container home-section faq-section">
        <div className="home-section-head">
          <div>
            <span className="section-kicker">QUESTIONS</span>
            <h2>Good to know</h2>
          </div>
        </div>
        <div className="faq-grid">
          {FAQS.map((faq) => (
            <details className="faq-item" key={faq.question}>
              <summary>{faq.question}</summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
