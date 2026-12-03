import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  ChevronDown,
  Compass,
  CreditCard,
  Crown,
  Heart,
  House,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Search,
  Settings,
  Ticket,
  User,
  Users,
} from "lucide-react";
import { useAuth } from "../../context/useAuth";
import { notificationService } from "../../services/gateTix";
import { initials } from "../../utils/format";

const PRIMARY_LINKS = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/events", label: "Discover Events", icon: Compass },
  { to: "/my-tickets", label: "My Tickets", icon: Ticket },
  { to: "/orders", label: "Orders & Payments", icon: CreditCard },
  { to: "/saved-events", label: "Saved Events", icon: Heart },
  { to: "/agents", label: "Referrals", icon: Users },
];

const SECONDARY_LINKS = [
  { to: "/profile", label: "Profile", icon: User },
  { to: "/settings", label: "Settings", icon: Settings },
  { to: "/notifications", label: "Notifications", icon: Bell },
  { to: "/contact", label: "Help & Support", icon: LifeBuoy },
];

const BOTTOM_LINKS = [
  { to: "/dashboard", label: "Home", icon: House, end: true },
  { to: "/events", label: "Explore", icon: Compass },
  { to: "/my-tickets", label: "Tickets", icon: Ticket },
  { to: "/profile", label: "Profile", icon: User },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const [query, setQuery] = useState("");
  const [unread, setUnread] = useState(0);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setAccountOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let alive = true;

    async function loadUnread() {
      try {
        const data = await notificationService.unreadCount();
        if (alive) setUnread(data.unread || 0);
      } catch {
        /* the bell shows no count when the request fails */
      }
    }

    loadUnread();
    window.addEventListener("gatetix:notifications-changed", loadUnread);
    return () => {
      alive = false;
      window.removeEventListener("gatetix:notifications-changed", loadUnread);
    };
  }, [location.pathname]);

  useEffect(() => {
    function onClick(event) {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setAccountOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  function handleSearch(event) {
    event.preventDefault();
    const term = query.trim();
    navigate(term ? `/events?search=${encodeURIComponent(term)}` : "/events");
  }

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  return (
    <div className="dash-app">
      <aside className="dash-sidebar">
        <Link to="/dashboard" className="dash-brand" aria-label="GateTix dashboard home">
          <span className="dash-brand-mark">
            <Ticket size={19} />
          </span>
          <span className="dash-brand-name">
            Gate<span>tix</span>
          </span>
        </Link>

        <nav className="dash-nav" aria-label="Dashboard navigation">
          {PRIMARY_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) => `dash-nav-link${isActive ? " is-active" : ""}`}
                title={link.label}
              >
                <Icon size={18} />
                <span>{link.label}</span>
              </NavLink>
            );
          })}

          <div className="dash-nav-divider" role="presentation" />

          {SECONDARY_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) => `dash-nav-link${isActive ? " is-active" : ""}`}
                title={link.label}
              >
                <Icon size={18} />
                <span>{link.label}</span>
                {link.to === "/notifications" && unread > 0 && (
                  <span className="dash-nav-count">{unread > 9 ? "9+" : unread}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="dash-premium">
          <Crown size={22} />
          <strong>Unlock more with GateTix Premium</strong>
          <p>Exclusive features, better insights and promotion for your events.</p>
          <Link to="/contact" className="dash-premium-button">
            Go Premium
          </Link>
        </div>

        <div className="dash-sidebar-user">
          {user?.avatar_url ? (
            <img src={user.avatar_url} alt="" className="dash-avatar" />
          ) : (
            <span className="dash-avatar dash-avatar-fallback">{initials(user?.name)}</span>
          )}
          <div className="dash-sidebar-user-info">
            <strong>{user?.name}</strong>
            <span>{user?.role === "organiser" ? "Organiser" : user?.role === "admin" ? "Admin" : "Attendee"}</span>
          </div>
          <button type="button" className="dash-icon-button" onClick={handleLogout} aria-label="Sign out">
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      <div className="dash-body">
        <header className="dash-topbar">
          <Link to="/dashboard" className="dash-top-brand" aria-label="GateTix home">
            <span className="dash-brand-mark">
              <Ticket size={17} />
            </span>
            Gate<span>tix</span>
          </Link>

          <form className="dash-search" role="search" onSubmit={handleSearch}>
            <Search size={18} />
            <input
              aria-label="Search events, venues or organisers"
              placeholder="Search events, venues or organisers…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </form>

          <div className="dash-top-actions">
            <Link
              to="/notifications"
              className="dash-bell"
              aria-label={unread ? `${unread} unread notifications` : "Notifications"}
            >
              <Bell size={20} />
              {unread > 0 && <span className="dash-bell-count">{unread > 9 ? "9+" : unread}</span>}
            </Link>

            <div className="dash-account" ref={accountRef}>
              <button
                type="button"
                className="dash-account-trigger"
                onClick={() => setAccountOpen((open) => !open)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
              >
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt="" className="dash-avatar" />
                ) : (
                  <span className="dash-avatar dash-avatar-fallback">{initials(user?.name)}</span>
                )}
                <span className="dash-account-name">{user?.name?.split(" ")[0]}</span>
                <ChevronDown size={15} />
              </button>

              {accountOpen && (
                <div className="dash-account-menu" role="menu">
                  <div className="dash-account-head">
                    <strong>{user?.name}</strong>
                    <span>{user?.email}</span>
                  </div>
                  <Link to="/profile" role="menuitem">
                    <User size={16} /> My profile
                  </Link>
                  <Link to="/settings" role="menuitem">
                    <Settings size={16} /> Settings
                  </Link>
                  <Link to="/my-tickets" role="menuitem">
                    <Ticket size={16} /> My tickets
                  </Link>
                  <button type="button" role="menuitem" onClick={handleLogout} className="dash-account-signout">
                    <LogOut size={16} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="dash-main">
          <Outlet />
        </main>
      </div>

      <nav className="dash-bottom-nav" aria-label="Mobile navigation">
        {BOTTOM_LINKS.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `dash-bottom-link${isActive ? " is-active" : ""}`}
            >
              <Icon size={20} />
              <span>{link.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
