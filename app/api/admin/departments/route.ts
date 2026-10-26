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
    const { data, error } = await admin.from("departments").select("*").order("name", { ascending: true });
    if (error) throw error;
    return NextResponse.json(data || []);
  } catch (error) {
    console.error("Admin departments GET error:", error);
    return NextResponse.json({ error: "Could not fetch departments" }, { status: 500 });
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
    const { id, live } = body;

    if (!id || live === undefined) {
      return NextResponse.json({ error: "Department ID and live status are required" }, { status: 400 });
    }

    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from("departments")
      .update({ live: Boolean(live) })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    console.error("Admin departments PATCH error:", error);
    return NextResponse.json({ error: "Could not update department" }, { status: 500 });
  }
}
