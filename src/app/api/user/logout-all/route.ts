import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";

/** Ends every session of the user, this one included: each token carries the old version. */
export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await prisma.user.update({
      where: { id: session.user.id },
      data: { sessionVersion: { increment: 1 } },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Logout All Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
