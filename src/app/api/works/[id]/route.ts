import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { getWork, removeWork } from "@/lib/saved-works";

type Context = { params: Promise<{ id: string }> };

const NOT_FOUND = { error: "Bunday ish topilmadi." };
const SIGN_IN = { error: "Avval tizimga kiring.", requireLogin: true };

/** One saved work of the signed-in user, with its text or slides. */
export async function GET(_request: Request, { params }: Context) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json(SIGN_IN, { status: 401 });

  const work = await getWork(session.user.id, (await params).id);
  if (!work) return NextResponse.json(NOT_FOUND, { status: 404 });
  return NextResponse.json({ work }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function DELETE(_request: Request, { params }: Context) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json(SIGN_IN, { status: 401 });

  const removed = await removeWork(session.user.id, (await params).id);
  if (!removed) return NextResponse.json(NOT_FOUND, { status: 404 });
  return NextResponse.json({ success: true });
}
