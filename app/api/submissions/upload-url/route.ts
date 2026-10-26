import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, SUBMISSIONS_BUCKET } from "@/lib/supabase/admin";
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE, sanitizeFileName } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import { randomUUID } from "crypto";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const ip = request.ip || request.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";
  const rate = checkRateLimit(ip, "submission-upload-url", 20, 900); // 20 upload URLs per 15 min
  if (!rate.success) {
    return NextResponse.json({ error: "Too many upload attempts. Please try again later." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const { file_name, content_type, size_bytes } = body;

    if (!file_name || typeof file_name !== "string") {
      return NextResponse.json({ error: "File name is required." }, { status: 400 });
    }

    if (!ALLOWED_MIME_TYPES.includes(content_type)) {
      return NextResponse.json(
        { error: "Only PDF, JPG, and PNG files are accepted." },
        { status: 400 }
      );
    }

    if (!size_bytes || typeof size_bytes !== "number" || size_bytes > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File size must be under 20 MB." },
        { status: 400 }
      );
    }

    const cleanName = sanitizeFileName(file_name);
    const storagePath = `uploads/${randomUUID()}_${cleanName}`;

    const admin = getSupabaseAdmin();
    const { data, error } = await admin.storage
      .from(SUBMISSIONS_BUCKET)
      .createSignedUploadUrl(storagePath);

    if (error || !data) {
      console.error("Failed to generate upload URL:", error);
      return NextResponse.json({ error: "Could not initialize file upload." }, { status: 500 });
    }

    return NextResponse.json({
      signed_url: data.signedUrl,
      token: data.token,
      path: data.path,
      bucket: SUBMISSIONS_BUCKET,
    });
  } catch (error) {
    console.error("Upload-url route error:", error);
    return NextResponse.json({ error: "Invalid request" }, { status: 500 });
  }
}
