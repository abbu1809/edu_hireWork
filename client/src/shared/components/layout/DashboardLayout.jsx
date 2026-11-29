import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { useDispatch } from "react-redux";
import { ArrowUpRight, Bell, LogOut, Menu, X } from "lucide-react";
import { BrandLogo, BrandMark } from "./Navbar";
import { logoutUser } from "@/features/auth/store/authSlice";
import { useNotifications } from "@/features/notifications/hooks/useNotifications";
import NotificationDrawer from "@/features/notifications/components/NotificationDrawer";
import { queryClient } from "@/app/queryClient";
import { notify } from "@/shared/utils/notify";

/**
 * App shell shared by the three portals (Teacher, Institute, Admin).
 * Desktop (≥900px): 240px sidebar + white inset panel with a breadcrumb top bar.
 * Mobile: edge-to-edge panel, floating bottom tab bar (first 4 items + More drawer).
 * `navItems`: [{ to, label, short, icon, end, count }]
 */
export default function DashboardLayout({ label = "Workspace", userCard, beforeNav, navItems, topActions, linkOut, wide = false }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { pathname } = useLocation();
  const { data: notifications } = useNotifications();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const unread = notifications?.unread || 0;

  useEffect(() => {
    const open = () => setNotifOpen(true);
    window.addEventListener("fk:open-notifications", open);
    return () => window.removeEventListener("fk:open-notifications", open);
  }, []);

  useEffect(() => setDrawerOpen(false), [pathname]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => e.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const isActive = (item) => (item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`));
  const activeItem = navItems.find(isActive);
  const tabItems = navItems.slice(0, 4);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    queryClient.clear();
    notify.info("Signed out");
    navigate("/");
  };

  return (
    <div className="dashboard-layout">
      {drawerOpen && <div className="dashboard-drawer-backdrop" onClick={() => setDrawerOpen(false)} aria-hidden="true" />}

      <aside className={`dashboard-sidebar ${drawerOpen ? "is-open" : ""}`}>
        <div className="dashboard-drawer-close-row">
          <BrandMark />
          <button type="button" className="btn-icon" onClick={() => setDrawerOpen(false)} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>
        <BrandMark />
        {beforeNav}
        <span className="sidebar-label">{label}</span>
        <nav aria-label="Dashboard">
          <ul className="sidebar-nav-list">
            {navItems.map(({ to, label: itemLabel, icon: Icon, end, count }) => (
              <li key={to}>
                <NavLink to={to} end={end} className="sidebar-nav-item">
                  {Icon && <Icon size={16} aria-hidden="true" />}
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{itemLabel}</span>
                  {count !== undefined && count !== null && count !== 0 && (
                    <span className="sidebar-count" aria-label={`${count} items`}>{count}</span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        {linkOut && (
          <Link to={linkOut.to} className="sidebar-link-out">
            <ArrowUpRight size={16} aria-hidden="true" /> {linkOut.label}
          </Link>
        )}
        <div style={{ marginTop: "auto", paddingTop: 16 }}>
          {userCard && (
            <div className="sidebar-user-card" style={{ marginTop: 0 }}>
              {userCard}
              <button type="button" onClick={handleLogout} title="Log out" aria-label="Log out" className="btn-icon" style={{ width: 28, height: 28, marginLeft: "auto" }}>
                <LogOut size={15} />
              </button>
            </div>
          )}
        </div>
      </aside>

      <div className="dashboard-panel-wrap">
        <div className="dashboard-panel">
          <div className="dashboard-topbar">
            <span className="dashboard-crumb">
              <span className="muted">Dashboard</span>
              <span className="sep">/</span>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{activeItem?.label || "Overview"}</span>
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {topActions}
              <button type="button" className="btn-icon" style={{ position: "relative" }} onClick={() => setNotifOpen(true)} aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}>
                <Bell size={18} />
                {unread > 0 && <span className="icon-dot" aria-hidden="true" />}
              </button>
              <Link to="/" className="min-[900px]:!hidden" aria-label="FacultyKart home" style={{ display: "inline-flex" }}><BrandLogo size={24} /></Link>
            </span>
          </div>
          <main className={`dashboard-main${wide ? " is-wide" : ""}`}>
            <Outlet />
          </main>
        </div>
      </div>

      <nav className="dashboard-tabbar" aria-label="Dashboard tabs">
        {tabItems.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className={isActive(item) ? "active" : ""}>
            {item.icon && <item.icon size={18} aria-hidden="true" />}
            {item.short || item.label}
          </NavLink>
        ))}
        {navItems.length > 4 && (
          <button type="button" onClick={() => setDrawerOpen(true)} aria-label="More" aria-expanded={drawerOpen}>
            <Menu size={18} aria-hidden="true" /> More
          </button>
        )}
      </nav>

      <NotificationDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />
    </div>
  );
}

export function SidebarUserCard({ initial, name, subtitle, photoUrl, avatarStyle }) {
  return (
    <>
      <span className="sidebar-avatar" style={avatarStyle}>
        {photoUrl ? <img src={photoUrl} alt="" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : initial}
      </span>
      <span style={{ display: "flex", flexDirection: "column", minWidth: 0, flex: 1 }}>
        <span className="sidebar-user-name">{name}</span>
        <span className="sidebar-user-role">{subtitle}</span>
      </span>
    </>
  );
}

export function DashboardHeader({ title, subtitle, actions }) {
  return (
    <div className="dashboard-header">
      <div className="dashboard-title-area">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{actions}</div>}
    </div>
  );
}

export function KpiCard({ icon: Icon, label, value }) {
  return (
    <div className="kpi-card">
      {Icon && (
        <div className="kpi-icon-circle">
          <Icon size={20} />
        </div>
      )}
      <div className="kpi-meta">
        <div className="kpi-label">{label}</div>
        <div className="kpi-value">{value}</div>
      </div>
    </div>
  );
}
