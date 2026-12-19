import { describe, expect, it } from "vitest";
import { MAX_CHAT_CONTEXT_CHARS, MAX_CHAT_TURNS, toChatTurns } from "./chat-turns";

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
});
