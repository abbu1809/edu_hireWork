import { Link } from "react-router";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useMyVacancies } from "@/features/vacancies/hooks/useVacancies";
import { useReceivedApplications } from "../hooks/useInstitute";
import { RailCard } from "@/shared/components/ui/Rail";
import { isVerifiedProfile } from "@/shared/utils/format";
import { initialsOf } from "@/shared/utils/subject";

/** Who the institute is to teachers: verification, profile completion, unlocks. */
export function InstituteSummaryCard() {
  const { currentUser } = useAuth();
  const { data: vacancies = [] } = useMyVacancies();
  if (!currentUser) return null;
  const verified = isVerifiedProfile(currentUser);
  const percent = currentUser.profile_completion_percent ?? 0;
  const open = vacancies.filter((v) => v.status === "Active").length;
  return (
    <RailCard title="Your institute">
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <span style={{ width: 44, height: 44, borderRadius: 11, background: "var(--color-brand-light)", color: "var(--color-brand-green)", display: "grid", placeItems: "center", fontWeight: 600, fontSize: 14, flexShrink: 0 }}>
          {initialsOf(currentUser.institute_name || currentUser.name, "I")}
        </span>
        <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
          <span style={{ fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{currentUser.institute_name || currentUser.name}</span>
          <span style={{ fontSize: 13, color: "var(--text-muted)" }}>{[currentUser.institute_type, currentUser.city].filter(Boolean).join(" · ") || "Institute"}</span>
        </div>
      </div>
      <dl className="kv-list">
        <div>
          <dt>Verification</dt>
          <dd><span className="status-dot" data-tone={verified ? "green" : "amber"}>{verified ? "Verified" : currentUser.verification_status || "Pending"}</span></dd>
        </div>
        <div>
          <dt>Profile</dt>
          <dd className="mono" style={{ fontSize: 13 }}>{percent}%</dd>
        </div>
        <div>
          <dt>Open vacancies</dt>
          <dd className="mono" style={{ fontSize: 13 }}>{open}</dd>
        </div>
        <div>
          <dt>Unlocked contacts</dt>
          <dd className="mono" style={{ fontSize: 13 }}>{(currentUser.unlocked_teachers || []).length}</dd>
        </div>
      </dl>
      <Link to="/institute/profile" className="btn btn-outline btn-sm" style={{ width: "100%" }}>Edit institute profile</Link>
    </RailCard>
  );
}

const STAGES = [
  ["APPLIED", "New", "#A1A1AA"],
  ["UNDER_REVIEW", "In review", "#3B82F6"],
  ["SHORTLISTED", "Shortlisted", "#8B5CF6"],
  ["INTERVIEW", "Demo round", "#F59E0B"],
  ["SELECTED", "Offer", "#10B981"],
];

/** Applicants in each pipeline stage, with thin bars. */
export function PipelineSummaryCard() {
  const { data: apps = [] } = useReceivedApplications();
  const total = apps.length || 1;
  return (
    <RailCard title="Pipeline" to={apps.length ? "/institute/applicants" : undefined} linkLabel="Open">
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
      </div>
    </RailCard>
  );
}

/** Each vacancy with its applicant count; opens the pipeline filtered to it. */
export function ApplicantsByVacancyCard() {
  const { data: vacancies = [] } = useMyVacancies();
  const { data: apps = [] } = useReceivedApplications();
  const rows = vacancies
    .map((v) => ({ v, n: apps.filter((a) => a.vacancy_id === v.id).length }))
    .sort((a, b) => b.n - a.n);
  return (
    <RailCard title="Applicants by vacancy">
      {rows.length === 0 ? (
        <span style={{ fontSize: 13.5, color: "var(--text-muted)" }}>Post a vacancy to start receiving applicants.</span>
      ) : (
        <div className="scroll-box" style={{ display: "flex", flexDirection: "column", "--scroll-h": "320px" }}>
          {rows.map(({ v, n }, i) => (
            <Link
              key={v.id}
              to={`/institute/applicants?vacancy=${v.id}`}
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "10px 0", borderTop: i ? "1px solid #F4F4F5" : 0, color: "var(--text-primary)" }}
            >
              <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                <span style={{ fontSize: 14, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{v.title}</span>
                <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{[v.subject, v.city].filter(Boolean).join(" · ")}</span>
              </span>
              <span className="mono" style={{ fontSize: 13 }}>{n}</span>
            </Link>
          ))}
        </div>
      )}
    </RailCard>
  );
}
