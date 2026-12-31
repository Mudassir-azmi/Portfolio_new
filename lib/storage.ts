import "server-only";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Neon Object Storage (S3-compatible). Env vars come from `neon env pull`
// (AWS_*) plus NEON_BUCKET, the name of a public_read bucket.
let client: S3Client | undefined;

function endpoint(): string {
  const url = process.env.AWS_ENDPOINT_URL_S3;
  if (!url) throw new Error("AWS_ENDPOINT_URL_S3 is not set. See .env.example");
  return url.replace(/\/$/, "");
}

function s3(): S3Client {
  const { AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY } = process.env;
  if (!AWS_ACCESS_KEY_ID || !AWS_SECRET_ACCESS_KEY) {
    throw new Error("Neon storage keys are not set. See .env.example");
  }
  client ??= new S3Client({
    endpoint: endpoint(),
    region: AWS_REGION || "us-east-2",
    credentials: { accessKeyId: AWS_ACCESS_KEY_ID, secretAccessKey: AWS_SECRET_ACCESS_KEY },
    forcePathStyle: true, // Neon supports path-style only
    requestChecksumCalculation: "WHEN_REQUIRED", // needed for presigned PUT
  });
  return client;
}

function bucket(): string {
  const name = process.env.NEON_BUCKET;
  if (!name) throw new Error("NEON_BUCKET is not set. See .env.example");
  return name;
}

// Public URL of an object in a public_read bucket.
export function publicUrl(key: string): string {
  return `${endpoint()}/${bucket()}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

// Short-lived URL the browser can PUT the file to directly. Content-Type and
// Content-Length are part of the signature, so the upload must be exactly the
// type and size that were approved (a bigger file is rejected by storage).
export async function presignUpload(key: string, contentType: string, size: number): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: bucket(),
    Key: key,
    ContentType: contentType,
    ContentLength: size,
    CacheControl: "public, max-age=31536000, immutable",
  });
  return getSignedUrl(s3(), command, {
    expiresIn: 300,
    signableHeaders: new Set(["content-type", "content-length"]),
  });
}

export async function deleteObject(key: string): Promise<void> {
  await s3().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }));
}
