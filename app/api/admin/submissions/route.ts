import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, PUBLIC_FILES_BUCKET, SUBMISSIONS_BUCKET } from "@/lib/supabase/admin";
import { verifyAdminToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    request.cookies.get("sb-access-token")?.value;

  const auth = await verifyAdminToken(token);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "pending";

    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from("submissions")
      .select("*, subjects(id, name, abbreviation)")
      .eq("status", status)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json(data || []);
  } catch (error) {
    console.error("Admin submissions GET error:", error);
    return NextResponse.json({ error: "Could not fetch submissions" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    request.cookies.get("sb-access-token")?.value;

  const auth = await verifyAdminToken(token);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { id, decision, review_note } = body;

    if (!id || !["approve", "reject"].includes(decision)) {
      return NextResponse.json({ error: "Invalid review request" }, { status: 400 });
    }

    const admin = getSupabaseAdmin();
    const { data: submission, error: fetchError } = await admin
      .from("submissions")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (fetchError || !submission) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 });
    }

    if (decision === "approve") {
      // 1. Move / Copy file from submissions bucket to public-files bucket
      const targetPath = `resources/${submission.file_path.replace(/^uploads\//, "")}`;

      // Download from submissions
      const { data: fileBlob, error: downloadError } = await admin.storage
        .from(SUBMISSIONS_BUCKET)
        .download(submission.file_path);

      if (downloadError || !fileBlob) {
        throw new Error("Could not retrieve file from submissions bucket");
      }

      const fileBuffer = await fileBlob.arrayBuffer();

      // Upload to public-files
      const { error: uploadError } = await admin.storage
        .from(PUBLIC_FILES_BUCKET)
        .upload(targetPath, fileBuffer, {
          contentType: submission.content_type,
          upsert: true,
        });

      if (uploadError) {
        throw uploadError;
      }

      // 2. Insert into files table
      const title = submission.title || `${submission.exam_category} Question Paper (${submission.academic_year})`;
      const { data: newFile, error: fileInsertError } = await admin
        .from("files")
        .insert({
          subject_id: submission.subject_id,
          resource_type: "question_paper",
          exam_category: submission.exam_category,
          title,
          academic_year: submission.academic_year,
          file_path: targetPath,
          file_name: submission.file_name,
          content_type: submission.content_type,
          size_bytes: submission.size_bytes,
          is_published: true,
        })
        .select()
        .single();

      if (fileInsertError) throw fileInsertError;

      // 3. Update submission record
      await admin
        .from("submissions")
        .update({
          status: "approved",
          review_note: review_note || null,
          reviewed_at: new Date().toISOString(),
          file_id: newFile.id,
        })
        .eq("id", id);

      return NextResponse.json({ success: true, status: "approved", file: newFile });
    } else {
      // Reject
      await admin
        .from("submissions")
        .update({
          status: "rejected",
          review_note: review_note || null,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", id);

      return NextResponse.json({ success: true, status: "rejected" });
    }
  } catch (error) {
    console.error("Admin submissions PATCH error:", error);
    return NextResponse.json({ error: "Review action failed" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    request.cookies.get("sb-access-token")?.value;

  const auth = await verifyAdminToken(token);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Submission ID is required" }, { status: 400 });
    }

    const admin = getSupabaseAdmin();
    const { data: submission } = await admin
      .from("submissions")
      .select("file_path")
      .eq("id", id)
      .maybeSingle();

    if (submission) {
      await admin.storage.from(SUBMISSIONS_BUCKET).remove([submission.file_path]);
    }

    await admin.from("submissions").delete().eq("id", id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin submissions DELETE error:", error);
    return NextResponse.json({ error: "Could not delete submission" }, { status: 500 });
  }
}
