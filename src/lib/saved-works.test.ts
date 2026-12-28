import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  document: { create: vi.fn(), findMany: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));

import { getWork, listWorks, removeWork, saveWork } from "./saved-works";
import { formatWorkDate, workKindOf } from "./work-kinds";

const base = {
  userId: "u1",
  topic: "Yashil energetika",
  workType: "Kurs ishi",
  markdown: "# KIRISH",
};

beforeEach(() => {
  vi.clearAllMocks();
  db.document.create.mockResolvedValue({ id: "w1" });
});

describe("saveWork", () => {
  it("stores the work for its owner with its kind and text", async () => {
    expect(await saveWork({ ...base, subject: "Iqtisodiyot" })).toBe("w1");
    const { data } = db.document.create.mock.calls[0][0];
    expect(data).toMatchObject({ userId: "u1", title: "Yashil energetika", status: "PUBLISHED" });
    expect(data.metadata.create.value).toMatchObject({
      kind: "coursework",
      subject: "Iqtisodiyot",
    });
    expect(data.versions.create.snapshot.markdown).toBe("# KIRISH");
  });

  it("names a work written from a photo after its first heading", async () => {
    await saveWork({ ...base, topic: "", markdown: "Matn\n# 1. **Suv resurslari**\n\nmatn" });
    expect(db.document.create.mock.calls[0][0].data.title).toBe("1. Suv resurslari");
  });

  it("saves nothing for a guest or an empty result", async () => {
    expect(await saveWork({ ...base, userId: undefined })).toBeNull();
    expect(await saveWork({ ...base, markdown: " " })).toBeNull();
    expect(db.document.create).not.toHaveBeenCalled();
  });

  it("does not take the finished work away when the database fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    db.document.create.mockRejectedValue(new Error("down"));
    expect(await saveWork(base)).toBeNull();
    log.mockRestore();
  });
});

describe("listWorks", () => {
  it("leads every kind of document to the page that can open it", async () => {
    const createdAt = new Date("2026-12-29T09:05:00Z");
    db.document.findMany.mockResolvedValue([
      {
        id: "a",
        title: "A",
        type: "REPORT",
        createdAt,
        metadata: [{ key: "work", value: { kind: "slides", workType: "Taqdimot" } }],
      },
      {
        id: "b",
        title: "B",
        type: "REPORT",
        createdAt,
        metadata: [{ key: "workType", value: "Mustaqil ish" }],
      },
      { id: "c", title: "C", type: "CV", createdAt, metadata: [] },
    ]);
    const works = await listWorks("u1");
    expect(works.map((w) => [w.kind, w.href, w.hasText])).toEqual([
      ["slides", "/academic/presentation?work=a", false],
      ["independent", "/dashboard/documents/b", true],
      ["cv", "/dashboard/editor/c", false],
    ]);
    expect(db.document.findMany.mock.calls[0][0].where).toEqual({ userId: "u1", deletedAt: null });
  });
});

describe("one work", () => {
  it("is looked up and removed only among its owner's works", async () => {
    db.document.findFirst.mockResolvedValue(null);
    db.document.updateMany.mockResolvedValue({ count: 0 });
    expect(await getWork("u2", "w1")).toBeNull();
    expect(await removeWork("u2", "w1")).toBe(false);
    const where = { id: "w1", userId: "u2", deletedAt: null };
    expect(db.document.findFirst.mock.calls[0][0].where).toEqual(where);
    expect(db.document.updateMany.mock.calls[0][0].where).toEqual(where);
  });
});

describe("work kinds and dates", () => {
  it.each([
    ["Bakalavr Bitiruv Malakaviy Ishi (BMI)", "diploma"],
    ["Mustaqil ish", "independent"],
    ["Referat", "referat"],
    ["Ilmiy maqola (OAK / Scopus)", "article"],
    ["Boshqa", "other"],
  ])("%s is %s", (workType, kind) => expect(workKindOf(workType)).toBe(kind));

  it("shows the date in Tashkent time", () => {
    expect(formatWorkDate("2026-12-31T20:30:00Z", "uz")).toBe("1-yanvar 2027, 01:30");
    expect(formatWorkDate("2026-12-29T09:05:00Z", "ru")).toBe("29 декабря 2026, 14:05");
  });
});
