import { getSupabaseAdmin } from "./supabase/admin";

export function isAllowedAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const allowlist = (process.env.ADMIN_EMAILS ?? "")
    .split(/[,\n;]/)
    .map((val) => val.trim().toLowerCase())
    .filter(Boolean);

  return allowlist.includes(email.trim().toLowerCase());
}

export async function verifyAdminToken(token: string | null | undefined): Promise<{ email: string } | null> {
  if (!token) return null;
  try {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user?.email) {
      if (error) console.error("Admin auth verification failed:", error.message);
      return null;
    }

    if (!isAllowedAdminEmail(data.user.email)) {
      console.warn(`User ${data.user.email} not in ADMIN_EMAILS allowlist.`);
      return null;
    }

    return { email: data.user.email };
  } catch (err: any) {
    console.error("Admin token verification exception:", err?.message || err);
    return null;
  }
}
