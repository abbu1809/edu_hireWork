import { Link } from "react-router";
import { useMyApplications, useWithdrawApplication } from "../hooks/useTeacher";
import ApplicationsTable from "../components/ApplicationsTable";
import { SectionHead, StageSummaryCard, UpcomingDemosCard } from "../components/TeacherRail";
import { DashboardHeader } from "@/shared/components/layout/DashboardLayout";
import QueryState from "@/shared/components/QueryState";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { notify } from "@/shared/utils/notify";
import { useConfirm } from "@/shared/components/ConfirmDialog";
import { usePaged } from "@/shared/hooks/useListWindow";
import Pager from "@/shared/components/ui/Pager";
import { useListFilter } from "@/shared/hooks/useListFilter";
import ListToolbar, { NoMatches, humanize } from "@/shared/components/ui/ListToolbar";

export default function TeacherApplicationsPage() {
  useDocumentTitle("Applications");
  const query = useMyApplications();
  const withdraw = useWithdrawApplication();
  const confirm = useConfirm();
  const applications = query.data || [];
  const appFilter = useListFilter(applications, { search: (a) => [a.vacancy_title, a.institute_name].join(" "), fields: { stage: (a) => a.status || "APPLIED" } });
  const appPage = usePaged(appFilter.filtered, 15, appFilter.key);

  const handleWithdraw = async (app) => {
    const ok = await confirm({
      title: "Withdraw application?",
      message: `Your application for "${app.vacancy_title}" at ${app.institute_name} will be marked as withdrawn. You won't be able to apply to this vacancy again.`,
      confirmLabel: "Withdraw",
      cancelLabel: "Keep application",
      tone: "danger",
    });
    if (!ok) return;
    withdraw.mutate(app.id, {
      onSuccess: () => notify.info("Application withdrawn"),
      onError: (error) => notify.apiError(error, "Could not withdraw the application"),
    });
  };

  return (
    <div>
      <DashboardHeader title="Applications" subtitle="Every vacancy you applied to and where it stands" />
      <div className="dash-rows">
        <div className="dash-cell">
          <div>
            <SectionHead title={`All applications${applications.length ? ` · ${applications.length}` : ""}`} />
            <QueryState query={query} loadingLabel="Loading applications">
              <ListToolbar filter={appFilter} placeholder="Search vacancy or institute" label="applications" selects={[{ key: "stage", label: "Stages", format: humanize }]} />
              <NoMatches filter={appFilter} />
              {applications.length === 0 ? (
                <div className="empty-state-card">
                  <h3>No applications yet</h3>
                  <Link to="/careers" className="link-brand" style={{ fontSize: 13.5 }}>Browse vacancies →</Link>
                </div>
              ) : (
                <>
                  <ApplicationsTable applications={appPage.slice} onWithdraw={handleWithdraw} withdrawingId={withdraw.isPending ? withdraw.variables : null} />
                  <Pager {...appPage} label="applications" />
                </>
              )}
            </QueryState>
          </div>
        </div>
        <div className="dash-cell">
          <StageSummaryCard />
          <UpcomingDemosCard />
        </div>
      </div>
    </div>
  );
}
