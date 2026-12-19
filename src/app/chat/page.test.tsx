import { describe, expect, it, vi } from "vitest";

const { mockPermanentRedirect } = vi.hoisted(() => ({
  mockPermanentRedirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));
vi.mock("next/navigation", () => ({ permanentRedirect: mockPermanentRedirect }));

import ChatPage from "./page";

describe("/chat", () => {
  it("permanently redirects the old Nova Chat to AI Chat", () => {
    expect(() => ChatPage()).toThrow("NEXT_REDIRECT");
    expect(mockPermanentRedirect).toHaveBeenCalledWith("/ai-chat");
  });
});
