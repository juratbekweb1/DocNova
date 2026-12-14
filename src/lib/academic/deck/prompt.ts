/**
 * Prompts for the two-step deck generator: first an outline of the whole
 * deck (titles, sections, which visual each slide gets), then the full
 * content of the slides in small batches that run in parallel.
 */

export type SlideVisual =
  "chart" | "table" | "steps" | "photo" | "cards" | "stats" | "timeline" | "compare" | "pyramid";

export interface OutlineSlide {
  n: number;
  type: "title" | "section" | "content" | "conclusion";
  sectionLabel: string;
  title: string;
  focus: string;
  visual: SlideVisual;
}

const LANGUAGE_NAMES: Record<string, string> = {
  uz: "o‘zbek tili (lotin yozuvi)",
  "uz-cyrl": "o‘zbek tili (kirill yozuvi)",
  ru: "rus tili",
  en: "ingliz tili",
};

export function languageName(language: string): string {
  return LANGUAGE_NAMES[language] ?? LANGUAGE_NAMES.uz;
}

const TYPE_NAMES: Record<string, string> = {
  coursework: "kurs ishi himoyasi",
  diplom: "diplom (BMI) himoyasi",
  referat: "referat / mustaqil ish taqdimoti",
  exam: "imtihon / seminar taqdimoti",
  mock: "til va test taqdimoti",
  defense: "ilmiy ish himoyasi",
};

export interface DeckPromptInput {
  topic: string;
  count: number;
  language: string;
  presentationType: string;
  sourceText?: string;
}

function header(input: DeckPromptInput): string {
  const source = input.sourceText?.trim()
    ? `\nTALABANING O‘Z MATNI (asosiy manba, undagi faktlarga tayaning):\n"""${input.sourceText.slice(0, 3000)}"""\n`
    : "";
  return `MAVZU: «${input.topic}»
TAQDIMOT TURI: ${TYPE_NAMES[input.presentationType] ?? TYPE_NAMES.defense}
SLAYDLAR SONI: ${input.count}
TIL: barcha matn ${languageName(input.language)}da yozilsin (imageQuery bundan mustasno — u ingliz tilida).${source}`;
}

export function buildOutlinePrompt(input: DeckPromptInput): string {
  const { count } = input;
  const sections = count >= 14 ? "3–4 ta" : count >= 9 ? "2–3 ta" : "1–2 ta";
  return `Siz OTM talabalari uchun ilmiy himoya taqdimotlarining tuzilmasini rejalashtiruvchi ekspertsiz.
${header(input)}

VAZIFA: ${count} ta slayddan iborat taqdimot REJASINI tuzing (matnning o‘zi keyinroq yoziladi).

TUZILMA QOIDALARI:
- 1-slayd: type "title" (titul): mavzu nomi, sectionLabel — ilmiy yo‘nalish (masalan "Ilmiy-tadqiqot metodologiyasi").
${count >= 3 ? `- 2-slayd: type "content" — dolzarblik, maqsad va vazifalar (visual "chart").` : ""}
${count >= 2 ? `- Oxirgi (${count}-) slayd: type "conclusion" — xulosa va tavsiyalar (visual "cards").` : ""}
- Taqdimot ${sections} bo‘limga (bobga) bo‘linsin. ${count >= 9 ? `Har bo‘lim boshida bitta type "section" slayd bo‘lsin (sectionLabel: "I BO‘LIM | BO‘LIM NOMI" kabi, visual "photo").` : "Section slaydlari shart emas."}
- Qolganlari type "content". Ularning sectionLabel qiymati — o‘zi tegishli bo‘lim nomi (masalan "I. Nazariy-metodologik asoslar").
- "visual" — content slaydning asosiy ko‘rgazmasi. Taqsimot (taxminan):
  • "chart" — 25–30% (raqamli taqqoslash, dinamika, ulush, profil bo‘lsa);
  • "photo" — 20–25% (tavsif, obyekt yoki jarayonning ko‘rinishi — rasm slayd mazmunini tushuntirsin);
  • "stats" — 10% (3–4 ta asosiy raqam: foiz, soni, o‘sish);
  • "timeline" — 5–10% (tarix, rivojlanish yillari, davrlar — faqat mavzuda shunday ketma-ketlik bo‘lsa);
  • "compare" — 5–10% (ikki yondashuv, "an’anaviy va zamonaviy", afzallik va kamchilik);
  • "table" — 5–10% (tasnif, usullar jadvali);
  • "steps" — 5–10% (algoritm, bosqichlar ketma-ketligi);
  • "pyramid" — ko‘pi bilan 1 ta (ierarxiya, darajalar, model qatlamlari);
  • "cards" — qolgani.
  Visual mazmunga mos tanlansin. Ketma-ket ikkita slaydda bir xil visual bo‘lmasin.
- Har sarlavha qisqa va aniq (5–10 so‘z), mavzuga 100% bog‘langan, takrorlanmasin.
- "focus" — shu slaydda nima yoritilishini 1 jumlada yozing.

JAVOB FAQAT JSON:
{"slides":[{"n":1,"type":"title","sectionLabel":"...","title":"...","focus":"...","visual":"photo"}]}`;
}

export function buildSlidesPrompt(
  input: DeckPromptInput,
  outline: OutlineSlide[],
  batch: OutlineSlide[]
): string {
  const plan = outline
    .map((s) => `${s.n}. [${s.type}${s.type === "content" ? `/${s.visual}` : ""}] ${s.title}`)
    .join("\n");
  const wanted = batch
    .map(
      (s) =>
        `- ${s.n}-slayd: type "${s.type}", visual "${s.visual}", sectionLabel "${s.sectionLabel}", sarlavha "${s.title}". Mazmun: ${s.focus}`
    )
    .join("\n");

  return `Siz OTM talabalari uchun ilmiy taqdimot slaydlarini yozuvchi tajribali ilmiy maslahatchisiz.
${header(input)}

BUTUN TAQDIMOT REJASI (kontekst uchun):
${plan}

ENDI FAQAT QUYIDAGI SLAYDLARNI TO‘LIQ YOZING:
${wanted}

HAR SLAYD UCHUN MAYDONLAR:
- "n", "type", "sectionLabel", "title" — rejadagidek.
- "subtitle": content slaydda sarlavha ostidagi 1 jumlalik izoh (max 120 belgi). Titulda — 1–2 jumlalik tavsif (max 180 belgi).
- "cards": kartochkalar. Har biri {"heading": "qisqa sarlavha (max 6 so‘z)", "points": ["...", "..."]}.
  • Har point — 1 jumla, max 110 belgi. Iloji bo‘lsa "Atama: izoh" ko‘rinishida (atama qalin chiqadi).
  • content + chart/photo: 3 ta kartochka, har birida 2–3 point.
  • content + table: 3 ta kartochka, har birida 1 point (jadvalni to‘ldiruvchi mezonlar).
  • content + steps: 2 ta kartochka, har birida 2 point.
  • content + cards: 3–4 ta kartochka, har birida 2–3 point.
  • section: 5 ta kartochka (2 tasi kattaroq: 2–3 point; 3 tasi kichik: 1 point).
  • conclusion: 4 ta kartochka: 3 tasi "1. ...", "2. ...", "3. ..." xulosalar (1 tadan uzunroq point, max 160 belgi), 4-si amaliy tavsiyalar (2–3 point).
  • title: kartochka kerak emas.
- "chart" (faqat visual "chart" bo‘lsa): {"type": "bar"|"line"|"stacked"|"pie"|"radar", "title": "...", "caption": "birlik va izoh", "labels": [3–7 ta qisqa nom, max 22 belgi], "series": [{"name": "...", "values": [sonlar]}], "unit": "%" yoki ""}.
  • bar — taqqoslash (1–2 seriya; ikki seriya bo‘lsa "an’anaviy" va "taklif etilgan/zamonaviy"); line — yillar/bosqichlar dinamikasi; stacked — tarkib ulushlari (har ustun yig‘indisi 100); pie — 3–6 bo‘lakli ulush (yig‘indi 100); radar — 5–7 ko‘rsatkichli profil (2 seriya).
  • Qiymatlar mavzuga mos, real manbalar va ilmiy adabiyotdagi ma’lumotlarga yaqin, ichki mantiqan izchil bo‘lsin. Caption’da manba yoki hisob asosini qisqa yozing.
- "table" (faqat visual "table" bo‘lsa): {"headers": [3–4 ta ustun], "rows": [4–5 qator, har katak max 60 belgi]}.
- "steps" (faqat visual "steps" bo‘lsa): 4 ta {"heading": "bosqich nomi", "points": ["1 qisqa jumla"]}.
- "stats" (faqat visual "stats" bo‘lsa): 3–4 ta {"value": "85%" yoki "2,4 mln" (max 8 belgi), "label": "nimani o‘lchaydi (max 50 belgi)", "note": "manba yoki yil (max 70 belgi)"}. Raqamlar real manbalarga yaqin bo‘lsin. Bunda "cards" — 2–3 ta, har birida 1–2 point (raqamlarning izohi).
- "timeline" (faqat visual "timeline" bo‘lsa): 4–6 ta {"when": "1956" yoki "I bosqich" (max 12 belgi), "title": "voqea (max 5 so‘z)", "text": "1 qisqa jumla (max 90 belgi)"}, vaqt tartibida. "cards" kerak emas.
- "compare" (faqat visual "compare" bo‘lsa): {"left": {"heading": "1-yondashuv", "points": [3–4 point]}, "right": {"heading": "2-yondashuv", "points": [3–4 point]}}; ikki tomon pointlari bir-biriga mos (bir xil mezon bo‘yicha). "cards" kerak emas.
- "pyramid" (faqat visual "pyramid" bo‘lsa): 3–5 daraja, yuqoridan (eng tor, eng oliy) pastga (eng keng, asos): {"heading": "daraja nomi (max 4 so‘z)", "points": ["1 qisqa jumla, max 90 belgi"]}. "cards" kerak emas.
- "callout": ko‘k ramkali muhim blok {"title": "...", "text": "...", "note": "..."}.
  • content slaydlarning taxminan yarmida bo‘lsin (chart, photo, steps slaydlarida ko‘proq). Mavzu aniq fanga oid bo‘lsa text — formula yoki model (masalan "E = (A + B) / C"), gumanitar mavzuda — asosiy xulosa yoki ta’rif (max 120 belgi). note — manba yoki izoh.
  • title slaydda: {"text": "tadqiqot bazasi yoki asosiy g‘oya (1 jumla)"}.
  • conclusion slaydda: {"title": "", "text": "Asosiy adabiyotlar: 1) Muallif. Nomi; 2) ...; 3) ..." (3–5 ta haqiqiy manba)}.
- "speakerNotes": talaba komissiya oldida shu slaydda aytadigan 4–6 jumlalik ravon nutq.
- "imageQuery": INGLIZ TILIDA 2–4 so‘z, aynan shu slayd mazmunini ko‘rsatadigan, suratga olish mumkin bo‘lgan aniq obyekt/joy/jarayon (masalan "athlete treadmill laboratory"). Eng aniq so‘z (joy nomi yoki asosiy obyekt) birinchi turadi: "Bukhara old city madrasa", "server room cybersecurity". Har slaydda boshqacha bo‘lsin. Mavhum so‘zlar yozmang.

QOIDALAR:
- Faqat «${input.topic}» mavzusi haqida yozing, umumiy gaplar va takrorlardan qoching.
- Matn ixcham bo‘lsin: slaydga sig‘ishi kerak. Belgilangan uzunliklardan oshmang.
- Hech qanday markdown (**, #) ishlatmang.

JAVOB FAQAT JSON: {"slides":[{...}, ...]} — aynan ${batch.length} ta slayd, n tartibida.`;
}

/** Fallback outline when the outline call fails: a sensible fixed structure. */
export function fallbackOutline(topic: string, count: number): OutlineSlide[] {
  const visuals: SlideVisual[] = [
    "chart",
    "photo",
    "stats",
    "table",
    "chart",
    "compare",
    "photo",
    "steps",
    "chart",
    "cards",
  ];
  return Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    if (n === 1) {
      return {
        n,
        type: "title",
        sectionLabel: "Ilmiy taqdimot",
        title: topic,
        focus: "Mavzu va tadqiqot yo‘nalishi",
        visual: "photo",
      };
    }
    if (n === count) {
      return {
        n,
        type: "conclusion",
        sectionLabel: "Xulosa",
        title: "Xulosa va tavsiyalar",
        focus: "Asosiy natijalar va amaliy takliflar",
        visual: "cards",
      };
    }
    return {
      n,
      type: "content",
      sectionLabel: "Asosiy qism",
      title:
        n === 2 ? "Mavzuning dolzarbligi, maqsadi va vazifalari" : `«${topic}»: ${n - 1}-masala`,
      focus:
        n === 2
          ? "Dolzarblik, ob’ekt, predmet, maqsad va vazifalar"
          : "Mavzuning navbatdagi muhim jihati",
      visual: n === 2 ? "chart" : visuals[(n - 3) % visuals.length],
    };
  });
}

const VISUALS: SlideVisual[] = [
  "chart",
  "table",
  "steps",
  "photo",
  "cards",
  "stats",
  "timeline",
  "compare",
  "pyramid",
];

/** The slide list of an AI reply: {"slides": [...]} or a bare [...] array. */
export function slidesOf(raw: unknown): unknown[] | null {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object" && Array.isArray((raw as { slides?: unknown }).slides)) {
    return (raw as { slides: unknown[] }).slides;
  }
  return null;
}

/** Cleans the AI's outline; returns null when it is unusable. */
export function normalizeOutline(
  raw: unknown,
  count: number,
  topic: string
): OutlineSlide[] | null {
  const list = slidesOf(raw);
  if (!list || list.length < Math.min(count, 2)) return null;
  const base = fallbackOutline(topic, count);
  return base.map((fallback, i) => {
    const r = list[i];
    if (!r || typeof r !== "object") return fallback;
    const o = r as Record<string, unknown>;
    const str = (v: unknown, max: number) =>
      typeof v === "string" && v.trim() ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";
    let type =
      (["title", "section", "content", "conclusion"] as const).find((t) => t === o.type) ??
      "content";
    if (i === 0) type = "title";
    else if (i === count - 1 && count > 2) type = "conclusion";
    else if (type === "title" || type === "conclusion") type = "content";
    const visual = VISUALS.find((v) => v === o.visual) ?? fallback.visual;
    return {
      n: i + 1,
      type,
      sectionLabel: str(o.sectionLabel, 70) || fallback.sectionLabel,
      title: str(o.title, 110) || fallback.title,
      focus: str(o.focus, 240) || fallback.focus,
      visual:
        type === "content" ? visual : type === "section" || type === "title" ? "photo" : "cards",
    };
  });
}
