import { after, NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PasswordResetService } from "@/core/auth/password-reset-service";
import { PrismaPasswordResetRepository } from "@/core/auth/prisma-password-reset-repository";
import { appUrl } from "@/lib/app-url";
import { isEmailConfigured, sendPasswordResetEmail } from "@/lib/email";
import { passwordResetRateLimiter } from "@/lib/security/rate-limiter";

export const dynamic = "force-dynamic";

const forgotSchema = z.object({
  email: z.string().email("Yaroqli email manzilini kiriting"),
});

const passwordResetService = new PasswordResetService(new PrismaPasswordResetRepository());

export async function POST(req: NextRequest) {
  const limited = await passwordResetRateLimiter.middlewareAsync(req);
  if (limited) return limited;

  try {
    const body = await req.json().catch(() => ({}));
    const parsed = forgotSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Yaroqli email manzilini kiriting." }, { status: 400 });
    }

    // Say so instead of promising an email that cannot come.
    if (!isEmailConfigured()) {
      return NextResponse.json(
        { error: "Hozircha xat yuborib bo'lmayapti. Google yoki Telegram orqali kiring." },
        { status: 503 }
      );
    }

    // After the answer: its timing must not show whether the account exists.
    after(async () => {
      try {
        const reset = await passwordResetService.requestReset(parsed.data.email);
        if (reset) {
          await sendPasswordResetEmail(reset.email, `${appUrl()}/reset-password/${reset.token}`);
        }
      } catch (error) {
        console.error("[Forgot Password API] Email not sent:", error);
      }
    });

    return NextResponse.json({
      success: true,
      message: "Agar ushbu email bilan hisob mavjud bo'lsa, parolni tiklash havolasi yuboriladi.",
    });
  } catch (error) {
    console.error("[Forgot Password API] Error:", error);
    return NextResponse.json(
      { error: "Parolni tiklash so'rovini qayta ishlashda xatolik yuz berdi." },
      { status: 500 }
    );
  }
}
