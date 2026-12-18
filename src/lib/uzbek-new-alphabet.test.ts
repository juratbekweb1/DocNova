import { describe, expect, it } from "vitest";
import {
  applyUzScript,
  applyUzScriptToPages,
  toNewUzbekAlphabet,
  toNewUzbekDeep,
} from "./uzbek-new-alphabet";

describe("toNewUzbekAlphabet", () => {
  it("swaps the four letters of the 2026 alphabet", () => {
    expect(toNewUzbekAlphabet("O‘zbekiston ta’lim tizimi, o‘quvchilar va shaharlar")).toBe(
      "Özbekiston ta’lim tizimi, öquvçilar va şaharlar"
    );
    expect(toNewUzbekAlphabet("tog‘ va bog‘, G‘alaba")).toBe("toğ va boğ, Ğalaba");
    expect(toNewUzbekAlphabet("Choy ichdik")).toBe("Çoy içdik");
    expect(toNewUzbekAlphabet("tadqiqotchilar ruscha matnni o‘qituvchi")).toBe(
      "tadqiqotçilar rusça matnni öqituvçi"
    );
  });

  it("accepts every apostrophe people type for oʻ and gʻ", () => {
    for (const a of ["'", "‘", "’", "ʻ", "ʼ", "`"]) {
      expect(toNewUzbekAlphabet(`o${a}qish g${a}oya`)).toBe("öqiş ğoya");
    }
  });

  it("keeps capitals in titles and all-caps headings", () => {
    expect(toNewUzbekAlphabet("O‘ZBEKISTON RESPUBLIKASI")).toBe("ÖZBEKISTON RESPUBLIKASI");
    expect(toNewUzbekAlphabet("ISHLAB CHIQARISH")).toBe("IŞLAB ÇIQARIŞ");
    expect(toNewUzbekAlphabet("Shahar Chirchiq")).toBe("Şahar Çirçiq");
    expect(toNewUzbekAlphabet("FOYDALANILGAN ADABIYOTLAR RO‘YXATI")).toBe(
      "FOYDALANILGAN ADABIYOTLAR RÖYXATI"
    );
  });

  it("leaves the tutuq belgisi and ng alone", () => {
    expect(toNewUzbekAlphabet("ma’no, ta'lim, san’at, mening")).toBe(
      "ma’no, ta'lim, san’at, mening"
    );
  });

  it("does not treat a closing quote after o as oʻ", () => {
    expect(toNewUzbekAlphabet("'Toshkento' deb")).toBe("'Toşkento' deb");
  });

  it("keeps English words, brands, links and e-mails", () => {
    expect(toNewUzbekAlphabet("ChatGPT va English, Dashboard, Microsoft Word, iPhone")).toBe(
      "ChatGPT va English, Dashboard, Microsoft Word, iPhone"
    );
    expect(toNewUzbekAlphabet("https://docnova.uz/shablon va info@shop.uz")).toBe(
      "https://docnova.uz/shablon va info@shop.uz"
    );
  });

  it("keeps formulas, function and file names", () => {
    expect(toNewUzbekAlphabet("=CHISQ.TEST(B2:B9) va MATCH(A1) shahar.docx, Chorak")).toBe(
      "=CHISQ.TEST(B2:B9) va MATCH(A1) shahar.docx, Çorak"
    );
  });

  it("leaves Cyrillic and Russian text alone", () => {
    expect(toNewUzbekAlphabet("Ўзбекистон, Россия, шахар")).toBe("Ўзбекистон, Россия, шахар");
  });

  it("is safe to run twice", () => {
    const once = toNewUzbekAlphabet("Bog‘da o‘sgan chiroyli shaftoli");
    expect(once).toBe("Boğda ösgan çiroyli şaftoli");
    expect(toNewUzbekAlphabet(once)).toBe(once);
  });

  it("works inside markdown", () => {
    expect(toNewUzbekAlphabet("## I BOB. O‘quv jarayoni\n\n**Ishchi** guruh")).toBe(
      "## I BOB. Öquv jarayoni\n\n**Işçi** guruh"
    );
  });
});

describe("toNewUzbekDeep / applyUzScript", () => {
  it("converts every string inside objects and arrays, keeps other values", () => {
    const slide = { title: "Xulosa va takliflar", bullets: ["O‘qish", "Ishlash"], n: 3, ok: true };
    expect(toNewUzbekDeep(slide)).toEqual({
      title: "Xulosa va takliflar",
      bullets: ["Öqiş", "Işlaş"],
      n: 3,
      ok: true,
    });
  });

  it("only converts for the new script", () => {
    expect(applyUzScript("o‘qish", "old")).toBe("o‘qish");
    expect(applyUzScript("o‘qish", undefined)).toBe("o‘qish");
    expect(applyUzScript("o‘qish", "new")).toBe("öqiş");
  });
});

describe("applyUzScriptToPages", () => {
  it("converts page titles and text, keeps types", () => {
    const pages = [{ pageNumber: 1, type: "chapter", title: "I BOB. Shahar", content: "O‘quv" }];
    expect(applyUzScriptToPages(pages, "new")).toEqual([
      { pageNumber: 1, type: "chapter", title: "I BOB. Şahar", content: "Öquv" },
    ]);
    expect(applyUzScriptToPages(pages, "old")).toBe(pages);
  });
});
