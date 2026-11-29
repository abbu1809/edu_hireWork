import { ArrowRight, Check } from "lucide-react";
import { cleanText, metaFor, shortTime } from "../notificationMeta";

/** One notification: type icon tile, title, message, time; unread items get a tint and a mark-read button. */
export default function NotificationItem({ n, onOpen, onMarkRead, compact = false }) {
  const meta = metaFor(n.type);
  const Icon = meta.icon;
  const title = cleanText(n.title) || meta.label;
  const message = cleanText(n.message);

  return (
    <div className={`notif-item${n.read ? "" : " is-unread"}${compact ? " is-compact" : ""}`}>
      <button type="button" className="notif-main" onClick={() => onOpen?.(n)}>
        <span className="notif-icon" style={{ background: meta.bg, color: meta.ink }} aria-hidden="true">
          <Icon size={compact ? 14 : 16} />
        </span>
        <span className="notif-body">
          <span className="notif-top">
            <span className="notif-title">{title}</span>
            <span className="notif-time">{shortTime(n.created_at)}</span>
          </span>
          {message && message !== title && <span className="notif-msg">{message}</span>}
          {!compact && (
            <span className="notif-meta">
              <span>{meta.label}</span>
              {n.link && (
                <span className="notif-open">
                  Open <ArrowRight size={12} aria-hidden="true" />
                </span>
              )}
            </span>
          )}
        </span>
      </button>
      {!n.read && onMarkRead && (
        <button type="button" className="notif-mark" onClick={() => onMarkRead(n)} aria-label="Mark as read" title="Mark as read">
          <Check size={14} />
        </button>
      )}
    </div>
  );
}
