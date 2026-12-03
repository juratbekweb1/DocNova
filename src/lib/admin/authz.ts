import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";
import { normalizeRole } from "@/lib/roles";
import { logSecurityEvent } from "@/lib/security-logger";

/**
 * Admin authorization that never trusts the role baked into the session JWT.
 *
 * The JWT lives for 30 days, so a demoted admin would keep their old role in it. Every admin
 * page, server action and API route therefore re-reads the role from the database here.
 */

export type AdminLevel = "ADMIN" | "SUPER_ADMIN";

export interface AdminActor {
  id: string;
  email: string | null;
  role: AdminLevel;
}

export type AdminCheck =
  { ok: true; actor: AdminActor } | { ok: false; status: 401 | 403; userId: string | null };

function meetsLevel(role: AdminLevel, level: AdminLevel): boolean {
  return level === "ADMIN" ? true : role === "SUPER_ADMIN";
}

export async function checkAdmin(level: AdminLevel = "ADMIN"): Promise<AdminCheck> {
  const session = await getServerSession(authOptions).catch(() => null);
  const sessionUserId = session?.user?.id;
  if (!sessionUserId) {
    return { ok: false, status: 401, userId: null };
  }

  const user = await prisma.user
    .findUnique({
      where: { id: sessionUserId },
      select: { id: true, email: true, role: true, deletedAt: true, sessionVersion: true },
    })
    .catch(() => null);

  if (!user || user.deletedAt) {
    return { ok: false, status: 401, userId: sessionUserId };
  }

  // A password change or "log out everywhere" bumps sessionVersion: older sessions lose admin rights.
  const tokenVersion = session.user.sessionVersion;
  if (typeof tokenVersion === "number" && tokenVersion !== user.sessionVersion) {
    return { ok: false, status: 401, userId: sessionUserId };
  }

  const role = normalizeRole(user.role);
  if ((role !== "ADMIN" && role !== "SUPER_ADMIN") || !meetsLevel(role, level)) {
    return { ok: false, status: 403, userId: sessionUserId };
  }

  return { ok: true, actor: { id: user.id, email: user.email, role } };
}

/** For server components and server actions: the actor, or null when not allowed. */
export async function getAdminActor(level: AdminLevel = "ADMIN"): Promise<AdminActor | null> {
  const result = await checkAdmin(level);
  return result.ok ? result.actor : null;
}

function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "Unknown";
}

/**
 * For route handlers: returns the actor, or a 401/403 response to send back.
 * Denied attempts by signed-in non-admins are recorded as UNAUTHORIZED_ACCESS.
 */
export async function requireAdminApi(
  req: Request,
  level: AdminLevel = "ADMIN"
): Promise<AdminActor | NextResponse> {
  const result = await checkAdmin(level);
  if (result.ok) return result.actor;

  if (result.status === 403) {
    await logSecurityEvent({
      eventType: "UNAUTHORIZED_ACCESS",
      ipAddress: clientIp(req),
      userAgent: req.headers.get("user-agent") || undefined,
      path: new URL(req.url).pathname,
      details: { userId: result.userId, requiredLevel: level },
    });
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
