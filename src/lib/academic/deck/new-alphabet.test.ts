import { describe, expect, it } from "vitest";
import { slideToNewUzbek } from "./new-alphabet";
import type { SlideItem } from "./types";

describe("slideToNewUzbek", () => {
  it("converts the slide text and keeps the photo, query and kinds", () => {
    const slide: SlideItem = {
      slideNumber: 2,
      type: "content",
      title: "O‘quv jarayonida shaxs",
      sectionLabel: "I BOB | NAZARIY ASOSLAR",
      bulletPoints: ["Choraklik natijalar", "Bog‘liqlik tahlili"],
      cards: [{ heading: "Ish", points: ["Shart: o‘rganish"] }],
      chart: {
        type: "bar",
        title: "O‘sish",
        labels: ["Chorak 1"],
        series: [{ name: "Shahar", values: [1] }],
        unit: "%",
      },
      speakerNotes: "Hurmatli o‘qituvchilar",
      imageQuery: "school children",
      image: {
        url: "/api/slide-image?src=shahar.jpg",
        width: 10,
        height: 10,
        credit: "x",
        source: "user",
      },
    };
    const out = slideToNewUzbek(slide);
    expect(out.title).toBe("Öquv jarayonida şaxs");
    expect(out.bulletPoints).toEqual(["Çoraklik natijalar", "Boğliqlik tahlili"]);
    expect(out.cards?.[0]).toEqual({ heading: "Iş", points: ["Şart: örganiş"] });
    expect(out.chart?.title).toBe("Ösiş");
    expect(out.chart?.series[0].name).toBe("Şahar");
    expect(out.chart?.type).toBe("bar");
    expect(out.speakerNotes).toBe("Hurmatli öqituvçilar");
    expect(out.imageQuery).toBe("school children");
    expect(out.image?.url).toBe("/api/slide-image?src=shahar.jpg");
    expect(out.type).toBe("content");
  });
});
