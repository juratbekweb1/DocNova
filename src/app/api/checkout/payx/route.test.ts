// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockSession, mockCreate, mockUpdate, mockLimit } = vi.hoisted(() => ({
  mockSession: vi.fn(),
  mockCreate: vi.fn(),
  mockUpdate: vi.fn(),
  mockLimit: vi.fn(),
}));

vi.mock("next-auth", () => ({ getServerSession: mockSession }));
vi.mock("@/lib/auth-options", () => ({ authOptions: {} }));
vi.mock("@/lib/prisma", () => ({
  prisma: { transaction: { create: mockCreate, update: mockUpdate } },
}));
vi.mock("@/lib/security/rate-limiter", () => ({
  checkoutRateLimiter: { checkDistributed: mockLimit },
}));

import { POST } from "./route";

function checkout(body: unknown) {
  return POST(
    new Request("http://localhost/api/checkout/payx", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}

describe("POST /api/checkout/payx", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("PAYX_API_KEY", "payx-test-key");
    mockSession.mockResolvedValue({ user: { id: "u1" } });
    mockLimit.mockResolvedValue({ allowed: true });
    mockCreate.mockImplementation(async ({ data }) => ({ id: "tx1", ...data }));
    mockUpdate.mockResolvedValue({});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("refuses a visitor who is not signed in", async () => {
    mockSession.mockResolvedValue(null);
    const res = await checkout({ plan: "pro" });
    expect(res.status).toBe(401);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("sets the price on the server, whatever amount the browser sends", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ pay_url: "https://pay.payx.uz/i/abc" }, { status: 200 })
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await checkout({ plan: "premium", billingCycle: "yearly", amount: 1 });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.paymentUrl).toBe("https://pay.payx.uz/i/abc");
    expect(mockCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "u1",
        amount: 662_000,
        provider: "PAYX",
        status: "PENDING",
        itemType: "SUBSCRIPTION",
      }),
    });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const sent = JSON.parse(String(init.body));
    expect(sent).toEqual({ payer_reference: "tx1", amount: 662_000 });
  });

  it("rejects an unknown plan without writing a transaction", async () => {
    const res = await checkout({ plan: "gold" });
    expect(res.status).toBe(400);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("writes no transaction when the PayX key is missing", async () => {
    vi.stubEnv("PAYX_API_KEY", "");
    const res = await checkout({ plan: "pro" });
    expect(res.status).toBe(503);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("marks the checkout FAILED when PayX refuses the invoice", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("bad", { status: 500 }))
    );
    const res = await checkout({ plan: "pro" });
    expect(res.status).toBe(502);
    expect(mockUpdate).toHaveBeenCalledWith({ where: { id: "tx1" }, data: { status: "FAILED" } });
  });

  it("marks the checkout FAILED when PayX cannot be reached or sends no link", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new DOMException("timed out", "TimeoutError");
      })
    );
    expect((await checkout({ plan: "pro" })).status).toBe(502);

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({}, { status: 200 }))
    );
    expect((await checkout({ plan: "pro" })).status).toBe(502);
    expect(mockUpdate).toHaveBeenCalledTimes(2);
  });

  it("limits how many payment links one user can create", async () => {
    mockLimit.mockResolvedValue({ allowed: false });
    const res = await checkout({ plan: "pro" });
    expect(res.status).toBe(429);
    expect(mockCreate).not.toHaveBeenCalled();
  });
});
