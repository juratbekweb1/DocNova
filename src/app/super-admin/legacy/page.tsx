import { redirect } from "next/navigation";
import { getAdminActor } from "@/lib/admin/authz";
import { getSuperAdminSiteReport } from "@/lib/super-admin-analytics";
import { SuperAdminCommandCenter } from "@/components/admin/super-admin-command-center";

export const dynamic = "force-dynamic";

/** The previous all-in-one report, kept until every module has moved to the new dashboard. */
export default async function SuperAdminLegacyPage() {
  if (!(await getAdminActor("SUPER_ADMIN"))) {
    redirect("/dashboard?error=access_denied");
  }

  const report = await getSuperAdminSiteReport();

  return <SuperAdminCommandCenter report={report} />;
}
