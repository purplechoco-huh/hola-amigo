import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const admin = getSupabaseAdmin();
    const [departmentsResult, yearsResult, subjectsResult, filesResult] = await Promise.all([
      admin.from("departments").select("*").order("name", { ascending: true }),
      admin.from("years").select("*").order("sort_order", { ascending: true }),
      admin.from("subjects").select("*").order("sort_order", { ascending: true }).order("name", { ascending: true }),
      admin.from("files").select("subject_id, resource_type").eq("is_published", true),
    ]);

    // Build map of counts per subject
    const countsMap: Record<string, { total: number; papers: number; notes: number }> = {};
    for (const f of filesResult.data || []) {
      if (!countsMap[f.subject_id]) {
        countsMap[f.subject_id] = { total: 0, papers: 0, notes: 0 };
      }
      countsMap[f.subject_id].total += 1;
      if (f.resource_type === "notes") {
        countsMap[f.subject_id].notes += 1;
      } else {
        countsMap[f.subject_id].papers += 1;
      }
    }

    const subjects = (subjectsResult.data || []).map((s) => ({
      ...s,
      file_count: countsMap[s.id]?.total || 0,
      paper_count: countsMap[s.id]?.papers || 0,
      notes_count: countsMap[s.id]?.notes || 0,
    }));

    const firstYearSubjects = subjects.filter((s) => !s.year_id && !s.department_id);
    const secondYearSubjects = subjects.filter((s) => Boolean(s.year_id));

    return NextResponse.json(
      {
        departments: departmentsResult.data || [],
        years: yearsResult.data || [],
        first_year_subjects: firstYearSubjects,
        second_year_subjects: secondYearSubjects,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("Catalog API error:", error);
    return NextResponse.json({ error: "Could not load catalog" }, { status: 500 });
  }
}
