import { prisma } from "@/lib/prisma";

const MAX_FREE_PDF_COUNTS = 5;

export const checkPdfLimit = async (userId: string) => {
  if (!userId) {
    return false;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, plan: true },
  });

  if (user && (user.role === "SUPER_ADMIN" || user.role === "ADMIN")) {
    return true;
  }

  // PRO / PREMIUM subscribers: no PDF operation cap
  if (user && (user.plan === "PRO" || user.plan === "PREMIUM")) {
    return true;
  }

  const userApiLimit = await prisma.userApiLimit.findUnique({
    where: {
      userId: userId,
    },
  });

  if (!userApiLimit || userApiLimit.pdfCount < MAX_FREE_PDF_COUNTS) {
    return true;
  } else {
    return false;
  }
};

export const increasePdfLimit = async (userId: string) => {
  if (!userId) {
    return;
  }

  // Atomic: parallel requests can no longer lose an increment.
  await prisma.userApiLimit.upsert({
    where: { userId },
    update: { pdfCount: { increment: 1 } },
    create: { userId, pdfCount: 1 },
  });
};
