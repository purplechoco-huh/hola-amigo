import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, PUBLIC_FILES_BUCKET } from "@/lib/supabase/admin";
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
    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from("files")
      .select("*, subjects(id, name, abbreviation)")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json(data || []);
  } catch (error) {
    console.error("Admin files GET error:", error);
    return NextResponse.json({ error: "Could not fetch files" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    request.cookies.get("sb-access-token")?.value;

  const auth = await verifyAdminToken(token);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const admin = getSupabaseAdmin();

    // Check if body is an array for bulk upload
    const items = Array.isArray(body) ? body : [body];

    const toInsert = items.map((item) => {
      const ext = item.file_name?.includes(".")
        ? item.file_name.split(".").pop()?.toLowerCase() || "pdf"
        : "pdf";
      const cleanTitle = (item.title || "document")
        .replace(/[^\w\s-]/g, "")
        .trim()
        .replace(/\s+/g, "_")
        .slice(0, 60) || "document";
      const safeName = `${cleanTitle}.${ext}`;

      return {
        subject_id: item.subject_id,
        resource_type: item.resource_type,
        exam_category: item.resource_type === "notes" ? null : (item.exam_category || "UT1"),
        title: item.title?.trim() || "Study Document",
        academic_year: item.resource_type === "notes" ? null : (item.academic_year || "2024-25"),
        unit: item.resource_type === "notes" ? (item.unit || null) : null,
        file_path: item.file_path,
        file_name: safeName,
        content_type: item.content_type,
        size_bytes: item.size_bytes,
        is_published: true,
      };
    });

    const { data, error } = await admin.from("files").insert(toInsert).select();
    if (error) throw error;

    return NextResponse.json({ success: true, count: data.length, files: data });
  } catch (error) {
    console.error("Admin files POST error:", error);
    return NextResponse.json({ error: "Could not save file(s)" }, { status: 500 });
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
    const { id, title, academic_year, unit, subject_id, resource_type, exam_category, is_published } = body;

    if (!id) {
      return NextResponse.json({ error: "File ID is required" }, { status: 400 });
    }

    const admin = getSupabaseAdmin();
    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (title !== undefined) updatePayload.title = title.trim();
    if (academic_year !== undefined) updatePayload.academic_year = academic_year;
    if (unit !== undefined) updatePayload.unit = unit;
    if (subject_id !== undefined) updatePayload.subject_id = subject_id;
    if (resource_type !== undefined) updatePayload.resource_type = resource_type;
    if (exam_category !== undefined) updatePayload.exam_category = exam_category;
    if (is_published !== undefined) updatePayload.is_published = Boolean(is_published);

    const { data, error } = await admin
      .from("files")
      .update(updatePayload)
      .eq("id", id)
      .select("*, subjects(id, name, abbreviation)")
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    console.error("Admin files PATCH error:", error);
    return NextResponse.json({ error: "Could not update file" }, { status: 500 });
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
      return NextResponse.json({ error: "File ID is required" }, { status: 400 });
    }

    const admin = getSupabaseAdmin();
    const { data: file, error: lookupError } = await admin
      .from("files")
      .select("file_path")
      .eq("id", id)
      .maybeSingle();

    if (lookupError || !file) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    // Delete DB record
    const { error: deleteError } = await admin.from("files").delete().eq("id", id);
    if (deleteError) throw deleteError;

    // Delete storage object
    await admin.storage.from(PUBLIC_FILES_BUCKET).remove([file.file_path]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin files DELETE error:", error);
    return NextResponse.json({ error: "Could not delete file" }, { status: 500 });
  }
}
