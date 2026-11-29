import { Link } from "react-router";
import { LayoutDashboard, Users, Briefcase, UserCheck, Building, Unlock, Plus } from "lucide-react";
import DashboardLayout, { SidebarUserCard } from "@/shared/components/layout/DashboardLayout";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useMyVacancies } from "@/features/vacancies/hooks/useVacancies";
import { useReceivedApplications } from "../hooks/useInstitute";
import { initialOf, isVerifiedProfile } from "@/shared/utils/format";

export default function InstituteLayout() {
  const { currentUser } = useAuth();
  const { data: vacancies } = useMyVacancies();
  const { data: applicants } = useReceivedApplications();
  const unlockedCount = (currentUser?.unlocked_teachers || []).length;
  const verified = isVerifiedProfile(currentUser);

  return (
    <DashboardLayout
      label="Hiring"
      wide
      userCard={
        <SidebarUserCard
          initial={initialOf(currentUser?.name, "I")}
          name={currentUser?.name}
          subtitle={verified ? "Verified institute" : `Verification ${String(currentUser?.verification_status || "pending").toLowerCase()}`}
          avatarStyle={{ borderRadius: 8, background: "var(--color-brand-light)", color: "var(--color-brand-green)" }}
        />
      }
      linkOut={{ to: "/faculty", label: "Browse faculty" }}
      topActions={
        <Link to="/institute/vacancies?new=1" className="btn btn-primary btn-sm max-[520px]:!hidden">
          <Plus size={15} aria-hidden="true" /> New vacancy
        </Link>
      }
      navItems={[
        { to: "/institute", label: "Overview", short: "Home", icon: LayoutDashboard, end: true },
        { to: "/institute/vacancies", label: "Vacancies", short: "Vacancies", icon: Briefcase, count: vacancies?.length },
        { to: "/institute/applicants", label: "Applicants", short: "Pipeline", icon: UserCheck, count: applicants?.length },
        { to: "/institute/talent", label: "Talent discovery", short: "Talent", icon: Users },
        { to: "/institute/unlocked", label: "Unlocked contacts", icon: Unlock, count: unlockedCount },
        { to: "/institute/profile", label: "Institute profile", icon: Building },
      ]}
    />
  );
}
