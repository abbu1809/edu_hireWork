import { Link, useNavigate } from "react-router";
import { BellOff, ExternalLink } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useMarkNotificationRead, useNotifications } from "@/features/notifications/hooks/useNotifications";
import NotificationItem from "@/features/notifications/components/NotificationItem";
import { openNotifications } from "@/features/notifications/notificationMeta";
import { useMyApplications, useMyInterviews } from "../hooks/useTeacher";
import { TeacherAvatar } from "@/features/faculty/components/TeacherCard";
import { formatDateTime, isVerifiedProfile } from "@/shared/utils/format";
import { RailCard, SectionHead } from "@/shared/components/ui/Rail";

export { SectionHead, RailCard };

/** Who you are to institutes: avatar, subject, verification and completion. */
export function ProfileSummaryCard() {
  const { currentUser } = useAuth();
  if (!currentUser) return null;
  const verified = isVerifiedProfile(currentUser);
  const percent = currentUser.profile_completion_percent ?? 0;
  const subject = currentUser.primary_subject || currentUser.subjects?.[0];
  return (
    <RailCard title="Your profile">
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <TeacherAvatar teacher={currentUser} size={48} />
        <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
          <span style={{ fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{currentUser.name}</span>
          <span style={{ fontSize: 13, color: "var(--text-muted)" }}>{[subject, currentUser.city].filter(Boolean).join(" · ") || "Teacher"}</span>
        </div>
      </div>
      <dl className="kv-list" style={{ marginTop: 6 }}>
        <div>
          <dt>Verification</dt>
          <dd>
            <span className="status-dot" data-tone={verified ? "green" : "amber"}>{verified ? "Verified" : currentUser.verification_status || "Pending"}</span>
          </dd>
        </div>
        <div>
          <dt>Profile</dt>
          <dd className="mono" style={{ fontSize: 13 }}>{percent}%</dd>
        </div>
        <div>
          <dt>Activation</dt>
          <dd>{currentUser.is_platform_fee_paid ? "Active" : "Not activated"}</dd>
        </div>
      </dl>
      <Link to="/teacher/profile" className="btn btn-outline btn-sm" style={{ width: "100%" }}>Edit profile & KYC</Link>
    </RailCard>
  );
}

/** Upcoming demo lectures with join links. */
export function UpcomingDemosCard({ limit = 3, to = "/teacher/interviews" }) {
  const { data: interviews = [] } = useMyInterviews();
  const upcoming = interviews
    .filter((iv) => iv.status === "SCHEDULED" && (!iv.scheduled_at || new Date(iv.scheduled_at) >= new Date(Date.now() - 3600000)))
    .sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))
    .slice(0, limit);
  return (
    <RailCard title="Upcoming demos" to={interviews.length && to ? to : undefined}>
      {upcoming.length === 0 ? (
        <span style={{ fontSize: 13.5, color: "var(--text-muted)", lineHeight: 1.5 }}>No demo lectures scheduled yet.</span>
      ) : (
        <div style={{ display: "flex", flexDirection: "column" }}>
          {upcoming.map((iv, i) => (
            <div key={iv.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "10px 0", borderTop: i ? "1px solid #F4F4F5" : 0 }}>
              <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                <span style={{ fontSize: 14, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{iv.topic}</span>
                <span className="mono" style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{formatDateTime(iv.scheduled_at)}</span>
              </span>
              {iv.meeting_link && (
                <a href={/^https?:\/\//i.test(iv.meeting_link || "") ? iv.meeting_link : undefined} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm" style={{ minHeight: 30, height: 30 }}>
                  <ExternalLink size={13} aria-hidden="true" /> Join
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </RailCard>
  );
}

/** Latest notifications, same item design as the drawer; "View all" opens the drawer. */
export function RecentNotificationsCard({ limit = 4 }) {
  const navigate = useNavigate();
  const { data } = useNotifications();
  const markRead = useMarkNotificationRead();
  const items = (data?.items || []).slice(0, limit);
  const unread = data?.unread || 0;
  const open = (n) => {
    if (!n.read) markRead.mutate(n.id);
    if (n.link && n.link.startsWith("/")) navigate(n.link);
  };
  return (
    <div>
      <SectionHead title={`Notifications${unread ? ` · ${unread} new` : ""}`}>
        {items.length > 0 && (
          <button type="button" className="link-brand" onClick={openNotifications} style={{ fontSize: 13.5, background: "none", border: 0, cursor: "pointer", padding: 0 }}>
            View all
          </button>
        )}
      </SectionHead>
      <section className="rail-card" style={{ paddingTop: items.length ? 6 : 16, paddingBottom: items.length ? 6 : 16 }}>
        {items.length === 0 ? (
          <span style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13.5, color: "var(--text-muted)" }}>
            <span className="notif-icon" style={{ background: "#F4F4F5", color: "var(--text-muted)", width: 28, height: 28 }}><BellOff size={14} /></span>
            You&apos;re all caught up.
          </span>
        ) : (
          <div>
            {items.map((n) => (
              <NotificationItem key={n.id} n={n} compact onOpen={open} onMarkRead={(x) => markRead.mutate(x.id)} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

const STAGES = [
  ["APPLIED", "Applied", "#A1A1AA"],
  ["UNDER_REVIEW", "Viewed", "#3B82F6"],
  ["SHORTLISTED", "Shortlisted", "#8B5CF6"],
  ["INTERVIEW", "Demo round", "#F59E0B"],
  ["SELECTED", "Offer", "#10B981"],
];

/** Count of applications in each stage, with thin bars. */
export function StageSummaryCard() {
  const { data: apps = [] } = useMyApplications();
  const total = apps.length || 1;
  const closed = apps.filter((a) => ["REJECTED", "WITHDRAWN"].includes(a.status)).length;
  return (
    <RailCard title="By stage">
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {STAGES.map(([key, label, color]) => {
          const n = apps.filter((a) => (a.status || "APPLIED") === key).length;
          return (
            <div key={key} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              <span style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                <span style={{ color: "var(--text-secondary)" }}>{label}</span>
                <span className="mono" style={{ fontSize: 12 }}>{n}</span>
              </span>
              <span style={{ height: 4, borderRadius: 2, background: "#F4F4F5", overflow: "hidden" }}>
                <span style={{ display: "block", height: 4, width: `${(n / total) * 100}%`, background: color, borderRadius: 2 }} />
              </span>
            </div>
          );
        })}
        {closed > 0 && <span style={{ fontSize: 12.5, color: "var(--text-faint)" }}>{closed} closed or withdrawn</span>}
      </div>
    </RailCard>
  );
}
