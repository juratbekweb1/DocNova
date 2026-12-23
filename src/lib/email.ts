import type { MailService } from "@/core/auth/mail-service";

// The address must be on the domain verified at Resend.
const DEFAULT_FROM = "DocNova <noreply@mail.docnova.uz>";

export const isEmailConfigured = () => Boolean(process.env.RESEND_API_KEY?.trim());

async function sendEmail(message: { to: string; subject: string; html: string; text: string }) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY?.trim()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM?.trim() || DEFAULT_FROM,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    const reason = await res.text().catch(() => "");
    throw new Error(`Resend answered ${res.status}: ${reason.slice(0, 300)}`);
  }
}

export const sendPasswordResetEmail: MailService["sendPasswordResetEmail"] = (to, resetLink) =>
  sendEmail({
    to,
    subject: "DocNova: parolni tiklash",
    text: [
      "Assalomu alaykum!",
      "",
      "DocNova hisobingiz uchun yangi parol o‘rnatish havolasi:",
      resetLink,
      "",
      "Havola 15 daqiqa ishlaydi. Buni siz so‘ramagan bo‘lsangiz, xatga e’tibor bermang: parolingiz o‘zgarmaydi.",
    ].join("\n"),
    html: `<!doctype html>
<html lang="uz">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:32px 16px;background:#0a0c16;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#12151f;border:1px solid #262b3d;border-radius:16px;">
<tr><td style="padding:32px;color:#f3f1ec;">
<p style="margin:0 0 24px;font-size:20px;font-weight:bold;">DocNova</p>
<h1 style="margin:0 0 12px;font-size:22px;">Yangi parol o‘rnating</h1>
<p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#b6bbca;">DocNova hisobingiz parolini tiklash so‘raldi. Davom etish uchun tugmani bosing.</p>
<a href="${resetLink}" style="display:inline-block;padding:14px 28px;background:#5b7ff5;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;border-radius:12px;">Yangi parol o‘rnatish</a>
<p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#8b91a5;">Havola 15 daqiqa ishlaydi. Buni siz so‘ramagan bo‘lsangiz, xatga e’tibor bermang: parolingiz o‘zgarmaydi.</p>
<p style="margin:16px 0 0;font-size:12px;line-height:1.6;color:#8b91a5;word-break:break-all;">Tugma ishlamasa, shu manzilni oching:<br><a href="${resetLink}" style="color:#8ea6ff;">${resetLink}</a></p>
</td></tr></table>
</td></tr></table>
</body>
</html>`,
  });
