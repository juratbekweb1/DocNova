// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockCreate } = vi.hoisted(() => ({ mockCreate: vi.fn() }));

vi.mock("@/lib/prisma", () => ({ prisma: { auditLog: { create: mockCreate } } }));
vi.mock("next/headers", () => ({
  headers: async () =>
    new Headers({ "x-forwarded-for": "9.9.9.9, 10.0.0.1", "user-agent": "vitest" }),
}));

import { logAdminAction, redactSensitive } from "./audit";

describe("redactSensitive", () => {
  it("hides secrets at any depth but keeps token counts", () => {
    const out = redactSensitive({
      passwordHash: "x",
      nested: { telegramLinkToken: "t", apiKey: "k", twoFactorSecret: "s" },
      list: [{ access_token: "a" }],
      academicTokens: 4,
      code: "SUMMER50",
    });
    expect(out).toEqual({
      passwordHash: "[REDACTED]",
      nested: {
        telegramLinkToken: "[REDACTED]",
        apiKey: "[REDACTED]",
        twoFactorSecret: "[REDACTED]",
      },
      list: [{ access_token: "[REDACTED]" }],
      academicTokens: 4,
      code: "SUMMER50",
    });
  });
});

describe("logAdminAction", () => {
  beforeEach(() => {
    mockCreate.mockReset();
  });

  it("writes actor, client IP, user agent and redacted metadata", async () => {
    mockCreate.mockResolvedValue({});
    await logAdminAction({
      actor: { id: "sa1", email: null, role: "SUPER_ADMIN" },
      action: "ADMIN_TEST",
      entityType: "User",
      entityId: "u2",
      metadata: { password: "p", to: "ADMIN" },
    });
    expect(mockCreate).toHaveBeenCalledWith({
      data: {
        userId: "sa1",
        action: "ADMIN_TEST",
        entityType: "User",
        entityId: "u2",
        ipAddress: "9.9.9.9",
        metadata: {
          password: "[REDACTED]",
          to: "ADMIN",
          actorRole: "SUPER_ADMIN",
          userAgent: "vitest",
        },
      },
    });
  });

  it("never throws when the database write fails", async () => {
    mockCreate.mockRejectedValue(new Error("db down"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(
      logAdminAction({
        actor: { id: "sa1", email: null, role: "SUPER_ADMIN" },
        action: "ADMIN_TEST",
        entityType: "User",
        entityId: "u2",
      })
    ).resolves.toBeUndefined();
    spy.mockRestore();
  });
});
