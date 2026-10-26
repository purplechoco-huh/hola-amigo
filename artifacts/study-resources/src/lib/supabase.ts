import { createClient, type Session } from "@supabase/supabase-js";
import { setAuthTokenGetter } from "@workspace/api-client-react";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as
  | string
  | undefined;

export const supabaseClient =
  supabaseUrl && publishableKey
    ? createClient(supabaseUrl, publishableKey, {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true,
        },
      })
    : null;

let currentSession: Session | null = null;

function notifySessionChange(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("study-admin-auth"));
  }
}

if (supabaseClient) {
  supabaseClient.auth.onAuthStateChange((_event, session) => {
    currentSession = session;
    notifySessionChange();
  });

  void supabaseClient.auth.getSession().then(({ data }) => {
    currentSession = data.session;
    notifySessionChange();
  });
}

setAuthTokenGetter(async () => {
  if (!supabaseClient) return null;
  const { data, error } = await supabaseClient.auth.getSession();
  if (error) return currentSession?.access_token ?? null;
  currentSession = data.session;
  return data.session?.access_token ?? null;
});

export function readSession(): Session | null {
  return currentSession;
}

export async function signInWithPassword(email: string, password: string) {
  if (!supabaseClient) {
    throw new Error("Admin sign-in is not configured yet.");
  }
  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw new Error(error.message);
  currentSession = data.session;
  notifySessionChange();
  return data.session;
}

export async function signOut(): Promise<void> {
  if (supabaseClient) {
    const { error } = await supabaseClient.auth.signOut();
    if (error) throw new Error(error.message);
  }
  currentSession = null;
  notifySessionChange();
}

export async function uploadToSignedUrl(
  file: File,
  bucket: string,
  path: string,
  token: string,
): Promise<void> {
  if (!supabaseClient) {
    throw new Error("File storage is not configured.");
  }
  const { error } = await supabaseClient.storage
    .from(bucket)
    .uploadToSignedUrl(path, token, file, {
      contentType: file.type,
      upsert: false,
    });
  if (error) throw new Error("The file could not be uploaded. Please try again.");
}
