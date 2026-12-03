import { redirect } from "next/navigation";
import { checkAdmin } from "@/lib/admin/authz";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Role comes from the database, not the 30-day session token.
  const access = await checkAdmin("ADMIN");

  if (!access.ok) {
    redirect(access.status === 401 ? "/login" : "/dashboard?error=access_denied");
  }

  return <DashboardShell>{children}</DashboardShell>;
}
