import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin/authz";

export async function GET(req: Request) {
  const actor = await requireAdminApi(req, "ADMIN");
  if (actor instanceof NextResponse) return actor;

  try {
    // Fetch admin stats
    const [totalUsers, totalResumes, activeUsers, premiumUsers, recentUsers] = await Promise.all([
      prisma.user.count(),
      prisma.document.count(),
      prisma.user.count({
        where: {
          sessions: {
            some: {
              expires: {
                gt: new Date(),
              },
            },
          },
        },
      }),
      prisma.user.count({
        where: {
          organizations: {
            some: {
              organization: {
                subscriptions: {
                  some: {
                    status: "active",
                  },
                },
              },
            },
          },
        },
      }),
      prisma.user.findMany({
        orderBy: {
          createdAt: "desc",
        },
        take: 5,
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
        },
      }),
    ]);

    const formattedRecentUsers = recentUsers.map(
      (user: { id: string; name: string | null; email: string | null; createdAt: Date }) => ({
        id: user.id,
        name: user.name || "Unknown",
        email: user.email || "No email",
        createdAt: formatTimeAgo(user.createdAt),
      })
    );

    return NextResponse.json({
      stats: {
        totalUsers,
        totalResumes,
        activeUsers,
        premiumUsers,
      },
      recentUsers: formattedRecentUsers,
    });
  } catch (error) {
    console.error("Error fetching admin stats:", error);
    return NextResponse.json({ error: "Failed to fetch admin stats" }, { status: 500 });
  }
}

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);

  if (hours < 1) return "Hozir";
  if (hours < 24) return `${hours} soat oldin`;
  if (days < 7) return `${days} kun oldin`;
  if (days < 30) return `${Math.floor(days / 7)} hafta oldin`;
  return `${Math.floor(days / 30)} oy oldin`;
}
