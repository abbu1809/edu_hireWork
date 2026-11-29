import { useState } from "react";
import { Link } from "react-router";
import { Plus } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useMyVacancies } from "@/features/vacancies/hooks/useVacancies";
import VacancyFormModal from "@/features/vacancies/components/VacancyFormModal";
import { useReceivedApplications } from "../hooks/useInstitute";
import VacanciesTable from "../components/VacanciesTable";
import { InstituteSummaryCard, PipelineSummaryCard } from "../components/InstituteRail";
import { PipelineBoard } from "./InstituteApplicantsPage";
import { UpcomingDemosCard } from "@/features/teacher/components/TeacherRail";
import { SectionHead } from "@/shared/components/ui/Rail";
import ProfileCompletionCard from "@/shared/components/ProfileCompletionCard";
import QueryState from "@/shared/components/QueryState";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";

export default function InstituteOverviewPage() {
  useDocumentTitle("Hiring dashboard");
  const { currentUser } = useAuth();
  const vacanciesQuery = useMyVacancies();
  const applicantsQuery = useReceivedApplications();
  const [showPostModal, setShowPostModal] = useState(false);
  const vacancies = vacanciesQuery.data || [];
  const applicants = applicantsQuery.data || [];

  return (
    <div className="dash-rows">
      <div className="span-all">
        <ProfileCompletionCard
          role="institute"
          percent={currentUser?.profile_completion_percent ?? 0}
          missingItems={currentUser?.missing_profile_items || []}
          actionUrl="/institute/profile"
          style={{ marginBottom: 0 }}
        />
      </div>

      {/* Row: vacancies | institute */}
      <div className="dash-cell">
        <div>
          <SectionHead title="Vacancies" to={vacancies.length ? "/institute/vacancies" : undefined} />
          <QueryState query={vacanciesQuery} loadingLabel="Loading vacancies">
            {vacancies.length ? (
              <VacanciesTable vacancies={vacancies.slice(0, 6)} />
            ) : (
              <div className="empty-state-card">
                <h3>No vacancies posted yet</h3>
                <p>Post a subject requirement to start receiving applications from verified faculty.</p>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowPostModal(true)}>
                  <Plus size={14} aria-hidden="true" /> New vacancy
                </button>
              </div>
            )}
          </QueryState>
        </div>
      </div>
      <div className="dash-cell">
        <InstituteSummaryCard />
      </div>

      {/* Row: pipeline board | stage counts + demos */}
      <div className="dash-cell">
        <div>
          <SectionHead title="Applicant pipeline" to={applicants.length ? "/institute/applicants" : undefined} label="Open pipeline" />
          <QueryState query={applicantsQuery} loadingLabel="Loading applicants">
            {applicants.length ? (
              <PipelineBoard applications={applicants} readOnly />
            ) : (
              <div className="empty-state-card">
                <h3>No applicants yet</h3>
                <Link to="/faculty" className="link-brand" style={{ fontSize: 13.5 }}>Browse faculty →</Link>
              </div>
            )}
          </QueryState>
        </div>
      </div>
      <div className="dash-cell">
        <PipelineSummaryCard />
        <UpcomingDemosCard to={null} />
      </div>

      {showPostModal && <VacancyFormModal defaultCity={currentUser?.city} onClose={() => setShowPostModal(false)} />}
    </div>
  );
}
