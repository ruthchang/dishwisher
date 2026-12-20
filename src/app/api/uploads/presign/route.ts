import { NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getCurrentUser } from "@/lib/auth";
import {
  buildPublicS3Url,
  createS3Client,
  isS3Configured,
  s3Config,
} from "@/lib/s3";

import { PHOTO_LIMIT as MAX_IMAGE_BYTES } from "@/lib/photo-upload";
const AGGRESSIVE_CACHE_CONTROL = "public, max-age=31536000, immutable";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!isS3Configured()) {
    return NextResponse.json(
      { error: "S3 is not configured on this deployment." },
      { status: 501 }
    );
  }

  const body = await req.json().catch(() => null);
  const contentType = String(body?.contentType || "");
  const fileSize = Number(body?.fileSize || 0);

  if (contentType !== "image/jpeg" && contentType !== "image/gif") {
    return NextResponse.json({ error: "Only image uploads are allowed." }, { status: 400 });
  }
  if (!Number.isSafeInteger(fileSize) || fileSize <= 0 || fileSize > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      { error: "Image must be smaller than 5MB." },
      { status: 400 }
    );
  }

  if (typeof body.checksum !== "string" || !/^[A-Za-z0-9+/]{43}=$/.test(body.checksum)) {
    return NextResponse.json({ error: "Invalid photo checksum." }, { status: 400 });
  }
  const extension = contentType === "image/jpeg" ? "jpg" : "gif";
  const key = `uploads/${user.id}/${Date.now()}-${crypto.randomUUID()}.${extension}`;
  const s3 = createS3Client();

  const command = new PutObjectCommand({
    Bucket: s3Config.bucket,
    Key: key,
    ContentType: contentType,
    ChecksumSHA256: body.checksum,
    ContentLength: fileSize,
    CacheControl: AGGRESSIVE_CACHE_CONTROL,
  });

  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 60 });
  const fileUrl = buildPublicS3Url(key);
  return NextResponse.json({ uploadUrl, fileUrl });
}
