import { describe, expect, it } from "vitest";
import {
  MAX_CHAT_CONTEXT_CHARS,
  MAX_CHAT_CONTEXT_IMAGES,
  MAX_CHAT_IMAGE_CHARS,
  MAX_CHAT_IMAGES,
  MAX_CHAT_MESSAGE_CHARS,
  MAX_CHAT_TURNS,
  toChatTurns,
} from "./chat-turns";

describe("toChatTurns", () => {
  it("maps assistant to model and skips blank messages", () => {
    expect(
      toChatTurns([
        { role: "user", content: " Salom " },
        { role: "assistant", content: "Va alaykum assalom" },
        { role: "user", content: "   " },
        { role: "user", content: "Savol" },
      ])
    ).toEqual([
      { role: "user", text: "Salom" },
      { role: "model", text: "Va alaykum assalom" },
      { role: "user", text: "Savol" },
    ]);
  });

  it("rejects anything that is not a conversation ending with the user", () => {
    expect(toChatTurns(undefined)).toBeNull();
    expect(toChatTurns([])).toBeNull();
    expect(toChatTurns([{ role: "system", content: "x" }])).toBeNull();
    expect(toChatTurns([{ role: "user", content: 5 }])).toBeNull();
    expect(
      toChatTurns([
        { role: "user", content: "a" },
        { role: "assistant", content: "b" },
      ])
    ).toBeNull();
  });

  it("keeps only the newest turns within the context budget", () => {
    const long = "x".repeat(MAX_CHAT_CONTEXT_CHARS / 5);
    const messages = Array.from({ length: 10 }, (_, i) => ({
      role: i % 2 === 0 ? "user" : "assistant",
      content: `${i}${long}`,
    }));
    messages.push({ role: "user", content: "oxirgi" });
    const turns = toChatTurns(messages)!;
    const total = turns.reduce((sum, t) => sum + t.text.length, 0);
    expect(total).toBeLessThanOrEqual(MAX_CHAT_CONTEXT_CHARS);
    expect(turns[0].role).toBe("user");
    expect(turns[turns.length - 1].text).toBe("oxirgi");
  });

  it("never keeps more than MAX_CHAT_TURNS turns", () => {
    const messages = Array.from({ length: 101 }, (_, i) => ({
      role: i % 2 === 0 ? "user" : "assistant",
      content: `m${i}`,
    }));
    const turns = toChatTurns(messages)!;
    expect(turns.length).toBeLessThanOrEqual(MAX_CHAT_TURNS);
    expect(turns[turns.length - 1].text).toBe("m100");
  });

  it("shortens our own long answer instead of refusing the next question", () => {
    const turns = toChatTurns([
      { role: "user", content: "a" },
      { role: "assistant", content: "x".repeat(MAX_CHAT_MESSAGE_CHARS + 500) },
      { role: "user", content: "davom et" },
    ])!;
    expect(turns).toHaveLength(3);
    expect(turns[1].text).toHaveLength(MAX_CHAT_MESSAGE_CHARS);
  });

  const picture = "data:image/jpeg;base64,/9j/AAAA";

  it("accepts a picture with or without words", () => {
    expect(toChatTurns([{ role: "user", content: "Yeching", images: [picture] }])).toEqual([
      { role: "user", text: "Yeching", images: [{ mimeType: "image/jpeg", data: "/9j/AAAA" }] },
    ]);
    expect(toChatTurns([{ role: "user", content: "", images: [picture] }])![0].text).toBeTruthy();
  });

  it("refuses anything that is not an allowed picture", () => {
    const send = (images: unknown) => toChatTurns([{ role: "user", content: "a", images }]);
    expect(send("x")).toBeNull();
    expect(send(["https://example.test/a.jpg"])).toBeNull();
    expect(send(["data:image/svg+xml;base64,AAAA"])).toBeNull();
    expect(send(["data:image/jpeg;base64,<script>"])).toBeNull();
    expect(send([picture + "A".repeat(MAX_CHAT_IMAGE_CHARS)])).toBeNull();
    expect(send(Array(MAX_CHAT_IMAGES + 1).fill(picture))).toBeNull();
  });

  it("drops the oldest pictures but keeps their words", () => {
    const messages = Array.from({ length: MAX_CHAT_CONTEXT_IMAGES + 1 }, (_, i) => [
      { role: "user", content: `savol ${i}`, images: [picture] },
      { role: "assistant", content: "javob" },
    ])
      .flat()
      .slice(0, -1);
    const turns = toChatTurns(messages)!;
    expect(turns[0].images).toBeUndefined();
    expect(turns[0].text).toContain("savol 0");
    expect(turns.filter((t) => t.images)).toHaveLength(MAX_CHAT_CONTEXT_IMAGES);
  });
});
