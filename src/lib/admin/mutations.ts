import { Prisma, SubscriptionTier, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { AdminActor } from "@/lib/admin/authz";
import { logAdminAction } from "@/lib/admin/audit";
import { settlePaidTransaction } from "@/lib/billing/payx";

/**
 * Sensitive admin mutations. Each one takes an actor that the caller already resolved with
 * getAdminActor("SUPER_ADMIN"), re-checks that level, validates its input and writes an audit row.
 * They return a result instead of throwing so server actions stay thin.
 */

export type MutationResult = { ok: true } | { ok: false; error: string };

const fail = (error: string): MutationResult => ({ ok: false, error });

function requireSuperAdmin(actor: AdminActor): MutationResult | null {
  return actor.role === "SUPER_ADMIN" ? null : fail("FORBIDDEN");
}

function cleanId(value: unknown): string | null {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(value) ? value : null;
}

export const MAX_CREDIT_GRANT = 500;

export async function changeUserRole(
  actor: AdminActor,
  input: { userId: unknown; role: unknown }
): Promise<MutationResult> {
  const denied = requireSuperAdmin(actor);
  if (denied) return denied;

  const userId = cleanId(input.userId);
  const role = Object.values(UserRole).includes(input.role as UserRole)
    ? (input.role as UserRole)
    : null;
  if (!userId || !role) return fail("INVALID_INPUT");
  if (userId === actor.id) return fail("CANNOT_CHANGE_OWN_ROLE");

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, deletedAt: true },
  });
  if (!target || target.deletedAt) return fail("USER_NOT_FOUND");
  if (target.role === role) return { ok: true };

  if (target.role === UserRole.SUPER_ADMIN) {
    const superAdmins = await prisma.user.count({
      where: { role: UserRole.SUPER_ADMIN, deletedAt: null },
    });
    if (superAdmins <= 1) return fail("LAST_SUPER_ADMIN");
  }

  // Bumping sessionVersion strips admin rights from the target's existing sessions at once.
  await prisma.user.update({
    where: { id: userId },
    data: { role, sessionVersion: { increment: 1 } },
  });

  await logAdminAction({
    actor,
    action: "ADMIN_USER_ROLE_CHANGE",
    entityType: "User",
    entityId: userId,
    metadata: { from: target.role, to: role },
  });
  return { ok: true };
}

export async function changeUserPlan(
  actor: AdminActor,
  input: { userId: unknown; plan: unknown }
): Promise<MutationResult> {
  const denied = requireSuperAdmin(actor);
  if (denied) return denied;

  const userId = cleanId(input.userId);
  const plan = Object.values(SubscriptionTier).includes(input.plan as SubscriptionTier)
    ? (input.plan as SubscriptionTier)
    : null;
  if (!userId || !plan) return fail("INVALID_INPUT");

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true, subscriptionEndDate: true, paymentStatus: true, deletedAt: true },
  });
  if (!target || target.deletedAt) return fail("USER_NOT_FOUND");

  const subscriptionEndDate =
    plan === SubscriptionTier.FREE ? null : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const paymentStatus = plan === SubscriptionTier.FREE ? "NONE" : "PAID";

  await prisma.user.update({
    where: { id: userId },
    data: { plan, paymentStatus, subscriptionEndDate },
  });

  await logAdminAction({
    actor,
    action: "ADMIN_USER_PLAN_CHANGE",
    entityType: "User",
    entityId: userId,
    metadata: {
      // An admin grant: no payment was taken, so this must not be read as revenue.
      source: "ADMIN_GRANT",
      from: {
        plan: target.plan,
        paymentStatus: target.paymentStatus,
        subscriptionEndDate: target.subscriptionEndDate,
      },
      to: { plan, paymentStatus, subscriptionEndDate },
    },
  });
  return { ok: true };
}

export async function grantUserCredits(
  actor: AdminActor,
  input: { userId: unknown; credits: unknown }
): Promise<MutationResult> {
  const denied = requireSuperAdmin(actor);
  if (denied) return denied;

  const userId = cleanId(input.userId);
  const credits = Number(input.credits);
  if (!userId || !Number.isInteger(credits) || credits < 1 || credits > MAX_CREDIT_GRANT) {
    return fail("INVALID_INPUT");
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { aiUsageCount: true, deletedAt: true },
  });
  if (!target || target.deletedAt) return fail("USER_NOT_FOUND");

  // Same mechanism as before: lowering the usage counters frees up that many generations.
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { aiUsageCount: { decrement: credits } },
    });
    await tx.userApiLimit.updateMany({
      where: { userId },
      data: { count: { decrement: credits } },
    });
  });

  await logAdminAction({
    actor,
    action: "ADMIN_USER_CREDIT_GRANT",
    entityType: "User",
    entityId: userId,
    metadata: { credits, aiUsageCountBefore: target.aiUsageCount },
  });
  return { ok: true };
}

export const MAX_TOKEN_ADJUST = 500;

/**
 * Adds (delta > 0) or removes (delta < 0) academic tokens. A removal never takes the balance
 * below zero: the guard is in the UPDATE itself, so a concurrent spend cannot race it.
 * A reason is required because there is no token ledger: the audit row is the only record.
 */
export async function adjustAcademicTokens(
  actor: AdminActor,
  input: { userId: unknown; delta: unknown; reason: unknown }
): Promise<MutationResult> {
  const denied = requireSuperAdmin(actor);
  if (denied) return denied;

  const userId = cleanId(input.userId);
  const delta = Number(input.delta);
  const reason = typeof input.reason === "string" ? input.reason.trim() : "";
  if (
    !userId ||
    !Number.isInteger(delta) ||
    delta === 0 ||
    Math.abs(delta) > MAX_TOKEN_ADJUST ||
    reason.length < 3 ||
    reason.length > 200
  ) {
    return fail("INVALID_INPUT");
  }

  const outcome = await prisma.$transaction(async (tx) => {
    const target = await tx.user.findUnique({
      where: { id: userId },
      select: { academicTokens: true, deletedAt: true },
    });
    if (!target || target.deletedAt) return { ok: false, error: "USER_NOT_FOUND" } as const;

    const updated = await tx.user.updateMany({
      where: {
        id: userId,
        deletedAt: null,
        ...(delta < 0 ? { academicTokens: { gte: -delta } } : {}),
      },
      data: { academicTokens: { increment: delta } },
    });
    if (updated.count === 0) return { ok: false, error: "INSUFFICIENT_TOKENS" } as const;

    const after = await tx.user.findUnique({
      where: { id: userId },
      select: { academicTokens: true },
    });
    return {
      ok: true,
      before: target.academicTokens,
      after: after?.academicTokens ?? null,
    } as const;
  });

  if (!outcome.ok) return fail(outcome.error);

  await logAdminAction({
    actor,
    action: "ADMIN_TOKEN_ADJUST",
    entityType: "User",
    entityId: userId,
    metadata: { delta, before: outcome.before, after: outcome.after, reason },
  });
  return { ok: true };
}

const PROMO_CODE = /^[A-Z0-9_-]{3,32}$/;
const MAX_FIXED_DISCOUNT_UZS = 10_000_000;
const MAX_PROMO_USES = 1_000_000;

export async function createPromoCode(
  actor: AdminActor,
  input: { code: unknown; discountType: unknown; discountValue: unknown; usageLimit: unknown }
): Promise<MutationResult> {
  const denied = requireSuperAdmin(actor);
  if (denied) return denied;

  const code = typeof input.code === "string" ? input.code.trim().toUpperCase() : "";
  const discountType = input.discountType;
  const discountValue = Number(input.discountValue);
  const rawLimit = typeof input.usageLimit === "string" ? input.usageLimit.trim() : "";
  const usageLimit = rawLimit === "" ? null : Number(rawLimit);

  if (!PROMO_CODE.test(code)) return fail("INVALID_CODE");
  if (discountType !== "PERCENTAGE" && discountType !== "FIXED") return fail("INVALID_INPUT");
  if (!Number.isFinite(discountValue) || discountValue <= 0) return fail("INVALID_INPUT");
  if (discountType === "PERCENTAGE" && discountValue > 100) return fail("INVALID_INPUT");
  if (discountType === "FIXED" && discountValue > MAX_FIXED_DISCOUNT_UZS)
    return fail("INVALID_INPUT");
  if (
    usageLimit !== null &&
    (!Number.isInteger(usageLimit) || usageLimit < 1 || usageLimit > MAX_PROMO_USES)
  ) {
    return fail("INVALID_INPUT");
  }

  try {
    const promo = await prisma.promoCode.create({
      data: { code, discountType, discountValue, usageLimit },
      select: { id: true },
    });
    await logAdminAction({
      actor,
      action: "ADMIN_PROMO_CREATE",
      entityType: "PromoCode",
      entityId: promo.id,
      metadata: { code, discountType, discountValue, usageLimit },
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return fail("CODE_EXISTS");
    }
    throw error;
  }
}

export async function deletePromoCode(
  actor: AdminActor,
  input: { promoId: unknown }
): Promise<MutationResult> {
  const denied = requireSuperAdmin(actor);
  if (denied) return denied;

  const promoId = cleanId(input.promoId);
  if (!promoId) return fail("INVALID_INPUT");

  const promo = await prisma.promoCode.findUnique({ where: { id: promoId } });
  if (!promo) return fail("NOT_FOUND");

  await prisma.promoCode.delete({ where: { id: promoId } });

  // The row is gone, so the audit entry keeps a full snapshot of what was deleted.
  await logAdminAction({
    actor,
    action: "ADMIN_PROMO_DELETE",
    entityType: "PromoCode",
    entityId: promoId,
    metadata: { deleted: promo },
  });
  return { ok: true };
}

const MAX_PLAN_PRICE_UZS = 100_000_000;
const MAX_AI_DAILY_LIMIT = 100_000;

export async function updatePlanPricing(
  actor: AdminActor,
  input: { planId: unknown; priceMonthly: unknown; priceYearly: unknown; aiDailyLimit: unknown }
): Promise<MutationResult> {
  const denied = requireSuperAdmin(actor);
  if (denied) return denied;

  const planId = cleanId(input.planId);
  const priceMonthly = Number(input.priceMonthly);
  const priceYearly = Number(input.priceYearly);
  const aiDailyLimit = Number(input.aiDailyLimit);

  const validPrice = (n: number) => Number.isFinite(n) && n >= 0 && n <= MAX_PLAN_PRICE_UZS;
  if (
    !planId ||
    !validPrice(priceMonthly) ||
    !validPrice(priceYearly) ||
    !Number.isInteger(aiDailyLimit) ||
    aiDailyLimit < 0 ||
    aiDailyLimit > MAX_AI_DAILY_LIMIT
  ) {
    return fail("INVALID_INPUT");
  }

  const before = await prisma.plan.findUnique({
    where: { id: planId },
    select: { slug: true, priceMonthly: true, priceYearly: true, aiDailyLimit: true },
  });
  if (!before) return fail("NOT_FOUND");

  await prisma.plan.update({
    where: { id: planId },
    data: { priceMonthly, priceYearly, aiDailyLimit },
  });

  await logAdminAction({
    actor,
    action: "ADMIN_PLAN_PRICING_UPDATE",
    entityType: "Plan",
    entityId: planId,
    metadata: { before, after: { priceMonthly, priceYearly, aiDailyLimit } },
  });
  return { ok: true };
}

/**
 * Records a pending payment as paid after the admin has seen the money arrive in the payment
 * provider's cabinet (for example a PayX payment whose webhook never reached the site). It goes
 * through the normal fulfilment, so the plan or tokens are granted once, revenue and the Telegram
 * report count it, and the admins get the usual "new payment" message.
 */
export async function confirmPendingPayment(
  actor: AdminActor,
  input: { transactionId: unknown }
): Promise<MutationResult> {
  const denied = requireSuperAdmin(actor);
  if (denied) return denied;

  const transactionId = cleanId(input.transactionId);
  if (!transactionId) return fail("INVALID_INPUT");

  const tx = await prisma.transaction.findUnique({
    where: { id: transactionId },
    select: { id: true, status: true, provider: true, amount: true, userId: true },
  });
  if (!tx) return fail("TRANSACTION_NOT_FOUND");
  if (tx.status.toUpperCase() !== "PENDING") return fail("NOT_PENDING");

  const result = await settlePaidTransaction(tx.id, tx.provider.toUpperCase());

  await logAdminAction({
    actor,
    action: "ADMIN_PAYMENT_CONFIRM",
    entityType: "Transaction",
    entityId: tx.id,
    metadata: {
      provider: tx.provider,
      amount: tx.amount,
      userId: tx.userId,
      alreadyProcessed: result.alreadyProcessed,
    },
  });
  return { ok: true };
}
