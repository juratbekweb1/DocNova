import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminResumesPage() {
  const documents = await prisma.document
    .findMany({
      where: { deletedAt: null },
      orderBy: { updatedAt: "desc" },
      take: 100,
      include: { user: { select: { name: true, email: true } } },
    })
    .catch(() => []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-foreground text-3xl font-bold tracking-tight">Yaratilgan hujjatlar</h2>
        <p className="text-foreground-secondary">Foydalanuvchilar yaratgan hujjatlar.</p>
      </div>

      <Card className="bg-surface border-border">
        <CardHeader>
          <CardTitle>So&apos;nggi hujjatlar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-elevated text-foreground-secondary text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">Nomi</th>
                  <th className="px-4 py-3">Egasi</th>
                  <th className="px-4 py-3">Turi</th>
                  <th className="px-4 py-3">Holati</th>
                  <th className="px-4 py-3">Yangilangan</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((document) => (
                  <tr
                    key={document.id}
                    className="border-border hover:bg-surface-elevated/50 border-b"
                  >
                    <td className="px-4 py-4 font-medium">{document.title}</td>
                    <td className="text-foreground-secondary px-4 py-4">
                      {document.user.name || document.user.email || "Noma'lum"}
                    </td>
                    <td className="px-4 py-4">{document.type.replace("_", " ")}</td>
                    <td className="px-4 py-4">{document.status}</td>
                    <td className="text-foreground-secondary px-4 py-4">
                      {document.updatedAt.toLocaleDateString("uz-UZ")}
                    </td>
                  </tr>
                ))}
                {documents.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-foreground-muted px-4 py-8 text-center">
                      Hozircha hujjatlar yo&apos;q.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
