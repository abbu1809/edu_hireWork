import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { useDispatch } from "react-redux";
import { Bell, LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { logoutUser } from "@/features/auth/store/authSlice";
import { useNotifications } from "@/features/notifications/hooks/useNotifications";
import NotificationDrawer from "@/features/notifications/components/NotificationDrawer";
import { queryClient } from "@/app/queryClient";
import { notify } from "@/shared/utils/notify";
import { homePathForRole, initialOf } from "@/shared/utils/format";

const LINKS = [
  { to: "/careers", label: "Jobs" },
  { to: "/faculty", label: "Faculty" },
  { to: "/content-hub", label: "Content hub" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

/** The FacultyKart "FK" mark (transparent PNG). */
export function BrandLogo({ size = 28 }) {
  return <img src="/logo.png" alt="" aria-hidden="true" className="brand-logo" style={{ height: size, width: "auto" }} decoding="async" />;
}

export function BrandMark({ to = "/" }) {
  return (
    <Link to={to} className="brand-mark" aria-label="FacultyKart home">
      <BrandLogo />
      <span className="brand-word">FacultyKart</span>
    </Link>
  );
}

export default function Navbar() {
  const { currentUser, role } = useAuth();
  const { data: notifications } = useNotifications();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const dropdownRef = useRef(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const unread = notifications?.unread || 0;
  const dashboardPath = homePathForRole(role);
  const links = LINKS;

  useEffect(() => {
    const open = () => setNotifOpen(true);
    window.addEventListener("fk:open-notifications", open);
    return () => window.removeEventListener("fk:open-notifications", open);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setUserOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!userOpen) return undefined;
    const onClick = (e) => dropdownRef.current && !dropdownRef.current.contains(e.target) && setUserOpen(false);
    const onKey = (e) => e.key === "Escape" && setUserOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [userOpen]);

  const handleLogout = async () => {
    setUserOpen(false);
    setMenuOpen(false);
    await dispatch(logoutUser());
    queryClient.clear();
    notify.info("Signed out");
    navigate("/");
  };

  // Query-string links (role sign-up) are never "active"; path links match by prefix.
  const linkClass = (to) => ({ isActive }) => `site-nav-link${isActive && !to.includes("?") ? " active" : ""}`;

  return (
    <div className="site-nav-wrap">
      {/* Outside the header: its backdrop-filter would otherwise trap a fixed overlay inside it. */}
      {menuOpen && <div className="site-nav-backdrop" onClick={() => setMenuOpen(false)} aria-hidden="true" />}
      <header className="site-nav">
        <div className="site-nav-bar">
          <BrandMark />

          <nav className="site-nav-links" aria-label="Main">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={linkClass(l.to)}>
                {l.label}
              </NavLink>
            ))}
          </nav>

          {currentUser ? (
            <div className="site-nav-actions" ref={dropdownRef} style={{ position: "relative" }}>
              <button
                type="button"
                className="btn-icon"
                style={{ position: "relative" }}
                onClick={() => setNotifOpen(true)}
                aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
              >
                <Bell size={18} />
                {unread > 0 && <span className="icon-dot" aria-hidden="true" />}
              </button>
              <button type="button" className="user-menu-btn" onClick={() => setUserOpen((o) => !o)} aria-expanded={userOpen} aria-haspopup="menu" aria-label="Account menu">
                <span className="avatar-xs">{initialOf(currentUser.name)}</span>
                <span className="user-menu-name" style={{ maxWidth: 110, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {currentUser.name || currentUser.email?.split("@")[0]}
                </span>
              </button>
              {userOpen && (
                <div className="dropdown" role="menu">
                  <div className="dropdown-head">
                    <div style={{ fontSize: 13.5, fontWeight: 500 }}>{currentUser.name}</div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", wordBreak: "break-all" }}>{currentUser.email}</div>
                  </div>
                  <Link to={dashboardPath} role="menuitem" className="dropdown-item">
                    <LayoutDashboard size={16} /> Dashboard
                  </Link>
                  <button type="button" role="menuitem" className="dropdown-item" onClick={() => { setUserOpen(false); setNotifOpen(true); }}>
                    <Bell size={16} /> Notifications {unread > 0 && <span className="mono" style={{ marginLeft: "auto", fontSize: 11, color: "var(--text-faint)" }}>{unread}</span>}
                  </button>
                  <button type="button" role="menuitem" className="dropdown-item is-danger" onClick={handleLogout}>
                    <LogOut size={16} /> Log out
                  </button>
                </div>
              )}
              <button className="menu-btn" onClick={() => setMenuOpen((o) => !o)} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="mobile-menu">
                {menuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          ) : (
            <>
              <div className="site-nav-actions desktop-only">
                <Link to="/auth?mode=login" className="link-quiet">Log in</Link>
                <Link to="/auth?mode=signup" className="site-nav-cta">Get started</Link>
              </div>
              <span style={{ flex: 1 }} className="min-[900px]:hidden" />
              <button className="menu-btn" onClick={() => setMenuOpen((o) => !o)} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="mobile-menu">
                {menuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </>
          )}
        </div>

        {menuOpen && (
          <nav id="mobile-menu" className="site-nav-drawer" aria-label="Mobile">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={({ isActive }) => `drawer-link${isActive && !l.to.includes("?") ? " active" : ""}`}>
                {l.label}
              </NavLink>
            ))}
            <div className="drawer-actions">
              {currentUser ? (
                <>
                  <button type="button" onClick={handleLogout}>Log out</button>
                  <Link to={dashboardPath} className="is-dark">Dashboard</Link>
                </>
              ) : (
                <>
                  <Link to="/auth?mode=login">Log in</Link>
                  <Link to="/auth?mode=signup" className="is-dark">Get started</Link>
                </>
              )}
            </div>
          </nav>
        )}
      </header>

      {currentUser && <NotificationDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />}
    </div>
  );
}
