import { getServerSession } from "next-auth/next";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";

/** The signed-in user as saved now: the session token keeps older values. */
export async function getSettingsUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      username: true,
      bio: true,
      country: true,
      passwordHash: true,
      twoFactorEnabled: true,
      isTelegramLinked: true,
      telegramUsername: true,
    },
  });
  if (!user) redirect("/login");

  const { passwordHash, ...rest } = user;
  return { ...rest, hasPassword: Boolean(passwordHash) };
}
