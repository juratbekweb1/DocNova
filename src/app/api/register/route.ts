import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { registerRateLimiter } from "@/lib/security/rate-limiter";
import { z } from "zod";

const registerSchema = z.object({
  email: z.string().trim().email("To'g'ri email manzil kiriting").max(254),
  name: z.string().trim().min(2, "Ism kamida 2 ta belgidan iborat bo'lsin").max(120),
  password: z
    .string()
    .min(8, "Parol kamida 8 ta belgidan iborat bo'lsin")
    .max(128, "Parol juda uzun"),
  phone: z.string().max(32).optional(),
  referralCode: z.string().max(100).optional(),
});

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResponse = await registerRateLimiter.middlewareAsync(request);
    if (rateLimitResponse) {
      return rateLimitResponse;
    }

    const parsed = registerSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Ma'lumotlar noto'g'ri kiritilgan" },
        { status: 400 }
      );
    }
    // Login lower-cases the email before lookup, so it must be stored the same way.
    const email = parsed.data.email.trim().toLowerCase();
    const name = parsed.data.name.trim();
    const { password, referralCode } = parsed.data;
    const phone = parsed.data.phone?.trim() || null;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { passwordHash: true, deletedAt: true },
    });

    if (existingUser) {
      return NextResponse.json(
        {
          error: existingUser.deletedAt
            ? "Bu hisob yopilgan. Savolingiz bo'lsa, yordam xizmatiga yozing."
            : existingUser.passwordHash
              ? "Bu email bilan hisob allaqachon mavjud. Qaytadan ro'yxatdan o'tish shart emas — “Kirish” sahifasidan kiring."
              : "Bu email bilan hisob allaqachon mavjud. Qaytadan ro'yxatdan o'tish shart emas — “Google orqali davom etish” tugmasini bosing.",
        },
        { status: 400 }
      );
    }

    // Check optional referral
    let referrer = null;
    if (referralCode && typeof referralCode === "string") {
      try {
        referrer = await prisma.user.findFirst({
          where: {
            OR: [{ id: referralCode.trim() }, { username: referralCode.trim() }],
          },
          select: { id: true },
        });
      } catch (e) {
        console.warn("Referral lookup failed non-fatally:", e);
      }
    }

    // Hash password with high cost factor for premium security
    const hashedPassword = await bcrypt.hash(password, 12);

    // Initial tokens: 3 by default + 1 extra bonus if invited via referral!
    const initialTokens = referrer ? 4 : 3;

    // Create user and a default Personal Organization
    const user = await prisma.user.create({
      data: {
        email,
        name,
        phone,
        passwordHash: hashedPassword,
        academicTokens: initialTokens,
        organizations: {
          create: {
            role: "OWNER",
            organization: {
              create: {
                name: `${name}'s Personal Workspace`,
                slug: `personal-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
              },
            },
          },
        },
      },
      select: {
        id: true,
        email: true,
        name: true,
      },
    });

    // Award bonus token to referring user
    if (referrer) {
      try {
        await prisma.user.update({
          where: { id: referrer.id },
          data: { academicTokens: { increment: 1 } },
        });
      } catch (err) {
        console.error("Referrer bonus increment error:", err);
      }
    }

    return NextResponse.json({ message: "User created successfully", user }, { status: 201 });
  } catch (error) {
    // Two concurrent sign-ups with the same email: the unique index wins the race.
    if ((error as { code?: string })?.code === "P2002") {
      return NextResponse.json(
        { error: "Bu email bilan hisob allaqachon mavjud" },
        { status: 400 }
      );
    }
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Xatolik yuz berdi. Qaytadan urinib ko'ring." },
      { status: 500 }
    );
  }
}
