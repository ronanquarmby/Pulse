import { signOut } from "@/lib/auth-actions";
import type { HeaderAccount, HeaderConnection } from "@/lib/account-label";
import { readLinkedInstagram } from "@/lib/linked-instagram";
import { isAuthConfigured } from "@/lib/supabase/config";
import { createSupabaseServer } from "@/lib/supabase/server";

import { PublicHeader, type HeaderSession } from "./public-header";

export async function loadHeaderAccount(): Promise<HeaderAccount | undefined> {
  if (!isAuthConfigured(process.env)) return undefined;
  try {
    const supabase = await createSupabaseServer();
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) return undefined;
    const meta = user.user_metadata;
    const record = meta && typeof meta === "object" ? (meta as Record<string, unknown>) : {};
    const name = typeof record.display_name === "string" ? record.display_name : "";
    const avatar = typeof record.avatar_url === "string" ? record.avatar_url : "";
    const brand = await supabase.from("brands").select("organization_id").limit(1).maybeSingle();
    const wallet = brand.data
      ? await supabase
          .from("credit_wallets")
          .select("credit_balance")
          .eq("organization_id", brand.data.organization_id)
          .maybeSingle()
      : null;
    const pages = await supabase
      .from("facebook_pages")
      .select("id, name, meta_page_id")
      .eq("connection_state", "connected")
      .order("name");
    const connections: HeaderConnection[] = [];
    for (const page of pages.data ?? []) {
      const pageName = page.name.trim();
      if (pageName) connections.push({ network: "facebook", name: pageName });
      const linked = await readLinkedInstagram(page.id, page.meta_page_id);
      if (linked.status === "linked") {
        connections.push({ network: "instagram", name: linked.username || linked.name || "Instagram" });
      }
    }
    const threads = await supabase.from("threads_connections").select("username").eq("connection_state", "connected").order("username");
    for (const row of threads.data ?? []) {
      const username = row.username.trim();
      if (username) connections.push({ network: "threads", name: username });
    }
    return {
      name,
      email: user.email ?? "",
      avatarUrl: avatar.startsWith("data:image/jpeg;base64,") && avatar.length <= 12000 ? avatar : null,
      connections,
      credits: wallet?.data?.credit_balance ?? 0,
    };
  } catch {
    return undefined;
  }
}

export async function loadHeaderSession(): Promise<HeaderSession | undefined> {
  const account = await loadHeaderAccount();
  if (!account) return undefined;
  return { kind: "account", ...account, onLeave: signOut };
}

export async function PublicHeaderSession() {
  return <PublicHeader session={await loadHeaderSession()} />;
}
