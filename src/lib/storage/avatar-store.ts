import { get, put } from "@vercel/blob";
import { mkdir, readFile, writeFile } from "fs/promises";
import os from "os";
import path from "path";

/**
 * Profile pictures. Vercel's disk is read-only, so they live in private Blob storage and are
 * served by /api/user/avatar. Without Blob (local development) they go to a temporary folder.
 */
const usesBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
const blobPath = (userId: string) => `avatars/${userId}`;
const localPath = (userId: string) => path.join(os.tmpdir(), "docnova-avatars", userId);

export async function saveAvatar(userId: string, image: Buffer, contentType: string) {
  if (usesBlob()) {
    await put(blobPath(userId), image, { access: "private", contentType, allowOverwrite: true });
    return;
  }
  await mkdir(path.dirname(localPath(userId)), { recursive: true });
  await writeFile(localPath(userId), image);
}

export async function readAvatar(userId: string): Promise<Uint8Array | null> {
  if (usesBlob()) {
    const result = await get(blobPath(userId), { access: "private", useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    return new Uint8Array(await new Response(result.stream).arrayBuffer());
  }
  return readFile(localPath(userId)).catch(() => null);
}
