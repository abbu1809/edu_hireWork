import { Link } from "react-router";
import { formatDate } from "@/shared/utils/format";
import { timeAgo } from "@/shared/utils/subject";

const STAGES = ["Applied", "Viewed", "Shortlisted", "Demo round", "Offer"];
const RANK = { APPLIED: 0, UNDER_REVIEW: 1, SHORTLISTED: 2, INTERVIEW: 3, SELECTED: 4 };

const nextStep = (app) => {
  if (app.status === "SELECTED") return "Offer received";
  if (app.status === "REJECTED") return "Not selected";
  if (app.status === "WITHDRAWN") return "Withdrawn";
  if (app.interview_date) return `Demo · ${formatDate(app.interview_date)}${app.interview_time ? `, ${app.interview_time}` : ""}`;
  if (app.status === "INTERVIEW") return "Demo being scheduled";
  if (app.status === "SHORTLISTED") return "Awaiting demo invite";
  if (app.status === "UNDER_REVIEW") return "Under review";
  return "Submitted";
};

/** Teacher's applications: vacancy, five-step progress and next step. Optional withdraw action. */
export default function ApplicationsTable({ applications, onWithdraw, withdrawingId }) {
  const cols = `minmax(0,2fr) minmax(0,1.4fr) 150px${onWithdraw ? " 96px" : ""}`;
  return (
    <div className="list-box">
      <div className="list-box-head max-[899px]:!hidden" style={{ gridTemplateColumns: cols }}>
        <span>Vacancy</span><span>Progress</span><span>Next step</span>{onWithdraw && <span />}
      </div>
      {applications.map((app) => {
        const closed = ["REJECTED", "WITHDRAWN"].includes(app.status);
        const rank = RANK[app.status] ?? 0;
        return (
          <div key={app.id} className="list-box-row app-row" style={{ gridTemplateColumns: cols }}>
            <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
              <Link to={`/careers/${app.vacancy_id}`} style={{ fontSize: 14, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: "var(--text-primary)" }}>
                {app.vacancy_title}
              </Link>
              <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
                {[app.institute_name, timeAgo(app.applied_date || app.created_at)].filter(Boolean).join(" · ")}
              </span>
            </span>
            <span style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span className="stage-bars" aria-hidden="true">
                {STAGES.map((s, i) => <span key={s} data-state={closed ? undefined : i < rank ? "done" : i === rank ? "current" : undefined} />)}
              </span>
              <span style={{ fontSize: 12, fontWeight: 500, color: closed ? "var(--text-faint)" : rank >= 2 ? "var(--color-brand-green)" : "var(--text-secondary)" }}>
                {closed ? (app.status === "REJECTED" ? "Closed" : "Withdrawn") : STAGES[rank]}
              </span>
            </span>
            <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
              {app.interview_link && app.status === "INTERVIEW" ? (
                <a href={/^https?:\/\//i.test(app.interview_link || "") ? app.interview_link : undefined} target="_blank" rel="noopener noreferrer" className="link-brand">{nextStep(app)}</a>
              ) : (
                nextStep(app)
              )}
            </span>
            {onWithdraw && (
              <span>
                {["APPLIED", "UNDER_REVIEW", "SHORTLISTED"].includes(app.status) && (
                  <button type="button" className="btn btn-outline btn-sm" disabled={withdrawingId === app.id} onClick={() => onWithdraw(app)}>
                    {withdrawingId === app.id ? "Withdrawing…" : "Withdraw"}
                  </button>
                )}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
