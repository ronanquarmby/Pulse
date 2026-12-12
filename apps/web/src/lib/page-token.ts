import "server-only";

import { decodeTokenKey, decryptSecret } from "@pulse/meta";

import { createSupabaseAdmin } from "./supabase/admin";

export async function readPageAccessToken(pageRowId: string) {
  const key = process.env.META_TOKEN_ENCRYPTION_KEY?.trim();
  if (!key) return null;
  const admin = createSupabaseAdmin();
  const row = await admin.from("facebook_pages").select("token_secret_ref").eq("id", pageRowId).maybeSingle();
  const secretId = row.data?.token_secret_ref;
  if (!secretId) return null;
  const secret = await admin.from("meta_page_secrets").select("ciphertext").eq("id", secretId).maybeSingle();
  if (!secret.data?.ciphertext) return null;
  try {
    return decryptSecret(secret.data.ciphertext, decodeTokenKey(key));
  } catch {
    return null;
  }
}
