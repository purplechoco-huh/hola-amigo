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
    const { data, error } = await admin
      .from("subjects")
      .select("*, departments(id, name, slug), years(id, code, name)")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (error) throw error;
    return NextResponse.json(data || []);
  } catch (error) {
    console.error("Admin subjects GET error:", error);
    return NextResponse.json({ error: "Could not fetch subjects" }, { status: 500 });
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
    const { name, abbreviation, year_id, department_id, semester, branch_tag, is_practical, group_name, sort_order } = body;

    if (!name || !abbreviation) {
      return NextResponse.json({ error: "Name and abbreviation are required" }, { status: 400 });
    }

    // CHECK constraint validation:
    // (year_id is null and department_id is null and semester is null) OR (year_id is not null and department_id is not null and semester is not null)
    const isFirstYear = !year_id && !department_id && !semester;
    const isLaterYear = year_id && department_id && semester;

    if (!isFirstYear && !isLaterYear) {
      return NextResponse.json(
        { error: "First year subjects must have no year/department/semester. Second year onwards require all three." },
        { status: 400 }
      );
    }

    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from("subjects")
      .insert({
        name: name.trim(),
        abbreviation: abbreviation.trim().toUpperCase(),
        year_id: year_id || null,
        department_id: department_id || null,
        semester: semester ? Number(semester) : null,
        branch_tag: branch_tag || null,
        is_practical: Boolean(is_practical),
        group_name: group_name || null,
        sort_order: Number(sort_order) || 0,
      })
      .select("*, departments(id, name, slug), years(id, code, name)")
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    console.error("Admin subjects POST error:", error);
    return NextResponse.json({ error: "Could not create subject" }, { status: 500 });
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
    const { id, name, abbreviation, branch_tag, is_practical, group_name, sort_order } = body;

    if (!id) {
      return NextResponse.json({ error: "Subject ID is required" }, { status: 400 });
    }

    const admin = getSupabaseAdmin();
    const updatePayload: Record<string, unknown> = {};
    if (name !== undefined) updatePayload.name = name.trim();
    if (abbreviation !== undefined) updatePayload.abbreviation = abbreviation.trim().toUpperCase();
    if (branch_tag !== undefined) updatePayload.branch_tag = branch_tag;
    if (is_practical !== undefined) updatePayload.is_practical = Boolean(is_practical);
    if (group_name !== undefined) updatePayload.group_name = group_name;
    if (sort_order !== undefined) updatePayload.sort_order = Number(sort_order);

    const { data, error } = await admin
      .from("subjects")
      .update(updatePayload)
      .eq("id", id)
      .select("*, departments(id, name, slug), years(id, code, name)")
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    console.error("Admin subjects PATCH error:", error);
    return NextResponse.json({ error: "Could not update subject" }, { status: 500 });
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
      return NextResponse.json({ error: "Subject ID is required" }, { status: 400 });
    }

    const admin = getSupabaseAdmin();
    // Delete any dependent files and submissions first
    await admin.from("files").delete().eq("subject_id", id);
    await admin.from("submissions").delete().eq("subject_id", id);

    const { error } = await admin.from("subjects").delete().eq("id", id);
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Admin subjects DELETE error:", error);
    return NextResponse.json({ error: error?.message || "Could not delete subject" }, { status: 500 });
  }
}
