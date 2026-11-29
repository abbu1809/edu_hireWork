import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Plus } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  useDeleteVacancy,
  useMyVacancies,
} from "@/features/vacancies/hooks/useVacancies";
import VacancyFormModal from "@/features/vacancies/components/VacancyFormModal";
import VacanciesTable from "../components/VacanciesTable";
import ProfileCompletionCard from "@/shared/components/ProfileCompletionCard";
import { DashboardHeader } from "@/shared/components/layout/DashboardLayout";
import { SectionHead } from "@/shared/components/ui/Rail";
import {
  ApplicantsByVacancyCard,
  PipelineSummaryCard,
} from "../components/InstituteRail";
import QueryState from "@/shared/components/QueryState";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { notify } from "@/shared/utils/notify";
import { useConfirm } from "@/shared/components/ConfirmDialog";
import { usePaged } from "@/shared/hooks/useListWindow";
import Pager from "@/shared/components/ui/Pager";
import { useListFilter } from "@/shared/hooks/useListFilter";
import ListToolbar, { NoMatches, humanize } from "@/shared/components/ui/ListToolbar";

export default function InstituteVacanciesPage() {
  useDocumentTitle("Vacancies");
  const { currentUser } = useAuth();
  const [params, setParams] = useSearchParams();
  const query = useMyVacancies();
  const remove = useDeleteVacancy();
  const confirm = useConfirm();
  const [editing, setEditing] = useState(null); // null | "new" | vacancy

  // /institute/vacancies?new=1 (quick action) opens the post form.
  useEffect(() => {
    if (params.get("new")) {
      setEditing("new");
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const vacancies = query.data || [];
  const vacFilter = useListFilter(vacancies, { search: (v) => [v.title, v.city, v.subject].join(" "), fields: { status: (v) => v.status, subject: (v) => v.subject } });
  const vacancyPage = usePaged(vacFilter.filtered, 15, vacFilter.key);

  const handleDelete = async (v) => {
    const ok = await confirm({
      title: "Delete vacancy?",
      message: `"${v.title}" and all applications received for it will be permanently removed. To stop new applications but keep history, edit it and set the status to Closed instead.`,
      confirmLabel: "Delete vacancy",
      tone: "danger",
    });
    if (!ok) return;
    remove.mutate(v.id, {
      onSuccess: () => notify.info("Vacancy removed"),
      onError: (error) => notify.apiError(error, "Failed to delete vacancy"),
    });
  };

  return (
    <div>
      <DashboardHeader
        title="Vacancies"
        subtitle="Open and closed roles with their applicants. Click a status to open or close a vacancy."
        actions={
          <button className="btn btn-primary" onClick={() => setEditing("new")}>
            <Plus size={16} /> New vacancy
          </button>
        }
      />

      {(currentUser?.profile_completion_percent ?? 0) < 75 && (
        <ProfileCompletionCard
          role="institute"
          percent={currentUser?.profile_completion_percent ?? 0}
          missingItems={currentUser?.missing_profile_items || []}
          actionUrl="/institute/profile"
        />
      )}

      <div className="dash-rows">
        <div className="dash-cell">
          <div>
            <SectionHead
              title={`All vacancies${vacancies.length ? ` · ${vacancies.length}` : ""}`}
            />
            <QueryState query={query} loadingLabel="Loading vacancies">
              <ListToolbar filter={vacFilter} placeholder="Search vacancies" label="vacancies" selects={[{ key: "status", label: "Statuses" }, { key: "subject", label: "Subjects" }]} />
              <NoMatches filter={vacFilter} />
              {vacancies.length === 0 ? (
                <div className="empty-state-card">
                  <h3>No vacancies posted yet</h3>
                  <p>
                    Post a subject requirement to start receiving applications
                    from verified faculty.
                  </p>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => setEditing("new")}
                  >
                    <Plus size={14} /> New vacancy
                  </button>
                </div>
              ) : (
                <>
                  <VacanciesTable
                    vacancies={vacancyPage.slice}
                    onEdit={setEditing}
                    onDelete={handleDelete}
                    deletingId={remove.isPending ? remove.variables : null}
                  />
                  <Pager {...vacancyPage} label="vacancies" />
                </>
              )}
            </QueryState>
          </div>
        </div>
        <div className="dash-cell">
          <ApplicantsByVacancyCard />
          <PipelineSummaryCard />
        </div>
      </div>

      {editing && (
        <VacancyFormModal
          vacancy={editing === "new" ? null : editing}
          defaultCity={currentUser?.city}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
