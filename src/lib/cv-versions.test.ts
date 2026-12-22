import { beforeEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_CV, loadCvDraft, saveCvDraft, type CvDraft } from "./cv-draft";
import {
  compareCvs,
  deleteCvVersion,
  loadCvVersions,
  restoreCvVersion,
  saveCvVersion,
} from "./cv-versions";

const cv = (fullName: string): CvDraft => ({
  ...SAMPLE_CV,
  template: "modern",
  personalInfo: { ...SAMPLE_CV.personalInfo, fullName },
});
const names = (user?: string) => loadCvVersions(user).map((version) => version.name);

describe("CV versions", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ now: new Date("2026-12-22T10:00:00Z") });
    return () => vi.useRealTimers();
  });

  it("keeps copies newest first and separate for each account", () => {
    saveCvVersion("a", "Bank", cv("A"));
    vi.advanceTimersByTime(1000);
    saveCvVersion("a", "IT", cv("B"));
    expect(names("a")).toEqual(["IT", "Bank"]);
    expect(names("b")).toEqual([]);
    expect(names()).toEqual([]);

    deleteCvVersion("a", loadCvVersions("a")[0].id);
    expect(names("a")).toEqual(["Bank"]);
  });

  it("restores a copy and keeps the replaced CV", () => {
    saveCvVersion("a", "Bank", cv("Eski"));
    saveCvDraft("a", cv("Yangi"));
    vi.advanceTimersByTime(1000);
    const bank = loadCvVersions("a")[0];

    expect(restoreCvVersion("a", bank)).toBe(true);
    expect(loadCvDraft("a")).toEqual(cv("Eski"));
    const [auto] = loadCvVersions("a");
    expect(auto).toMatchObject({ auto: true, cv: cv("Yangi") });

    // The CV on the page is already saved as "Bank", so no second automatic copy.
    restoreCvVersion("a", auto);
    expect(loadCvDraft("a")).toEqual(cv("Yangi"));
    expect(loadCvVersions("a")).toHaveLength(2);
  });

  it("does not replace the CV when the old one cannot be kept", () => {
    saveCvVersion("a", "Bank", cv("Eski"));
    saveCvDraft("a", cv("Yangi"));
    const bank = loadCvVersions("a")[0];
    const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    expect(restoreCvVersion("a", bank)).toBe(false);
    expect(saveCvVersion("a", "x", cv("x"))).toBe(false);
    full.mockRestore();
    expect(loadCvDraft("a")).toEqual(cv("Yangi"));
    expect(names("a")).toEqual(["Bank"]);
  });

  it("moves a guest's copies to the account", () => {
    saveCvVersion("a", "Bank", cv("A"));
    saveCvVersion(undefined, "Mehmon", cv("B"));
    expect(names("a").sort()).toEqual(["Bank", "Mehmon"]);
    expect(names()).toEqual([]);
  });

  it("names only the parts that differ", () => {
    expect(compareCvs(cv("A"), cv("A"))).toEqual([]);
    expect(compareCvs(cv("A"), { ...cv("B"), skills: ["Excel"] })).toEqual([
      { field: "fullName", before: "A", after: "B" },
      { field: "skills", before: SAMPLE_CV.skills.join(", "), after: "Excel" },
    ]);
  });

  it("skips damaged data", () => {
    localStorage.setItem("docnova_cv_versions:a", '[null,{"id":"1"},{"id":"2","cv":{}}]');
    expect(loadCvVersions("a")).toEqual([]);
    localStorage.setItem("docnova_cv_versions:a", "{oops");
    expect(loadCvVersions("a")).toEqual([]);
  });
});
