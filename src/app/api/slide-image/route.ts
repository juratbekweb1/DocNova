import { NextRequest, NextResponse } from "next/server";
import { isAllowedImageUrl } from "@/lib/academic/slide-images";

/**
 * Same-origin proxy for slide photos, so the PDF/PPTX export can read their
 * pixels (a cross-origin image would taint the canvas). Only whitelisted
 * photo hosts are fetched.
 */
const MAX_BYTES = 8 * 1024 * 1024;

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url") ?? "";
  if (!isAllowedImageUrl(url)) {
    return NextResponse.json({ error: "Ruxsat etilmagan manzil" }, { status: 400 });
  }

  try {
    const upstream = await fetch(url, {
      headers: { "User-Agent": "DocNovaSlides/1.0 (https://www.docnova.uz)" },
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    const type = upstream.headers.get("content-type") ?? "";
    if (!upstream.ok || !/^image\/(jpeg|png|webp)/.test(type)) {
      return NextResponse.json({ error: "Rasm topilmadi" }, { status: 404 });
    }
    const declared = Number(upstream.headers.get("content-length") ?? 0);
    if (declared > MAX_BYTES) {
      return NextResponse.json({ error: "Rasm juda katta" }, { status: 413 });
    }
    const body = await upstream.arrayBuffer();
    if (body.byteLength > MAX_BYTES) {
      return NextResponse.json({ error: "Rasm juda katta" }, { status: 413 });
    }
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=86400, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Rasm yuklanmadi" }, { status: 502 });
  }
}
