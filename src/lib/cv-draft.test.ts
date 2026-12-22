import { beforeEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_CV, loadCvDraft, saveCvDraft, type CvDraft } from "./cv-draft";

const draft = (fullName: string): CvDraft => ({
  ...SAMPLE_CV,
  template: "swiss",
  personalInfo: { ...SAMPLE_CV.personalInfo, fullName },
});

describe("CV draft", () => {
  beforeEach(() => localStorage.clear());

  it("comes back as it was saved", () => {
    expect(loadCvDraft("a")).toBeNull();
    expect(saveCvDraft("a", draft("Dilnoza"))).toBe(true);
    expect(loadCvDraft("a")).toEqual(draft("Dilnoza"));
  });

  it("is not shown to another account or after signing out", () => {
    saveCvDraft("a", draft("Dilnoza"));
    expect(loadCvDraft("b")).toBeNull();
    expect(loadCvDraft(undefined)).toBeNull();
  });

  it("moves a guest's CV to the account once, without replacing the account's own", () => {
    saveCvDraft(undefined, draft("Mehmon"));
    expect(loadCvDraft("a")?.personalInfo.fullName).toBe("Mehmon");
    expect(loadCvDraft(undefined)).toBeNull();
    expect(loadCvDraft("b")).toBeNull();

    saveCvDraft(undefined, draft("Boshqa"));
    expect(loadCvDraft("a")?.personalInfo.fullName).toBe("Mehmon");
  });

  it("survives damaged data and a full storage", () => {
    localStorage.setItem("docnova_cv_draft:a", "{oops");
    expect(loadCvDraft("a")).toBeNull();
    localStorage.setItem(
      "docnova_cv_draft:a",
      JSON.stringify({ personalInfo: { fullName: 5 }, skills: [1, "Excel"], experiences: [null] })
    );
    expect(loadCvDraft("a")).toMatchObject({
      personalInfo: { fullName: "", email: "" },
      skills: ["Excel"],
      experiences: [],
    });

    const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    expect(saveCvDraft("a", draft("x"))).toBe(false);
    full.mockRestore();
  });
});
