import { useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Compass, Sparkles } from "lucide-react";
import useAsync from "../../hooks/useAsync";
import usePageTitle from "../../hooks/usePageTitle";
import { loadAllEvents } from "../../utils/events";
import { EVENT_CATEGORIES, categoryLabel } from "../../utils/format";
import { categoryIcon } from "../../utils/categories";
import { categoryImage } from "../../utils/eventMedia";
import "../../styles/categories-page.css";

const CATEGORY_COPY = {
  music: "Concerts, live performances and unforgettable nights.",
  nightlife: "Parties, comedy nights and after-dark experiences.",
  business: "Networking, entrepreneurship and professional meetups.",
  technology: "Tech meetups, innovation showcases and developer events.",
  arts: "Creative showcases, exhibitions, film and cultural experiences.",
  sports: "Competitions, fitness events and the energy of game day.",
  food: "Food festivals, tastings and experiences worth sharing.",
  community: "Neighbourhood gatherings, causes and shared experiences.",
  education: "Workshops, conferences, learning and new skills.",
  other: "Discover something different happening near you.",
};

function isUpcoming(event) {
  const start = new Date(event.starts_at).getTime();
  return Number.isFinite(start) && start > Date.now() - 60 * 60 * 1000;
}

export default function CategoriesPage() {
  usePageTitle("Event categories");

  const loader = useCallback(() => loadAllEvents(), []);
  const { data, loading, error } = useAsync(loader, []);
  const events = data?.items || [];

  const upcomingEvents = useMemo(
    () => events.filter(isUpcoming),
    [events],
  );

  const categories = useMemo(
    () =>
      EVENT_CATEGORIES.map((category, index) => ({
        ...category,
        count: upcomingEvents.filter(
          (event) => String(event.category || "").toLowerCase() === category.value,
        ).length,
        image: categoryImage(category.value, index + 2, 1000),
        description: CATEGORY_COPY[category.value] || CATEGORY_COPY.other,
      })),
    [upcomingEvents],
  );

  return (
    <section className="container section categories-page">
      <header className="categories-intro">
        <div className="categories-intro-copy">
          <p className="categories-kicker">
            <Sparkles size={14} aria-hidden="true" />
            DISCOVER YOUR NEXT EXPERIENCE
          </p>
          <h1>
            Find the events
            <span> that feel like you.</span>
          </h1>
          <p className="categories-intro-description">
            From live music and culture to business, sport and community
            gatherings, explore what is happening and find your people.
          </p>
          <div className="categories-intro-actions">
            <Link to="/events" className="button button-primary">
              Browse all events <ArrowUpRight size={17} />
            </Link>
            <span className="categories-live-count">
              <strong>{loading ? "…" : upcomingEvents.length}</strong>
              {upcomingEvents.length === 1 ? "upcoming event" : "upcoming events"}
            </span>
          </div>
          <div className="categories-trust-line">
            <Compass size={15} aria-hidden="true" />
            Ten ways to discover something worth showing up for
          </div>
        </div>

        <div className="categories-intro-art" aria-hidden="true">
          <img src={categoryImage("music", 4, 1200)} alt="" />
          <div className="categories-intro-art-overlay" />
          <div className="categories-art-caption">
            <span className="categories-art-caption-icon">
              <Sparkles size={15} />
            </span>
            <span>
              <strong>Make room for memorable</strong>
              <small>Your next experience starts here</small>
            </span>
          </div>
          <span className="categories-art-orbit categories-art-orbit-one" />
          <span className="categories-art-orbit categories-art-orbit-two" />
        </div>
      </header>

      <div className="categories-section-heading">
        <div>
          <p className="categories-section-kicker">EXPLORE BY INTEREST</p>
          <h2>What are you in the mood for?</h2>
          <p>Choose a category to see the events waiting for you.</p>
        </div>
        <span className="categories-total-label">
          {EVENT_CATEGORIES.length} categories
        </span>
      </div>

      {error && (
        <div className="categories-inline-notice" role="status">
          We couldn't refresh event counts right now, but you can still explore
          every category.
        </div>
      )}

      <div className="categories-feature-grid">
        {categories.map((category) => {
          const Icon = categoryIcon(category.value);
          return (
            <Link
              to={`/events?category=${encodeURIComponent(category.value)}`}
              className="categories-feature-card"
              key={category.value}
              aria-label={`Explore ${categoryLabel(category.value)} events`}
            >
              <img
                className="categories-feature-card-image"
                src={category.image}
                alt=""
                loading="lazy"
              />
              <span className="categories-feature-card-scrim" />
              <span className="categories-card-topline">
                <span className="categories-card-icon">
                  <Icon size={19} strokeWidth={1.9} />
                </span>
                <span className="categories-card-count">
                  {loading ? "Loading…" : category.count
                    ? `${category.count} ${category.count === 1 ? "event" : "events"}`
                    : "Explore"}
                </span>
              </span>
              <span className="categories-card-copy">
                <strong>{categoryLabel(category.value)}</strong>
                <span>{category.description}</span>
                <span className="categories-card-link">
                  Explore category <ArrowUpRight size={16} />
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
