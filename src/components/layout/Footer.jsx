import { Link } from "react-router-dom";
import { Mail, MapPin, Ticket } from "lucide-react";
import { API_BASE_URL } from "../../services/api";

export default function Footer() {
  const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL?.trim();
  const apiDocsUrl = `${API_BASE_URL.replace(/\/api\/v1$/i, "")}/docs`;

  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link to="/" className="brand">
            <span className="brand-mark">
              <Ticket size={19} />
            </span>
            <span>
              Gate<span className="brand-accent">Tix</span>
            </span>
          </Link>
          <p>
            GateTix connects people with the events worth leaving home for — and gives organisers
            the tools to run them beautifully.
          </p>
          <div className="footer-contact">
            <span>
              <MapPin size={14} /> Bonny Island, Rivers State
            </span>
            {supportEmail && (
              <a href={`mailto:${supportEmail}`}>
                <Mail size={14} /> {supportEmail}
              </a>
            )}
          </div>
        </div>

        <div className="footer-column">
          <h3>Discover</h3>
          <Link to="/events">All events</Link>
          <Link to="/categories">Categories</Link>
          <Link to="/events?price=free">Free events</Link>
          <Link to="/waitlist">My waitlist</Link>
        </div>

        <div className="footer-column">
          <h3>Organisers</h3>
          <Link to="/organiser/apply">Become an organiser</Link>
          <Link to="/organiser">Organiser studio</Link>
          <Link to="/agents">GateTix Agents</Link>
          <Link to="/crew">GateTix Crew</Link>
        </div>

        <div className="footer-column">
          <h3>Company</h3>
          <Link to="/about">About GateTix</Link>
          <Link to="/contact">Contact</Link>
          <a href={apiDocsUrl} target="_blank" rel="noopener noreferrer">
            Platform API
          </a>
          <Link to="/register">Create an account</Link>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} GateTix. All rights reserved.</span>
        <span>Discover. Book. Experience.</span>
      </div>
    </footer>
  );
}
