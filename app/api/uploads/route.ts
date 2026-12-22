import { randomUUID } from "node:crypto";
import { auth } from "@/lib/auth/server";
import { presignDownload, presignUpload } from "@/lib/storage";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

// POST { contentType } → a short-lived presigned PUT URL. The browser uploads straight to
// Neon Object Storage, so file bytes never pass through this server. Signed-in users only.
export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { contentType } = (await request.json().catch(() => ({}))) as { contentType?: string };
  if (!contentType || !ALLOWED.has(contentType)) {
    return Response.json({ error: "Only JPEG, PNG or WebP images are allowed." }, { status: 400 });
  }
  const ext = contentType.split("/")[1];
  const key = `users/${session.user.id}/${randomUUID()}.${ext}`;
  return Response.json({ key, uploadUrl: await presignUpload(key, contentType) });
}

// GET ?key=… → a short-lived presigned GET URL, only for the signed-in user's own files.
export async function GET(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const key = new URL(request.url).searchParams.get("key") ?? "";
  if (!key.startsWith(`users/${session.user.id}/`)) return Response.json({ error: "Forbidden" }, { status: 403 });
  return Response.json({ downloadUrl: await presignDownload(key) });
}
