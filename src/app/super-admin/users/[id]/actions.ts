"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getAdminActor } from "@/lib/admin/authz";
import {
  adjustAcademicTokens,
  changeUserPlan,
  changeUserRole,
  grantUserCredits,
  type MutationResult,
} from "@/lib/admin/mutations";

/**
 * Thin wrappers: authorization is re-checked against the database on every call (actions are
 * reachable by direct POST), the mutation validates and audits, and the outcome comes back to the
 * page as ?r= so the admin sees what happened.
 */

function userIdFrom(formData: FormData): string {
  const id = formData.get("id");
  return typeof id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(id) ? id : "";
}

async function run(
  formData: FormData,
  mutate: (actor: NonNullable<Awaited<ReturnType<typeof getAdminActor>>>) => Promise<MutationResult>
): Promise<never> {
  const userId = userIdFrom(formData);
  const actor = await getAdminActor("SUPER_ADMIN");
  if (!actor) redirect("/dashboard?error=access_denied");
  if (!userId) redirect("/super-admin/users");

  const result = await mutate(actor);
  revalidatePath(`/super-admin/users/${userId}`);
  revalidatePath("/super-admin/users");
  redirect(`/super-admin/users/${userId}?r=${result.ok ? "OK" : result.error}`);
}

export async function changeRoleAction(formData: FormData) {
  await run(formData, (actor) =>
    changeUserRole(actor, { userId: formData.get("id"), role: formData.get("role") })
  );
}

export async function changePlanAction(formData: FormData) {
  await run(formData, (actor) =>
    changeUserPlan(actor, { userId: formData.get("id"), plan: formData.get("plan") })
  );
}

export async function adjustTokensAction(formData: FormData) {
  await run(formData, (actor) =>
    adjustAcademicTokens(actor, {
      userId: formData.get("id"),
      delta: formData.get("delta"),
      reason: formData.get("reason"),
    })
  );
}

export async function grantCreditsAction(formData: FormData) {
  await run(formData, (actor) =>
    grantUserCredits(actor, { userId: formData.get("id"), credits: formData.get("credits") })
  );
}
