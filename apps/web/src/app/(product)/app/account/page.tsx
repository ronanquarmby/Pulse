import type { Metadata } from "next";

import { AccountPage } from "@/components/account-page";
import { isAuthConfigured } from "@/lib/supabase/config";
import { createSupabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Account",
  description: "Change the name, email, and picture on this account.",
};

export default async function AccountRoute() {
  if (!isAuthConfigured(process.env)) {
    return <AccountPage avatarUrl={null} email="" kind="demo" name="" />;
  }
  const profile = await readAccountProfile();
  return <AccountPage avatarUrl={profile.avatarUrl} email={profile.email} kind="account" name={profile.name} />;
}

async function readAccountProfile() {
  const empty = { name: "", email: "", avatarUrl: null as string | null };
  try {
    const supabase = await createSupabaseServer();
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) return empty;
    const meta = user.user_metadata;
    const record = meta && typeof meta === "object" ? (meta as Record<string, unknown>) : {};
    const name = typeof record.display_name === "string" ? record.display_name : "";
    const avatar = typeof record.avatar_url === "string" ? record.avatar_url : "";
    return {
      name,
      email: user.email ?? "",
      avatarUrl: avatar.startsWith("data:image/jpeg;base64,") && avatar.length <= 12000 ? avatar : null,
    };
  } catch {
    return empty;
  }
}
