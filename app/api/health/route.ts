import { HeadBucketCommand } from "@aws-sdk/client-s3";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { s3, UPLOADS_BUCKET } from "@/lib/storage";

// Checks each Neon service on this environment's branch. Reports only ok/error, never data.
export async function GET() {
  await connection();
  const check = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      return "ok";
    } catch (error) {
      return `error: ${error instanceof Error ? error.message : String(error)}`;
    }
  };
  const result = {
    branch: process.env.NEON_BRANCH ?? "unknown",
    postgres: await check(() => db.query("select 1")),
    auth: await check(async () => {
      const response = await fetch(`${process.env.NEON_AUTH_BASE_URL}/ok`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
    }),
    storage: await check(() => s3.send(new HeadBucketCommand({ Bucket: UPLOADS_BUCKET }))),
  };
  const healthy = result.postgres === "ok" && result.auth === "ok" && result.storage === "ok";
  return Response.json(result, { status: healthy ? 200 : 503 });
}
