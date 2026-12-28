// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const { mockFindUnique, mockCreate } = vi.hoisted(() => ({
  mockFindUnique: vi.fn(),
  mockCreate: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mockFindUnique, create: mockCreate, findFirst: vi.fn(), update: vi.fn() },
  },
}));

vi.mock("@/lib/security/rate-limiter", () => ({
  registerRateLimiter: { middlewareAsync: async () => null },
}));

vi.mock("bcryptjs", () => ({ default: { hash: vi.fn(async () => "hashed") } }));

import { POST } from "./route";

function req(body: unknown) {
  return new NextRequest("http://localhost/api/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/register", () => {
  beforeEach(() => {
    mockFindUnique.mockReset().mockResolvedValue(null);
    mockCreate.mockReset().mockResolvedValue({ id: "u1", email: "a@b.uz", name: "Ali Valiyev" });
  });

  it("stores the email lower-cased so credentials login can find it", async () => {
    const res = await POST(
      req({
        email: "  Ali.Valiyev@Gmail.COM ",
        name: "Ali Valiyev",
        password: "Str0ng!pass",
        phone: "+998 90 123 45 67",
      })
    );
    expect(res.status).toBe(201);
    expect(mockFindUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { email: "ali.valiyev@gmail.com" } })
    );
    const data = mockCreate.mock.calls[0][0].data;
    expect(data.email).toBe("ali.valiyev@gmail.com");
    expect(data.phone).toBe("+998 90 123 45 67");
  });

  it("rejects a short password", async () => {
    const res = await POST(req({ email: "a@b.uz", name: "Ali", password: "123" }));
    expect(res.status).toBe(400);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("rejects an invalid email", async () => {
    const res = await POST(req({ email: "not-an-email", name: "Ali", password: "Str0ng!pass" }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when the unique index rejects a concurrent duplicate", async () => {
    mockCreate.mockRejectedValueOnce(Object.assign(new Error("dup"), { code: "P2002" }));
    const res = await POST(req({ email: "a@b.uz", name: "Ali", password: "Str0ng!pass" }));
    expect(res.status).toBe(400);
  });
});
