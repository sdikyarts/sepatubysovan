import { expect, it, vi } from "vitest";

const sdk = vi.hoisted(() => ({
  getSignedUrl: vi.fn(async (_client: unknown, command: { kind: string; input: Record<string, string> }) => `https://signed/${command.kind}/${command.input.Key}`),
  clientOptions: [] as unknown[],
}));
vi.mock("@aws-sdk/client-s3", () => ({
  S3Client: class { constructor(options: unknown) { sdk.clientOptions.push(options); } },
  PutObjectCommand: class { kind = "put"; constructor(public input: unknown) {} },
  GetObjectCommand: class { kind = "get"; constructor(public input: unknown) {} },
}));
vi.mock("@aws-sdk/s3-request-presigner", () => ({ getSignedUrl: sdk.getSignedUrl }));

import { presignDownload, presignUpload, s3, UPLOADS_BUCKET } from "./storage";

it("uses path-style addressing for Neon storage", () => {
  expect(sdk.clientOptions).toEqual([{ forcePathStyle: true }]);
});

it("signs a 5-minute upload with the content type", async () => {
  expect(await presignUpload("a/b.png", "image/png")).toBe("https://signed/put/a/b.png");
  expect(sdk.getSignedUrl).toHaveBeenLastCalledWith(s3, expect.objectContaining({ input: { Bucket: UPLOADS_BUCKET, Key: "a/b.png", ContentType: "image/png" } }), { expiresIn: 300 });
});

it("signs a 5-minute download from the private bucket", async () => {
  expect(await presignDownload("a/b.png")).toBe("https://signed/get/a/b.png");
  expect(sdk.getSignedUrl).toHaveBeenLastCalledWith(s3, expect.objectContaining({ input: { Bucket: "uploads", Key: "a/b.png" } }), { expiresIn: 300 });
});
