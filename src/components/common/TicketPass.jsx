import { QRCodeSVG } from "qrcode.react";
import { CalendarDays, MapPin } from "lucide-react";
import BrandLogo from "./BrandLogo";
import StatusBadge from "./StatusBadge";
import { formatEventDate, formatTimeRange } from "../../utils/format";

export default function TicketPass({ ticket, holderName }) {
  return (
    <article className="ticket-pass">
      <div className="ticket-pass-top">
        <BrandLogo to={null} size="sm" className="ticket-brand" label="GateTix" />
        <StatusBadge status={ticket.status} />
      </div>

      <div className="ticket-pass-main">
        <div className="ticket-pass-info">
          <p className="eyebrow">ADMIT ONE</p>
          <h2>{ticket.event_title || "GateTix event"}</h2>
          <ul className="ticket-pass-meta">
            <li>
              <CalendarDays size={15} />
              {formatEventDate(ticket.event_starts_at)}
              {ticket.event_starts_at && ` · ${formatTimeRange(ticket.event_starts_at, ticket.event_ends_at)}`}
            </li>
            <li>
              <MapPin size={15} />
              {[ticket.event_venue, ticket.event_city].filter(Boolean).join(", ") || "Venue to be confirmed"}
            </li>
          </ul>

          <div className="ticket-pass-grid">
            <div>
              <span>Ticket holder</span>
              <strong>{holderName || "GateTix member"}</strong>
            </div>
            <div>
              <span>Ticket tier</span>
              <strong>{ticket.tier_name || "General admission"}</strong>
            </div>
            <div>
              <span>Ticket ID</span>
              <strong className="mono">#{ticket.id}</strong>
            </div>
            <div>
              <span>Status</span>
              <strong>{ticket.checked_in_at ? "Checked in" : "Ready to scan"}</strong>
            </div>
          </div>
        </div>

        <div className="ticket-pass-code">
          <div className="qr-frame">
            <QRCodeSVG
              value={ticket.code}
              size={132}
              level="M"
              bgColor="#ffffff"
              fgColor="#0b1120"
            />
          </div>
          <span className="ticket-code-text">{ticket.code}</span>
          <small>Present this code at the gate</small>
        </div>
      </div>

      <div className="ticket-perforation" aria-hidden="true">
        <span className="ticket-notch left" />
        <span className="ticket-dashes" />
        <span className="ticket-notch right" />
      </div>

      <div className="ticket-pass-footer">
        <span>Non-transferable · One entry per ticket</span>
        <span className="mono">{ticket.code.slice(0, 8).toUpperCase()}</span>
      </div>
    </article>
  );
}
