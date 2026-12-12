"use server";

import { accountEmailSchema, avatarDataSchema, displayNameSchema } from "@pulse/db/profile";
import { redirect } from "next/navigation";

import { createSupabaseServer } from "./supabase/server";

export type ProfileResult = { ok: boolean; message: string };

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/app/overview");
  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    redirect(`/login?error=${encodeURIComponent("Those details were not accepted.")}`);
  }
  const destination = safeAppPath(next, "/app/overview");
  const brand = await supabase.from("brands").select("id").limit(1).maybeSingle();
  if (!brand.error && !brand.data) {
    redirect(`/onboarding?next=${encodeURIComponent(destination)}`);
  }
  redirect(destination);
}

export async function signUp(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) {
    redirect("/signup?error=Use%20at%20least%208%20characters.");
  }
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) {
    redirect(`/signup?error=${encodeURIComponent("The account could not be created.")}`);
  }
  if (!data.session) {
    redirect("/login?notice=Check%20your%20email%20to%20confirm%20the%20account.");
  }
  redirect("/onboarding");
}

function safeAppPath(value: FormDataEntryValue | string | null, fallback: string) {
  const path = String(value ?? "");
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return fallback;
  return path;
}

export async function saveBrandForConnection(formData: FormData) {
  const from = safeAppPath(formData.get("from"), "/app/overview");
  const next = safeAppPath(formData.get("next"), "/app/overview");
  const fail = (code: string) => redirect(`${from}${from.includes("?") ? "&" : "?"}setup=${code}`);
  const name = String(formData.get("name") ?? "").trim();
  const timezone = String(formData.get("timezone") ?? "Africa/Johannesburg").trim();
  if (name.length < 2 || name.length > 120) fail("name");
  const supabase = await createSupabaseServer();
  const existing = await supabase.from("brands").select("id").limit(1).maybeSingle();
  if (existing.data) redirect(next);
  const membership = await supabase.from("organization_members").select("organization_id").limit(1).maybeSingle();
  if (membership.error) fail("failed");
  let organizationId = membership.data?.organization_id ?? null;
  if (!organizationId) {
    const created = await supabase.rpc("create_organization", { p_name: name, p_timezone: timezone });
    if (created.error || typeof created.data !== "string") fail("failed");
    organizationId = created.data;
  }
  if (!organizationId) fail("failed");
  const brand = await supabase.rpc("create_brand", {
    p_organization_id: organizationId,
    p_name: name,
    p_niche: "",
    p_audience_description: "",
    p_tone: "",
    p_timezone: timezone,
    p_rules: {},
    p_hashtags: [],
  });
  if (brand.error || typeof brand.data !== "string") fail("failed");
  redirect(next);
}

export async function createOrganization(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const timezone = String(formData.get("timezone") ?? "UTC").trim();
  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc("create_organization", { p_name: name, p_timezone: timezone });
  if (error) {
    redirect("/onboarding?error=The%20organization%20could%20not%20be%20created.");
  }
  redirect("/app/overview");
}

export async function signOut() {
  const supabase = await createSupabaseServer();
  await supabase.auth.signOut();
  redirect("/");
}

export async function updateDisplayName(_prev: ProfileResult | null, formData: FormData): Promise<ProfileResult> {
  const parsed = displayNameSchema.safeParse(formData.get("name"));
  if (!parsed.success) return { ok: false, message: "Enter a name." };
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { ok: false, message: "Sign in before changing the name." };
  const { error } = await supabase.auth.updateUser({ data: { display_name: parsed.data } });
  if (error) return { ok: false, message: "The name could not be saved." };
  return { ok: true, message: "Name saved." };
}

export async function updateAccountEmail(_prev: ProfileResult | null, formData: FormData): Promise<ProfileResult> {
  const parsed = accountEmailSchema.safeParse(formData.get("email"));
  if (!parsed.success) return { ok: false, message: "Enter a valid email address." };
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { ok: false, message: "Sign in before changing the email." };
  const { error } = await supabase.auth.updateUser({ email: parsed.data });
  if (error) return { ok: false, message: "The email could not be changed." };
  return { ok: true, message: "Check the new inbox to confirm that address." };
}

export async function updateAccount(_prev: ProfileResult | null, formData: FormData): Promise<ProfileResult> {
  const name = displayNameSchema.safeParse(formData.get("name"));
  if (!name.success) return { ok: false, message: "Enter a name." };
  const email = accountEmailSchema.safeParse(formData.get("email"));
  if (!email.success) return { ok: false, message: "Enter a valid email address." };
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { ok: false, message: "Sign in before saving." };

  const changes: { email?: string; data?: { display_name?: string; avatar_url?: string } } = {};
  const currentName = String(data.user.user_metadata?.display_name ?? "");
  if (name.data !== currentName) changes.data = { display_name: name.data };
  if (email.data.toLowerCase() !== (data.user.email ?? "").toLowerCase()) changes.email = email.data;

  if (formData.get("clear") === "1") {
    changes.data = { ...changes.data, avatar_url: "" };
  } else {
    const avatar = String(formData.get("avatar") ?? "");
    if (avatar) {
      const parsed = avatarDataSchema.safeParse(avatar);
      if (!parsed.success) return { ok: false, message: "Use a smaller picture." };
      changes.data = { ...changes.data, avatar_url: parsed.data };
    }
  }

  if (!changes.email && !changes.data) return { ok: true, message: "Saved." };
  const { error } = await supabase.auth.updateUser(changes);
  if (error) return { ok: false, message: changes.email ? "The email could not be changed." : "The account could not be saved." };
  if (changes.email) return { ok: true, message: "Saved. Check the new inbox to confirm that address." };
  return { ok: true, message: "Saved." };
}

export async function updateAvatar(_prev: ProfileResult | null, formData: FormData): Promise<ProfileResult> {
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { ok: false, message: "Sign in before changing the picture." };
  if (formData.get("clear") === "1") {
    const { error } = await supabase.auth.updateUser({ data: { avatar_url: "" } });
    if (error) return { ok: false, message: "The picture could not be removed." };
    return { ok: true, message: "Picture removed." };
  }
  const parsed = avatarDataSchema.safeParse(formData.get("avatar"));
  if (!parsed.success) return { ok: false, message: "Use a smaller picture." };
  const { error } = await supabase.auth.updateUser({ data: { avatar_url: parsed.data } });
  if (error) return { ok: false, message: "The picture could not be saved." };
  return { ok: true, message: "Picture saved." };
}
