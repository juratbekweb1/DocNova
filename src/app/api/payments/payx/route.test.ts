// @vitest-environment node
import crypto from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockFind, mockCancel, mockSettle, mockReconcile } = vi.hoisted(() => ({
  mockFind: vi.fn(),
  mockCancel: vi.fn(),
  mockSettle: vi.fn(),
  mockReconcile: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: { transaction: { findUnique: mockFind } } }));
vi.mock("@/lib/billing/provider", () => ({ cancelPaymentTransaction: mockCancel }));
vi.mock("@/lib/billing/payx", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/billing/payx")>();
  return {
    isPayxInvoiceUuid: real.isPayxInvoiceUuid,
    verifyPayxSignature: real.verifyPayxSignature,
    settlePaidTransaction: mockSettle,
    reconcilePayxTransaction: mockReconcile,
  };
});

import { POST } from "./route";

const UUID = "1f2e3d4c-0000-1111-2222-abcdefabcdef";

function webhook(body: unknown, headers: Record<string, string> = {}) {
  return POST(
    new Request("http://localhost/api/payments/payx", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    })
  );
}

const bearer = (token = "payx-secret") => ({ Authorization: `Bearer ${token}` });

function signed(raw: string, secret = "payx-secret", ts = Math.floor(Date.now() / 1000)) {
  const sig = crypto.createHmac("sha256", secret).update(`${ts}.${raw}`).digest("hex");
  return { "X-PayX-Timestamp": String(ts), "X-PayX-Signature": `sha256=${sig}` };
}

const legacy = { id: "cmlegacy1", provider: "PAYX", status: "PENDING", amount: 39_000 };
const modern = { ...legacy, id: UUID };

describe("POST /api/payments/payx (webhook)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("PAYX_WEBHOOK_SECRET", "payx-secret");
    vi.stubEnv("PAYX_API_KEY", "payx-token");
    mockFind.mockResolvedValue(legacy);
    mockSettle.mockResolvedValue({ alreadyProcessed: false });
    mockCancel.mockResolvedValue({ wasPaid: false, status: "FAILED" });
    mockReconcile.mockResolvedValue("PENDING");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("refuses every call when no secret is configured", async () => {
    vi.stubEnv("PAYX_WEBHOOK_SECRET", "");
    vi.stubEnv("PAYX_API_KEY", "");
    const res = await webhook({ payer_reference: "cmlegacy1", status: "paid" });
    expect(res.status).toBe(503);
    expect(mockSettle).not.toHaveBeenCalled();
  });

  it("settles a legacy order on a Bearer-authenticated paid notice", async () => {
    const res = await webhook(
      { payer_reference: "cmlegacy1", status: "paid", amount: 39_000 },
      bearer()
    );
    expect(res.status).toBe(200);
    expect(mockSettle).toHaveBeenCalledWith("cmlegacy1", "PAYX");
  });

  it("accepts PayX's HMAC signature, also when made with the production token", async () => {
    const raw = JSON.stringify({ payer_reference: "cmlegacy1", status: "paid", amount: 39_000 });
    const res = await webhook(raw, signed(raw, "payx-token"));
    expect(res.status).toBe(200);
    expect(mockSettle).toHaveBeenCalledWith("cmlegacy1", "PAYX");
  });

  it("refuses a stale or forged signature on a legacy order", async () => {
    const raw = JSON.stringify({ payer_reference: "cmlegacy1", status: "paid" });
    const old = Math.floor(Date.now() / 1000) - 3600;
    expect((await webhook(raw, signed(raw, "payx-secret", old))).status).toBe(401);
    expect((await webhook(raw, signed(raw, "wrong"))).status).toBe(401);
    expect((await webhook(raw, bearer("wrong"))).status).toBe(401);
    expect(mockSettle).not.toHaveBeenCalled();
  });

  it("finds a new order by invoice_uuid and lets the PayX API decide", async () => {
    mockFind.mockImplementation(async ({ where }) => (where.id === UUID ? modern : null));
    mockReconcile.mockResolvedValue("PAID");
    const res = await webhook(
      { invoice_uuid: UUID, payer_reference: "dn-x", status: "paid", amount: 39_000 },
      bearer()
    );
    expect(res.status).toBe(200);
    expect(mockReconcile).toHaveBeenCalledWith(modern);
    expect(mockSettle).not.toHaveBeenCalled();
  });

  it("settles a new order PayX confirms even when the webhook secret does not match", async () => {
    mockFind.mockImplementation(async ({ where }) => (where.id === UUID ? modern : null));
    mockReconcile.mockResolvedValue("PAID");
    const res = await webhook({ invoice_uuid: UUID, status: "paid" }, bearer("wrong"));
    expect(res.status).toBe(200);
    expect(mockReconcile).toHaveBeenCalled();
  });

  it("does not trust an unauthenticated body that PayX does not confirm", async () => {
    mockFind.mockImplementation(async ({ where }) => (where.id === UUID ? modern : null));
    mockReconcile.mockResolvedValue("PENDING");
    const res = await webhook({ invoice_uuid: UUID, status: "paid" }, bearer("wrong"));
    expect(res.status).toBe(401);
    expect(mockSettle).not.toHaveBeenCalled();
  });

  it("does not activate twice when PayX repeats the notice", async () => {
    mockFind.mockResolvedValue({ ...legacy, status: "PAID" });
    const res = await webhook({ payer_reference: "cmlegacy1", status: "paid" }, bearer());
    expect(res.status).toBe(200);
    expect(mockSettle).not.toHaveBeenCalled();
  });

  it("rejects a notice whose amount differs from the order", async () => {
    const res = await webhook(
      { payer_reference: "cmlegacy1", status: "paid", amount: 1_000 },
      bearer()
    );
    expect(res.status).toBe(400);
    expect(mockSettle).not.toHaveBeenCalled();
  });

  it("ignores transactions of other providers", async () => {
    mockFind.mockResolvedValue({ ...legacy, provider: "CLICK" });
    const res = await webhook({ payer_reference: "cmlegacy1", status: "paid" }, bearer());
    expect(res.status).toBe(404);
    expect(mockSettle).not.toHaveBeenCalled();
  });

  it("marks a failed payment FAILED", async () => {
    const res = await webhook({ payer_reference: "cmlegacy1", status: "failed" }, bearer());
    expect(res.status).toBe(200);
    expect(mockCancel).toHaveBeenCalledWith("cmlegacy1", "FAILED");
  });
});
