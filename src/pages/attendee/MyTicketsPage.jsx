import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { Ticket, Download } from "lucide-react";
import usePageTitle from "../../hooks/usePageTitle";
import useAsync from "../../hooks/useAsync";
import { ticketService } from "../../services/gateTix";
import { useAuth } from "../../context/useAuth";
import TicketPass from "../../components/common/TicketPass";
import EmptyState from "../../components/common/EmptyState";
import PageHeading from "../../components/common/PageHeading";

export default function MyTicketsPage() {
  usePageTitle("My tickets");
  const { user } = useAuth();
  const [params] = useSearchParams();
  const highlightOrder = params.get("order");

  const loader = useCallback(() => ticketService.list({ page: 1, size: 100 }), []);
  const { data, loading, error } = useAsync(loader, []);

  const tickets = data?.items || [];

  function handlePrint() {
    window.print();
  }

  return (
    <section className="container section">
      <PageHeading
        eyebrow="ATTENDEE"
        title="My tickets"
        description="Your digital tickets with QR codes. Present them at the gate."
        action={
          tickets.length ? (
            <button type="button" className="button button-ghost button-small" onClick={handlePrint}>
              <Download size={15} /> Print all
            </button>
          ) : null
        }
      />

      {loading && <p className="muted">Loading tickets…</p>}
      {error && <p className="muted">{error.userMessage || "Could not load tickets."}</p>}

      {!loading && !error && tickets.length === 0 && (
        <EmptyState
          title="No tickets yet"
          description="When you book an event, your tickets will appear here."
          action={<a href="/events" className="button button-primary">Explore events</a>}
        />
      )}

      <div className="ticket-list">
        {tickets.map((ticket) => (
          <TicketPass key={ticket.id} ticket={ticket} holderName={ticket.holder_name || user?.name} />
        ))}
      </div>

      {highlightOrder && (
        <p className="muted" style={{ marginTop: 16 }}>
          Showing tickets for order #{highlightOrder}.
        </p>
      )}
    </section>
  );
}
