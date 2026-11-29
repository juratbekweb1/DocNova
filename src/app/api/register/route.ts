import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { registerRateLimiter } from "@/lib/security/rate-limiter";

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResponse = registerRateLimiter.middleware(request);
    if (rateLimitResponse) {
      return rateLimitResponse;
    }

    const { email, name, password, referralCode } = await request.json();

    if (!email || !name || !password) {
      return NextResponse.json(
        { error: "Email, name, and password are required" },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json({ error: "User with this email already exists" }, { status: 400 });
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
    console.error("Registration error:", error);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
