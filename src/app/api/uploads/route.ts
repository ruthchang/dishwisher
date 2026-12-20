import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getCurrentUser } from "@/lib/auth";
import { SERVER_UPLOAD_LIMIT } from "@/lib/photo-upload";
import { buildPublicS3Url, createS3Client, isS3Configured, s3Config } from "@/lib/s3";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  const type = request.headers.get("content-type");
  if (type !== "image/jpeg" && type !== "image/gif") {
    return new Response(null, { status: 415 });
  }
  const size = Number(request.headers.get("content-length"));
  if (!Number.isSafeInteger(size) || size <= 0 || size > SERVER_UPLOAD_LIMIT) {
    return new Response(null, { status: 413 });
  }
  if (!isS3Configured()) return new Response(null, { status: 501 });

  const bytes = Buffer.from(await request.arrayBuffer());
  const jpeg = type === "image/jpeg";
  const valid = jpeg
    ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    : /^GIF8[79]a$/.test(bytes.toString("ascii", 0, 6));
  if (bytes.length !== size || !valid) return new Response(null, { status: 400 });

  const key = `uploads/${user.id}/${crypto.randomUUID()}.${jpeg ? "jpg" : "gif"}`;
  try {
    await createS3Client().send(new PutObjectCommand({
      Bucket: s3Config.bucket,
      Key: key,
      ContentType: type,
      CacheControl: "public, max-age=31536000, immutable",
      Body: bytes,
    }));
    return Response.json({ fileUrl: buildPublicS3Url(key) });
  } catch {
    return new Response(null, { status: 502 });
  }
}
