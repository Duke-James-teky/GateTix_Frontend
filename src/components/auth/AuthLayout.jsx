import { useEffect, useMemo, useState } from "react";
import { CalendarDays, MapPin } from "lucide-react";
import BrandLogo from "../common/BrandLogo";
import { eventService } from "../../services/gateTix";
import { eventImage } from "../../utils/eventMedia";
import "../../styles/auth.css";

const CITIES = ["Bonny Island", "Port Harcourt", "Lagos", "Abuja", "Enugu"];

// Illustrative fallbacks, used only until real event posters are available.
const FALLBACK_TILES = [
  { key: "fallback-music", category: "music", alt: "Concert crowd under stage lights" },
  { key: "fallback-festival", category: "community", alt: "Cultural festival gathering" },
  { key: "fallback-tech", category: "technology", alt: "Technology conference audience" },
];

function shortDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
  });
}

/**
 * Shared shell for login, registration and recovery pages.
 * Desktop: event showcase on the left, form on the right.
 * Mobile: a compact showcase above the form.
 */
export default function AuthLayout({
  eyebrow = "GateTix",
  title,
  subtitle,
  children,
}) {
  const [events, setEvents] = useState([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let alive = true;

    eventService
      .list({ size: 3, sort: "soonest" })
      .then((data) => {
        if (!alive) return;
        const items = Array.isArray(data?.items) ? data.items : [];
        setEvents(items.slice(0, 3));
      })
      .catch(() => {
        /* the showcase is decorative; the form must still work */
      });

    return () => {
      alive = false;
    };
  }, []);

  const tiles = useMemo(() => {
    if (events.length) {
      return events.map((event) => ({
        key: `event-${event.id}`,
        image: eventImage(event, 800).src,
        alt: `${event.title}${event.city ? ` in ${event.city}` : ""}`,
        title: event.title,
        meta: [event.city, shortDate(event.starts_at)].filter(Boolean).join(" · "),
        link: `/events/${event.id}`,
      }));
    }

    return FALLBACK_TILES.map((tile) => ({
      key: tile.key,
      image: eventImage({ category: tile.category, title: tile.key }, 800).src,
      alt: tile.alt,
      title: "Discover events across Nigeria",
      meta: "GateTix",
      link: "/events",
    }));
  }, [events]);

  useEffect(() => {
    if (tiles.length < 2) return undefined;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (reduced?.matches) return undefined;

    const timer = window.setInterval(() => {
      setActive((index) => (index + 1) % tiles.length);
    }, 4200);

    return () => window.clearInterval(timer);
  }, [tiles.length]);

  return (
    <section className="auth-shell">
      <aside className="auth-showcase" aria-label="Featured GateTix events">
        <div className="auth-showcase-copy">
          <BrandLogo className="auth-showcase-brand" />
          <h2>
            Your event world,
            <br />
            <span>in one place.</span>
          </h2>
          <p>
            Concerts, festivals, conferences and community nights across
            Nigeria. Discover what is on, book in seconds and keep every ticket
            in your pocket.
          </p>
        </div>

        <div className="auth-collage">
          {tiles.map((tile, index) => (
            <figure
              key={tile.key}
              className={`auth-tile${index === active % tiles.length ? " is-active" : ""}`}
            >
              <img src={tile.image} alt={tile.alt} loading="lazy" />
              <figcaption>
                <strong>{tile.title}</strong>
                <span>
                  {index === 0 ? <CalendarDays size={12} /> : <MapPin size={12} />}
                  {tile.meta}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="auth-showcase-foot">
          {CITIES.map((city) => (
            <span className="auth-city-chip" key={city}>
              {city}
            </span>
          ))}
        </div>
      </aside>

      <div className="auth-panel">
        <div className="auth-panel-inner">
          <header className="auth-panel-head">
            <p className="eyebrow">{eyebrow}</p>
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </header>
          {children}
        </div>
      </div>
    </section>
  );
}
