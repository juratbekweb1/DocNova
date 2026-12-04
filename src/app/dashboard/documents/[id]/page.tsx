import { redirect } from "next/navigation";

// The real document editor lives at /dashboard/editor/[id]. This route used to render a
// static mock (fake "Saved 2m ago", unwired buttons), so old links are sent to the editor.
export default async function DocumentRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/dashboard/editor/${encodeURIComponent(id)}`);
}
