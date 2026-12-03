import { redirect } from "next/navigation";
import { checkAdmin } from "@/lib/admin/authz";

export default async function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  // SUPER_ADMIN only, checked against the database: an ADMIN never gets in, whatever the token says.
  const access = await checkAdmin("SUPER_ADMIN");

  if (!access.ok) {
    redirect(access.status === 401 ? "/login" : "/dashboard?error=access_denied");
  }

  return (
    <div className="bg-background min-h-screen w-full text-white selection:bg-cyan-500/30 selection:text-white">
      {children}
    </div>
  );
}
