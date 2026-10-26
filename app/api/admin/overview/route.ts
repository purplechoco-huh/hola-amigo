import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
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

    const [filesResult, submissionsResult, subjectsResult, departmentsResult] = await Promise.all([
      admin.from("files").select("download_count", { count: "exact" }),
      admin.from("submissions").select("id", { count: "exact", head: true }).eq("status", "pending"),
      admin.from("subjects").select("id", { count: "exact", head: true }),
      admin.from("departments").select("id", { count: "exact", head: true }).eq("live", true),
    ]);

    const totalDownloads = (filesResult.data || []).reduce(
      (acc, item) => acc + (Number(item.download_count) || 0),
      0
    );

    return NextResponse.json({
      resource_count: filesResult.count || 0,
      pending_submissions: submissionsResult.count || 0,
      total_downloads: totalDownloads,
      subject_count: subjectsResult.count || 0,
      live_departments: departmentsResult.count || 0,
      email: auth.email,
    });
  } catch (error) {
    console.error("Admin overview error:", error);
    return NextResponse.json({ error: "Could not fetch admin overview" }, { status: 500 });
  }
}
