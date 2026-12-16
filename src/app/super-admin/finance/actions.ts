"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getAdminActor } from "@/lib/admin/authz";
import { confirmPendingPayment } from "@/lib/admin/mutations";

/**
 * Authorization is re-checked on every call (actions are reachable by direct POST); the
 * mutation validates and audits, and the outcome comes back to the page as ?r=.
 */
export async function confirmPaymentAction(formData: FormData) {
  const actor = await getAdminActor("SUPER_ADMIN");
  if (!actor) redirect("/dashboard?error=access_denied");

  const result = await confirmPendingPayment(actor, { transactionId: formData.get("id") });
  revalidatePath("/super-admin/finance");
  redirect(`/super-admin/finance?r=${result.ok ? "PAYMENT_CONFIRMED" : result.error}`);
}
