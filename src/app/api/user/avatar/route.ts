import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { sniffImageType } from "@/lib/image-type";
import { prisma } from "@/lib/prisma";
import { readAvatar, saveAvatar } from "@/lib/storage/avatar-store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// The settings page shrinks pictures first; Vercel itself refuses bodies over 4.5 MB.
const MAX_FILE_SIZE = 4 * 1024 * 1024;

/** The signed-in user's own picture. */
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new Response(null, { status: 401 });

  const image = await readAvatar(session.user.id).catch((error) => {
    console.error("Avatar read error:", error);
    return null;
  });
  const type = image && sniffImageType(image);
  if (!image || !type) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(image), {
    // The address changes with every upload (?v=), so the browser may keep this one.
    headers: { "Content-Type": type, "Cache-Control": "private, max-age=86400" },
  });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const file = (await req.formData()).get("avatar");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "File too large" }, { status: 400 });
    }

    const image = Buffer.from(await file.arrayBuffer());
    const type = sniffImageType(image);
    if (!type) {
      return NextResponse.json({ error: "Unsupported file type" }, { status: 400 });
    }

    await saveAvatar(session.user.id, image, type);
    const url = `/api/user/avatar?v=${Date.now()}`;
    await prisma.user.update({ where: { id: session.user.id }, data: { avatar: url } });

    return NextResponse.json({ url });
  } catch (error) {
    console.error("Avatar upload error:", error);
    return NextResponse.json({ error: "Failed to upload avatar" }, { status: 500 });
  }
}
