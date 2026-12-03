import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  ShieldCheck,
  Ticket,
  Receipt,
  User,
  X,
} from "lucide-react";
import { useAuth } from "../../context/useAuth";
import { notificationService } from "../../services/gateTix";
import { initials } from "../../utils/format";

const PUBLIC_LINKS = [
  { to: "/events", label: "Explore events" },
  { to: "/categories", label: "Categories" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export default function Navbar() {
  const { user, isAuthenticated, isOrganiser, isAdmin, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const accountRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnread(0);
      return undefined;
    }

    let alive = true;

    async function loadUnread() {
      try {
        const data = await notificationService.unreadCount();
        if (alive) setUnread(data.unread || 0);
      } catch {
        /* the bell simply shows no count */
      }
    }

    loadUnread();
    window.addEventListener("gatetix:notifications-changed", loadUnread);
    return () => {
      alive = false;
      window.removeEventListener("gatetix:notifications-changed", loadUnread);
    };
  }, [isAuthenticated, location.pathname]);

  useEffect(() => {
    function onClick(event) {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setAccountOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  const accountLinks = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/my-tickets", label: "My tickets", icon: Ticket },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/orders", label: "Orders", icon: Receipt },
  ];

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" aria-label="GateTix home">
          <span className="brand-mark">
            <Ticket size={19} />
          </span>
          <span>
            Gate<span className="brand-accent">Tix</span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          {PUBLIC_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions">
          {isAuthenticated ? (
            <>
              {isOrganiser && (
                <Link to="/organiser" className="button button-ghost button-small nav-organiser-cta">
                  <Plus size={15} /> Studio
                </Link>
              )}
                              <Link
                to="/notifications"
                className="nav-bell"
                aria-label={unread ? `${unread} unread notifications` : "Notifications"}
              >
                <Bell size={19} />
                {unread > 0 && <span className="nav-bell-count">{unread > 9 ? "9+" : unread}</span>}
              </Link>

              <div className="account-menu" ref={accountRef}>
                <button
                  type="button"
                  className="account-trigger"
                  onClick={() => setAccountOpen((open) => !open)}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                >
                  {user?.avatar_url ? (
                    <img src={user.avatar_url} alt="" className="avatar avatar-sm" />
                  ) : (
                    <span className="avatar avatar-sm">{initials(user?.name)}</span>
                  )}
                  <span className="account-name">{user?.name?.split(" ")[0]}</span>
                  <ChevronDown size={15} />
                </button>

                {accountOpen && (
                  <div className="account-dropdown" role="menu">
                    <div className="account-dropdown-head">
                      <strong>{user?.name}</strong>
                      <span className="muted">{user?.email}</span>
                      <span className="badge badge-purple">{user?.role}</span>
                    </div>
                    {accountLinks.map((link) => {
                      const Icon = link.icon;
                      return (
                        <Link to={link.to} key={link.to} role="menuitem">
                          <Icon size={16} /> {link.label}
                        </Link>
                      );
                    })}
                    {isOrganiser && (
                      <Link to="/organiser" role="menuitem">
                        <User size={16} /> Organiser studio
                      </Link>
                    )}
                    {isAdmin && (
                      <Link to="/admin" role="menuitem">
                        <ShieldCheck size={16} /> Admin console
                      </Link>
                    )}
                    <button type="button" role="menuitem" onClick={handleLogout} className="account-logout">
                      <LogOut size={16} /> Sign out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link className="button button-ghost button-small" to="/login">
                Log in
              </Link>
              <Link className="button button-primary button-small" to="/register">
                Create account
              </Link>
            </>
          )}

          <button
            type="button"
            className="nav-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-nav">
          <div className="container mobile-nav-inner">
            {PUBLIC_LINKS.map((link) => (
              <NavLink key={link.to} to={link.to}>
                {link.label}
              </NavLink>
            ))}
            {isAuthenticated ? (
              <>
                <NavLink to="/dashboard">Dashboard</NavLink>
                <NavLink to="/my-tickets">My tickets</NavLink>
                <NavLink to="/notifications">Notifications{unread ? ` (${unread})` : ""}</NavLink>
                <NavLink to="/orders">Orders</NavLink>
                {isOrganiser && <NavLink to="/organiser">Organiser studio</NavLink>}
                {isAdmin && <NavLink to="/admin">Admin console</NavLink>}
                {!isOrganiser && <NavLink to="/organiser/apply">Become an organiser</NavLink>}
                <button type="button" className="button button-ghost button-full" onClick={handleLogout}>
                  Sign out
                </button>
              </>
            ) : (
              <div className="mobile-nav-actions">
                <Link className="button button-ghost button-full" to="/login">
                  Log in
                </Link>
                <Link className="button button-primary button-full" to="/register">
                  Create account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
