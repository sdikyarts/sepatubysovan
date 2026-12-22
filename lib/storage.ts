import "server-only";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Neon Object Storage (S3-compatible, branch-scoped). Endpoint, region and credentials come
// from the AWS_* env vars Neon writes for this branch; Neon requires path-style addressing.
export const s3 = new S3Client({ forcePathStyle: true });

// Declared in neon.ts. Private: every read/write needs a credential or a presigned URL.
export const UPLOADS_BUCKET = "uploads";

const EXPIRES_IN = 60 * 5; // seconds

export function presignUpload(key: string, contentType: string) {
  return getSignedUrl(s3, new PutObjectCommand({ Bucket: UPLOADS_BUCKET, Key: key, ContentType: contentType }), { expiresIn: EXPIRES_IN });
}

export function presignDownload(key: string) {
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: UPLOADS_BUCKET, Key: key }), { expiresIn: EXPIRES_IN });
}
