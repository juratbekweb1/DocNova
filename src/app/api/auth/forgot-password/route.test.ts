import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const db = vi.hoisted(() => ({
  user: { findFirst: vi.fn() },
  passwordReset: { count: vi.fn(), create: vi.fn() },
}));
const background = vi.hoisted(() => [] as Promise<unknown>[]);

vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("@/lib/security/rate-limiter", () => ({
  passwordResetRateLimiter: { middlewareAsync: async () => null },
}));
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  after: (work: () => Promise<unknown>) => background.push(work()),
}));

import { POST } from "./route";

const send = vi.fn();

async function ask(email: string) {
  const res = await POST(
    new NextRequest("http://localhost:3000/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    })
  );
  await Promise.all(background.splice(0));
  return { status: res.status, json: await res.json() };
}

describe("POST /api/auth/forgot-password", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("RESEND_API_KEY", "test-key");
    vi.stubGlobal("fetch", send);
    send.mockResolvedValue(new Response("{}"));
    db.user.findFirst.mockResolvedValue({ email: "Student@example.uz" });
    db.passwordReset.count.mockResolvedValue(0);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("rejects an invalid email", async () => {
    expect((await ask("invalid-email")).status).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });

  it("emails the stored link to the account's own address and never answers with it", async () => {
    const { status, json } = await ask("student@example.uz");
    const { token } = db.passwordReset.create.mock.calls[0][0].data;
    const mail = JSON.parse(send.mock.calls[0][1].body);

    expect(status).toBe(200);
    expect(mail.to).toEqual(["Student@example.uz"]);
    expect(mail.html).toContain(`/reset-password/${token}`);
    expect(mail.text).toContain(`/reset-password/${token}`);
    expect(JSON.stringify(json)).not.toContain(token);
  });

  it("answers the same for an unknown email, a full hour and a failed email", async () => {
    const known = await ask("student@example.uz");
    send.mockClear();

    db.user.findFirst.mockResolvedValueOnce(null);
    expect(await ask("nobody@example.uz")).toEqual(known);
    db.passwordReset.count.mockResolvedValueOnce(3);
    expect(await ask("student@example.uz")).toEqual(known);
    expect(send).not.toHaveBeenCalled();

    vi.spyOn(console, "error").mockImplementation(() => {});
    send.mockResolvedValueOnce(new Response("no", { status: 403 }));
    expect(await ask("student@example.uz")).toEqual(known);
  });

  it("says that emails do not work while no key is set", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    expect((await ask("student@example.uz")).status).toBe(503);
    expect(db.passwordReset.create).not.toHaveBeenCalled();
  });
});
