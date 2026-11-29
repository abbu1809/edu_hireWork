import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { Bell, BellOff, CheckCheck, X } from "lucide-react";
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from "../hooks/useNotifications";
import NotificationItem from "./NotificationItem";
import { NOTIFICATION_TYPES, groupByDay, metaFor } from "../notificationMeta";
import QueryState from "@/shared/components/QueryState";

const typeKey = (t) => (NOTIFICATION_TYPES[t] ? t : "INFO");

export default function NotificationDrawer({ open, onClose }) {
  const navigate = useNavigate();
  const [filter, setFilter] = useState("all"); // "all" | "unread"
  const [type, setType] = useState("");
  const query = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const items = query.data?.items || [];
  const unread = query.data?.unread || 0;
  const types = useMemo(() => [...new Set(items.map((n) => typeKey(n.type)))], [items]);
  const visible = items.filter((n) => (filter === "all" || !n.read) && (!type || typeKey(n.type) === type));
  const groups = groupByDay(visible);

  if (!open) return null;

  const handleOpenItem = (n) => {
    if (!n.read) markRead.mutate(n.id);
    if (n.link && n.link.startsWith("/")) {
      onClose();
      navigate(n.link);
    }
  };

  return createPortal(
    <div className="drawer-overlay" role="dialog" aria-modal="true" aria-label="Notifications" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer-panel">
        <div className="notif-head">
          <span className="notif-head-icon" aria-hidden="true"><Bell size={16} /></span>
          <div style={{ display: "flex", flexDirection: "column", minWidth: 0, flex: 1 }}>
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>Notifications</h2>
            <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{unread ? `${unread} unread` : "You're all caught up"}</span>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close notifications">
            <X size={18} />
          </button>
        </div>

        <div className="notif-filters">
          <div className="segmented" role="tablist" aria-label="Filter">
            <button type="button" role="tab" aria-selected={filter === "all"} onClick={() => setFilter("all")}>
              All <span className="mono notif-count">{items.length}</span>
            </button>
            <button type="button" role="tab" aria-selected={filter === "unread"} onClick={() => setFilter("unread")}>
              Unread <span className="mono notif-count">{unread}</span>
            </button>
          </div>
          {types.length > 1 && (
            <div className="notif-chips">
              <button type="button" className="chip" aria-pressed={!type} onClick={() => setType("")}>All types</button>
              {types.map((t) => {
                const meta = metaFor(t);
                const Icon = meta.icon;
                return (
                  <button key={t} type="button" className="chip" aria-pressed={type === t} onClick={() => setType(type === t ? "" : t)}>
                    <Icon size={13} aria-hidden="true" /> {meta.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="notif-list">
          <QueryState query={query} loadingLabel="Loading notifications" skeleton="list">
            {groups.length === 0 ? (
              <div className="notif-empty">
                <span className="notif-empty-icon" aria-hidden="true"><BellOff size={20} /></span>
                <span style={{ fontSize: 15, fontWeight: 600 }}>{filter === "unread" ? "No unread notifications" : "No notifications yet"}</span>
                <span style={{ fontSize: 13.5, color: "var(--text-muted)", lineHeight: 1.55, maxWidth: 300 }}>
                  Application updates, demo schedules, verification decisions and announcements appear here.
                </span>
              </div>
            ) : (
              groups.map((g) => (
                <section key={g.label}>
                  <h3 className="notif-group">{g.label}</h3>
                  {g.items.map((n) => (
                    <NotificationItem key={n.id} n={n} onOpen={handleOpenItem} onMarkRead={(x) => markRead.mutate(x.id)} />
                  ))}
                </section>
              ))
            )}
          </QueryState>
        </div>

        {unread > 0 && (
          <div className="notif-foot">
            <button type="button" className="btn btn-outline btn-sm" style={{ width: "100%" }} onClick={() => markAll.mutate()} disabled={markAll.isPending}>
              <CheckCheck size={15} aria-hidden="true" /> Mark all as read
            </button>
          </div>
        )}
      </aside>
    </div>,
    document.body
  );
}
