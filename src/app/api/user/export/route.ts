import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";

const CHUNK_BYTES = 64 * 1024;

/** Everything the user entered or made here, as one JSON file. Never includes secrets. */
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const userId = session.user.id;
    const [profile, documents, transactions, chatMessages, mockTests, cvAnalyses] =
      await Promise.all([
        prisma.user.findUnique({
          where: { id: userId },
          select: {
            name: true,
            email: true,
            username: true,
            bio: true,
            country: true,
            phone: true,
            createdAt: true,
            plan: true,
            subscriptionEndDate: true,
            academicTokens: true,
            telegramUsername: true,
          },
        }),
        prisma.document.findMany({
          where: { userId, deletedAt: null },
          orderBy: { createdAt: "asc" },
          select: {
            title: true,
            type: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            sections: {
              orderBy: { sortOrder: "asc" },
              select: { type: true, title: true, content: true },
            },
          },
        }),
        prisma.transaction.findMany({
          where: { userId },
          orderBy: { createdAt: "asc" },
          select: { amount: true, provider: true, status: true, itemType: true, createdAt: true },
        }),
        prisma.chatMessage.findMany({
          where: { userId },
          orderBy: { createdAt: "asc" },
          select: { role: true, content: true, createdAt: true },
        }),
        prisma.mockTestSession.findMany({
          where: { userId },
          orderBy: { createdAt: "asc" },
          select: { language: true, score: true, feedbackJson: true, createdAt: true },
        }),
        prisma.atsAnalysis.findMany({
          where: { userId },
          orderBy: { createdAt: "asc" },
          select: {
            resumeText: true,
            jobDescription: true,
            overallScore: true,
            feedback: true,
            createdAt: true,
          },
        }),
      ]);

    const exportedAt = new Date().toISOString();
    const bytes = new TextEncoder().encode(
      JSON.stringify(
        { exportedAt, profile, documents, transactions, chatMessages, mockTests, cvAnalyses },
        null,
        2
      )
    );

    // Streamed, because Vercel refuses plain responses over 4.5 MB.
    let offset = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (offset >= bytes.length) return controller.close();
        controller.enqueue(bytes.slice(offset, offset + CHUNK_BYTES));
        offset += CHUNK_BYTES;
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="docnova-${exportedAt.slice(0, 10)}.json"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Data Export Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
