import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { revalidatePath } from "next/cache";
import { Trash2, Plus } from "lucide-react";
import { getAdminActor } from "@/lib/admin/authz";
import { createPromoCode, deletePromoCode } from "@/lib/admin/mutations";

export const dynamic = "force-dynamic";

export default async function AdminPromoPage() {
  const promos = await prisma.promoCode
    .findMany({
      orderBy: { createdAt: "desc" },
    })
    .catch(() => []);

  const actor = await getAdminActor();
  const canManage = actor?.role === "SUPER_ADMIN";

  async function createPromo(formData: FormData) {
    "use server";
    const caller = await getAdminActor("SUPER_ADMIN");
    if (!caller) return;
    await createPromoCode(caller, {
      code: formData.get("code"),
      discountType: formData.get("discountType"),
      discountValue: formData.get("discountValue"),
      usageLimit: formData.get("usageLimit"),
    });
    revalidatePath("/admin/promo");
  }

  async function deletePromo(formData: FormData) {
    "use server";
    const caller = await getAdminActor("SUPER_ADMIN");
    if (!caller) return;
    await deletePromoCode(caller, { promoId: formData.get("id") });
    revalidatePath("/admin/promo");
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-foreground text-3xl font-bold tracking-tight">Promo kodlar</h2>
        <p className="text-foreground-secondary">
          Chegirma promo kodlarini yarating va boshqaring.
        </p>
      </div>

      {canManage && (
        <Card className="bg-surface border-border">
          <CardHeader>
            <CardTitle>Yangi promo kod yaratish</CardTitle>
          </CardHeader>
          <form action={createPromo}>
            <CardContent className="grid items-end gap-4 md:grid-cols-4">
              <div>
                <label className="text-foreground text-sm font-medium">Kod</label>
                <input
                  name="code"
                  type="text"
                  placeholder="masalan: YOZ50"
                  required
                  className="bg-background border-border focus:border-primary mt-1 w-full rounded-md border px-3 py-2 text-sm focus:outline-none"
                />
              </div>
              <div>
                <label className="text-foreground text-sm font-medium">Chegirma turi</label>
                <select
                  name="discountType"
                  className="bg-background border-border focus:border-primary mt-1 w-full rounded-md border px-3 py-2 text-sm focus:outline-none"
                >
                  <option value="PERCENTAGE">Foiz (%)</option>
                  <option value="FIXED">Qat&apos;iy summa (so&apos;m)</option>
                </select>
              </div>
              <div>
                <label className="text-foreground text-sm font-medium">Chegirma miqdori</label>
                <input
                  name="discountValue"
                  type="number"
                  step="0.01"
                  required
                  className="bg-background border-border focus:border-primary mt-1 w-full rounded-md border px-3 py-2 text-sm focus:outline-none"
                />
              </div>
              <div>
                <label className="text-foreground text-sm font-medium">
                  Maksimal foydalanish (ixtiyoriy)
                </label>
                <input
                  name="usageLimit"
                  type="number"
                  placeholder="Bo'sh qoldirilsa — cheksiz"
                  className="bg-background border-border focus:border-primary mt-1 w-full rounded-md border px-3 py-2 text-sm focus:outline-none"
                />
              </div>
            </CardContent>
            <CardFooter>
              <Button
                type="submit"
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                <Plus className="mr-2 h-4 w-4" /> Kod yaratish
              </Button>
            </CardFooter>
          </form>
        </Card>
      )}

      <Card className="bg-surface border-border">
        <CardHeader>
          <CardTitle>Faol promo kodlar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-foreground-secondary bg-surface-elevated text-xs uppercase">
                <tr>
                  <th className="px-6 py-3">Kod</th>
                  <th className="px-6 py-3">Turi</th>
                  <th className="px-6 py-3">Miqdori</th>
                  <th className="px-6 py-3">Ishlatilgan</th>
                  <th className="px-6 py-3 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody>
                {promos.map((p) => (
                  <tr key={p.id} className="border-border hover:bg-surface-elevated/50 border-b">
                    <td className="text-primary px-6 py-4 font-bold">{p.code}</td>
                    <td className="px-6 py-4">
                      {p.discountType === "PERCENTAGE" ? "Foiz" : "Qat'iy summa"}
                    </td>
                    <td className="px-6 py-4">
                      {p.discountValue} {p.discountType === "PERCENTAGE" ? "%" : "so'm"}
                    </td>
                    <td className="px-6 py-4">
                      {p.timesUsed} / {p.usageLimit || "∞"}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {canManage && (
                        <form action={deletePromo}>
                          <input type="hidden" name="id" value={p.id} />
                          <Button
                            variant="ghost"
                            size="sm"
                            type="submit"
                            aria-label="Promo kodni o'chirish"
                            className="text-red-500 hover:bg-red-500/10 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
                {promos.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-foreground-muted px-6 py-8 text-center">
                      Hozircha promo kodlar yo&apos;q.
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
