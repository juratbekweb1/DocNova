import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { redirect } from "next/navigation";
import { listWorks } from "@/lib/saved-works";
import { WorksPage } from "@/components/dashboard/works-list";

export default async function DocumentsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  return <WorksPage works={await listWorks(session.user.id)} />;
}
