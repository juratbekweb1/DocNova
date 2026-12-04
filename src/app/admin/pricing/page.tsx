import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { revalidatePath } from "next/cache";
import { getAdminActor } from "@/lib/admin/authz";
import { updatePlanPricing } from "@/lib/admin/mutations";

export const dynamic = "force-dynamic";

const DEFAULT_PLANS = [
  { slug: "free", name: "Free", priceMonthly: 0, priceYearly: 0, aiDailyLimit: 5 },
  { slug: "pro", name: "Pro", priceMonthly: 39000, priceYearly: 390000, aiDailyLimit: 50 },
  { slug: "premium", name: "Premium", priceMonthly: 69000, priceYearly: 690000, aiDailyLimit: 200 },
];

async function loadPlans() {
  try {
    let plans = await prisma.plan.findMany({ orderBy: { priceMonthly: "asc" } });
    if (plans.length === 0) {
      // Plan table is empty: seed defaults idempotently so the admin always sees editable tiers.
      for (const p of DEFAULT_PLANS) {
        await prisma.plan.upsert({
          where: { slug: p.slug },
          update: {},
          create: { ...p, features: {}, isActive: true },
        });
      }
      plans = await prisma.plan.findMany({ orderBy: { priceMonthly: "asc" } });
    }
    return { plans, failed: false };
  } catch (err) {
    console.error("[ADMIN_PRICING_LOAD_ERROR]", err instanceof Error ? err.message : err);
    return { plans: [], failed: true };
  }
}

export default async function AdminPricingPage() {
  const { plans, failed } = await loadPlans();

  const actor = await getAdminActor();
  const canManage = actor?.role === "SUPER_ADMIN";

  async function updatePlan(formData: FormData) {
    "use server";
    const caller = await getAdminActor("SUPER_ADMIN");
    if (!caller) return;

    const result = await updatePlanPricing(caller, {
      planId: formData.get("id"),
      priceMonthly: formData.get("priceMonthly"),
      priceYearly: formData.get("priceYearly"),
      aiDailyLimit: formData.get("aiDailyLimit"),
    });
    if (!result.ok) return;

    revalidatePath("/admin/pricing");
    revalidatePath("/pricing"); // Revalidate public pricing page
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-foreground text-3xl font-bold tracking-tight">Tariflar va narxlar</h2>
        <p className="text-foreground-secondary">
          Obuna tariflari, limitlar va narxlarni boshqaring.
        </p>
      </div>

      {failed && (
        <p className="text-sm text-red-500">
          Tariflarni yuklab bo&apos;lmadi. Sahifani qayta yuklab ko&apos;ring.
        </p>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => (
          <Card key={plan.id} className="bg-surface border-border flex flex-col">
            <CardHeader>
              <CardTitle className="text-xl capitalize">{plan.name} tarifi</CardTitle>
            </CardHeader>
            <form action={updatePlan} className="flex flex-1 flex-col">
              <fieldset disabled={!canManage} className="flex flex-1 flex-col">
                <CardContent className="flex-1 space-y-4">
                  <input type="hidden" name="id" value={plan.id} />

                  <div>
                    <label className="text-foreground text-sm font-medium">
                      Oylik narx (so&apos;m)
                    </label>
                    <input
                      name="priceMonthly"
                      type="number"
                      defaultValue={plan.priceMonthly || 0}
                      className="bg-background border-border focus:border-primary mt-1 w-full rounded-md border px-3 py-2 text-sm focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-foreground text-sm font-medium">
                      Yillik narx (so&apos;m)
                    </label>
                    <input
                      name="priceYearly"
                      type="number"
                      defaultValue={plan.priceYearly || 0}
                      className="bg-background border-border focus:border-primary mt-1 w-full rounded-md border px-3 py-2 text-sm focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-foreground text-sm font-medium">Kunlik AI limiti</label>
                    <input
                      name="aiDailyLimit"
                      type="number"
                      defaultValue={plan.aiDailyLimit || 0}
                      className="bg-background border-border focus:border-primary mt-1 w-full rounded-md border px-3 py-2 text-sm focus:outline-none"
                    />
                    <p className="text-foreground-muted mt-1 text-xs">
                      0 — cheksiz. Boshqa son kiritilsa, kunlik limit qat&apos;iy qo&apos;llanadi.
                    </p>
                  </div>
                </CardContent>
                <CardFooter className="border-border border-t pt-4">
                  <Button type="submit" className="bg-primary hover:bg-primary/90 w-full">
                    O&apos;zgarishlarni saqlash
                  </Button>
                </CardFooter>
              </fieldset>
            </form>
          </Card>
        ))}
      </div>
    </div>
  );
}
