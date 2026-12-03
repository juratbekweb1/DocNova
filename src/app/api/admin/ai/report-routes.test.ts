// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextResponse } from "next/server";

const { mockRequireAdmin, mockSend, mockLog } = vi.hoisted(() => ({
  mockRequireAdmin: vi.fn(),
  mockSend: vi.fn(),
  mockLog: vi.fn(),
}));

vi.mock("@/lib/admin/authz", () => ({ requireAdminApi: mockRequireAdmin }));
vi.mock("@/lib/admin/audit", () => ({ logAdminAction: mockLog }));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/telegram-ai-report", () => ({
  sendAiReportToTelegram: mockSend,
  getDetailedAiReport: vi.fn(),
}));

import * as telegramReport from "./telegram-report/route";
import * as dailyReport from "./daily-report/route";

const CRON = "cron-secret-value";

function request(path: string, method: string, headers: Record<string, string> = {}) {
  return new Request(`http://localhost${path}`, { method, headers });
}

describe("AI report routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CRON_SECRET = CRON;
    mockSend.mockResolvedValue({ success: true });
  });

  it.each([
    ["telegram-report", telegramReport.GET],
    ["daily-report", dailyReport.GET],
  ])("%s GET refuses a request without the cron secret, even from an admin", async (name, GET) => {
    const res = await GET(request(`/api/admin/ai/${name}`, "GET"));
    expect(res.status).toBe(401);
    expect(mockRequireAdmin).not.toHaveBeenCalled();
    expect(mockSend).not.toHaveBeenCalled();
  });

  it("daily-report GET no longer accepts the secret in the query string", async () => {
    const res = await dailyReport.GET(request(`/api/admin/ai/daily-report?secret=${CRON}`, "GET"));
    expect(res.status).toBe(401);
  });

  it("telegram-report GET sends with the cron bearer secret", async () => {
    const res = await telegramReport.GET(
      request("/api/admin/ai/telegram-report", "GET", { authorization: `Bearer ${CRON}` })
    );
    expect(res.status).toBe(200);
    expect(mockSend).toHaveBeenCalledOnce();
  });

  it("telegram-report POST requires SUPER_ADMIN and audits the send", async () => {
    mockRequireAdmin.mockResolvedValue({ id: "sa1", email: null, role: "SUPER_ADMIN" });
    const res = await telegramReport.POST(request("/api/admin/ai/telegram-report", "POST"));
    expect(res.status).toBe(200);
    expect(mockRequireAdmin).toHaveBeenCalledWith(expect.any(Request), "SUPER_ADMIN");
    expect(mockLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "ADMIN_AI_REPORT_TELEGRAM_SEND" })
    );
  });

  it("telegram-report POST returns the authz response for a non-super-admin", async () => {
    mockRequireAdmin.mockResolvedValue(NextResponse.json({ error: "Forbidden" }, { status: 403 }));
    const res = await telegramReport.POST(request("/api/admin/ai/telegram-report", "POST"));
    expect(res.status).toBe(403);
    expect(mockSend).not.toHaveBeenCalled();
  });
});
