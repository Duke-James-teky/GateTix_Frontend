import { useCallback } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays } from "lucide-react";
import PageHeading from "../../components/common/PageHeading";
import EmptyState from "../../components/common/EmptyState";
import { EventGridSkeleton } from "../../components/common/States";
import useAsync from "../../hooks/useAsync";
import usePageTitle from "../../hooks/usePageTitle";
import { loadAllEvents } from "../../utils/events";
import { EVENT_CATEGORIES, categoryLabel } from "../../utils/format";
import { categoryIcon } from "../../utils/categories";

export default function CategoriesPage() {
  usePageTitle("Event categories");
  const loader = useCallback(() => loadAllEvents(), []);
  const { data, loading, error } = useAsync(loader, []);
  const events = data?.items || [];

  const categories = EVENT_CATEGORIES.map((category) => ({
    ...category,
    count: events.filter((event) => String(event.category).toLowerCase() === category.value).length,
  }));

  return (
    <section className="container section">
      <PageHeading
        eyebrow="BROWSE"
        title="Event categories"
        description="Whatever you're into, there's a room full of people into it too."
      />

      {error ? (
        <EmptyState
          icon={CalendarDays}
          title="Categories are unavailable"
          description={error.userMessage || "The events service could not be reached."}
          action={
            <Link to="/events" className="button button-primary">
              Browse all events
            </Link>
          }
        />
      ) : loading ? (
        <EventGridSkeleton count={6} />
      ) : (
        <div className="category-grid category-grid-large">
          {categories.map((category) => {
            const Icon = categoryIcon(category.value);
            return (
              <Link
                to={`/events?category=${category.value}`}
                className="category-card"
                key={category.value}
              >
                <span className="category-tile-icon">
                  <Icon size={26} />
                </span>
                <div>
                  <h2>{categoryLabel(category.value)}</h2>
                  <p className="muted">
                    {category.count
                      ? `${category.count} upcoming event${category.count === 1 ? "" : "s"}`
                      : "No events listed yet"}
                  </p>
                </div>
                <ArrowRight size={18} className="category-card-arrow" />
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
