import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const subjectId = request.nextUrl.searchParams.get("subject_id");
  if (!subjectId) {
    return NextResponse.json({ error: "subject_id is required" }, { status: 400 });
  }

  try {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from("files")
      .select("id, title, resource_type, exam_category, academic_year, unit, file_name, content_type, size_bytes, download_count")
      .eq("subject_id", subjectId.trim())
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json(data || [], {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      },
    });
  } catch (error) {
    console.error("File list error:", error);
    return NextResponse.json([], { status: 500 });
  }
}
