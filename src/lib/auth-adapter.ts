import { PrismaAdapter } from "@auth/prisma-adapter";
import type { PrismaClient } from "@prisma/client";

/** The columns of the Account table. */
const ACCOUNT_FIELDS = [
  "userId",
  "type",
  "provider",
  "providerAccountId",
  "refresh_token",
  "access_token",
  "expires_at",
  "token_type",
  "scope",
  "id_token",
  "session_state",
] as const;

/**
 * Google sometimes sends fields the Account table does not have (refresh_token_expires_in when
 * its access is time-limited). Prisma refuses the whole record then, so the person is saved
 * without their Google account and can never get in. Only the known fields are stored.
 */
export function accountRecord(account: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    ACCOUNT_FIELDS.filter((field) => account[field] !== undefined).map((field) => [
      field,
      account[field],
    ])
  );
}

export function createAuthAdapter(prisma: PrismaClient): ReturnType<typeof PrismaAdapter> {
  const adapter = PrismaAdapter(prisma);
  type Account = Parameters<NonNullable<typeof adapter.linkAccount>>[0];
  return {
    ...adapter,
    linkAccount: (account) => adapter.linkAccount!(accountRecord(account) as unknown as Account),
  };
}

type OAuthUser = { id: string; name?: string | null; email?: string | null; image?: string | null };

/**
 * NextAuth calls createUser both for a new person and when Google is added to an account that was
 * made with an e-mail and password. Only empty profile fields are filled, so an existing user
 * keeps their plan, username and picture.
 */
export async function fillOAuthProfile(prisma: PrismaClient, user: OAuthUser): Promise<void> {
  const current = await prisma.user.findUnique({
    where: { id: user.id },
    select: { username: true, displayName: true, avatar: true, name: true },
  });
  if (!current) return;

  const prefix = user.email
    ? user.email.split("@")[0].replace(/[^a-zA-Z0-9_]/g, "")
    : `user_${Date.now()}`;
  const data = {
    ...(current.username
      ? {}
      : { username: `${prefix}_${Math.floor(1000 + Math.random() * 9000)}` }),
    ...(current.displayName ? {} : { displayName: current.name || user.name || prefix }),
    ...(current.avatar || !user.image ? {} : { avatar: user.image }),
  };
  if (Object.keys(data).length > 0) await prisma.user.update({ where: { id: user.id }, data });
}
