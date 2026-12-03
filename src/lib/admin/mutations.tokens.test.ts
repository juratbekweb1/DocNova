// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const { db, mockLog } = vi.hoisted(() => {
  const db = {
    user: { findUnique: vi.fn(), updateMany: vi.fn() },
    $transaction: vi.fn(),
  };
  return { db, mockLog: vi.fn() };
});

vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("@/lib/admin/audit", () => ({ logAdminAction: mockLog }));

import { adjustAcademicTokens, MAX_TOKEN_ADJUST } from "./mutations";
import type { AdminActor } from "./authz";

const superAdmin: AdminActor = { id: "sa1", email: "sa@x.uz", role: "SUPER_ADMIN" };
const admin: AdminActor = { id: "a1", email: "a@x.uz", role: "ADMIN" };

beforeEach(() => {
  vi.clearAllMocks();
  db.$transaction.mockImplementation(async (fn: (tx: typeof db) => unknown) => fn(db));
  db.user.findUnique
    .mockResolvedValueOnce({ academicTokens: 2, deletedAt: null })
    .mockResolvedValueOnce({ academicTokens: 7 });
  db.user.updateMany.mockResolvedValue({ count: 1 });
});

describe("adjustAcademicTokens", () => {
  it("is SUPER_ADMIN only", async () => {
    const result = await adjustAcademicTokens(admin, { userId: "u1", delta: "5", reason: "bonus" });
    expect(result).toEqual({ ok: false, error: "FORBIDDEN" });
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it.each([
    [{ userId: "u1", delta: "0", reason: "bonus" }],
    [{ userId: "u1", delta: "1.5", reason: "bonus" }],
    [{ userId: "u1", delta: String(MAX_TOKEN_ADJUST + 1), reason: "bonus" }],
    [{ userId: "u1", delta: "5", reason: "  " }],
    [{ userId: "u1", delta: "5", reason: "x".repeat(201) }],
    [{ userId: "bad id!", delta: "5", reason: "bonus" }],
  ])("rejects invalid input %#", async (input) => {
    expect(await adjustAcademicTokens(superAdmin, input)).toEqual({
      ok: false,
      error: "INVALID_INPUT",
    });
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("adds tokens and audits before, after and the reason", async () => {
    const result = await adjustAcademicTokens(superAdmin, {
      userId: "u1",
      delta: "5",
      reason: " Telegram bonus ",
    });
    expect(result).toEqual({ ok: true });
    expect(db.user.updateMany).toHaveBeenCalledWith({
      where: { id: "u1", deletedAt: null },
      data: { academicTokens: { increment: 5 } },
    });
    expect(mockLog).toHaveBeenCalledWith(
      expect.objectContaining({
        actor: superAdmin,
        action: "ADMIN_TOKEN_ADJUST",
        entityId: "u1",
        metadata: { delta: 5, before: 2, after: 7, reason: "Telegram bonus" },
      })
    );
  });

  it("guards a removal in the update so the balance cannot go negative", async () => {
    db.user.updateMany.mockResolvedValue({ count: 0 });
    const result = await adjustAcademicTokens(superAdmin, {
      userId: "u1",
      delta: "-3",
      reason: "refund reversed",
    });
    expect(result).toEqual({ ok: false, error: "INSUFFICIENT_TOKENS" });
    expect(db.user.updateMany).toHaveBeenCalledWith({
      where: { id: "u1", deletedAt: null, academicTokens: { gte: 3 } },
      data: { academicTokens: { increment: -3 } },
    });
    expect(mockLog).not.toHaveBeenCalled();
  });

  it("refuses a deleted account", async () => {
    db.user.findUnique.mockReset().mockResolvedValue({ academicTokens: 2, deletedAt: new Date() });
    const result = await adjustAcademicTokens(superAdmin, {
      userId: "u1",
      delta: "1",
      reason: "bonus",
    });
    expect(result).toEqual({ ok: false, error: "USER_NOT_FOUND" });
    expect(db.user.updateMany).not.toHaveBeenCalled();
  });
});
