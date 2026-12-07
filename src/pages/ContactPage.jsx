import { Link } from "react-router-dom";
import { Building2, Mail, MapPin, MessageSquare, Ticket, Megaphone } from "lucide-react";
import PageHeading from "../components/common/PageHeading";
import usePageTitle from "../hooks/usePageTitle";

export default function ContactPage() {
  usePageTitle("Contact GateTix");
  const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL?.trim();

  return (
    <section className="container section">
      <PageHeading
        eyebrow="CONTACT"
        title="Talk to the GateTix team"
        description="Find the right next step for account, event, and organiser questions."
      />

      <div className="contact-grid">
        <div className="panel contact-card">
          <span className="feature-icon">
            <Mail size={21} />
          </span>
          <h2>Email us</h2>
          <p className="muted">
            For ticket issues, refund questions and organiser applications, include your order
            number when contacting the GateTix team.
          </p>
          {supportEmail ? (
            <a className="button button-primary" href={`mailto:${supportEmail}`}>
              {supportEmail}
            </a>
          ) : (
            <p className="muted">Support email details will be published here soon.</p>
          )}
        </div>

        <div className="panel contact-card">
          <span className="feature-icon">
            <Building2 size={21} />
          </span>
          <h2>Organisers</h2>
          <p className="muted">
            Want to host on GateTix? Apply for an organiser account and our team reviews every
            application before your first event goes live.
          </p>
          <Link className="button button-ghost" to="/organiser/apply">
            Start an application
          </Link>
        </div>

        <div className="panel contact-card" id="event-promotion">
          <span className="feature-icon">
            <Megaphone size={21} />
          </span>
          <h2>Feature your event</h2>
          <p className="muted">
            Give an upcoming event extra visibility on GateTix. Send the event name, date,
            official poster and organiser contact. Our team will check the listing and confirm
            available placement options and pricing before anything is booked or paid for.
          </p>
          {supportEmail ? (
            <a
              className="button button-ghost"
              href={`mailto:${supportEmail}?subject=${encodeURIComponent("GateTix featured event placement")}`}
            >
              Request a featured placement
            </a>
          ) : (
            <p className="muted">Featured placement enquiries will open when the GateTix support email is configured.</p>
          )}
        </div>

        <div className="panel contact-card">
          <span className="feature-icon">
            <Ticket size={21} />
          </span>
          <h2>Order help</h2>
          <p className="muted">
            See your order status, download-free QR tickets and request refunds from your account.
          </p>
          <Link className="button button-ghost" to="/orders">
            View my orders
          </Link>
        </div>
      </div>

      <div className="contact-details panel">
        <div>
          <span className="contact-detail">
            <MapPin size={17} />
            <span>
              <strong>Based in</strong>
              <small className="muted">Bonny Island, Rivers State, Nigeria</small>
            </span>
          </span>
        </div>
        <div className="contact-note">
          <MessageSquare size={18} />
          <p className="muted">
            For account or order questions, include the relevant order number when contacting the
            GateTix team.
          </p>
        </div>
      </div>
    </section>
  );
}
