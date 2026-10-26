import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, SUBMISSIONS_BUCKET } from "@/lib/supabase/admin";
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE,
  checkMagicBytes,
  sanitizeFileName,
  verifyTurnstileToken,
} from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const ip = request.ip || request.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";

  // Per-IP rate limiting: 10 submissions per 15 minutes
  const rate = checkRateLimit(ip, "submission-submit", 10, 900);
  if (!rate.success) {
    return NextResponse.json(
      { error: "Too many submissions from your network. Please wait a few minutes." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const {
      subject_id,
      academic_year,
      exam_category,
      title,
      contact_email,
      file_path,
      file_name,
      content_type,
      size_bytes,
      honeypot,
      turnstile_token,
    } = body;

    // 1. Honeypot check: must be completely empty
    if (honeypot && typeof honeypot === "string" && honeypot.trim().length > 0) {
      // Silently fail for bots
      return NextResponse.json({ success: true, message: "Submission received." });
    }

    // 2. Cloudflare Turnstile verification
    const isValidTurnstile = await verifyTurnstileToken(turnstile_token, ip);
    if (!isValidTurnstile) {
      return NextResponse.json(
        { error: "Security check failed. Please refresh and try again." },
        { status: 400 }
      );
    }

    // 3. Validate fields
    if (!subject_id || typeof subject_id !== "string") {
      return NextResponse.json({ error: "Please select a valid subject." }, { status: 400 });
    }

    if (!academic_year || !/^[0-9]{4}-[0-9]{2}$/.test(academic_year)) {
      return NextResponse.json(
        { error: "Academic year format must be YYYY-YY (e.g. 2024-25)." },
        { status: 400 }
      );
    }

    if (!["UT1", "SA"].includes(exam_category)) {
      return NextResponse.json(
        { error: "Exam category must be UT1 or SA." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.includes(content_type)) {
      return NextResponse.json(
        { error: "Only PDF, JPG, and PNG files are accepted." },
        { status: 400 }
      );
    }

    if (!size_bytes || typeof size_bytes !== "number" || size_bytes > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File size exceeds the 20 MB limit." },
        { status: 400 }
      );
    }

    if (!file_path || typeof file_path !== "string" || !file_path.startsWith("uploads/")) {
      return NextResponse.json({ error: "Invalid upload file path." }, { status: 400 });
    }

    const admin = getSupabaseAdmin();

    // 4. Verify subject exists in DB
    const { data: subject, error: subjectError } = await admin
      .from("subjects")
      .select("id")
      .eq("id", subject_id)
      .maybeSingle();

    if (subjectError || !subject) {
      return NextResponse.json({ error: "Selected subject was not found." }, { status: 400 });
    }

    // 5. Download the first 512 bytes from the storage object to verify magic bytes
    const { data: fileData, error: fileDownloadError } = await admin.storage
      .from(SUBMISSIONS_BUCKET)
      .download(file_path);

    if (fileDownloadError || !fileData) {
      return NextResponse.json(
        { error: "Uploaded file could not be verified in storage." },
        { status: 400 }
      );
    }

    const firstChunk = new Uint8Array(await fileData.slice(0, 512).arrayBuffer());
    const validMagicBytes = checkMagicBytes(firstChunk, content_type);
    if (!validMagicBytes) {
      // Delete corrupted or disguised file
      await admin.storage.from(SUBMISSIONS_BUCKET).remove([file_path]);
      return NextResponse.json(
        { error: "File contents do not match the specified file type (PDF/JPG/PNG)." },
        { status: 400 }
      );
    }

    // 6. Insert record into submissions table
    const cleanName = sanitizeFileName(file_name);
    const cleanTitle = typeof title === "string" && title.trim().length > 0
      ? title.trim().slice(0, 180)
      : null;
    const cleanEmail = typeof contact_email === "string" && contact_email.trim().length > 0
      ? contact_email.trim().toLowerCase().slice(0, 254)
      : null;

    const { data: submission, error: insertError } = await admin
      .from("submissions")
      .insert({
        subject_id,
        title: cleanTitle,
        academic_year,
        exam_category,
        contact_email: cleanEmail,
        file_path,
        file_name: cleanName,
        content_type,
        size_bytes,
        status: "pending",
      })
      .select("id, status, created_at")
      .single();

    if (insertError) {
      console.error("Submission insertion error:", insertError);
      return NextResponse.json(
        { error: "Failed to record your submission. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      submission_id: submission.id,
      status: submission.status,
    });
  } catch (error) {
    console.error("Submission route error:", error);
    return NextResponse.json({ error: "An unexpected error occurred." }, { status: 500 });
  }
}
