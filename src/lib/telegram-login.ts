import crypto from "crypto";
import { prisma } from "@/lib/prisma";

const LOGIN_PREFIX = "tg_login_";
const LOGIN_TTL_MS = 10 * 60 * 1000;

const appUrl = () => {
  const configured = process.env.NEXT_PUBLIC_APP_URL || "";
  return configured.includes("localhost") ? configured : "https://www.docnova.uz";
};

/** A sign-in link for the owner of this Telegram account: works once, for 10 minutes. */
export async function createTelegramLoginLink(telegramId: string | number): Promise<string> {
  const identifier = `${LOGIN_PREFIX}${telegramId}`;
  const token = crypto.randomBytes(32).toString("hex");

  // A new link replaces the one before it.
  await prisma.verificationToken.deleteMany({ where: { identifier } });
  await prisma.verificationToken.create({
    data: { identifier, token, expires: new Date(Date.now() + LOGIN_TTL_MS) },
  });
  return `${appUrl()}/telegram/login?token=${token}`;
}

/** Uses the link up and answers whose it was, or null when it is unknown, used or too old. */
export async function consumeTelegramLoginToken(token: string): Promise<string | null> {
  const record = await prisma.verificationToken.findUnique({ where: { token } });
  // The table also holds link tokens and bot sessions: none of those may sign anyone in.
  if (!record?.identifier.startsWith(LOGIN_PREFIX)) return null;

  // The delete decides: of two requests at the same moment only one removes the row.
  const { count } = await prisma.verificationToken.deleteMany({
    where: { token, expires: { gte: new Date() } },
  });
  return count === 1 ? record.identifier.slice(LOGIN_PREFIX.length) : null;
}

/** Admin accounts sign in with Google or a password only. */
export const canUseTelegramLogin = (role: string) => role !== "ADMIN" && role !== "SUPER_ADMIN";
