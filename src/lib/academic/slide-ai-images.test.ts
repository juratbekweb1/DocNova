// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  aiImagesEnabled,
  buildImagePrompt,
  generateSlideImages,
  MAX_AI_IMAGES,
  resetAiImagePause,
} from "./slide-ai-images";

// A real 2x2 PNG, so the JPEG re-encode runs for real.
const PNG_2X2 =
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==";

function imageReply() {
  return new Response(
    JSON.stringify({
      candidates: [
        { content: { parts: [{ inlineData: { mimeType: "image/png", data: PNG_2X2 } }] } },
      ],
    }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
}

const slides = [
  { title: "AI ta'limda", type: "title", query: "students laptops classroom" },
  { title: "Raqamlar", type: "content", query: "" },
  { title: "Tyutorlar", type: "content", query: "teacher tablet student" },
  { title: "II bo'lim", type: "section", query: "university lecture hall" },
];

describe("slide AI images", () => {
  beforeEach(() => {
    resetAiImagePause();
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("SLIDE_AI_IMAGES", "on");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("stays off unless switched on", async () => {
    vi.stubEnv("SLIDE_AI_IMAGES", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(aiImagesEnabled()).toBe(false);
    expect(await generateSlideImages(slides, [true, true, true, true], "AI", 30_000)).toEqual([
      null,
      null,
      null,
      null,
    ]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("draws one picture per photo slide from that slide's own subject", async () => {
    const prompts: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        prompts.push(JSON.parse(String(init.body)).contents[0].parts[0].text);
        return imageReply();
      })
    );
    const out = await generateSlideImages(slides, [true, true, false, true], "AI ta'limda", 30_000);

    // Slide 2 has no photo phrase and slide 3 shows no photo: no picture for them.
    expect(out.map(Boolean)).toEqual([true, false, false, true]);
    expect(out[0]?.url.startsWith("data:image/jpeg;base64,")).toBe(true);
    expect(out[0]?.source).toBe("ai");
    expect(prompts).toHaveLength(2);
    expect(prompts.join("\n")).toContain("Show: students laptops classroom.");
    expect(prompts.join("\n")).toContain('Slide title: "II bo\'lim"');
  });

  it("caps the pictures per deck, cover and sections first", async () => {
    const fetchMock = vi.fn(async () => imageReply());
    vi.stubGlobal("fetch", fetchMock);
    const many = Array.from({ length: 20 }, (_, i) => ({
      title: `S${i}`,
      type: i === 15 ? "section" : "content",
      query: "office meeting",
    }));
    const out = await generateSlideImages(
      many,
      many.map(() => true),
      "T",
      30_000
    );
    expect(fetchMock).toHaveBeenCalledTimes(MAX_AI_IMAGES);
    expect(out[15]).not.toBeNull();
    expect(out[19]).toBeNull();
  });

  it("stops asking after a quota error and leaves the stock photos", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 429 }));
    vi.stubGlobal("fetch", fetchMock);
    const first = await generateSlideImages(slides, [true, true, true, true], "T", 30_000);
    expect(first.every((x) => x === null)).toBe(true);
    expect(aiImagesEnabled()).toBe(false);
    const calls = fetchMock.mock.calls.length;
    await generateSlideImages(slides, [true, true, true, true], "T", 30_000);
    expect(fetchMock.mock.calls.length).toBe(calls);
  });

  it("asks for a picture without any text in it", () => {
    const prompt = buildImagePrompt({ topic: "T", title: "S", query: "q", kind: "content" });
    expect(prompt).toContain("No text");
    expect(prompt).toContain("exactly what the slide explains");
  });
});
