import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getAdminWorkspace } from "@/lib/admin/workspace";

const maximumImageBytes = 6 * 1024 * 1024;
const maximumRequestBytes = maximumImageBytes + 64 * 1024;
const imageFormats = [
  {
    mimeType: "image/jpeg",
    extension: "jpg",
    matches: (bytes: Buffer) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  },
  {
    mimeType: "image/png",
    extension: "png",
    matches: (bytes: Buffer) =>
      bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  {
    mimeType: "image/webp",
    extension: "webp",
    matches: (bytes: Buffer) =>
      bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WEBP",
  },
] as const;

function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function readBoundedBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return Buffer.concat(chunks, totalBytes);
      totalBytes += value.byteLength;
      if (totalBytes > maximumRequestBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Image uploads must come from this site." }, { status: 403 });
  }

  const workspace = await getAdminWorkspace();
  if (!workspace) return Response.json({ error: "Sign in to upload images." }, { status: 401 });
  if (workspace.principal.role !== "OWNER" && workspace.principal.role !== "ADMIN") {
    return Response.json({ error: "Only owners and administrators can upload images." }, { status: 403 });
  }

  const body = await readBoundedBody(request);
  if (!body) {
    return Response.json({ error: "Images must be 6 MB or smaller." }, { status: 413 });
  }

  const formData = await new Request(request.url, {
    method: request.method,
    headers: request.headers,
    body,
  }).formData();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ error: "Choose an image file to upload." }, { status: 400 });
  }
  if (file.size > maximumImageBytes) {
    return Response.json({ error: "Images must be 6 MB or smaller." }, { status: 413 });
  }

  const format = imageFormats.find((candidate) => candidate.mimeType === file.type);
  if (!format) {
    return Response.json({ error: "Use a JPEG, PNG, or WebP image." }, { status: 415 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  if (!format.matches(bytes)) {
    return Response.json({ error: "The selected file is not a valid image of that type." }, { status: 415 });
  }

  const filename = `${randomUUID()}.${format.extension}`;
  const uploadDirectory = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadDirectory, { recursive: true });
  await writeFile(path.join(uploadDirectory, filename), bytes, { flag: "wx" });

  return Response.json(
    { url: `/uploads/${filename}` },
    { headers: { "Cache-Control": "no-store" } },
  );
}
