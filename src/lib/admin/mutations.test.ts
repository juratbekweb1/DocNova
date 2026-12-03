// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const { db, mockLog } = vi.hoisted(() => {
  const db = {
    user: { findUnique: vi.fn(), update: vi.fn(), count: vi.fn() },
    userApiLimit: { updateMany: vi.fn() },
    promoCode: { create: vi.fn(), findUnique: vi.fn(), delete: vi.fn() },
    plan: { findUnique: vi.fn(), update: vi.fn() },
    $transaction: vi.fn(),
  };
  return { db, mockLog: vi.fn() };
});

vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("@/lib/admin/audit", () => ({ logAdminAction: mockLog }));

import {
  changeUserPlan,
  changeUserRole,
  createPromoCode,
  deletePromoCode,
  grantUserCredits,
  updatePlanPricing,
} from "./mutations";
import type { AdminActor } from "./authz";

const superAdmin: AdminActor = { id: "sa1", email: "sa@x.uz", role: "SUPER_ADMIN" };
const admin: AdminActor = { id: "a1", email: "a@x.uz", role: "ADMIN" };

beforeEach(() => {
  vi.clearAllMocks();
  db.$transaction.mockImplementation(async (fn: (tx: typeof db) => unknown) => fn(db));
});

describe("changeUserRole", () => {
  it("refuses an ADMIN, even to demote a SUPER_ADMIN", async () => {
    const result = await changeUserRole(admin, { userId: "sa1", role: "USER" });
    expect(result).toEqual({ ok: false, error: "FORBIDDEN" });
    expect(db.user.update).not.toHaveBeenCalled();
  });

  it("refuses to change the caller's own role", async () => {
    const result = await changeUserRole(superAdmin, { userId: "sa1", role: "USER" });
    expect(result).toEqual({ ok: false, error: "CANNOT_CHANGE_OWN_ROLE" });
  });

  it("refuses to demote the last SUPER_ADMIN", async () => {
    db.user.findUnique.mockResolvedValue({ role: "SUPER_ADMIN", deletedAt: null });
    db.user.count.mockResolvedValue(1);
    const result = await changeUserRole(superAdmin, { userId: "u2", role: "ADMIN" });
    expect(result).toEqual({ ok: false, error: "LAST_SUPER_ADMIN" });
  });

  it("rejects an unknown role value", async () => {
    const result = await changeUserRole(superAdmin, { userId: "u2", role: "ROOT" });
    expect(result).toEqual({ ok: false, error: "INVALID_INPUT" });
  });

  it("changes the role, revokes the target's sessions and writes an audit row", async () => {
    db.user.findUnique.mockResolvedValue({ role: "USER", deletedAt: null });
    const result = await changeUserRole(superAdmin, { userId: "u2", role: "ADMIN" });
    expect(result).toEqual({ ok: true });
    expect(db.user.update).toHaveBeenCalledWith({
      where: { id: "u2" },
      data: { role: "ADMIN", sessionVersion: { increment: 1 } },
    });
    expect(mockLog).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "ADMIN_USER_ROLE_CHANGE",
        entityId: "u2",
        metadata: { from: "USER", to: "ADMIN" },
      })
    );
  });
});

describe("changeUserPlan", () => {
  it("is SUPER_ADMIN only", async () => {
    expect(await changeUserPlan(admin, { userId: "u2", plan: "PRO" })).toMatchObject({ ok: false });
  });

  it("records the grant as ADMIN_GRANT with before/after", async () => {
    db.user.findUnique.mockResolvedValue({
      plan: "FREE",
      subscriptionEndDate: null,
      paymentStatus: "NONE",
      deletedAt: null,
    });
    expect(await changeUserPlan(superAdmin, { userId: "u2", plan: "PRO" })).toEqual({ ok: true });
    const logged = mockLog.mock.calls[0][0];
    expect(logged.action).toBe("ADMIN_USER_PLAN_CHANGE");
    expect(logged.metadata.source).toBe("ADMIN_GRANT");
    expect(logged.metadata.from.plan).toBe("FREE");
    expect(logged.metadata.to.plan).toBe("PRO");
  });
});

describe("grantUserCredits", () => {
  it.each([0, -5, 501, 2.5, "abc"])("rejects %s credits", async (credits) => {
    const result = await grantUserCredits(superAdmin, { userId: "u2", credits });
    expect(result).toEqual({ ok: false, error: "INVALID_INPUT" });
    expect(db.user.update).not.toHaveBeenCalled();
  });

  it("grants within bounds and audits it", async () => {
    db.user.findUnique.mockResolvedValue({ aiUsageCount: 7, deletedAt: null });
    expect(await grantUserCredits(superAdmin, { userId: "u2", credits: "10" })).toEqual({
      ok: true,
    });
    expect(db.user.update).toHaveBeenCalledWith({
      where: { id: "u2" },
      data: { aiUsageCount: { decrement: 10 } },
    });
    expect(mockLog).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "ADMIN_USER_CREDIT_GRANT",
        metadata: { credits: 10, aiUsageCountBefore: 7 },
      })
    );
  });
});

describe("promo codes", () => {
  it("rejects a percentage above 100", async () => {
    const result = await createPromoCode(superAdmin, {
      code: "sale",
      discountType: "PERCENTAGE",
      discountValue: "150",
      usageLimit: "",
    });
    expect(result).toEqual({ ok: false, error: "INVALID_INPUT" });
  });

  it("creates an upper-cased code and audits it", async () => {
    db.promoCode.create.mockResolvedValue({ id: "p1" });
    const result = await createPromoCode(superAdmin, {
      code: " summer50 ",
      discountType: "PERCENTAGE",
      discountValue: "50",
      usageLimit: "100",
    });
    expect(result).toEqual({ ok: true });
    expect(db.promoCode.create.mock.calls[0][0].data).toEqual({
      code: "SUMMER50",
      discountType: "PERCENTAGE",
      discountValue: 50,
      usageLimit: 100,
    });
    expect(mockLog).toHaveBeenCalledWith(expect.objectContaining({ action: "ADMIN_PROMO_CREATE" }));
  });

  it("keeps a snapshot of a deleted code in the audit log", async () => {
    const promo = { id: "p1", code: "X10", discountType: "FIXED", discountValue: 1000 };
    db.promoCode.findUnique.mockResolvedValue(promo);
    expect(await deletePromoCode(superAdmin, { promoId: "p1" })).toEqual({ ok: true });
    expect(mockLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "ADMIN_PROMO_DELETE", metadata: { deleted: promo } })
    );
  });

  it("does not let an ADMIN delete", async () => {
    expect(await deletePromoCode(admin, { promoId: "p1" })).toMatchObject({ ok: false });
    expect(db.promoCode.delete).not.toHaveBeenCalled();
  });
});

describe("updatePlanPricing", () => {
  it("rejects negative prices", async () => {
    const result = await updatePlanPricing(superAdmin, {
      planId: "pl1",
      priceMonthly: "-1",
      priceYearly: "0",
      aiDailyLimit: "5",
    });
    expect(result).toEqual({ ok: false, error: "INVALID_INPUT" });
  });

  it("logs before and after values", async () => {
    db.plan.findUnique.mockResolvedValue({
      slug: "pro",
      priceMonthly: 39000,
      priceYearly: 390000,
      aiDailyLimit: 50,
    });
    const result = await updatePlanPricing(superAdmin, {
      planId: "pl1",
      priceMonthly: "45000",
      priceYearly: "450000",
      aiDailyLimit: "60",
    });
    expect(result).toEqual({ ok: true });
    const logged = mockLog.mock.calls[0][0];
    expect(logged.metadata.before.priceMonthly).toBe(39000);
    expect(logged.metadata.after).toEqual({
      priceMonthly: 45000,
      priceYearly: 450000,
      aiDailyLimit: 60,
    });
  });
});
