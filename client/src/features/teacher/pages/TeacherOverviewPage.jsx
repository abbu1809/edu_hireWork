import { Link } from "react-router";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useMyApplications } from "../hooks/useTeacher";
import { useActiveVacancies } from "@/features/vacancies/hooks/useVacancies";
import ApplicationsTable from "../components/ApplicationsTable";
import { ProfileSummaryCard, RecentNotificationsCard, SectionHead, UpcomingDemosCard } from "../components/TeacherRail";
import { SavedJobsGrid } from "./TeacherJobsPage";
import ProfileCompletionCard from "@/shared/components/ProfileCompletionCard";
import QueryState from "@/shared/components/QueryState";
import { useSavedJobs } from "@/shared/hooks/useLocalSet";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";

export { SectionHead };

export default function TeacherOverviewPage() {
  useDocumentTitle("Dashboard");
  const { currentUser } = useAuth();
  const applicationsQuery = useMyApplications();
  const applications = applicationsQuery.data || [];
  const saved = useSavedJobs();
  const { data: vacancies = [] } = useActiveVacancies({});
  const savedJobs = vacancies.filter((v) => saved.has(v.id));

  return (
    <div className="dash-rows">
      <div className="span-all">
        <ProfileCompletionCard
          role="teacher"
          percent={currentUser?.profile_completion_percent ?? 0}
          missingItems={currentUser?.missing_profile_items || []}
          actionUrl="/teacher/profile"
          style={{ marginBottom: 0 }}
        />
      </div>

      {/* Row: applications | profile */}
      <div className="dash-cell">
        <div>
          <SectionHead title="Applications" to={applications.length ? "/teacher/applications" : undefined} />
          <QueryState query={applicationsQuery} loadingLabel="Loading applications">
            {applications.length ? (
              <ApplicationsTable applications={applications.slice(0, 6)} />
            ) : (
              <div className="empty-state-card">
                <h3>No applications yet</h3>
                <Link to="/careers" className="link-brand" style={{ fontSize: 13.5 }}>Browse vacancies →</Link>
              </div>
            )}
          </QueryState>
        </div>
      </div>
      <div className="dash-cell">
        <ProfileSummaryCard />
      </div>

      {/* Row: saved jobs | upcoming demos + notifications */}
      <div className="dash-cell">
        <div>
          <SectionHead title="Saved jobs" to="/teacher/jobs" />
          <SavedJobsGrid jobs={savedJobs.slice(0, 4)} onRemove={saved.toggle} />
        </div>
      </div>
      <div className="dash-cell">
        <UpcomingDemosCard />
        <RecentNotificationsCard />
      </div>
    </div>
  );
}
