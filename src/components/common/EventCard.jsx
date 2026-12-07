import { useState } from "react";
import { Link } from "react-router-dom";

import {
  CalendarDays,
  MapPin,
  ArrowUpRight,
  Ticket,
  Globe2,
} from "lucide-react";
import {
  categoryLabel,
  formatEventDayPart,
  formatDateRange,
  formatMoney,
  formatTime,
  isEventPast,
  joinPlaces,
} from "../../utils/format";
import { categoryImage, eventAlt, eventImage } from "../../utils/eventMedia";
import { categoryIcon } from "../../utils/categories";

export function EventCard({ event, featured = false, editorial = false }) {
  const [imageFailed, setImageFailed] = useState(false);
  const Icon = categoryIcon(event.category);
  const past = isEventPast(event.starts_at, event.ends_at);
  const price = event.min_price_minor;
  const hasPrice = price !== null && price !== undefined;
  const remaining = event.tickets_remaining;
  const soldOut = remaining !== null && remaining !== undefined && remaining <= 0;
  const image = eventImage(event, editorial ? 1600 : 900);
  const { day, month } = formatEventDayPart(event.starts_at);
  const dateLabel = formatDateRange(event.starts_at, event.ends_at);
  const external = Boolean(event.is_external);
  const pastStatus = event.status === "cancelled" ? "Cancelled" : past ? "Past" : null;

  const isFree = price === 0 || /^free\b/i.test(event.price_note || "");
  const priceLabel =
    event.price_note ||
    (external
      ? "See organiser"
      : hasPrice
        ? price === 0
          ? "Free"
          : `From ${formatMoney(price, event.currency)}`
        : "Tickets available");

  return (
    <Link
      to={`/events/${event.id}`}
      className={`event-card${featured ? " event-card-featured" : ""}${editorial ? " event-card-editorial" : ""}`}
    >
      <div className="event-card-media">
        <img
          src={imageFailed ? categoryImage(event.category, event.id, editorial ? 1600 : 900) : image.src}
          alt={imageFailed ? `${event.title || "Event"} — illustrative event photo` : eventAlt(event)}
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
        <span className="event-card-scrim" aria-hidden="true" />
        {(image.illustrative || imageFailed) && <span className="event-card-image-note">Illustrative photo</span>}

        <span className="event-card-date">
          <strong>{day}</strong>
          <small>{month}</small>
        </span>

        <span className="event-card-category">
          <Icon size={12} /> {categoryLabel(event.category)}
        </span>

        {pastStatus && <span className="event-card-state is-muted">{pastStatus}</span>}
        {!pastStatus && soldOut && <span className="event-card-state is-muted">Sold out</span>}
        {!pastStatus && !soldOut && isFree && <span className="event-card-state is-free">Free</span>}
        {!pastStatus && external && <span className="event-card-state is-external"><Globe2 size={11} /> External</span>}

        <span className="event-card-venue">
          <MapPin size={13} />
          {joinPlaces(event.venue, event.city) || "Venue to be announced"}
        </span>
      </div>

      <div className="event-card-body">
        <div className="event-card-topline">
          <span className="event-card-organiser">
            {event.organiser_name || "GateTix event"}
          </span>
          {event.is_verified && <span className="event-card-verified">Verified</span>}
        </div>
        <h3>{event.title}</h3>
        <div className="event-card-meta">
          <span>
            <CalendarDays size={13} /> {dateLabel}
          </span>
          <span>{event.time_tbc ? "Time TBC" : formatTime(event.starts_at)}</span>
        </div>
        <div className="event-card-footer">
          <span className={`event-price${isFree ? " is-free" : ""}`} title={priceLabel}>
            {priceLabel}
          </span>
          <span className={`event-card-cta${soldOut ? " is-soldout" : past ? " is-past" : ""}`}>
            {past ? "View archive" : "View event"}
            {!past && <ArrowUpRight size={15} />}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function TicketTierRow({ tier, currency, onSelect, selected, quantity, onQuantityChange }) {
  const soldOut = tier.remaining <= 0;
  const notStarted = new Date(tier.sales_start) > new Date();
  const ended = new Date(tier.sales_end) < new Date();
  const unavailable = soldOut || notStarted || ended || !tier.is_active;
  const max = Math.min(tier.max_per_order, tier.remaining);

  return (
    <div className={`tier-row${selected ? " is-selected" : ""}${unavailable ? " is-unavailable" : ""}`}>
      <div className="tier-info">
        <div className="tier-name-row">
          <Ticket size={16} />
          <strong>{tier.name}</strong>
          <span className={`badge ${tier.price_minor === 0 ? "badge-green" : "badge-purple"}`}>
            {tier.price_minor === 0 ? "Free" : formatMoney(tier.price_minor, currency)}
          </span>
        </div>
        {tier.description && <p className="tier-meta">{tier.description}</p>}
        {(tier.benefits || []).length > 0 && (
          <ul className="tier-meta" style={{ margin: "4px 0 0", paddingLeft: 18 }}>
            {tier.benefits.map((benefit) => <li key={benefit}>{benefit}</li>)}
          </ul>
        )}
        <p className="tier-meta">
          {soldOut
            ? "Sold out"
            : notStarted
              ? `Sales open ${new Date(tier.sales_start).toLocaleDateString()}`
              : ended
                ? "Sales closed"
                : `${tier.remaining} of ${tier.quantity} left · max ${tier.max_per_order} per order`}
        </p>
      </div>

      {onSelect && (
        <div className="tier-actions">
          {selected ? (
            <div className="qty-control">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
                disabled={quantity <= 1}
              >
                −
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => onQuantityChange(Math.min(max, quantity + 1))}
                disabled={quantity >= max}
              >
                +
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="button button-ghost button-small"
              onClick={onSelect}
              disabled={unavailable}
            >
              {soldOut ? "Sold out" : unavailable ? "Unavailable" : "Select"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
