import { supabaseProjectRef } from "@pulse/db";

export { supabaseProjectRef };

export function supabaseProjectHost() {
  return `${supabaseProjectRef}.supabase.co`;
}

export function isAuthConfigured(source: Record<string, string | undefined>) {
  const url = source.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = source.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return false;
  try {
    const host = new URL(url).hostname;
    return host === supabaseProjectHost() || host === "127.0.0.1" || host === "localhost";
  } catch {
    return false;
  }
}

export function readPublicSupabase(source: Record<string, string | undefined>) {
  const url = source.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = source.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey || !isAuthConfigured(source)) {
    throw new Error("Supabase auth is not configured for this project.");
  }
  return { url, anonKey };
}
