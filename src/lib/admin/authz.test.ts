// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextResponse } from "next/server";

const { mockSession, mockFindUnique, mockLogSecurity } = vi.hoisted(() => ({
  mockSession: vi.fn(),
  mockFindUnique: vi.fn(),
  mockLogSecurity: vi.fn(),
}));

vi.mock("next-auth/next", () => ({ getServerSession: mockSession }));
vi.mock("@/lib/auth-options", () => ({ authOptions: {} }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: mockFindUnique } } }));
vi.mock("@/lib/security-logger", () => ({ logSecurityEvent: mockLogSecurity }));

import { checkAdmin, getAdminActor, requireAdminApi } from "./authz";

const dbUser = (role: string, extra: Record<string, unknown> = {}) => ({
  id: "u1",
  email: "a@b.uz",
  role,
  deletedAt: null,
  sessionVersion: 0,
  ...extra,
});

const req = () =>
  new Request("http://localhost/api/admin/x", { headers: { "x-forwarded-for": "1.2.3.4" } });

describe("admin authorization", () => {
  beforeEach(() => {
    mockSession.mockReset();
    mockFindUnique.mockReset();
    mockLogSecurity.mockReset();
  });

  it("rejects a visitor without a session as 401", async () => {
    mockSession.mockResolvedValue(null);
    expect(await checkAdmin()).toEqual({ ok: false, status: 401, userId: null });
  });

  it("uses the database role, not the one in the session token", async () => {
    mockSession.mockResolvedValue({ user: { id: "u1", role: "SUPER_ADMIN" } });
    mockFindUnique.mockResolvedValue(dbUser("USER"));
    const result = await checkAdmin("ADMIN");
    expect(result).toMatchObject({ ok: false, status: 403 });
  });

  const matrix: Array<[string, "ADMIN" | "SUPER_ADMIN", boolean]> = [
    ["USER", "ADMIN", false],
    ["USER", "SUPER_ADMIN", false],
    ["ADMIN", "ADMIN", true],
    ["ADMIN", "SUPER_ADMIN", false],
    ["SUPER_ADMIN", "ADMIN", true],
    ["SUPER_ADMIN", "SUPER_ADMIN", true],
  ];
  it.each(matrix)("role %s at level %s → allowed=%s", async (role, level, allowed) => {
    mockSession.mockResolvedValue({ user: { id: "u1" } });
    mockFindUnique.mockResolvedValue(dbUser(role));
    expect(Boolean(await getAdminActor(level))).toBe(allowed);
  });

  it("rejects a deleted admin", async () => {
    mockSession.mockResolvedValue({ user: { id: "u1" } });
    mockFindUnique.mockResolvedValue(dbUser("SUPER_ADMIN", { deletedAt: new Date() }));
    expect(await getAdminActor()).toBeNull();
  });

  it("rejects a session from an older sessionVersion", async () => {
    mockSession.mockResolvedValue({ user: { id: "u1", sessionVersion: 1 } });
    mockFindUnique.mockResolvedValue(dbUser("SUPER_ADMIN", { sessionVersion: 2 }));
    expect(await checkAdmin()).toMatchObject({ ok: false, status: 401 });
  });

  it("returns 403 and records the attempt for a signed-in non-admin", async () => {
    mockSession.mockResolvedValue({ user: { id: "u1" } });
    mockFindUnique.mockResolvedValue(dbUser("ADMIN"));
    const res = await requireAdminApi(req(), "SUPER_ADMIN");
    expect(res).toBeInstanceOf(NextResponse);
    expect((res as NextResponse).status).toBe(403);
    expect(mockLogSecurity).toHaveBeenCalledWith(
      expect.objectContaining({
        eventType: "UNAUTHORIZED_ACCESS",
        ipAddress: "1.2.3.4",
        path: "/api/admin/x",
      })
    );
  });

  it("returns the actor for an allowed caller", async () => {
    mockSession.mockResolvedValue({ user: { id: "u1" } });
    mockFindUnique.mockResolvedValue(dbUser("SUPER_ADMIN"));
    const res = await requireAdminApi(req(), "SUPER_ADMIN");
    expect(res).toEqual({ id: "u1", email: "a@b.uz", role: "SUPER_ADMIN" });
  });
});
