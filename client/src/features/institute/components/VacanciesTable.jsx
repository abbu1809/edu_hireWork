import { Link } from "react-router";
import { Pencil, Trash2 } from "lucide-react";
import { useUpdateVacancy } from "@/features/vacancies/hooks/useVacancies";
import { useReceivedApplications } from "../hooks/useInstitute";
import { notify } from "@/shared/utils/notify";
import { initialsOf } from "@/shared/utils/subject";

/** Institute's vacancies (v3): vacancy, salary, applicant stack (opens pipeline), Open/Closed toggle. */
export default function VacanciesTable({ vacancies, onEdit, onDelete, deletingId }) {
  const { data: applications = [] } = useReceivedApplications();
  const update = useUpdateVacancy();
  const actions = Boolean(onEdit || onDelete);
  const cols = `minmax(0,2fr) minmax(0,1fr) 150px 96px${actions ? " 84px" : ""}`;

  const toggleStatus = (v) => {
    const status = v.status === "Active" ? "Closed" : "Active";
    update.mutate(
      { id: v.id, status },
      {
        onSuccess: () => notify.success(status === "Active" ? "Vacancy reopened" : "Vacancy closed"),
        onError: (error) => notify.apiError(error, "Could not change the status"),
      }
    );
  };

  return (
    <div className="list-box">
      <div className="list-box-head max-[899px]:!hidden" style={{ gridTemplateColumns: cols }}>
        <span>Vacancy</span><span>Salary</span><span>Applicants</span><span>Status</span>{actions && <span />}
      </div>
      {vacancies.map((v) => {
        const apps = applications.filter((a) => a.vacancy_id === v.id);
        const count = apps.length || v.applicants_count || 0;
        const open = v.status === "Active";
        return (
          <div key={v.id} className="list-box-row vac-row" style={{ gridTemplateColumns: cols }}>
            <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
              <Link to={`/careers/${v.id}`} style={{ fontSize: 14, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: "var(--text-primary)" }}>
                {v.title}
              </Link>
              <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{[v.subject, v.city].filter(Boolean).join(" · ")}</span>
            </span>
            <span className="salary" style={{ fontSize: 12.5 }}>{v.salary_range}</span>
            <Link to={`/institute/applicants?vacancy=${v.id}`} style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--text-secondary)", fontSize: 12.5 }} aria-label={`${count} applicants, open pipeline`}>
              {apps.length > 0 && (
                <span className="avatar-stack" aria-hidden="true">
                  {apps.slice(0, 3).map((a) => <span key={a.id}>{initialsOf(a.teacher_name)}</span>)}
                </span>
              )}
              <span className="mono">{count}</span>
            </Link>
            <span>
              <button
                type="button"
                onClick={() => toggleStatus(v)}
                disabled={update.isPending || !["Active", "Closed"].includes(v.status)}
                className="badge"
                style={{ cursor: "pointer", gap: 6, background: open ? "var(--color-brand-light)" : "#F4F4F5", color: open ? "var(--color-brand-green)" : "var(--text-muted)", borderColor: open ? "var(--color-brand-tint-border)" : "transparent" }}
                title={open ? "Click to close" : "Click to reopen"}
              >
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: open ? "#10B981" : "#A1A1AA" }} />
                {open ? "Open" : v.status}
              </button>
            </span>
            {actions && (
              <span style={{ display: "flex", gap: 4, justifyContent: "flex-end" }}>
                {onEdit && (
                  <button type="button" className="btn-icon" onClick={() => onEdit(v)} aria-label={`Edit ${v.title}`}>
                    <Pencil size={15} />
                  </button>
                )}
                {onDelete && (
                  <button type="button" className="btn-icon" onClick={() => onDelete(v)} disabled={deletingId === v.id} aria-label={`Delete ${v.title}`} style={{ color: "var(--color-error)" }}>
                    <Trash2 size={15} />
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
