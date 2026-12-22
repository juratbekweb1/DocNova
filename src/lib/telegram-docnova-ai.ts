import { Bot, InlineKeyboard, Keyboard } from "grammy";
import crypto from "crypto";
import { buildAcademicDocxBuffer } from "@/lib/academic-docx-exporter";
import { prisma } from "@/lib/prisma";

const botToken = process.env.DOCNOVA_AI_BOT_TOKEN;

/**
 * Dedicated Grammy Bot instance for DocNova AI User Bot (@DocNovaAI_bot)
 */
export const docnovaAiBot = botToken ? new Bot(botToken) : null;

export interface BotWizardState {
  type:
    | "coursework"
    | "referat"
    | "bmi"
    | "presentation"
    | "essay"
    | "exam"
    | "feedback"
    | "pdf_to_word";
  step:
    | "topic"
    | "subject"
    | "length"
    | "slidesCount"
    | "confirm"
    | "editing"
    | "editing_input"
    | "feedback_input"
    | "pdf_wait";
  topic?: string;
  subject?: string;
  length?: string;
  pageCount?: string;
  slidesCount?: number;
  language?: "uz" | "ru";
  specialty?: string;
  // Academic Document Editing / Version Management fields:
  docId?: string;
  currentVersion?: number;
  action?:
    | "rewrite_custom"
    | "part_select"
    | "part_instruction"
    | "length_change"
    | "length_custom_input"
    | "idle_editing";
  selectedPart?: string;
  inProgress?: boolean;
  activeJobId?: string;
  _ts?: number;
}

/**
 * Session persistence using VerificationToken table with atomic upsert to survive serverless cold starts
 */
export async function getBotSession(telegramId: string | number): Promise<BotWizardState | null> {
  try {
    const sessKey = `tg_sess_${telegramId}`;
    // 1. Primary lookup using unique token index (O(1) atomic read)
    const record = await prisma.verificationToken.findUnique({
      where: { token: sessKey },
    });

    if (record && record.expires > new Date()) {
      const jsonStr = Buffer.from(record.identifier, "base64").toString("utf-8");
      return JSON.parse(jsonStr) as BotWizardState;
    }

    // 2. Backward compatibility fallback for legacy session rows
    const legacyRecord = await prisma.verificationToken.findFirst({
      where: {
        identifier: `tg_state_${telegramId}`,
        expires: { gt: new Date() },
      },
    });

    if (legacyRecord) {
      const jsonStr = Buffer.from(legacyRecord.token, "base64").toString("utf-8");
      return JSON.parse(jsonStr) as BotWizardState;
    }

    return null;
  } catch (err) {
    console.error("[BOT_SESSION_GET_ERR]", err);
    return null;
  }
}

export async function setBotSession(
  telegramId: string | number,
  state: BotWizardState
): Promise<void> {
  try {
    const sessKey = `tg_sess_${telegramId}`;
    const base64Json = Buffer.from(JSON.stringify({ ...state, _ts: Date.now() })).toString(
      "base64"
    );
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Atomic PostgreSQL UPSERT on unique token: eliminates race conditions of deleteMany + create!
    await prisma.verificationToken.upsert({
      where: { token: sessKey },
      update: {
        identifier: base64Json,
        expires,
      },
      create: {
        token: sessKey,
        identifier: base64Json,
        expires,
      },
    });
  } catch (err) {
    console.error("[BOT_SESSION_SET_ERR]", err);
  }
}

export async function clearBotSession(telegramId: string | number): Promise<void> {
  try {
    const sessKey = `tg_sess_${telegramId}`;
    await prisma.verificationToken.deleteMany({
      where: {
        OR: [{ token: sessKey }, { identifier: `tg_state_${telegramId}` }],
      },
    });
  } catch (err) {
    console.error("[BOT_SESSION_CLEAR_ERR]", err);
  }
}

/**
 * Account linking token generation
 */
export async function createTelegramLinkToken(
  telegramId: string | number,
  username?: string
): Promise<string> {
  const id = `tg_link_${telegramId}`;
  const token = crypto.randomBytes(24).toString("hex");
  const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

  await prisma.verificationToken.deleteMany({
    where: { identifier: id },
  });

  await prisma.verificationToken.create({
    data: {
      identifier: id,
      token,
      expires,
    },
  });

  const rawUrl = process.env.NEXT_PUBLIC_APP_URL || "";
  const baseUrl = rawUrl.includes("localhost") ? "http://localhost:3000" : "https://www.docnova.uz";
  return `${baseUrl}/telegram/connect?token=${token}&tg_id=${telegramId}${username ? `&username=${encodeURIComponent(username)}` : ""}`;
}

/**
 * Get linked DocNova user for a Telegram user ID
 */
export async function getLinkedUser(telegramId: string | number) {
  try {
    // A closed account is not served here either.
    return await prisma.user.findFirst({
      where: { telegramId: telegramId.toString(), deletedAt: null },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        plan: true,
        planId: true,
        aiUsageCount: true,
        dailyAiCount: true,
        subscriptionEndDate: true,
        isTelegramLinked: true,
      },
    });
  } catch (err) {
    console.error("[GET_LINKED_USER_ERR]", err);
    return null;
  }
}

/**
 * Keyboards for DocNova AI Bot
 */
export function getMainReplyKeyboard() {
  return new Keyboard()
    .text("🎓 Talabalar uchun")
    .text("📄 PDF → Word (.docx)")
    .row()
    .text("💎 Tarif va limitlar")
    .text("👤 Mening akkauntim")
    .row()
    .text("💬 Fikr bildirish")
    .text("🌐 DocNova sayti")
    .text("❓ Yordam")
    .resized();
}

export function getStudentInlineMenu() {
  return new InlineKeyboard()
    .text("📘 Kurs ishi", "wiz_coursework")
    .text("📑 Referat / Mustaqil ish", "wiz_referat")
    .row()
    .text("🎓 BMI / Diplom ishi", "wiz_bmi")
    .text("📊 Taqdimot (Slaydlar)", "wiz_presentation")
    .row()
    .text("✍️ Insho / Esse", "wiz_essay")
    .text("📝 Imtihon biletlari", "wiz_exam")
    .row()
    .text("📄 PDF → Word (.docx)", "wiz_pdf_to_word")
    .text("💬 Fikr bildirish", "wiz_feedback")
    .row()
    .text("❌ Bekor qilish", "wiz_cancel");
}

/**
 * Keyboard for selecting initial page count (15, 25, 50, 100, 200, 300 or custom)
 */
export function getInitialPageCountKeyboard(prefix: "cw_pages" | "ref_pages" | "bmi_pages") {
  return new InlineKeyboard()
    .text("📄 15 bet", `${prefix}:15`)
    .text("📄 25 bet", `${prefix}:25`)
    .text("📄 50 bet", `${prefix}:50`)
    .row()
    .text("📄 100 bet", `${prefix}:100`)
    .text("📄 200 bet", `${prefix}:200`)
    .text("📄 300 bet", `${prefix}:300`)
    .row()
    .text("❌ Bekor qilish", "wiz_cancel");
}

/**
 * Section 9.A: Post-generation academic document editing keyboard
 */
export function getDocumentEditKeyboard(params: { version: number; hasPrevVersion: boolean }) {
  const kb = new InlineKeyboard()
    .text("✅ Ma’qul, yakunlash", "ed_done")
    .row()
    .text("✍️ Boshqacharoq yozib ber", "ed_rewrite")
    .text("🔄 Qaytadan yaratish", "ed_regen")
    .row()
    .text("📝 Faqat tanlangan qismini o‘zgartirish", "ed_part")
    .row()
    .text("📏 Hajmini o‘zgartirish", "ed_length")
    .text("🎓 Akademik uslubni yaxshilash", "ed_style")
    .row()
    .text("➕ Mazmunini kengaytirish", "ed_expand")
    .text("➖ Qisqartirish", "ed_shorten");

  if (params.hasPrevVersion && params.version > 1) {
    kb.row().text(`⏪ Avvalgi versiyaga qaytish (v${params.version - 1})`, "ed_revert");
  }

  return kb;
}

/**
 * Section 9.B: Quick options for "Boshqacharoq yozib ber"
 */
export function getRewriteOptionsKeyboard() {
  return new InlineKeyboard()
    .text("💡 Sodda va tushunarliroq", "rw_simple")
    .text("🏛 Ilmiy va akademik uslub", "rw_academic")
    .row()
    .text("📖 Matnni batafsilroq qil", "rw_detailed")
    .text("📊 Misol va tahlil ko'paytir", "rw_examples")
    .row()
    .text("🎯 Kirish qismini o'zgartir", "rw_intro")
    .text("🧹 Takrorlarni olib tashla", "rw_notemp")
    .row()
    .text("🔬 Chuqurroq tahlil qil", "rw_deep")
    .text("🎓 O‘qituvchi talabiga mosla", "rw_teacher")
    .row()
    .text("⬅️ Orqaga", "ed_menu");
}

/**
 * Section 9.D: Sections list for "Faqat tanlangan qismini o'zgartirish"
 */
export function getPartSelectionKeyboard(availableParts?: string[]) {
  const kb = new InlineKeyboard();

  const allParts = [
    { key: "titul", label: "📄 Titul / Muqova" },
    { key: "mundarija", label: "📑 Mundarija / Reja" },
    { key: "kirish", label: "🎯 Kirish qismi" },
    { key: "bob1", label: "1️⃣ 1-bob (Nazariy)" },
    { key: "bob2", label: "2️⃣ 2-bob (Amaliy / Tahlil)" },
    { key: "bob3", label: "3️⃣ 3-bob (Tavsiyalar)" },
    { key: "xulosa", label: "🏁 Xulosa va tavsiyalar" },
    { key: "adabiyot", label: "📚 Foydalanilgan adabiyotlar" },
  ];

  const filtered =
    availableParts && availableParts.length > 0
      ? allParts.filter((p) => availableParts.includes(p.key))
      : allParts;

  for (let i = 0; i < filtered.length; i += 2) {
    if (i + 1 < filtered.length) {
      kb.text(filtered[i].label, `prt_${filtered[i].key}`).text(
        filtered[i + 1].label,
        `prt_${filtered[i + 1].key}`
      );
    } else {
      kb.text(filtered[i].label, `prt_${filtered[i].key}`);
    }
    kb.row();
  }

  kb.text("⬅️ Orqaga", "ed_menu");
  return kb;
}

/**
 * Section 9.D: Suggested edits for a specific section
 */
export function getPartEditOptionsKeyboard(_partKey?: string, _partLabel?: string) {
  return new InlineKeyboard()
    .text("📊 Jadval va tahlil qo'shish", "prtop_stats")
    .text("📖 Mazmunini kengaytirish", "prtop_expand")
    .row()
    .text("🎯 Ilmiy asoslarini kuchaytirish", "prtop_academic")
    .text("🧹 Qisqartirish va tozalash", "prtop_condense")
    .row()
    .text("⬅️ Bo'limlar ro'yxatiga qaytish", "ed_part");
}

/**
 * Section 9.E: Length options for "Hajmini o'zgartirish"
 */
export function getLengthOptionsKeyboard() {
  return new InlineKeyboard()
    .text("➕ Hajmni 2 barobar kengaytirish", "len_expand_2x")
    .row()
    .text("➖ Hajmni 2 barobar qisqartirish", "len_shorten_2x")
    .row()
    .text("📄 10-15 bet", "len_10_15")
    .text("📄 20-25 bet", "len_20_25")
    .row()
    .text("📄 50 bet", "len_50")
    .text("📄 100 bet", "len_100")
    .row()
    .text("📄 200 bet", "len_200")
    .text("📄 300 bet", "len_300")
    .row()
    .text("✏️ Xohlagan bet sonini kiritish (1-500)", "len_custom")
    .row()
    .text("⬅️ Orqaga", "ed_menu");
}

/**
 * Section 9.C: Confirmation for "Qaytadan yaratish"
 */
export function getRegenConfirmKeyboard() {
  return new InlineKeyboard()
    .text("🔄 Ha, qaytadan yaratilsin", "ed_regen_confirm")
    .row()
    .text("⬅️ Orqaga", "ed_menu");
}

/** Builds a real Word (.docx) file with the same GOST layout as the site's academic works. */
export function generateWordDocumentBuffer(params: {
  title: string;
  bodyContent: string;
  subject?: string;
}): Promise<Buffer> {
  return buildAcademicDocxBuffer({
    markdown: params.bodyContent,
    title: params.title,
    subject: params.subject,
  });
}

/** Works saved before the bot made .docx files still carry an old .doc name. */
export const docxFileName = (name?: string) =>
  name ? name.replace(/\.docx?$/i, "") + ".docx" : "Hujjat.docx";
