import { Prisma } from "@prisma/client";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import type { AdminActor } from "@/lib/admin/authz";

/**
 * Keys whose values must never reach the audit log, at any depth. "token" only matches at the end
 * of a key (accessToken, telegramLinkToken) so counts such as academicTokens stay visible.
 */
const SENSITIVE_KEY =
  /pass(word)?|secret|hash|api[-_]?key|otp|two[-_]?factor|cookie|authorization|token$/i;
const MAX_DEPTH = 5;

export function redactSensitive(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) return "[TRUNCATED]";
  if (Array.isArray(value)) return value.map((v) => redactSensitive(v, depth + 1));
  if (value instanceof Date) return value.toISOString();
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
      out[key] = SENSITIVE_KEY.test(key) ? "[REDACTED]" : redactSensitive(v, depth + 1);
    }
    return out;
  }
  return value;
}

export interface AdminActionLog {
  actor: AdminActor;
  /** e.g. ADMIN_USER_ROLE_CHANGE. Always prefixed ADMIN_ so it never mixes with other AuditLog rows. */
  action: `ADMIN_${string}`;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}

async function requestContext(): Promise<{ ip: string | null; userAgent: string | null }> {
  try {
    const h = await headers();
    const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
    return { ip, userAgent: h.get("user-agent") };
  } catch {
    // Outside a request scope (scripts, tests).
    return { ip: null, userAgent: null };
  }
}

/**
 * Records a sensitive admin action. Never throws: a logging failure must not hide the action's
 * own result, so it is reported to the server log instead.
 */
export async function logAdminAction({
  actor,
  action,
  entityType,
  entityId,
  metadata,
}: AdminActionLog): Promise<void> {
  try {
    const { ip, userAgent } = await requestContext();
    const safeMetadata = redactSensitive({
      ...metadata,
      actorRole: actor.role,
      userAgent,
    }) as Prisma.InputJsonValue;

    await prisma.auditLog.create({
      data: {
        userId: actor.id,
        action,
        entityType,
        entityId,
        metadata: safeMetadata,
        ipAddress: ip,
      },
    });
  } catch (error) {
    console.error(
      "[ADMIN_AUDIT_LOG_ERROR]",
      action,
      entityType,
      entityId,
      error instanceof Error ? error.message : error
    );
  }
}
