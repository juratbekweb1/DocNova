// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { consumeTelegramLoginToken, createTelegramLoginLink } from "./telegram-login";

const rows = new Map<string, { identifier: string; expires: Date }>();
vi.mock("@/lib/prisma", () => ({
  prisma: {
    verificationToken: {
      findUnique: async ({ where }: { where: { token: string } }) => rows.get(where.token) ?? null,
      create: async ({ data }: { data: { token: string; identifier: string; expires: Date } }) =>
        rows.set(data.token, data),
      deleteMany: async ({
        where,
      }: {
        where: { token?: string; identifier?: string; expires?: { gte: Date } };
      }) => {
        let count = 0;
        for (const [token, row] of rows) {
          if (where.token && token !== where.token) continue;
          if (where.identifier && row.identifier !== where.identifier) continue;
          if (where.expires && row.expires < where.expires.gte) continue;
          rows.delete(token);
          count++;
        }
        return { count };
      },
    },
  },
}));

const tokenOf = (link: string) => new URL(link).searchParams.get("token")!;

describe("telegram sign-in link", () => {
  beforeEach(() => rows.clear());

  it("signs in the Telegram account it was made for, once", async () => {
    const token = tokenOf(await createTelegramLoginLink(42));
    const uses = await Promise.all([
      consumeTelegramLoginToken(token),
      consumeTelegramLoginToken(token),
    ]);
    expect(uses.filter(Boolean)).toEqual(["42"]);
  });

  it("stops working after 10 minutes and when a newer link is made", async () => {
    const old = tokenOf(await createTelegramLoginLink(42));
    const token = tokenOf(await createTelegramLoginLink(42));
    expect(await consumeTelegramLoginToken(old)).toBeNull();
    rows.get(token)!.expires = new Date(Date.now() - 1);
    expect(await consumeTelegramLoginToken(token)).toBeNull();
  });

  it("never accepts link tokens or bot sessions", async () => {
    const expires = new Date(Date.now() + 60_000);
    rows.set("a", { identifier: "tg_link_42", expires });
    rows.set("tg_sess_42", { identifier: "e30=", expires });
    expect(await consumeTelegramLoginToken("a")).toBeNull();
    expect(await consumeTelegramLoginToken("tg_sess_42")).toBeNull();
    expect(rows.size).toBe(2);
  });
});
