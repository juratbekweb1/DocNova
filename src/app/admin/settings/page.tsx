import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const [userCount, documentCount, activePlanCount] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null } }).catch(() => 0),
    prisma.document.count({ where: { deletedAt: null } }).catch(() => 0),
    prisma.plan.count({ where: { isActive: true } }).catch(() => 0),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-foreground text-3xl font-bold tracking-tight">Tizim sozlamalari</h2>
        <p className="text-foreground-secondary">Platformaning joriy holati.</p>
      </div>

      <Card className="bg-surface border-border">
        <CardHeader>
          <CardTitle>Platforma bo&apos;yicha qisqacha</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="border-border bg-background rounded-md border p-4">
            <p className="text-foreground-secondary text-sm">Faol foydalanuvchilar</p>
            <p className="mt-1 text-2xl font-bold">{userCount}</p>
          </div>
          <div className="border-border bg-background rounded-md border p-4">
            <p className="text-foreground-secondary text-sm">Hujjatlar</p>
            <p className="mt-1 text-2xl font-bold">{documentCount}</p>
          </div>
          <div className="border-border bg-background rounded-md border p-4">
            <p className="text-foreground-secondary text-sm">Faol tariflar</p>
            <p className="mt-1 text-2xl font-bold">{activePlanCount}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
