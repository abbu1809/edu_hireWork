import { useState } from "react";
import { Ban, ExternalLink } from "lucide-react";
import { useMyInterviews } from "../hooks/useTeacher";
import { DashboardHeader } from "@/shared/components/layout/DashboardLayout";
import {
  ProfileSummaryCard,
  RecentNotificationsCard,
  SectionHead,
} from "../components/TeacherRail";
import QueryState from "@/shared/components/QueryState";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { formatDateTime } from "@/shared/utils/format";

export default function TeacherInterviewsPage() {
  useDocumentTitle("Demo lectures");
  const query = useMyInterviews();
  const interviews = query.data || [];
  // Active demos first (soonest on top), then completed, then cancelled.
  const rank = (iv) =>
    iv.status === "CANCELLED" ? 2 : iv.status === "COMPLETED" ? 1 : 0;
  const [view, setView] = useState("");
  const ordered = [...interviews].sort(
    (a, b) =>
      rank(a) - rank(b) || new Date(a.scheduled_at) - new Date(b.scheduled_at),
  );

  return (
    <div>
      <DashboardHeader
        title="Demo lectures"
        subtitle="Whiteboard demo rounds and interviews scheduled by institutes"
      />

      <div className="dash-rows">
        <div className="dash-cell">
          <div>
            <SectionHead title="Scheduled demos">
              {interviews.length > 0 && (
                <div
                  className="segmented"
                  role="tablist"
                  aria-label="Show"
                  style={{ marginLeft: "auto" }}
                >
                  {[
                    ["", "All"],
                    ["SCHEDULED", "Upcoming"],
                    ["COMPLETED", "Completed"],
                    ["CANCELLED", "Cancelled"],
                  ].map(([v, t]) => (
                    <button
                      key={v || "all"}
                      type="button"
                      role="tab"
                      aria-selected={view === v}
                      onClick={() => setView(v)}
                    >
                      {t}{" "}
                      <span
                        className="mono"
                        style={{ fontSize: 11, color: "var(--text-faint)" }}
                      >
                        {v
                          ? interviews.filter((iv) => iv.status === v).length
                          : interviews.length}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </SectionHead>
            <QueryState query={query} loadingLabel="Loading demo lectures" skeleton="list">
              {interviews.length === 0 ? (
                <div className="empty-state-card">
                  <h3>No demos scheduled yet</h3>
                  <p>
                    When an institute invites you to a demo round, the time,
                    topic and meeting link appear here.
                  </p>
                </div>
              ) : (
                <div
                  className="list-box scroll-box"
                  style={{ "--scroll-h": "560px" }}
                >
                  {ordered
                    .filter((iv) => !view || iv.status === view)
                    .map((iv) => {
                      const done = iv.status === "COMPLETED";
                      const cancelled = iv.status === "CANCELLED";
                      const reason =
                        iv.cancel_reason ||
                        (cancelled
                          ? iv.notes || "Cancelled by the institute"
                          : null);
                      return (
                        <div
                          key={iv.id}
                          className={`list-box-row demo-row${cancelled ? " is-cancelled" : ""}`}
                          style={{
                            gridTemplateColumns: "minmax(0,1fr) auto",
                            gap: 16,
                          }}
                        >
                          <span
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: 4,
                              minWidth: 0,
                            }}
                          >
                            <span
                              style={{
                                display: "flex",
                                gap: 8,
                                alignItems: "center",
                                flexWrap: "wrap",
                              }}
                            >
                              <span
                                className="demo-topic"
                                style={{ fontSize: 14, fontWeight: 500 }}
                              >
                                {iv.topic}
                              </span>
                              <span
                                className="status-dot"
                                data-tone={
                                  cancelled ? "red" : done ? "green" : "amber"
                                }
                              >
                                {cancelled
                                  ? "Cancelled"
                                  : done
                                    ? "Completed"
                                    : "Scheduled"}
                              </span>
                            </span>
                            <span
                              className="mono"
                              style={{
                                fontSize: 12,
                                color: "var(--text-muted)",
                              }}
                            >
                              {formatDateTime(iv.scheduled_at)}
                            </span>
                            {cancelled ? (
                              <span
                                style={{
                                  fontSize: 13,
                                  color: "var(--text-muted)",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 6,
                                }}
                              >
                                <Ban size={13} aria-hidden="true" /> {reason}
                              </span>
                            ) : (
                              iv.notes && (
                                <span
                                  style={{
                                    fontSize: 13,
                                    color: "var(--text-muted)",
                                  }}
                                >
                                  {iv.notes}
                                </span>
                              )
                            )}
                          </span>
                          {cancelled ? (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              disabled
                              title={reason}
                            >
                              <Ban size={14} aria-hidden="true" /> Unavailable
                            </button>
                          ) : (
                            iv.meeting_link &&
                            !done && (
                              <a
                                href={/^https?:\/\//i.test(iv.meeting_link || "") ? iv.meeting_link : undefined}
                                target="_blank"
                                rel="noreferrer noopener"
                                className="btn btn-primary btn-sm"
                              >
                                <ExternalLink size={14} aria-hidden="true" />{" "}
                                Join
                              </a>
                            )
                          )}
                        </div>
                      );
                    })}
                </div>
              )}
            </QueryState>
          </div>
        </div>
        <div className="dash-cell">
          <ProfileSummaryCard />
          <RecentNotificationsCard />
        </div>
      </div>
    </div>
  );
}
