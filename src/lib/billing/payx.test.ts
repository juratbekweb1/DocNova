// @vitest-environment node
import crypto from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockFindMany, mockTxFind, mockUserFind, mockFulfill, mockCancel, mockTelegram } =
  vi.hoisted(() => ({
    mockFindMany: vi.fn(),
    mockTxFind: vi.fn(),
    mockUserFind: vi.fn(),
    mockFulfill: vi.fn(),
    mockCancel: vi.fn(),
    mockTelegram: vi.fn(),
  }));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    transaction: { findMany: mockFindMany, findUnique: mockTxFind },
    user: { findUnique: mockUserFind },
  },
}));
vi.mock("@/lib/billing/provider", () => ({
  fulfillPaymentTransaction: mockFulfill,
  cancelPaymentTransaction: mockCancel,
}));
vi.mock("@/lib/telegram-ai-report", () => ({ sendAdminTelegramText: mockTelegram }));
vi.mock("@/lib/billing/subscription", () => ({ invalidateSubscriptionCache: vi.fn() }));

import {
  reconcilePayxTransaction,
  reconcilePendingPayx,
  settlePaidTransaction,
  verifyPayxSignature,
} from "./payx";

const UUID = "1f2e3d4c-0000-1111-2222-abcdefabcdef";
const pending = { id: UUID, provider: "PAYX", status: "PENDING", amount: 39_000 };

function payxSays(body: unknown, status = 200) {
  const fetchMock = vi.fn(async () => Response.json(body, { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("PayX helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("PAYX_API_KEY", "payx-token");
    mockFulfill.mockResolvedValue({
      alreadyProcessed: false,
      transactionId: UUID,
      userId: "u1",
      planSlug: "pro",
      planTier: "PRO",
      subscriptionEndDate: new Date("2027-01-16T00:00:00Z"),
    });
    mockTxFind.mockResolvedValue({ amount: 39_000, itemType: "SUBSCRIPTION" });
    mockUserFind.mockResolvedValue({ email: "ali@example.com", name: "Ali", displayName: null });
    mockTelegram.mockResolvedValue(1);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  describe("verifyPayxSignature", () => {
    const now = 1_787_514_107;
    const raw = '{"status":"paid"}';
    const sig = (secret: string, ts: number) =>
      "sha256=" + crypto.createHmac("sha256", secret).update(`${ts}.${raw}`).digest("hex");

    it("accepts PayX's documented signature within five minutes", () => {
      expect(verifyPayxSignature(raw, String(now), sig("s", now), "s", now + 200)).toBe(true);
    });
    it("refuses an old timestamp, another secret or a changed body", () => {
      expect(verifyPayxSignature(raw, String(now), sig("s", now), "s", now + 400)).toBe(false);
      expect(verifyPayxSignature(raw, String(now), sig("x", now), "s", now)).toBe(false);
      expect(verifyPayxSignature(raw + " ", String(now), sig("s", now), "s", now)).toBe(false);
      expect(verifyPayxSignature(raw, null, sig("s", now), "s", now)).toBe(false);
    });
  });

  describe("reconcilePayxTransaction", () => {
    it("records a payment PayX reports as paid and tells the admins", async () => {
      const fetchMock = payxSays({ uuid: UUID, status: "paid", amount: 39_000 });
      expect(await reconcilePayxTransaction(pending)).toBe("PAID");
      expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe(
        `https://backend.payx.uz/api/v1/invoice/${UUID}`
      );
      expect(mockFulfill).toHaveBeenCalledWith(UUID, "PAYX");
      expect(mockTelegram).toHaveBeenCalledWith(expect.stringContaining("39 000 so'm"));
      expect(mockTelegram).toHaveBeenCalledWith(expect.stringContaining("Pro obuna"));
    });

    it("does not grant when PayX reports another amount", async () => {
      payxSays({ status: "paid", amount: 1_000 });
      expect(await reconcilePayxTransaction(pending)).toBe("PENDING");
      expect(mockFulfill).not.toHaveBeenCalled();
    });

    it("marks a cancelled invoice FAILED and leaves an unpaid one pending", async () => {
      payxSays({ status: "cancelled", amount: 39_000 });
      expect(await reconcilePayxTransaction(pending)).toBe("FAILED");
      expect(mockCancel).toHaveBeenCalledWith(UUID, "FAILED");

      payxSays({ status: "pending", amount: 39_000 });
      expect(await reconcilePayxTransaction(pending)).toBe("PENDING");
      expect(mockFulfill).not.toHaveBeenCalled();
    });

    it("stays pending when PayX cannot be read", async () => {
      payxSays({ error: "nope" }, 500);
      expect(await reconcilePayxTransaction(pending)).toBe("PENDING");
      expect(mockFulfill).not.toHaveBeenCalled();
    });

    it("skips legacy ids, other providers and finished payments without calling PayX", async () => {
      const fetchMock = payxSays({});
      expect(await reconcilePayxTransaction({ ...pending, id: "cmlegacy1" })).toBe("SKIPPED");
      expect(await reconcilePayxTransaction({ ...pending, provider: "CLICK" })).toBe("SKIPPED");
      expect(await reconcilePayxTransaction({ ...pending, status: "PAID" })).toBe("SKIPPED");
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  describe("settlePaidTransaction", () => {
    it("still records the payment when Telegram is down", async () => {
      mockTelegram.mockRejectedValue(new Error("telegram down"));
      await expect(settlePaidTransaction(UUID, "PAYX")).resolves.toMatchObject({ userId: "u1" });
    });

    it("sends no second message for a payment that was already recorded", async () => {
      mockFulfill.mockResolvedValue({ alreadyProcessed: true, userId: "u1" });
      await settlePaidTransaction(UUID, "PAYX");
      expect(mockTelegram).not.toHaveBeenCalled();
    });
  });

  describe("reconcilePendingPayx", () => {
    it("checks only recent pending PayX invoices of the given user", async () => {
      const other = "2a2e3d4c-0000-1111-2222-abcdefabcdef";
      mockFindMany.mockResolvedValue([
        { ...pending, id: other },
        { ...pending, id: "cmlegacy1" },
      ]);
      payxSays({ status: "paid", amount: 39_000 });
      expect(await reconcilePendingPayx({ userId: "u1" })).toEqual({ checked: 1, paid: 1 });
      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ userId: "u1", status: "PENDING" }),
        })
      );
    });

    it("does nothing without a PayX key and never throws", async () => {
      vi.stubEnv("PAYX_API_KEY", "");
      expect(await reconcilePendingPayx()).toEqual({ checked: 0, paid: 0 });
      vi.stubEnv("PAYX_API_KEY", "payx-token");
      mockFindMany.mockRejectedValue(new Error("db down"));
      expect(await reconcilePendingPayx()).toEqual({ checked: 0, paid: 0 });
    });
  });
});
