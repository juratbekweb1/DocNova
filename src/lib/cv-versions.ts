import { SAMPLE_CV, loadCvDraft, parseDraft, saveCvDraft, type CvDraft } from "@/lib/cv-draft";

export interface CvVersion {
  id: string;
  name: string;
  /** ISO date. */
  savedAt: string;
  /** Made by the site before a restore, so the replaced CV can be brought back. */
  auto: boolean;
  cv: CvDraft;
}

/** Copies stay in this browser, separately for each account, like the CV itself. */
const versionsKey = (userId: string | undefined) => `docnova_cv_versions:${userId ?? "guest"}`;

function read(key: string): CvVersion[] {
  try {
    const items = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(items)) return [];
    return items.flatMap((item) => {
      const cv = parseDraft(JSON.stringify(item?.cv ?? null));
      if (!cv || typeof item.id !== "string" || Number.isNaN(Date.parse(item.savedAt))) return [];
      return [
        {
          id: item.id,
          name: String(item.name ?? ""),
          savedAt: item.savedAt,
          auto: !!item.auto,
          cv,
        },
      ];
    });
  } catch {
    return [];
  }
}

function write(key: string, versions: CvVersion[]): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(versions));
    return true;
  } catch {
    return false;
  }
}

/** Newest first. Copies made before signing in move to the account. */
export function loadCvVersions(userId: string | undefined): CvVersion[] {
  let versions = read(versionsKey(userId));
  if (userId) {
    const guest = read(versionsKey(undefined));
    if (guest.length > 0) {
      const merged = [...versions, ...guest];
      if (write(versionsKey(userId), merged)) {
        versions = merged;
        localStorage.removeItem(versionsKey(undefined));
      }
    }
  }
  return versions.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

/** The CV on the CV page now, or null if the visitor has not changed the example yet. */
export const currentCv = loadCvDraft;

/** Returns false when the browser has no room or refuses to store it. */
export function saveCvVersion(
  userId: string | undefined,
  name: string,
  cv: CvDraft,
  auto = false
): boolean {
  const others = loadCvVersions(userId).filter((version) => !(auto && version.auto));
  const version = { id: crypto.randomUUID(), name, savedAt: new Date().toISOString(), auto, cv };
  return write(versionsKey(userId), [version, ...others]);
}

export function deleteCvVersion(userId: string | undefined, id: string): boolean {
  return write(
    versionsKey(userId),
    loadCvVersions(userId).filter((version) => version.id !== id)
  );
}

const sameCv = (a: CvDraft, b: CvDraft) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Puts a saved copy back on the CV page. If the CV there is not saved under any name, it is kept
 * as an automatic copy first; if that fails, nothing is replaced.
 */
export function restoreCvVersion(userId: string | undefined, version: CvVersion): boolean {
  const now = loadCvDraft(userId);
  if (now && !loadCvVersions(userId).some((saved) => sameCv(saved.cv, now))) {
    if (!saveCvVersion(userId, "", now, true)) return false;
  }
  return saveCvDraft(userId, version.cv);
}

export type CvField =
  | keyof typeof SAMPLE_CV.personalInfo
  | "template"
  | "experiences"
  | "education"
  | "skills"
  | "languages";

/** The CV as short texts, one for each part, for showing and comparing. */
export function cvParts(cv: CvDraft): { field: CvField; text: string }[] {
  const join = (...values: string[]) => values.filter((value) => value.trim()).join(" · ");
  const lines = (values: string[]) => values.filter(Boolean).join("\n");
  const info = cv.personalInfo;
  return [
    { field: "fullName", text: info.fullName },
    { field: "role", text: info.role },
    { field: "email", text: info.email },
    { field: "phone", text: info.phone },
    { field: "location", text: info.location },
    { field: "website", text: info.website },
    { field: "summary", text: info.summary },
    {
      field: "experiences",
      text: lines(
        cv.experiences.map((item) =>
          lines([join(item.role, item.company, item.period), item.description])
        )
      ),
    },
    {
      field: "education",
      text: lines(cv.education.map((item) => join(item.degree, item.school, item.year))),
    },
    { field: "skills", text: cv.skills.join(", ") },
    { field: "languages", text: lines(cv.languages.map((item) => join(item.name, item.level))) },
    { field: "template", text: cv.template },
  ];
}

export function compareCvs(before: CvDraft, after: CvDraft) {
  const newParts = cvParts(after);
  return cvParts(before).flatMap(({ field, text }, i) =>
    text === newParts[i].text ? [] : [{ field, before: text, after: newParts[i].text }]
  );
}
