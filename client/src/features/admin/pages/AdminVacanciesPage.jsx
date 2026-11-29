import { useState } from "react";
import { Link } from "react-router";
import { Briefcase } from "lucide-react";
import {
  useAdminTeachers,
  useAdminVacancies,
  useMatchmake,
} from "../hooks/useAdmin";
import { DashboardHeader } from "@/shared/components/layout/DashboardLayout";
import { RailCard, SectionHead } from "@/shared/components/ui/Rail";
import EmptyState from "@/shared/components/EmptyState";
import QueryState from "@/shared/components/QueryState";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { notify } from "@/shared/utils/notify";
import { isVerifiedProfile } from "@/shared/utils/format";
import { usePaged } from "@/shared/hooks/useListWindow";
import Pager from "@/shared/components/ui/Pager";
import { useListFilter } from "@/shared/hooks/useListFilter";
import ListToolbar, { NoMatches, humanize } from "@/shared/components/ui/ListToolbar";

export default function AdminVacanciesPage() {
  useDocumentTitle("Vacancies & matchmaking");
  const vacanciesQuery = useAdminVacancies();
  const { data: teachers = [] } = useAdminTeachers();
  const matchmake = useMatchmake();
  const [vacancyId, setVacancyId] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [note, setNote] = useState("");

  const vacancies = vacanciesQuery.data || [];
  const vacFilter = useListFilter(vacancies, { search: (v) => [v.title, v.institute_name, v.city].join(" "), fields: { status: (v) => v.status, subject: (v) => v.subject, city: (v) => v.city } });
  const vacancyPage = usePaged(vacFilter.filtered, 20, vacFilter.key);
  const activeVacancies = vacancies.filter((v) => v.status === "Active");
  const eligibleTeachers = teachers.filter(
    (t) => t.profile_status !== "Archived",
  );

  const handleMatchmake = (e) => {
    e.preventDefault();
    if (!vacancyId || !teacherId)
      return notify.error("Please select both a vacancy and a teacher.");
    matchmake.mutate(
      { vacancyId, teacherId, note: note.trim() || undefined },
      {
        onSuccess: () => {
          notify.success("Mediator recommendation sent to institute");
          setVacancyId("");
          setTeacherId("");
          setNote("");
        },
        onError: (error) =>
          notify.apiError(error, "Could not send the recommendation."),
      },
    );
  };

  return (
    <div>
      <DashboardHeader
        title="Vacancies"
        subtitle="All vacancies, with manual matching of verified teachers"
      />

      <div className="dash-rows">
        <div className="dash-cell">
          <div>
            <SectionHead
              title={`All vacancies${vacancies.length ? ` · ${vacancies.length}` : ""}`}
            />
            <QueryState
              query={vacanciesQuery}
              loadingLabel="Loading vacancies..."
            >
              <ListToolbar filter={vacFilter} placeholder="Search title, institute or city" label="vacancies" selects={[{ key: "status", label: "Statuses" }, { key: "subject", label: "Subjects" }, { key: "city", label: "Cities" }]} />
              <NoMatches filter={vacFilter} />
              {vacancies.length === 0 ? (
                <EmptyState icon={Briefcase} title="No vacancies posted yet">
                  Vacancies posted by institutes will appear here.
                </EmptyState>
              ) : (
                <>
                  <div className="table-responsive">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Title</th>
                          <th>Institute</th>
                          <th>Subject</th>
                          <th>Package</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {vacancyPage.slice.map((v) => (
                          <tr key={v.id}>
                            <td>
                              <strong>
                                <Link
                                  to={`/careers/${v.id}`}
                                  style={{ color: "inherit" }}
                                >
                                  {v.title}
                                </Link>
                              </strong>
                            </td>
                            <td>{v.institute_name}</td>
                            <td>
                              <span className="badge badge-role">
                                {v.subject}
                              </span>
                            </td>
                            <td>{v.salary_range}</td>
                            <td>
                              <span
                                className={`badge ${v.status === "Active" ? "badge-verified" : "badge-role"}`}
                              >
                                {v.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Pager {...vacancyPage} label="vacancies" />
                </>
              )}
            </QueryState>
          </div>
        </div>
        <div className="dash-cell">
          <RailCard title="Match a teacher">
            <p
              style={{
                fontSize: 13,
                color: "var(--text-muted)",
                lineHeight: 1.5,
                margin: 0,
              }}
            >
              Recommend a verified teacher to an institute. Both get a
              notification.
            </p>
            <form onSubmit={handleMatchmake}>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="mm-vacancy">
                    Select vacancy
                  </label>
                  <select
                    id="mm-vacancy"
                    className="input-select"
                    style={{ width: "100%" }}
                    value={vacancyId}
                    onChange={(e) => setVacancyId(e.target.value)}
                  >
                    <option value="">Choose a vacancy</option>
                    {activeVacancies.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.title} ({v.institute_name})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="mm-teacher">
                    Select teacher
                  </label>
                  <select
                    id="mm-teacher"
                    className="input-select"
                    style={{ width: "100%" }}
                    value={teacherId}
                    onChange={(e) => setTeacherId(e.target.value)}
                  >
                    <option value="">Choose a teacher</option>
                    {eligibleTeachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                        {t.primary_subject ? ` - ${t.primary_subject}` : ""}
                        {isVerifiedProfile(t) ? " (Verified)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="mm-note">
                  Note to both parties (optional)
                </label>
                <input
                  id="mm-note"
                  type="text"
                  className="input-field"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: "100%" }}
                disabled={matchmake.isPending}
              >
                {matchmake.isPending ? "Sending…" : "Send recommendation"}
              </button>
            </form>
          </RailCard>
        </div>
      </div>
    </div>
  );
}
