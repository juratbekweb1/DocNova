// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockTxFind, mockLog, mockSettle } = vi.hoisted(() => ({
  mockTxFind: vi.fn(),
  mockLog: vi.fn(),
  mockSettle: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: { transaction: { findUnique: mockTxFind } } }));
vi.mock("@/lib/admin/audit", () => ({ logAdminAction: mockLog }));
vi.mock("@/lib/billing/payx", () => ({ settlePaidTransaction: mockSettle }));

import { confirmPendingPayment } from "./mutations";
import type { AdminActor } from "./authz";

const superAdmin: AdminActor = { id: "sa1", email: "sa@x.uz", role: "SUPER_ADMIN" };
const admin: AdminActor = { id: "a1", email: "a@x.uz", role: "ADMIN" };
const pending = { id: "cmtx1", status: "PENDING", provider: "PAYX", amount: 39_000, userId: "u1" };

describe("confirmPendingPayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTxFind.mockResolvedValue(pending);
    mockSettle.mockResolvedValue({ alreadyProcessed: false });
  });

  it("is for SUPER_ADMIN only", async () => {
    expect(await confirmPendingPayment(admin, { transactionId: "cmtx1" })).toEqual({
      ok: false,
      error: "FORBIDDEN",
    });
    expect(mockSettle).not.toHaveBeenCalled();
  });

  it("settles a pending payment through the normal fulfilment and audits it", async () => {
    expect(await confirmPendingPayment(superAdmin, { transactionId: "cmtx1" })).toEqual({
      ok: true,
    });
    expect(mockSettle).toHaveBeenCalledWith("cmtx1", "PAYX");
    expect(mockLog).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "ADMIN_PAYMENT_CONFIRM",
        entityType: "Transaction",
        entityId: "cmtx1",
      })
    );
  });

  it("refuses payments that are not pending, missing or badly named", async () => {
    mockTxFind.mockResolvedValueOnce({ ...pending, status: "PAID" });
    expect(await confirmPendingPayment(superAdmin, { transactionId: "cmtx1" })).toEqual({
      ok: false,
      error: "NOT_PENDING",
    });
    mockTxFind.mockResolvedValueOnce(null);
    expect(await confirmPendingPayment(superAdmin, { transactionId: "cmtx1" })).toEqual({
      ok: false,
      error: "TRANSACTION_NOT_FOUND",
    });
    expect(await confirmPendingPayment(superAdmin, { transactionId: "a b" })).toEqual({
      ok: false,
      error: "INVALID_INPUT",
    });
    expect(mockSettle).not.toHaveBeenCalled();
  });
});
