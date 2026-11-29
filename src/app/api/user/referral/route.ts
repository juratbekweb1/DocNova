import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        username: true,
        academicTokens: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const refCode = user.username || user.id;
    const origin = process.env.NEXTAUTH_URL || "https://www.docnova.uz";
    const referralUrl = `${origin}/register?ref=${refCode}`;

    return NextResponse.json({
      success: true,
      referralCode: refCode,
      referralUrl,
      tokens: user.academicTokens,
    });
  } catch (error) {
    console.error("Referral API error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
