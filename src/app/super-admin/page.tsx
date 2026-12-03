import { redirect } from "next/navigation";
import { getAdminActor } from "@/lib/admin/authz";
import { getSuperAdminSiteReport } from "@/lib/super-admin-analytics";
import { SuperAdminCommandCenter } from "@/components/admin/super-admin-command-center";

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  // Checked here too: a layout's check does not run on every client-side navigation.
  if (!(await getAdminActor("SUPER_ADMIN"))) {
    redirect("/dashboard?error=access_denied");
  }

  const report = await getSuperAdminSiteReport();

  return <SuperAdminCommandCenter report={report} />;
}
