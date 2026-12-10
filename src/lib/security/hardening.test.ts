import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("next-auth", () => ({ getServerSession: vi.fn(async () => ({ user: { id: "u1" } })) }));

import { getClientIp } from "./rate-limiter";
import { formatUzs } from "@/lib/utils";

const req = (headers: Record<string, string>) => ({ headers: new Headers(headers) });

describe("getClientIp", () => {
  it("trusts the IP Vercel sets over a client-supplied x-forwarded-for", () => {
    expect(getClientIp(req({ "x-real-ip": "1.1.1.1", "x-forwarded-for": "9.9.9.9" }))).toBe(
      "1.1.1.1"
    );
  });

  it("ignores the User-Agent so changing it cannot reset the limit", () => {
    expect(getClientIp(req({ "x-real-ip": "1.1.1.1", "user-agent": "a" }))).toBe(
      getClientIp(req({ "x-real-ip": "1.1.1.1", "user-agent": "b" }))
    );
  });
});

describe("formatUzs", () => {
  it("formats the same way on the server and in every browser", () => {
    expect(formatUzs(5000)).toBe("5 000");
    expect(formatUzs(19000)).toBe("19 000");
    expect(formatUzs(1250000)).toBe("1 250 000");
    expect(formatUzs(900)).toBe("900");
  });
});

describe("old Click/Payme checkout", () => {
  it("is closed", async () => {
    const { POST } = await import("@/app/api/payments/checkout/route");
    const res = await POST(new Request("http://x/api/payments/checkout", { method: "POST" }));
    expect(res.status).toBe(410);
  });
});
