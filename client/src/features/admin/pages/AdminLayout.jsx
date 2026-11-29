import {
  LayoutDashboard,
  Users,
  Building,
  Briefcase,
  IndianRupee,
  FileText,
  Shield,
  Mail,
} from "lucide-react";
import DashboardLayout, {
  SidebarUserCard,
} from "@/shared/components/layout/DashboardLayout";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useAdminStats } from "../hooks/useAdmin";
import { initialOf } from "@/shared/utils/format";

export default function AdminLayout() {
  const { currentUser } = useAuth();
  const { data: stats } = useAdminStats();

  return (
    <DashboardLayout
      label="Admin"
      wide
      userCard={
        <SidebarUserCard
          initial={initialOf(currentUser?.name, "A")}
          name={currentUser?.name || "Administrator"}
          subtitle="Platform admin"
        />
      }
      linkOut={{ to: "/", label: "View site" }}
      navItems={[
        {
          to: "/admin",
          label: "Overview",
          short: "Home",
          icon: LayoutDashboard,
          end: true,
        },
        {
          to: "/admin/teachers",
          label: "Teachers & KYC",
          short: "Teachers",
          icon: Users,
          count: stats?.totalTeachers,
        },
        {
          to: "/admin/institutes",
          label: "Institutes",
          icon: Building,
          count: stats?.totalInstitutes,
        },
        {
          to: "/admin/vacancies",
          label: "Vacancies",
          icon: Briefcase,
          count: stats?.totalVacancies,
        },
        { to: "/admin/finance", label: "Finance", icon: IndianRupee },
        {
          to: "/admin/content",
          label: "Content",
          icon: FileText,
          count: stats?.totalArticles,
        },
        { to: "/admin/governance", label: "Governance", icon: Shield },
        { to: "/admin/email", label: "Email center", icon: Mail },
      ]}
    />
  );
}
