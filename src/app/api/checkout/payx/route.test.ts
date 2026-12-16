// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockSession, mockCreate, mockLimit } = vi.hoisted(() => ({
  mockSession: vi.fn(),
  mockCreate: vi.fn(),
  mockLimit: vi.fn(),
}));

vi.mock("next-auth", () => ({ getServerSession: mockSession }));
vi.mock("@/lib/auth-options", () => ({ authOptions: {} }));
vi.mock("@/lib/prisma", () => ({ prisma: { transaction: { create: mockCreate } } }));
vi.mock("@/lib/security/rate-limiter", () => ({
  checkoutRateLimiter: { checkDistributed: mockLimit },
}));
vi.mock("@/lib/telegram-ai-report", () => ({ sendAdminTelegramText: vi.fn() }));

import { POST } from "./route";

const UUID = "1f2e3d4c-0000-1111-2222-abcdefabcdef";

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
    mockCreate.mockImplementation(async ({ data }) => ({ ...data }));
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

  it("stores the checkout under the PayX invoice uuid with a server-set price", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ uuid: UUID, pay_url: `https://payx.uz/pay/${UUID}` }, { status: 200 })
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await checkout({ plan: "premium", billingCycle: "yearly", amount: 1 });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.paymentUrl).toBe(`https://payx.uz/pay/${UUID}`);
    expect(json.transactionId).toBe(UUID);
    expect(mockCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        id: UUID,
        userId: "u1",
        amount: 662_000,
        provider: "PAYX",
        status: "PENDING",
        itemType: "SUBSCRIPTION",
      }),
    });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://backend.payx.uz/api/v1/invoice");
    const sent = JSON.parse(String(init.body));
    expect(sent.amount).toBe(662_000);
    expect(sent.payer_reference).toMatch(/^dn-/);
  });

  it("takes the uuid from the pay link when PayX leaves it out", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ pay_url: `https://payx.uz/pay/${UUID}` }))
    );
    const res = await checkout({ plan: "pro" });
    expect(res.status).toBe(200);
    expect(mockCreate.mock.calls[0][0].data.id).toBe(UUID);
  });

  it("rejects an unknown plan without contacting PayX", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await checkout({ plan: "gold" });
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("writes no transaction when the PayX key is missing", async () => {
    vi.stubEnv("PAYX_API_KEY", "");
    const res = await checkout({ plan: "pro" });
    expect(res.status).toBe(503);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("writes no transaction when PayX refuses, times out or sends no link", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("bad", { status: 500 }))
    );
    expect((await checkout({ plan: "pro" })).status).toBe(502);

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new DOMException("timed out", "TimeoutError");
      })
    );
    expect((await checkout({ plan: "pro" })).status).toBe(502);

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({}))
    );
    expect((await checkout({ plan: "pro" })).status).toBe(502);

    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("limits how many payment links one user can create", async () => {
    mockLimit.mockResolvedValue({ allowed: false });
    const res = await checkout({ plan: "pro" });
    expect(res.status).toBe(429);
    expect(mockCreate).not.toHaveBeenCalled();
  });
});
