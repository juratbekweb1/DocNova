// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockFind, mockFulfill, mockCancel } = vi.hoisted(() => ({
  mockFind: vi.fn(),
  mockFulfill: vi.fn(),
  mockCancel: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: { transaction: { findUnique: mockFind } } }));
vi.mock("@/lib/billing/provider", () => ({
  fulfillPaymentTransaction: mockFulfill,
  cancelPaymentTransaction: mockCancel,
}));

import { POST } from "./route";

function webhook(body: unknown, token = "payx-secret") {
  return POST(
    new Request("http://localhost/api/payments/payx", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    })
  );
}

const pending = { id: "tx1", provider: "PAYX", status: "PENDING", amount: 39_000 };

describe("POST /api/payments/payx (webhook)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("PAYX_WEBHOOK_SECRET", "payx-secret");
    mockFind.mockResolvedValue(pending);
    mockFulfill.mockResolvedValue({});
    mockCancel.mockResolvedValue({ wasPaid: false, status: "FAILED" });
  });
  afterEach(() => vi.unstubAllEnvs());

  it("refuses a caller without the shared secret", async () => {
    const res = await webhook({ payer_reference: "tx1", status: "paid" }, "wrong");
    expect(res.status).toBe(401);
    expect(mockFulfill).not.toHaveBeenCalled();
  });

  it("refuses every call when no secret is configured", async () => {
    vi.stubEnv("PAYX_WEBHOOK_SECRET", "");
    vi.stubEnv("PAYX_API_KEY", "");
    const res = await webhook({ payer_reference: "tx1", status: "paid" });
    expect(res.status).toBe(503);
    expect(mockFulfill).not.toHaveBeenCalled();
  });

  it("activates the purchase on a paid notice", async () => {
    const res = await webhook({ payer_reference: "tx1", status: "paid", amount: 39_000 });
    expect(res.status).toBe(200);
    expect(mockFulfill).toHaveBeenCalledWith("tx1", "PAYX");
  });

  it("does not activate twice when PayX repeats the notice", async () => {
    mockFind.mockResolvedValue({ ...pending, status: "PAID" });
    const res = await webhook({ payer_reference: "tx1", status: "paid" });
    expect(res.status).toBe(200);
    expect(mockFulfill).not.toHaveBeenCalled();
  });

  it("rejects a notice whose amount differs from the order", async () => {
    const res = await webhook({ payer_reference: "tx1", status: "paid", amount: 1_000 });
    expect(res.status).toBe(400);
    expect(mockFulfill).not.toHaveBeenCalled();
  });

  it("ignores transactions of other providers", async () => {
    mockFind.mockResolvedValue({ ...pending, provider: "CLICK" });
    const res = await webhook({ payer_reference: "tx1", status: "paid" });
    expect(res.status).toBe(404);
    expect(mockFulfill).not.toHaveBeenCalled();
  });

  it("marks a failed payment FAILED", async () => {
    const res = await webhook({ payer_reference: "tx1", status: "failed" });
    expect(res.status).toBe(200);
    expect(mockCancel).toHaveBeenCalledWith("tx1", "FAILED");
  });
});
