import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, PUBLIC_FILES_BUCKET } from "@/lib/supabase/admin";
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE, sanitizeFileName } from "@/lib/validation";
import { verifyAdminToken } from "@/lib/auth";
import { randomUUID } from "crypto";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    request.cookies.get("sb-access-token")?.value;

  const auth = await verifyAdminToken(token);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { file_name, content_type, size_bytes } = body;

    if (!file_name || !content_type || !size_bytes) {
      return NextResponse.json({ error: "File metadata is incomplete" }, { status: 400 });
    }

    if (!ALLOWED_MIME_TYPES.includes(content_type)) {
      return NextResponse.json({ error: "Only PDF, JPG, and PNG are allowed" }, { status: 400 });
    }

    if (size_bytes > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "Max file size is 20 MB" }, { status: 400 });
    }

    const cleanName = sanitizeFileName(file_name);
    const storagePath = `resources/${randomUUID()}_${cleanName}`;

    const admin = getSupabaseAdmin();
    const { data, error } = await admin.storage
      .from(PUBLIC_FILES_BUCKET)
      .createSignedUploadUrl(storagePath);

    if (error || !data) {
      console.error("Admin upload URL creation failed:", error);
      return NextResponse.json({ error: "Could not create signed upload URL" }, { status: 500 });
    }

    return NextResponse.json({
      signed_url: data.signedUrl,
      token: data.token,
      path: data.path,
      bucket: PUBLIC_FILES_BUCKET,
    });
  } catch (error) {
    console.error("Admin upload-url error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
