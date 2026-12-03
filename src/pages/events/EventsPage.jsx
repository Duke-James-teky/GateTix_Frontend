import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarDays,
  Filter,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { EventCard } from "../../components/common/EventCard";
import { categoryIcon } from "../../utils/categories";
import EmptyState from "../../components/common/EmptyState";
import Pagination from "../../components/common/Pagination";
import Alert from "../../components/common/Alert";
import { EventGridSkeleton } from "../../components/common/States";
import useAsync from "../../hooks/useAsync";
import usePageTitle from "../../hooks/usePageTitle";
import { loadAllEvents } from "../../utils/events";
import { EVENT_CATEGORIES, categoryLabel } from "../../utils/format";
import { eventImage } from "../../utils/eventMedia";

const PAGE_SIZE = 12;

const OPPORTUNITIES = [
  {
    title: "BIRC professional training",
    body: "Bonny Industrial Relations Centre publishes its training calendar and course enquiries directly.",
    href: "https://bircbonny.com/training",
    tag: "Bonny Island · Training",
  },
  {
    title: "GDG Bonny Island",
    body: "The island's Google developer community posts meetups, DevFest and Build with AI sessions as dates are confirmed.",
    href: "https://gdg.community.dev/gdg-bonny-island/",
    tag: "Bonny Island · Technology",
  },
  {
    title: "Finima community calendar",
    body: "Heritage meetings and community programmes from the Finima community on Bonny Island.",
    href: "https://www.finima.net/",
    tag: "Bonny Island · Community",
  },
  {
    title: "DevNigeria community events",
    body: "Nigeria's developer communities publish workshops, build programmes and online sessions here.",
    href: "https://devnigeria.com/",
    tag: "Nigeria · Technology",
  },
];

const SORTS = [
  { value: "soonest", label: "Soonest first" },
  { value: "latest", label: "Latest first" },
  { value: "price-low", label: "Price: low to high" },
  { value: "price-high", label: "Price: high to low" },
  { value: "title", label: "A–Z" },
];

const DATES = [
  { value: "any", label: "Any date" },
  { value: "week", label: "Next 7 days" },
  { value: "month", label: "Next 30 days" },
  { value: "quarter", label: "Next 90 days" },
];

const FORMATS = [
  { value: "all", label: "Any format" },
  { value: "physical", label: "In person" },
  { value: "online", label: "Online" },
  { value: "hybrid", label: "Hybrid" },
];

export default function EventsPage() {
  const [params, setParams] = useSearchParams();
  const search = params.get("search") || "";
  const category = params.get("category") || "";
  const city = params.get("city") || "";
  const price = params.get("price") || "all";
  const dateRange = params.get("date") || "any";
  const eventFormat = params.get("format") || "all";
  const sort = params.get("sort") || "soonest";
  const period = params.get("period") === "past" ? "past" : "upcoming";
  const page = Math.max(1, Number(params.get("page") || 1));
  const [searchInput, setSearchInput] = useState(search);
  const [filtersOpen, setFiltersOpen] = useState(false);

  usePageTitle(period === "past" ? "Past events" : "Explore events");

  const loader = useCallback(() => loadAllEvents({ period }), [period]);
  const { data, loading, error, reload } = useAsync(loader, [period]);
  const events = useMemo(() => data?.items || [], [data]);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    if (searchInput === search) return undefined;
    const timer = setTimeout(() => {
      updateParams({ search: searchInput, page: "1" });
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const cities = useMemo(
    () => [...new Set(events.map((event) => event.city).filter(Boolean))].sort(),
    [events],
  );

  function updateParams(changes) {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (!value || value === "all" || value === "any" || value === "") next.delete(key);
      else next.set(key, value);
    });
    setParams(next, { replace: true });
  }

  function clearFilters() {
    setSearchInput("");
    setParams(period === "past" ? { period: "past" } : {}, { replace: true });
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const now = Date.now();
    const horizons = { week: 7, month: 30, quarter: 90 };

    let result = events.filter((event) => {
      if (category && String(event.category).toLowerCase() !== category) return false;
      if (city && String(event.city).toLowerCase() !== city.toLowerCase()) return false;
      if (eventFormat !== "all" && String(event.event_format || "physical") !== eventFormat) {
        return false;
      }
      if (price === "free" && event.min_price_minor !== 0) return false;
      if (
        price === "paid" &&
        (event.min_price_minor === 0 || event.min_price_minor === null)
      ) {
        return false;
      }

      if (dateRange !== "any" && period === "upcoming") {
        const startsAt = new Date(event.starts_at).getTime();
        const days = horizons[dateRange] || 0;
        if (!startsAt || startsAt > now + days * 86400000) return false;
      }

      if (term) {
        const haystack = [
          event.title,
          event.description,
          event.venue,
          event.city,
          event.category,
          event.organiser_name,
          event.source_name,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }

      return true;
    });

    result = [...result].sort((a, b) => {
      if (sort === "latest") return new Date(b.starts_at) - new Date(a.starts_at);
      if (sort === "price-low")
        return (a.min_price_minor ?? Infinity) - (b.min_price_minor ?? Infinity);
      if (sort === "price-high")
        return (b.min_price_minor ?? -1) - (a.min_price_minor ?? -1);
      if (sort === "title") return a.title.localeCompare(b.title);
      return new Date(a.starts_at) - new Date(b.starts_at);
    });

    return result;
  }, [events, search, category, city, price, dateRange, eventFormat, sort, period]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const activeFilters = [
    search && { key: "search", label: `“${search}”` },
    category && { key: "category", label: categoryLabel(category) },
    city && { key: "city", label: city },
    price !== "all" && { key: "price", label: price === "free" ? "Free events" : "Paid events" },
    eventFormat !== "all" && {
      key: "format",
      label: FORMATS.find((item) => item.value === eventFormat)?.label,
    },
    dateRange !== "any" && {
      key: "date",
      label: DATES.find((item) => item.value === dateRange)?.label,
    },
  ].filter(Boolean);

  const heroEvents = useMemo(() => events.slice(0, 2), [events]);

  return (
    <>
      <section className="discovery-hero">
        <div className="container">
          <div className="discovery-hero-inner">
            <div>
              <span className="section-kicker">
                {period === "past" ? "THE ARCHIVE" : "DISCOVER WHAT'S ON"}
              </span>
              <h1>{period === "past" ? "Past events" : "Find your next event."}</h1>
              <p>
                {period === "past"
                  ? "Look back at programmes and events GateTix has helped people discover."
                  : "Explore what's happening in Bonny Island, Rivers State and across Nigeria — or join a programme online."}
              </p>
              <form
                className="hero-search"
                onSubmit={(event) => {
                  event.preventDefault();
                  updateParams({ search: searchInput, page: "1" });
                }}
              >
                <Search size={18} />
                <input
                  aria-label="Search events"
                  placeholder="Search events, venues, cities or organisers…"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                />
                <button type="submit" className="button button-primary">
                  Search
                </button>
              </form>
            </div>

            {heroEvents.length > 0 && (
              <div className="discovery-hero-media" aria-hidden="true">
                {heroEvents.map((event, index) => {
                  const image = eventImage(event, 600);
                  return (
                    <Link to={`/events/${event.id}`} key={event.id} className={`discovery-mini-${index + 1}`}>
                      <img src={image.src} alt="" />
                      <span>{event.title}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="category-chips" role="list" aria-label="Filter by category">
            <button
              type="button"
              className={`category-chip${!category ? " is-active" : ""}`}
              onClick={() => updateParams({ category: "", page: "1" })}
            >
              <CalendarDays size={13} /> All events
            </button>
            {EVENT_CATEGORIES.map((item) => {
              const Icon = categoryIcon(item.value);
              return (
                <button
                  type="button"
                  key={item.value}
                  className={`category-chip${category === item.value ? " is-active" : ""}`}
                  onClick={() =>
                    updateParams({ category: category === item.value ? "" : item.value, page: "1" })
                  }
                >
                  <Icon size={13} /> {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="discovery-toolbar">
          <div className="search-bar">
            <Search size={18} />
            <input
              aria-label="Search events"
              placeholder="Search by event, venue or city…"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
            {searchInput && (
              <button
                type="button"
                className="icon-button"
                onClick={() => setSearchInput("")}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>
          <select
            className="sort-select"
            aria-label="Sort events"
            value={sort}
            onChange={(event) => updateParams({ sort: event.target.value, page: "1" })}
          >
            {SORTS.map((item) => (
              <option value={item.value} key={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="button button-ghost filter-toggle"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
          >
            <SlidersHorizontal size={16} /> Filters
            {activeFilters.length > 0 && <span className="filter-count">{activeFilters.length}</span>}
          </button>
        </div>

        <div className="period-switch" role="tablist" aria-label="Upcoming or past events">
          <button
            type="button"
            role="tab"
            aria-selected={period === "upcoming"}
            className={period === "upcoming" ? "is-active" : ""}
            onClick={() => updateParams({ period: "", page: "1" })}
          >
            Upcoming
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={period === "past"}
            className={period === "past" ? "is-active" : ""}
            onClick={() => updateParams({ period: "past", page: "1" })}
          >
            Past events
          </button>
        </div>

        <div className={`filter-panel${filtersOpen ? " is-open" : ""}`}>
          <label className="filter-field">
            <span>City</span>
            <select value={city} onChange={(event) => updateParams({ city: event.target.value, page: "1" })}>
              <option value="">All cities</option>
              {cities.map((item) => (
                <option value={item} key={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="filter-field">
            <span>Format</span>
            <select
              value={eventFormat}
              onChange={(event) => updateParams({ format: event.target.value, page: "1" })}
            >
              {FORMATS.map((item) => (
                <option value={item.value} key={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="filter-field">
            <span>When</span>
            <select value={dateRange} onChange={(event) => updateParams({ date: event.target.value, page: "1" })}>
              {DATES.map((item) => (
                <option value={item.value} key={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="filter-field">
            <span>Price</span>
            <select value={price} onChange={(event) => updateParams({ price: event.target.value, page: "1" })}>
              <option value="all">Any price</option>
              <option value="free">Free events</option>
              <option value="paid">Paid events</option>
            </select>
          </label>

          <label className="filter-field">
            <span>Category</span>
            <select
              value={category}
              onChange={(event) => updateParams({ category: event.target.value, page: "1" })}
            >
              <option value="">All categories</option>
              {EVENT_CATEGORIES.map((item) => (
                <option value={item.value} key={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <button type="button" className="button button-subtle button-small filter-clear" onClick={clearFilters}>
            <RotateCcw size={15} /> Reset
          </button>
        </div>

        {activeFilters.length > 0 && (
          <div className="active-filters">
            <Filter size={14} />
            {activeFilters.map((filter) => (
              <button
                type="button"
                key={filter.key}
                className="filter-chip"
                onClick={() => {
                  if (filter.key === "search") setSearchInput("");
                  updateParams({ [filter.key]: "", page: "1" });
                }}
              >
                {filter.label} <X size={13} />
              </button>
            ))}
            <button type="button" className="home-text-link" onClick={clearFilters}>
              Clear all
            </button>
          </div>
        )}

        <div className="results-header">
          <p>
            {loading
              ? "Loading events…"
              : `${filtered.length} event${filtered.length === 1 ? "" : "s"} found`}
          </p>
          {!loading && (
            <span className="results-context">
              {period === "past" ? "Archive" : "Upcoming"} · Lagos time (WAT)
            </span>
          )}
        </div>

        {error ? (
          <Alert
            tone="error"
            action={
              <button type="button" className="button button-ghost button-small" onClick={() => reload()}>
                Retry
              </button>
            }
          >
            {error.userMessage || "Events could not be loaded."}
          </Alert>
        ) : loading ? (
          <EventGridSkeleton count={6} />
        ) : visible.length ? (
          <>
            <div className="event-grid">
              {visible.map((event) => (
                <EventCard event={event} key={event.id} />
              ))}
            </div>
            <Pagination
              page={safePage}
              pages={pages}
              total={filtered.length}
              label="events"
              onPage={(nextPage) => {
                updateParams({ page: String(nextPage) });
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          </>
        ) : (
          <EmptyState
            icon={CalendarDays}
            title={period === "past" ? "No past events in this view" : "No events match those filters"}
            description={
              period === "past"
                ? "Past events will appear here once the archive has listings matching these filters."
                : "Try a different city, widen the date range, or clear your search to see everything that's on."
            }
            action={
              <button type="button" className="button button-primary" onClick={clearFilters}>
                Clear filters
              </button>
            }
          />
        )}

        {period === "upcoming" && safePage === 1 && activeFilters.length === 0 && (
          <section className="opportunities">
            <div className="home-section-head">
              <div>
                <span className="section-kicker">NO DATE YET?</span>
                <h2>Programmes & opportunities</h2>
                <p className="home-section-sub">
                  Local programmes that publish rolling schedules or accept interest before a date
                  is announced. Check the organiser's page before travelling.
                </p>
              </div>
            </div>
            <div className="opportunity-grid">
              {OPPORTUNITIES.map((item) => (
                <a
                  key={item.title}
                  className="opportunity-card"
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span className="opportunity-tag">{item.tag}</span>
                  <strong>{item.title}</strong>
                  <p>{item.body}</p>
                  <span className="opportunity-link">
                    Visit organiser <ArrowUpRight size={14} />
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}
      </section>
    </>
  );
}
