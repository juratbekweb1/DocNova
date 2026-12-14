// @vitest-environment node
import { readFileSync, writeFileSync } from "node:fs";
import PptxGenJS from "pptxgenjs";
import { describe, expect, it } from "vitest";
import { layoutSlide, measureLines, SLIDE_H, SLIDE_W, textHeight, type Prim } from "./layout";
import { cardsToText, normalizeSlide, textToCards } from "./normalize";
import { writeDeck } from "./render-pptx";
import { deckTheme } from "./theme";
import type { SlideItem } from "./types";

const RAW_SAMPLE: unknown[] = [
  {
    type: "title",
    title: "Sportda saralash, modellashtirish va bashorat qilishning ilmiy-tadqiqot usullari",
    subtitle:
      "Morfofunksional diagnostika, sport genetikasi, matematik modellashtirish hamda mashinali o‘rganish asosida iqtidorli sportchilarni aniqlash tizimi",
    sectionLabel: "Ilmiy-tadqiqot metodologiyasi",
    callout: {
      text: "Kompleks sport laboratoriyasi: VO2max spiroergometriya, optik 3D harakat tahlili (MoCap) va real vaqtdagi telemetriya",
    },
    imageQuery: "athlete treadmill laboratory",
  },
  {
    type: "content",
    sectionLabel: "I. Nazariy-metodologik asoslar",
    title: "Tadqiqotning dolzarbligi, maqsadi va vazifalari",
    subtitle: "Zamonaviy sportda empirik tajribadan dalillarga asoslangan ilmiy boshqaruvga o‘tish",
    cards: [
      {
        heading: "Muammoning dolzarbligi",
        points: [
          "Raqobat zichligi: Xalqaro arenada g‘alaba farqi 0,1–0,5% gacha qisqargan.",
          "Empirik xatolik: Sub’ektiv saralashda istiqbolli yoshlarning 45–55% yo‘qotiladi.",
          "Biologik himoya: Ilmiy nazoratsiz yuklama erta charchoq va jarohatga olib keladi.",
        ],
      },
      {
        heading: "Tadqiqot ob’ekti, predmeti va maqsadi",
        points: [
          "Ob’ekt: Sportchilarning ko‘p yillik tayyorgarlik va musobaqa faoliyati tizimi.",
          "Predmet: Saralash, modellashtirish va prognozlashning miqdoriy-matematik metodlari.",
          "Maqsad: Individual salohiyatni maksimal ro‘yobga chiqarish va pik natijani bashoratlash.",
        ],
      },
      {
        heading: "Asosiy ilmiy vazifalar",
        points: [
          "Morfofunksional, genetik va psixofiziologik mezonlarni standartlashtirish;",
          "Etalon va matematik (Banister, PCA) modellarni qurish hamda verifikatsiyalash;",
          "Longitudinal va ML-prognoz algoritmlarini amaliyotga integratsiya qilish.",
        ],
      },
    ],
    chart: {
      type: "bar",
      title: "Empirik va ilmiy-tizimli yondashuv samaradorligi",
      caption:
        "Qiyosiy ko‘rsatkichlar (% hisobida, n = 12 sport turi bo‘yicha umumlashtirilgan model)",
      labels: [
        "Saralash aniqligi",
        "Prognoz ishonchliligi",
        "Jarohat xavfini kamaytirish",
        "Yuqori natija barqarorligi",
        "Tiklanish optimalligi",
      ],
      series: [
        { name: "An’anaviy empirik yondashuv", values: [46, 41, 35, 52, 48] },
        { name: "Ilmiy-analitik tizim", values: [86, 83, 76, 88, 85] },
      ],
      unit: "%",
    },
    callout: {
      title: "Samaradorlik koeffitsienti (ilmiy vs empirik)",
      text: "E_sci = (Aniqlik + Barqarorlik) / Xatolik_darajasi (+35..42% o‘sish)",
      note: "Manba: V.N. Platonov va zamonaviy sport analitikasi meta-tahlillari",
    },
  },
  {
    type: "content",
    sectionLabel: "I. Nazariy-metodologik asoslar",
    title: "Sportda ilmiy-tadqiqot metodologiyasi va usullar tasnifi",
    subtitle:
      "Umumiy ilmiy, maxsus sport-pedagogik va matematik-statistik usullarning ierarxik tizimi",
    table: {
      headers: [
        "Metodlar guruhi",
        "Asosiy ilmiy usullar",
        "Instrument va ko‘rsatkichlar",
        "Tadqiqot natijasi",
      ],
      rows: [
        [
          "1. Nazariy-metodologik",
          "Tizimli tahlil, sintez, induksiya, deduksiya",
          "Ilmiy-texnik adabiyotlar, meta-tahlil",
          "Tadqiqot dizayni va konsepsiyasi",
        ],
        [
          "2. Empirik-pedagogik",
          "Pedagogik kuzatuv, xronometraj, testlash",
          "Kontrol testlar va eksperiment",
          "Jismoniy sifatlar va texnik tayyorgarlik",
        ],
        [
          "3. Tibbiy-biologik",
          "Antropometriya, spiroergometriya, biokimyo",
          "VO2max, laktat, EMG",
          "Biologik zaxira va funksional holat",
        ],
        [
          "4. Psixodiagnostik",
          "Apparatli psixofiziologiya, anketalash",
          "Tapping-test, reaksiya vaqti",
          "Asab tizimi va psixik barqarorlik",
        ],
        [
          "5. Matematik-axborot",
          "Biostatistika, ML, imitatsion modellash",
          "Z-ball, PCA, ARIMA, XGBoost",
          "Integral baho, model va prognoz",
        ],
      ],
    },
    cards: [
      {
        heading: "Validlik (Haqqoniylik)",
        points: ["Test aynan o‘lchanishi lozim bo‘lgan sifatni aks ettirishi (r > 0,75)."],
      },
      {
        heading: "Ishonchlilik (Reliability)",
        points: ["Qayta o‘lchashlarda natija barqarorligi (ICC > 0,85; CV < 5%)."],
      },
      {
        heading: "Ob’ektivlik (Standartlik)",
        points: ["Tadqiqotchiga bog‘liq bo‘lmagan bir xil sharoit va kalibrlangan asboblar."],
      },
    ],
  },
  {
    type: "section",
    sectionLabel: "II bo‘lim | Sportda modellashtirish metodlari",
    title: "Sportda modellashtirish nazariyasi, tamoyillari va turlari",
    cards: [
      {
        heading: "Model va izomorfizm/gomomorfizm",
        points: [
          "Model: haqiqiy tizimning muhim xossalarini aks ettiruvchi soddalashtirilgan analog.",
          "Gomomorfizm: Murakkab tizimdan faqat hal qiluvchi 10–15 omilni ajratib olish.",
        ],
      },
      {
        heading: "Modellashtirishning 3 asosiy darajasi",
        points: [
          "Musobaqa faoliyati modellari (yakuniy maqsad).",
          "Sportchi mahorati modellari (morfologik, funksional profil).",
          "Mashg‘ulot jarayoni modellari (yuklama hajmi va tiklanish).",
        ],
      },
      {
        heading: "Fizik va biologik modellar",
        points: ["Biomexanik manekenlar, gidrodinamik kanallar."],
      },
      {
        heading: "Matematik modellar",
        points: ["Differensial tenglamalar (Banister), regressiya."],
      },
      {
        heading: "Axborot-kompyuter (Digital Twin)",
        points: ["3D animatsiya, neyron tarmoqlar va virtual o‘yin ssenariylari."],
      },
    ],
  },
  {
    type: "content",
    sectionLabel: "II. Sportda modellashtirish usullari",
    title: "Raqamli egizak (Digital Twin) va imitatsion modellashtirish",
    subtitle: "Real vaqtdagi sensor ma’lumotlari asosida sportchining virtual nusxasini yaratish",
    steps: [
      {
        heading: "Sensorlar va IoT oqimi",
        points: ["GPS/GNSS, IMU akselerometrlar, HRV tasmalari."],
      },
      {
        heading: "Ma’lumotlarni tozalash",
        points: ["Kalman filtri, Butterworth past chastotali filtr."],
      },
      {
        heading: "Raqamli egizak yadrosi",
        points: ["Biomexanik skelet + fiziologik model + Banister modeli."],
      },
      { heading: "Simulyatsiya (What-if)", points: ["Monte-Karlo usuli: 10 000 ta ssenariy."] },
    ],
    cards: [
      {
        heading: "Monte-Karlo va agentli modellashtirish",
        points: [
          "Stoxastik omillar: ob-havo, raqib xatosi, charchoq dispersiyasi.",
          "Jamoaviy sportlar: Har bir o‘yinchi mustaqil agent sifatida.",
        ],
      },
      {
        heading: "Amaliy qo‘llanilish samarasi",
        points: [
          "Virtual muhitda xavfsiz eksperiment.",
          "Formula-1, velosport (aerodinamika) va suzishda (CFD) 1–3% natija yutug‘i.",
        ],
      },
    ],
    callout: {
      title: "Stoxastik imitatsion natija taqsimoti",
      text: "P(G‘alaba) = (1 / M) · Σ I(Y_bir(k) > Y_raqib(k))  [M = 10 000]",
      note: "Deterministik bitta raqam o‘rniga ehtimolliy taqsimot.",
    },
  },
  {
    type: "content",
    sectionLabel: "III. Sportda bashorat qilish usullari",
    title: "Vaqt qatorlari va longitudinal prognozlash usullari",
    subtitle: "Gompertz S-simon o‘sish egri chizig‘i va individual o‘sish sur’ati dinamikasi",
    cards: [
      {
        heading: "Longitudinal (uzluksiz kuzatuv) tadqiqot",
        points: [
          "Bir guruh sportchilarni 5–10 yil davomida muntazam o‘lchab borish.",
          "Shaxsiy rivojlanish egri chizig‘i (Individual Growth Curve).",
        ],
      },
      {
        heading: "Trend va S-simon egri chiziqlar",
        points: [
          "Chiziqli trend uzoq muddatda noto‘g‘ri (cheksiz o‘sish) beradi.",
          "Gompertz modeli dastlab tez, so‘ng biologik platoga sekinlashadi.",
        ],
      },
      {
        heading: "ARIMA va o‘sish sur’ati tahlili",
        points: [
          "Mavsumiy tebranishlar (SARIMA) bilan prognoz.",
          "Bredli formulasi: Nisbiy o‘sish W = 100 · (X2 − X1) / [0,5 · (X1 + X2)].",
        ],
      },
    ],
    chart: {
      type: "line",
      title: "Longitudinal prognozlash: Gompertz (S-simon) o‘sish modeli",
      caption: "Natija, % (12 yoshdan 22 yoshgacha)",
      labels: ["12", "13", "14", "15", "16", "17", "18", "19", "20", "22"],
      series: [{ name: "Natija", values: [55, 63, 71, 79, 85, 89, 92, 94, 95, 96] }],
      unit: "%",
    },
    callout: {
      title: "Gompertz va ARIMA modellari",
      text: "Y(t) = A · exp(−b · exp(−c·t))  |  AR(p) + I(d) + MA(q)",
      note: "A — individual cheklangan biologik plato.",
    },
  },
  {
    type: "content",
    sectionLabel: "III. Sportda bashorat qilish usullari",
    title: "Jarohatlanish xavfini va ortiqcha zo‘riqishni bashorat qilish",
    subtitle: "Yuklama-tiklanish balansi, biokimyoviy markerlar va erta ogohlantirish tizimlari",
    cards: [
      {
        heading: "Tashqi va ichki yuklama monitoringi",
        points: [
          "Tashqi yuklama: GPS masofa, yuqori tezlikdagi sprintlar soni.",
          "Ichki yuklama: sRPE va TRIMP indeksi.",
        ],
      },
      {
        heading: "Biokimyoviy va fiziologik erta markerlar",
        points: [
          "Kreatinfosfokinaza (KFK): mushak mikro-shikastlanishi.",
          "HRV (RMSSD) kunlik o‘rtachasi va uyqu sifati.",
        ],
      },
      {
        heading: "Biomexanik xavf skriningi",
        points: [
          "Tizza valgus burchagi va oyoq asimmetriyasi (> 15%).",
          "NordBoard ekssentrik son orqa mushagi kuch testi.",
        ],
      },
    ],
    callout: {
      title: "Jarohat ehtimoli logistik prognoz modeli",
      text: "P = 1 / [1 + exp(−(b0 + b1·ACWR + b2·dHRV + b3·Uyqu))]",
      note: "Natija: 0–1 oralig‘ida (ROC-AUC > 0,85).",
    },
    imageQuery: "athlete stretching stadium",
  },
  {
    type: "content",
    sectionLabel: "III. Sportda bashorat qilish usullari",
    title: "Energiya ta’minoti tizimlarining ulushi",
    subtitle: "Masofaga qarab ATP-KF, glikolitik va aerob yo‘llarning hissasi",
    cards: [
      {
        heading: "1. Alaktat anaerob (ATP-KF) model",
        points: [
          "Davomiyligi: 1–10 soniya, maksimal quvvat.",
          "Sport turlari: 100 m sprint, sakrashlar.",
        ],
      },
      {
        heading: "2. Glikolitik anaerob model",
        points: ["Davomiyligi: 15–120 soniya.", "Sport turlari: 400–800 m yugurish."],
      },
      {
        heading: "3. Aerob oksidlanish modeli",
        points: ["Davomiyligi: 3 daqiqadan ortiq.", "Sport turlari: 1500 m — marafon."],
      },
    ],
    chart: {
      type: "stacked",
      title: "Energiya ta’minoti tizimlari (yuklama davomiyligi bo‘yicha)",
      labels: ["100 m", "400 m", "800 m", "1500 m", "5000 m", "Marafon"],
      series: [
        { name: "ATP-KF", values: [85, 25, 10, 5, 2, 1] },
        { name: "Glikolitik", values: [12, 55, 50, 30, 12, 4] },
        { name: "Aerob", values: [3, 20, 40, 65, 86, 95] },
      ],
      unit: "%",
    },
  },
  {
    type: "content",
    sectionLabel: "II. Sportda modellashtirish usullari",
    title: "Kuchli sportchining 'Ideal modeli' (Etalon model)",
    cards: [
      {
        heading: "Etalon modelni tuzish algoritmi",
        points: [
          "Jahonning top-10–20 reyting sportchilari ma’lumotlarini jamlash.",
          "Har bir ko‘rsatkich uchun M ± 0,5 SD etalon koridorini belgilash.",
        ],
      },
      {
        heading: "Individual model xususiyatlari",
        points: ["Mutlaq musobaqa sotuvi: har bir sportchining kompensator turlari mavjud."],
      },
    ],
    chart: {
      type: "radar",
      title: "Chempionning 'Etalon modeli' va real sportchi",
      labels: [
        "Tezkorlik",
        "Maksimal kuch",
        "Chidamlilik",
        "Texnika",
        "Taktika",
        "Psixik barqarorlik",
        "Moslashuvchanlik",
      ],
      series: [
        { name: "Etalon model (100%)", values: [100, 100, 100, 100, 100, 100, 100] },
        { name: "Tekshirilayotgan sportchi", values: [92, 85, 78, 88, 70, 95, 80] },
      ],
    },
  },
  {
    type: "content",
    sectionLabel: "IV. Natijalar",
    title: "Sportchilar tarkibi: saralash bosqichlari bo‘yicha",
    cards: [
      {
        heading: "Taqsimot tahlili",
        points: [
          "Boshlang‘ich saralashdan 38% sportchi o‘tgan.",
          "Oliy sport mahorati bosqichiga 9% yetib borgan.",
        ],
      },
    ],
    chart: {
      type: "pie",
      title: "Saralash bosqichlari bo‘yicha taqsimot",
      labels: ["Boshlang‘ich", "Chuqurlashtirilgan", "Takomillashuv", "Oliy mahorat"],
      series: [{ name: "Ulush", values: [38, 31, 22, 9] }],
      unit: "%",
    },
  },
  {
    type: "conclusion",
    sectionLabel: "V bo‘lim | Yakuniy xulosalar va tavsiyalar",
    title: "Xulosa va istiqbolli ilmiy-amaliy yo‘nalishlar",
    cards: [
      {
        heading: "1. Kompleks saralash",
        points: [
          "Bir martalik empirik tanlov o‘rniga ko‘p bosqichli, biologik yosh (PHV) va poligenetik markerlarni hisobga oluvchi Z-ball saralashini joriy etish lozim.",
        ],
      },
      {
        heading: "2. Dinamik modellashtirish",
        points: [
          "Etalon modellar individual kompensatorlar, Banister yuklama-charchoq tenglamalari va Digital Twin tizimlari bilan boyitilishi zarur.",
        ],
      },
      {
        heading: "3. Gibrid bashoratlash",
        points: [
          "Longitudinal Gompertz egri chiziqlari, izohlanuvchi ML va Delfi ekspert bahosi birlashtirilsa, prognoz aniqligi oshadi.",
        ],
      },
      {
        heading: "O‘zbekiston sporti uchun amaliy tavsiyalar",
        points: [
          "Respublika olimpiya tayyorgarlik markazlarida yagona raqamli 'Sportchi pasporti' (AMS) ni kengaytirish.",
          "Yoshlar seleksiyasida nisbiy yosh effekti (RAE) ni bartaraf etuvchi bio-banding mezonlarini tatbiq etish.",
        ],
      },
    ],
    callout: {
      title: "",
      text: "Asosiy ilmiy manbalar: 1) Platonov V.N. Sistema podgotovki sportsmenov; 2) Bompa T. Periodization; 3) Banister E.W. Modeling elite athletic performance; 4) Gabbett T.J. The training-injury prevention paradox.",
    },
  },
];

function sampleSlides(): SlideItem[] {
  return RAW_SAMPLE.map((raw, i) => normalizeSlide(raw, i, RAW_SAMPLE.length));
}

/** 1x1 navy PNG, used when no sample photo is given. */
const TINY_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk4P9fDwADhQGAWjR9awAAAABJRU5ErkJggg==";

function allLayouts(slides: SlideItem[], hasPhoto: boolean) {
  const theme = deckTheme("academic");
  return slides.map((s, index) =>
    layoutSlide(s, {
      index,
      total: slides.length,
      theme,
      author: "TAYYORLADI: Shermatova Rayhona",
      hasPhoto,
    })
  );
}

function boxOf(p: Prim) {
  return { x: p.x, y: p.y, w: p.w, h: p.h };
}

describe("normalizeSlide", () => {
  it("cleans the AI's slide and keeps charts drawable", () => {
    const s = normalizeSlide(
      {
        type: "weird",
        title: "  Mavzu   sarlavhasi ",
        cards: [{ title: "Kartochka", items: ["a", 5, null] }, "bad"],
        chart: {
          type: "pie",
          labels: ["A", "B", "C"],
          series: [
            { name: "S1", values: ["40%", -10] },
            { name: "S2", values: [1, 2, 3] },
          ],
        },
        table: { headers: ["Bir"], rows: [["x"]] },
      },
      3,
      10
    );
    expect(s.type).toBe("content");
    expect(s.title).toBe("Mavzu sarlavhasi");
    expect(s.cards).toEqual([{ heading: "Kartochka", points: ["a", "5"] }]);
    expect(s.chart?.series).toEqual([{ name: "S1", values: [40, 0, 0] }]);
    expect(s.table).toBeUndefined();
  });

  it("makes the first slide the cover and the last a conclusion", () => {
    expect(normalizeSlide({ type: "content", title: "A" }, 0, 5).type).toBe("title");
    expect(normalizeSlide({ type: "content", title: "B" }, 4, 5).type).toBe("conclusion");
  });

  it("turns bullet points into a card when the AI gave no cards", () => {
    const s = normalizeSlide({ title: "T", bulletPoints: ["bir", "ikki"] }, 2, 6);
    expect(s.cards).toEqual([{ heading: "", points: ["bir", "ikki"] }]);
  });

  it("round-trips cards through the editor text", () => {
    const cards = [
      { heading: "Birinchi", points: ["a: b", "c"] },
      { heading: "Ikkinchi", points: ["d"] },
    ];
    expect(textToCards(cardsToText(cards))).toEqual(cards);
  });
});

describe("text measuring", () => {
  it("wraps long text onto more lines", () => {
    const para = { runs: [{ text: "so‘z ".repeat(40) }] };
    expect(measureLines(para, 2, 10)).toBeGreaterThan(measureLines(para, 6, 10));
    expect(textHeight([para], 6, 10)).toBeGreaterThan(0);
  });
});

describe("layoutSlide", () => {
  for (const hasPhoto of [true, false]) {
    it(`keeps every shape on the slide (photo: ${hasPhoto})`, () => {
      for (const layout of allLayouts(sampleSlides(), hasPhoto)) {
        for (const p of layout.prims) {
          const b = boxOf(p);
          expect(b.x).toBeGreaterThanOrEqual(-0.001);
          expect(b.y).toBeGreaterThanOrEqual(-0.001);
          expect(b.w).toBeGreaterThan(0);
          expect(b.h).toBeGreaterThan(0);
          expect(b.x + b.w).toBeLessThanOrEqual(SLIDE_W + 0.001);
          expect(b.y + b.h).toBeLessThanOrEqual(SLIDE_H + 0.001);
        }
      }
    });
  }

  it("gives text boxes room for their text", () => {
    for (const layout of allLayouts(sampleSlides(), true)) {
      for (const p of layout.prims) {
        if (p.kind !== "text") continue;
        expect(textHeight(p.paras, p.w, p.size)).toBeLessThanOrEqual(p.h + 0.06);
      }
    }
  });

  it("uses the slide's chart, table and photo", () => {
    const layouts = allLayouts(sampleSlides(), true);
    const kinds = layouts.map((l) => new Set(l.prims.map((p) => p.kind)));
    expect(kinds[0].has("image")).toBe(true); // cover photo
    expect(kinds[1].has("chart")).toBe(true);
    expect(kinds[2].has("table")).toBe(true);
    expect(kinds[3].has("image")).toBe(true); // section photo
    expect(kinds[6].has("image")).toBe(true); // cards + photo
  });

  it("shows the author on the cover", () => {
    const cover = allLayouts(sampleSlides(), true)[0];
    const texts = cover.prims.flatMap((p) => (p.kind === "text" ? p.paras : []));
    expect(texts.some((para) => para.runs.some((r) => r.text.includes("TAYYORLADI")))).toBe(true);
  });
});

describe("writeDeck", () => {
  it("builds a valid .pptx with native charts and tables", async () => {
    const slides = sampleSlides();
    const photoPath = process.env.DECK_SAMPLE_PHOTO;
    const photo = photoPath
      ? `data:image/jpeg;base64,${readFileSync(photoPath).toString("base64")}`
      : TINY_PNG;
    const pres = new PptxGenJS();
    writeDeck(pres, slides, {
      theme: deckTheme("academic"),
      author: "TAYYORLADI: Shermatova Rayhona va Saydaliyeva Sevara",
      photos: slides.map(() => photo),
    });
    const buf = (await pres.write({ outputType: "nodebuffer" })) as Buffer;
    expect(buf.subarray(0, 2).toString()).toBe("PK");
    const xml = buf.toString("latin1");
    expect(xml).toContain("ppt/charts/chart");
    if (process.env.DECK_SAMPLE_OUT) writeFileSync(process.env.DECK_SAMPLE_OUT, buf);
    if (process.env.DECK_SAMPLE_JSON)
      writeFileSync(process.env.DECK_SAMPLE_JSON, JSON.stringify(slides));
  });
});

describe("overfull slides", () => {
  const long = (n: number) => "so‘z ".repeat(n).trim();
  const texts = (s: SlideItem, hasPhoto = false) =>
    layoutSlide(s, { index: 1, total: 5, theme: deckTheme("academic"), hasPhoto }).prims.filter(
      (p): p is Extract<Prim, { kind: "text" }> => p.kind === "text"
    );

  it("cuts card text that cannot fit even at the smallest size", () => {
    const slide = normalizeSlide(
      {
        type: "content",
        title: "Juda ko‘p matn",
        cards: Array.from({ length: 5 }, (_, i) => ({
          heading: `Kartochka ${i + 1}`,
          points: Array.from({ length: 4 }, () => `Atama: ${long(30)}`),
        })),
        callout: { title: "Formula", text: long(48), note: "Manba" },
      },
      1,
      5
    );
    for (const p of texts(slide, true)) {
      expect(textHeight(p.paras, p.w, p.size)).toBeLessThanOrEqual(p.h + 0.08);
    }
    const all = texts(slide, true)
      .flatMap((p) => p.paras.flatMap((q) => q.runs.map((r) => r.text)))
      .join(" ");
    expect(all).toContain("…");
  });

  it("does not number steps that already carry a number", () => {
    const slide = normalizeSlide(
      {
        type: "content",
        title: "Bosqichlar",
        steps: [
          { heading: "I bosqich", points: ["a"] },
          { heading: "2-bosqich: Sinov", points: ["b"] },
          { heading: "Tahlil", points: ["c"] },
        ],
      },
      1,
      5
    );
    const heads = texts(slide).map((p) => p.paras[0]?.runs.map((r) => r.text).join(""));
    expect(heads).toContain("I bosqich");
    expect(heads).toContain("2-bosqich: Sinov");
    expect(heads).toContain("3. Tahlil");
  });
});

describe("infographic slides", () => {
  const raw = [
    {
      type: "content",
      title: "Asosiy raqamlar",
      stats: [
        { value: "86%", label: "talabalar AI vositalaridan foydalanadi", note: "DEC, 2024" },
        { value: "3,2x", label: "o‘zlashtirish o‘sishi" },
        { value: "", label: "qiymatsiz — tashlab yuboriladi" },
      ],
      cards: [{ heading: "Talabalar", points: ["Shaxsiy o‘quv yo‘li"] }],
    },
    {
      type: "content",
      title: "Rivojlanish tarixi",
      timeline: [
        { year: "1960", title: "PLATO", text: "Birinchi kompyuterli o‘qitish" },
        { when: "1980", heading: "Tyutorlar" },
        { when: "2023", title: "Generativ AI", note: "ChatGPT" },
      ],
    },
    {
      type: "content",
      title: "Taqqoslash",
      compare: {
        left: { heading: "An’anaviy", points: ["Yagona dastur", "Kech baholash"] },
        right: { heading: "AI asosida", points: ["Moslashuvchan", "Darhol baholash"] },
      },
    },
    {
      type: "content",
      title: "Darajalar",
      pyramid: [
        { heading: "Transformatsiya", points: ["Ekotizim"] },
        { heading: "Moslashuv", points: ["Dastur o‘zgaradi"] },
        { heading: "Raqamlashtirish", points: ["LMS"] },
      ],
      callout: { text: "Har daraja quyisiga tayanadi" },
    },
  ];
  const slides = raw.map((r, i) => normalizeSlide(r, i + 1, raw.length + 2));

  it("cleans the AI's infographic data", () => {
    expect(slides[0].stats).toHaveLength(2);
    expect(slides[1].timeline?.map((t) => t.when)).toEqual(["1960", "1980", "2023"]);
    expect(slides[1].timeline?.[1].title).toBe("Tyutorlar");
    expect(slides[2].compare?.right.heading).toBe("AI asosida");
    expect(slides[3].pyramid).toHaveLength(3);
    // Too few items is no infographic at all.
    const thin = normalizeSlide(
      { title: "x", stats: [{ value: "1", label: "a" }], timeline: [], compare: { left: {} } },
      1,
      3
    );
    expect(thin.stats).toBeUndefined();
    expect(thin.timeline).toBeUndefined();
    expect(thin.compare).toBeUndefined();
  });

  it("draws each infographic on the slide with its text fitting", () => {
    for (const theme of ["academic", "modern", "minimalist"]) {
      slides.forEach((slide, index) => {
        const { prims } = layoutSlide(slide, {
          index,
          total: slides.length,
          theme: deckTheme(theme),
          hasPhoto: true,
        });
        // An infographic slide shows no photo.
        expect(prims.some((p) => p.kind === "image")).toBe(false);
        for (const p of prims) {
          expect(p.x).toBeGreaterThanOrEqual(-0.001);
          expect(p.y + p.h).toBeLessThanOrEqual(SLIDE_H + 0.001);
          expect(p.x + p.w).toBeLessThanOrEqual(SLIDE_W + 0.001);
          if (p.kind === "text") {
            expect(textHeight(p.paras, p.w, p.size)).toBeLessThanOrEqual(p.h + 0.06);
          }
        }
        const words = prims.flatMap((p) =>
          p.kind === "text" ? p.paras.flatMap((pa) => pa.runs.map((r) => r.text)) : []
        );
        if (index === 0) expect(words).toContain("86%");
        if (index === 1) expect(words).toContain("1960");
        if (index === 2) expect(words).toContain("VS");
        if (index === 3) expect(words).toContain("Transformatsiya");
      });
    }
  });

  it("writes the infographics into the PPTX with round dots", async () => {
    const shapes: string[] = [];
    const pres = new PptxGenJS();
    const addSlide = pres.addSlide.bind(pres);
    pres.addSlide = ((props?: PptxGenJS.AddSlideProps) => {
      const slide = addSlide(props);
      const addShape = slide.addShape.bind(slide);
      slide.addShape = (shape, opts) => {
        shapes.push(String(shape));
        return addShape(shape, opts);
      };
      return slide;
    }) as typeof pres.addSlide;
    writeDeck(pres, slides, { theme: deckTheme("academic"), photos: slides.map(() => null) });
    expect(shapes).toContain(pres.ShapeType.ellipse);
    const buf = (await pres.write({ outputType: "nodebuffer" })) as Buffer;
    expect(buf.length).toBeGreaterThan(10_000);
  });
});
