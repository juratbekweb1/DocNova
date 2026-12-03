import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminActor } from "@/lib/admin/authz";
import { prisma } from "@/lib/prisma";
import { getSuperAdminSiteReport } from "@/lib/super-admin-analytics";
import { SuperAdminCommandCenter } from "@/components/admin/super-admin-command-center";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

const ADMIN_SECTIONS = [
  { href: "/admin/users", title: "Foydalanuvchilar", note: "Ro'yxat (faqat ko'rish)" },
  { href: "/admin/resumes", title: "Hujjatlar", note: "Oxirgi yaratilgan hujjatlar" },
  { href: "/admin/ai-analytics", title: "AI tahlili", note: "AI so'rovlari statistikasi" },
];

export default async function AdminDashboardPage() {
  const actor = await getAdminActor();
  if (!actor) {
    redirect("/dashboard?error=access_denied");
  }

  // Revenue, every user's email and security logs are for SUPER_ADMIN only.
  if (actor.role === "SUPER_ADMIN") {
    const report = await getSuperAdminSiteReport();
    return <SuperAdminCommandCenter report={report} />;
  }

  const [userCount, documentCount] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null } }).catch(() => null),
    prisma.document.count({ where: { deletedAt: null } }).catch(() => null),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-8">
      <div>
        <h1 className="text-foreground text-3xl font-bold tracking-tight">Admin panel</h1>
        <p className="text-foreground-secondary mt-1">
          Moliya, rollar va tizim sozlamalari faqat Super Admin uchun.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="bg-surface border-border">
          <CardContent className="p-5">
            <p className="text-foreground-secondary text-sm">Foydalanuvchilar</p>
            <p className="mt-1 text-2xl font-bold">{userCount ?? "—"}</p>
          </CardContent>
        </Card>
        <Card className="bg-surface border-border">
          <CardContent className="p-5">
            <p className="text-foreground-secondary text-sm">Hujjatlar</p>
            <p className="mt-1 text-2xl font-bold">{documentCount ?? "—"}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-surface border-border">
        <CardHeader>
          <CardTitle>Bo&apos;limlar</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          {ADMIN_SECTIONS.map((section) => (
            <Link
              key={section.href}
              href={section.href}
              className="border-border hover:bg-surface-elevated rounded-md border p-4 transition-colors"
            >
              <p className="text-foreground font-semibold">{section.title}</p>
              <p className="text-foreground-secondary mt-1 text-xs">{section.note}</p>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
