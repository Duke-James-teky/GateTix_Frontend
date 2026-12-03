import { Link } from "react-router-dom";
import { CalendarDays, CheckCircle2, CreditCard, HeartHandshake, ShieldCheck, Ticket, Users } from "lucide-react";
import PageHeading from "../components/common/PageHeading";
import usePageTitle from "../hooks/usePageTitle";

const VALUES = [
  {
    icon: CalendarDays,
    title: "Discovery first",
    text: "A calm, beautiful place to find events — not an endless feed of noise.",
  },
  {
    icon: ShieldCheck,
    title: "Trust by design",
    text: "Payments are verified server-side. Tickets are unique, signed inventory, never screenshots.",
  },
  {
    icon: Users,
    title: "Built for communities",
    text: "Follow organisers, join communities and bring your people together around what you love.",
  },
  {
    icon: HeartHandshake,
    title: "Fair for organisers",
    text: "Transparent sales data, real inventory controls and crew tools that make event day easier.",
  },
];

export default function AboutPage() {
  usePageTitle("About GateTix");

  return (
    <>
      <section className="container section">
        <PageHeading
          eyebrow="ABOUT GATETIX"
          title="Events deserve better than a link in a group chat."
          description="GateTix is an event discovery and ticketing platform for organisers who care about the experience — from the first impression to the moment the ticket is scanned."
        />

        <div className="about-hero panel">
          <div>
            <h2>One platform, both sides of the gate.</h2>
            <p className="muted">
              Attendees get real availability, secure checkout and a ticket that lives on their
              phone. Organisers get a studio for publishing events, managing ticket tiers, watching
              sales and coordinating their crew.
            </p>
            <div className="hero-actions">
              <Link to="/events" className="button button-primary">
                <Ticket size={16} /> Explore events
              </Link>
              <Link to="/organiser/apply" className="button button-ghost">
                Become an organiser
              </Link>
            </div>
          </div>
          <ul className="check-list">
            <li>
              <CheckCircle2 size={17} /> Server-verified Paystack test payments
            </li>
            <li>
              <CheckCircle2 size={17} /> Unique QR ticket per seat
            </li>
            <li>
              <CheckCircle2 size={17} /> Tiered pricing with live inventory
            </li>
            <li>
              <CheckCircle2 size={17} /> Waitlists for sold-out tiers
            </li>
            <li>
              <CheckCircle2 size={17} /> Referral links and commission tracking
            </li>
          </ul>
        </div>
      </section>

      <section className="section section-surface">
        <div className="container">
          <div className="section-intro">
            <p className="eyebrow">WHAT WE CARE ABOUT</p>
            <h2>Principles behind the product</h2>
          </div>
          <div className="feature-grid">
            {VALUES.map((value) => {
              const Icon = value.icon;
              return (
                <article className="feature-card" key={value.title}>
                  <span className="feature-icon">
                    <Icon size={21} />
                  </span>
                  <h3>{value.title}</h3>
                  <p className="muted">{value.text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="panel">
          <p className="eyebrow">PAYMENTS, HONESTLY</p>
          <h2>Test mode, no real money.</h2>
          <p className="muted about-copy">
            GateTix currently runs Paystack in <strong>test mode only</strong>. That means you can
            complete the full checkout flow with Paystack test cards, and no real money moves. The
            browser never decides whether a payment succeeded: the backend verifies every transaction
            with Paystack before issuing a single ticket.
          </p>
          <div className="about-badges">
            <span className="badge badge-purple">
              <CreditCard size={13} /> Paystack test checkout
            </span>
            <span className="badge badge-green">
              <ShieldCheck size={13} /> Server-side verification
            </span>
            <span className="badge badge-neutral">
              <Ticket size={13} /> Tickets issued after verification
            </span>
          </div>
        </div>
      </section>
    </>
  );
}
