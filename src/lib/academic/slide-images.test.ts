// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanImageQuery,
  findSlideImages,
  isAllowedImageUrl,
  isBadTitle,
  photoSeries,
  titleMatchesQuery,
} from "./slide-images";
import { coverCrop } from "./slide-image-client";

function wikimediaPage(
  index: number,
  name: string,
  width = 1024,
  height = 683,
  mime = "image/jpeg"
) {
  return {
    title: `File:${name}`,
    index,
    imageinfo: [
      {
        mime,
        width,
        height,
        thumburl: `https://upload.wikimedia.org/thumb/${encodeURIComponent(name)}`,
        thumbwidth: width,
        thumbheight: height,
        extmetadata: {
          Artist: { value: "<a href='x'>Jane Doe</a>" },
          LicenseShortName: { value: "CC BY 4.0" },
        },
      },
    ],
  };
}

function wikimediaResponse(pages: ReturnType<typeof wikimediaPage>[]) {
  return new Response(
    JSON.stringify({ query: { pages: Object.fromEntries(pages.map((p, i) => [String(i), p])) } }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("isAllowedImageUrl", () => {
  it("allows only https photo hosts", () => {
    expect(isAllowedImageUrl("https://upload.wikimedia.org/a.jpg")).toBe(true);
    expect(isAllowedImageUrl("https://images.pexels.com/photos/1.jpeg")).toBe(true);
    expect(isAllowedImageUrl("http://upload.wikimedia.org/a.jpg")).toBe(false);
    expect(isAllowedImageUrl("https://evil.example.com/a.jpg")).toBe(false);
    expect(isAllowedImageUrl("https://upload.wikimedia.org.evil.com/a.jpg")).toBe(false);
    expect(isAllowedImageUrl("https://user:pw@upload.wikimedia.org/a.jpg")).toBe(false);
    expect(isAllowedImageUrl("not a url")).toBe(false);
  });
});

describe("cleanImageQuery", () => {
  it("strips symbols and keeps at most five words", () => {
    expect(cleanImageQuery("  solar power plant!!  ")).toBe("solar power plant");
    expect(cleanImageQuery("a b c d e f g")).toBe("a b c d e");
    expect(cleanImageQuery(42)).toBe("");
  });
});

describe("findSlideImages", () => {
  it("gives each slide a different topic photo and skips logos and non-photos", async () => {
    const fetchMock = vi.fn(async () =>
      wikimediaResponse([
        wikimediaPage(1, "Company logo.jpg"),
        wikimediaPage(2, "Solar farm.jpg"),
        wikimediaPage(3, "Solar farm at sunrise.jpg"),
        wikimediaPage(5, "Book of styles solar farm (1910).jpg"),
        wikimediaPage(6, "Solar eclipse.jpg"),
        wikimediaPage(4, "Solar diagram.png", 1024, 683, "image/png"),
      ])
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await findSlideImages(["solar farm", "solar farm"]);

    expect(result).toHaveLength(2);
    expect(result[0]?.url).toContain("Solar%20farm");
    expect(result[1]?.url).toContain("Solar%20farm%20at%20sunrise");
    expect(result[0]?.credit).toBe("Wikimedia Commons: Jane Doe, CC BY 4.0");
    // Same query searched once.
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("tries shorter forms of a phrase that finds nothing, and shares spare photos", async () => {
    const searched: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL | Request) => {
        const q = new URL(String(url)).searchParams.get("gsrsearch") ?? "";
        searched.push(q.replace(" filetype:bitmap", ""));
        // Only the short form "kindergarten teacher" has results (two photos).
        return q.startsWith("kindergarten teacher filetype")
          ? wikimediaResponse([
              wikimediaPage(1, "Kindergarten teacher with children.jpg"),
              wikimediaPage(2, "Kindergarten teacher outdoors.jpg"),
            ])
          : wikimediaResponse([]);
      })
    );

    const result = await findSlideImages(
      ["kindergarten teacher reading circle", "quantum flux capacitor", "anything"],
      { wanted: [true, true, false] }
    );

    expect(searched).toContain("kindergarten teacher reading circle");
    expect(searched).toContain("kindergarten teacher");
    expect(result[0]?.url).toContain("Kindergarten%20teacher%20with%20children");
    // Nothing found for slide 2: it gets the deck's spare photo instead of none.
    expect(result[1]?.url).toContain("Kindergarten%20teacher%20outdoors");
    // Slide 3 shows no photo, so it is not searched at all.
    expect(result[2]).toBeNull();
    expect(searched.some((q) => q.startsWith("anything"))).toBe(false);
  });

  it("returns null for a slide when nothing is found or the network fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      })
    );
    await expect(findSlideImages(["bank office"], { fallbackQuery: "bank" })).resolves.toEqual([
      null,
    ]);
  });

  it("uses Pexels first when a key is set", async () => {
    const fetchMock = vi.fn(async (url: string | URL | Request) => {
      expect(String(url)).toContain("api.pexels.com");
      return new Response(
        JSON.stringify({
          photos: [
            { photographer: "Ali", src: { landscape: "https://images.pexels.com/photos/1.jpeg" } },
          ],
        }),
        { status: 200 }
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const [image] = await findSlideImages(["classroom"], { pexelsApiKey: "test-key" });
    expect(image).toMatchObject({ source: "pexels", credit: "Pexels: Ali" });
  });
});

describe("coverCrop", () => {
  it("crops the sides of a wide photo", () => {
    expect(coverCrop(2000, 1000, 4, 3)).toEqual({
      sx: (2000 - 1000 * (4 / 3)) / 2,
      sy: 0,
      sw: 1000 * (4 / 3),
      sh: 1000,
    });
  });
  it("crops top and bottom of a tall photo", () => {
    expect(coverCrop(900, 1600, 16, 9)).toEqual({
      sx: 0,
      sy: (1600 - 900 * (9 / 16)) / 2,
      sw: 900,
      sh: 900 * (9 / 16),
    });
  });
});

describe("titleMatchesQuery", () => {
  it("needs two shared words when the query has two or more", () => {
    expect(titleMatchesQuery("File:Bank_office_interior.jpg", "bank office interior")).toBe(true);
    expect(titleMatchesQuery("File:Modern_desk_table.jpg", "modern office desk")).toBe(false);
    expect(titleMatchesQuery("File:Server_room.jpg", "server")).toBe(true);
    expect(titleMatchesQuery("File:Anything.jpg", "future concept")).toBe(false);
  });
});

describe("isBadTitle", () => {
  it("rejects schemes, signs, memorials, space hardware, old photos and long descriptions", () => {
    expect(isBadTitle("File:Electricity_grid_schema-_lang-de.jpg")).toBe(true);
    expect(isBadTitle("File:ATM Machine RAS Syndrome sign.jpg")).toBe(true);
    expect(isBadTitle("File:Memorial tablet Juhász Gyula.JPG")).toBe(true);
    expect(
      isBadTitle("File:BurstCube Gets Its Solar Panels (SVS14488 - BurstCube SolarPanels-08).jpg")
    ).toBe(true);
    expect(
      isBadTitle("File:Customers inside Washington Mutual Savings Bank, ca 1923 (MOHAI 4311).jpg")
    ).toBe(true);
    expect(isBadTitle("File:Bank interior 1958.jpg")).toBe(true);
    expect(
      isBadTitle(`File:${"This clay tablet represents a classroom experiment ".repeat(3)}.jpg`)
    ).toBe(true);
    expect(isBadTitle("File:Solar diagram.svg")).toBe(true);
  });

  it("keeps ordinary photos, including geograph.org.uk ones and modern dates", () => {
    expect(
      isBadTitle("File:Grid electricity substation at Botley Wood - geograph.org.uk - 451063.jpg")
    ).toBe(false);
    expect(isBadTitle("File:Euro coins and banknotes.jpg")).toBe(false);
    expect(isBadTitle("File:Cotton field (Tashkent region, Uzbekistan)-02.jpg")).toBe(false);
    expect(isBadTitle("File:ATM-Croatia-2024.jpg")).toBe(false);
    expect(isBadTitle("File:Students using a computer laptop.jpg")).toBe(false);
  });
});

describe("photoSeries", () => {
  it("treats shots of one series as the same photo", () => {
    const a =
      "https://upload.wikimedia.org/x/1280px-Lecture_Theatre_Block%2C_Brunel_University_-_20230921065435.jpg?utm=1";
    const b =
      "https://upload.wikimedia.org/y/1280px-Lecture_Theatre_Block%2C_Brunel_University_-_20230921065401.jpg";
    expect(photoSeries(a)).toBe(photoSeries(b));
    expect(photoSeries(a)).not.toBe(photoSeries("https://x/1280px-Solar_farm.jpg"));
  });
});

describe("findSlideImages fillGaps", () => {
  it("gives a general topic photo only to slides allowed to take one", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL | Request) => {
        const q = new URL(String(url)).searchParams.get("gsrsearch") ?? "";
        return q.startsWith("solar farm filetype")
          ? wikimediaResponse([
              wikimediaPage(1, "Solar farm.jpg"),
              wikimediaPage(2, "Solar farm field.jpg"),
            ])
          : wikimediaResponse([]);
      })
    );
    const result = await findSlideImages(
      ["solar farm", "quantum flux capacitor", "zebra unicorn"],
      {
        fillGaps: [true, false, true],
      }
    );
    expect(result[0]?.url).toContain("Solar%20farm");
    // A text slide whose own search found nothing shows no photo rather than an unrelated one.
    expect(result[1]).toBeNull();
    expect(result[2]?.url).toContain("Solar%20farm%20field");
  });
});
