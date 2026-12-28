import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { createAuthAdapter, fillOAuthProfile } from "./auth-adapter";

const google = {
  userId: "u1",
  type: "oauth",
  provider: "google",
  providerAccountId: "g1",
  access_token: "a",
};

describe("createAuthAdapter", () => {
  it("links a Google account even when Google sends a field the table does not have", async () => {
    const create = vi.fn();
    const adapter = createAuthAdapter({ account: { create } } as unknown as PrismaClient);
    await adapter.linkAccount!({ ...google, refresh_token_expires_in: 604799 } as never);
    expect(create).toHaveBeenCalledWith({ data: google });
  });
});

describe("fillOAuthProfile", () => {
  const run = async (current: object) => {
    const update = vi.fn();
    const findUnique = vi.fn().mockResolvedValue(current);
    await fillOAuthProfile({ user: { findUnique, update } } as unknown as PrismaClient, {
      id: "u1",
      name: "Ali",
      email: "ali.v@gmail.com",
      image: "pic",
    });
    return update.mock.calls[0]?.[0].data;
  };

  it("fills the empty profile of a new person", async () => {
    const data = await run({ username: null, displayName: null, avatar: null, name: "Ali" });
    expect(data).toEqual({
      username: expect.stringMatching(/^aliv_\d{4}$/),
      displayName: "Ali",
      avatar: "pic",
    });
  });

  it("leaves an existing user's profile and plan alone", async () => {
    expect(await run({ username: "ali", displayName: "A", avatar: "x", name: "Ali" })).toBe(
      undefined
    );
  });
});
