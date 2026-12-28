import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { getWork } from "@/lib/saved-works";
import { WorkView } from "@/components/dashboard/work-view";

/** A finished work is read here; a CV and other documents with sections open in the editor. */
export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login");

  const { id } = await params;
  const work = await getWork(session.user.id, id);
  if (!work) redirect(`/dashboard/editor/${encodeURIComponent(id)}`);
  if (work.deck) redirect(`/academic/presentation?work=${encodeURIComponent(id)}`);

  return <WorkView work={work} />;
}
