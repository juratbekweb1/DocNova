// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextResponse } from "next/server";

const { mockRequireAdmin, mockLog, mockFindMany } = vi.hoisted(() => ({
  mockRequireAdmin: vi.fn(),
  mockLog: vi.fn(),
  mockFindMany: vi.fn(),
}));

vi.mock("@/lib/admin/authz", () => ({ requireAdminApi: mockRequireAdmin }));
vi.mock("@/lib/admin/audit", () => ({ logAdminAction: mockLog }));
vi.mock("@/lib/prisma", () => ({ prisma: { transaction: { findMany: mockFindMany } } }));

import { GET } from "./route";

const url = "http://localhost/api/admin/finance/export?range=7d&status=paid&q=ali";

describe("GET /api/admin/finance/export", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFindMany.mockResolvedValue([
      {
        id: "t1",
        amount: 39000,
        provider: "click",
        status: "PAID",
        itemType: "SUBSCRIPTION",
        createdAt: new Date("2026-12-01T05:00:00Z"),
        user: { id: "u1", name: "Ali", displayName: null, email: "ali@example.com" },
      },
    ]);
  });

  it("refuses anyone who is not SUPER_ADMIN without reading transactions", async () => {
    mockRequireAdmin.mockResolvedValue(NextResponse.json({ error: "Forbidden" }, { status: 403 }));
    const res = await GET(new Request(url));
    expect(res.status).toBe(403);
    expect(mockRequireAdmin).toHaveBeenCalledWith(expect.any(Request), "SUPER_ADMIN");
    expect(mockFindMany).not.toHaveBeenCalled();
    expect(mockLog).not.toHaveBeenCalled();
  });

  it("returns an uncached CSV attachment and audits the export", async () => {
    const actor = { id: "sa1", email: null, role: "SUPER_ADMIN" };
    mockRequireAdmin.mockResolvedValue(actor);
    const res = await GET(new Request(url));

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(res.headers.get("content-disposition")).toMatch(
      /^attachment; filename="docnova-transactions-\d{4}-\d{2}-\d{2}_\d{4}-\d{2}-\d{2}\.csv"$/
    );
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.text()).toContain('"ali@example.com"');

    expect(mockLog).toHaveBeenCalledWith(
      expect.objectContaining({
        actor,
        action: "ADMIN_FINANCE_EXPORT",
        entityType: "Transaction",
        metadata: expect.objectContaining({
          rows: 1,
          truncated: false,
          filters: expect.objectContaining({ q: "ali", status: "PAID" }),
        }),
      })
    );
  });

  it("hides database errors", async () => {
    mockRequireAdmin.mockResolvedValue({ id: "sa1", email: null, role: "SUPER_ADMIN" });
    mockFindMany.mockRejectedValue(new Error("connection string postgres://secret"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await GET(new Request(url));
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain("postgres");
    expect(mockLog).not.toHaveBeenCalled();
  });
});
