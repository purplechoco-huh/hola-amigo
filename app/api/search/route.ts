import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() || "";
  if (q.length < 2) {
    return NextResponse.json({ subjects: [], files: [] });
  }

  try {
    const admin = getSupabaseAdmin();
    const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;

    const [subjectsResult, filesResult] = await Promise.all([
      admin
        .from("subjects")
        .select("id, name, abbreviation, branch_tag, year_id, department_id, semester")
        .or(`name.ilike.${pattern},abbreviation.ilike.${pattern}`)
        .order("name", { ascending: true })
        .limit(10),
      admin
        .from("files")
        .select("id, title, resource_type, exam_category, academic_year, subject_id, subjects!inner(name, abbreviation)")
        .eq("is_published", true)
        .ilike("title", pattern)
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

    return NextResponse.json({
      subjects: subjectsResult.data || [],
      files: filesResult.data || [],
    });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json({ subjects: [], files: [] }, { status: 500 });
  }
}
