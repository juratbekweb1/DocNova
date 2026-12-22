// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { get, put } from "@vercel/blob";
import { sniffImageType } from "@/lib/image-type";
import { readAvatar, saveAvatar } from "./avatar-store";

vi.mock("@vercel/blob", () => ({ get: vi.fn(), put: vi.fn() }));

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8]);

describe("avatar store", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("keeps one private picture per user in Blob storage", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test");
    await saveAvatar("u1", JPEG, "image/jpeg");
    expect(put).toHaveBeenCalledWith("avatars/u1", JPEG, {
      access: "private",
      contentType: "image/jpeg",
      allowOverwrite: true,
    });

    vi.mocked(get).mockResolvedValue({
      statusCode: 200,
      stream: new Response(JPEG).body,
    } as never);
    expect(Buffer.from((await readAvatar("u1"))!)).toEqual(JPEG);
  });

  it("answers nothing when there is no picture", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test");
    vi.mocked(get).mockResolvedValue(null as never);
    expect(await readAvatar("u1")).toBeNull();
  });
});

describe("sniffImageType", () => {
  it("knows pictures by their bytes, not by their name", () => {
    expect(sniffImageType(JPEG)).toBe("image/jpeg");
    expect(sniffImageType(Buffer.from("\x89PNG\r\n\x1a\n", "latin1"))).toBe("image/png");
    expect(sniffImageType(Buffer.from("RIFF0000WEBPVP8 "))).toBe("image/webp");
    expect(sniffImageType(Buffer.from("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffImageType(Buffer.alloc(0))).toBeNull();
  });
});
