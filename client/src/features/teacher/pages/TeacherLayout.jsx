import { LayoutDashboard, Briefcase, Send, Video, User, Settings } from "lucide-react";
import DashboardLayout, { SidebarUserCard } from "@/shared/components/layout/DashboardLayout";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useMyApplications, useMyInterviews } from "../hooks/useTeacher";
import { initialOf, isVerifiedProfile } from "@/shared/utils/format";

export default function TeacherLayout() {
  const { currentUser } = useAuth();
  const { data: applications } = useMyApplications();
  const { data: interviews } = useMyInterviews();
  const subject = currentUser?.primary_subject || currentUser?.subjects?.[0];

  return (
    <DashboardLayout
      label="Workspace"
      wide
      userCard={
        <SidebarUserCard
          initial={initialOf(currentUser?.name, "T")}
          photoUrl={currentUser?.profile_photo_url}
          name={currentUser?.name}
          subtitle={[subject, isVerifiedProfile(currentUser) ? "Verified teacher" : "Teacher"].filter(Boolean).join(" · ")}
        />
      }
      linkOut={{ to: "/careers", label: "Browse vacancies" }}
      navItems={[
        { to: "/teacher", label: "Overview", short: "Home", icon: LayoutDashboard, end: true },
        { to: "/teacher/applications", label: "Applications", short: "Applied", icon: Send, count: applications?.length },
        { to: "/teacher/jobs", label: "Saved & matching jobs", short: "Jobs", icon: Briefcase },
        { to: "/teacher/interviews", label: "Demo lectures", short: "Demos", icon: Video, count: interviews?.filter((iv) => iv.status === "SCHEDULED").length },
        { to: "/teacher/profile", label: "Profile & KYC", icon: User },
        { to: "/teacher/settings", label: "Settings", icon: Settings },
      ]}
    />
  );
}
