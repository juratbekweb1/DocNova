import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { getServerSession, findUnique } = vi.hoisted(() => ({
  getServerSession: vi.fn(),
  findUnique: vi.fn(),
}));
vi.mock("next-auth", () => ({ getServerSession }));
vi.mock("@/lib/auth-options", () => ({ authOptions: {} }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique } } }));

import { GET } from "./route";

const at = (now: string, createdAt: string) => {
  vi.setSystemTime(new Date(now));
  findUnique.mockResolvedValue({ createdAt: new Date(createdAt) });
};

describe("New Year greeting", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    getServerSession.mockResolvedValue({ user: { id: "u1" } });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("greets someone who has just signed up", async () => {
    at("2026-12-25T10:05:00Z", "2026-12-25T10:00:00Z");
    expect(await (await GET()).json()).toEqual({ greet: true });
  });

  it("does not greet an older account", async () => {
    at("2026-12-25T10:05:00Z", "2026-12-24T10:00:00Z");
    expect(await (await GET()).json()).toEqual({ greet: false });
  });

  it("stops when the holiday is over", async () => {
    at("2027-01-10T10:05:00Z", "2027-01-10T10:00:00Z");
    expect(await (await GET()).json()).toEqual({ greet: false });
  });

  it("asks visitors to sign in and does not look anyone up", async () => {
    getServerSession.mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
    expect(findUnique).not.toHaveBeenCalled();
  });
});
