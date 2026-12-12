import { brandRulesSchema, type BrandRules } from "@pulse/db/content";

import { brandSetupNotice } from "@/lib/brand-setup-notice";
import { readLinkedInstagram } from "@/lib/linked-instagram";
import { noticeFor, threadsNoticeFor } from "@/lib/meta-notices";
import { metaSetup, readMetaCandidates } from "@/lib/meta-server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { threadsSetup } from "@/lib/threads-server";

import { AccountSettings } from "./account-settings";

export async function AccountSettingsPage({
  meta,
  state,
  setup: setupCode,
  threads,
}: {
  meta?: string;
  state?: string;
  setup?: string;
  threads?: string;
}) {
  const supabase = await createSupabaseServer();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return <p className="pulse-prose">Sign in before connecting a Page.</p>;
  }
  const membership = await supabase.from("organization_members").select("organization_id").limit(1).maybeSingle();
  const brand = await supabase
    .from("brands")
    .select("id, name, niche, audience_description, tone, timezone, content_rules, default_hashtags")
    .limit(1)
    .maybeSingle();
  if (brand.error) {
    return <p className="pulse-prose">Brand storage is not available until the reviewed database migration is applied.</p>;
  }
  const setup = metaSetup(process.env);
  const storage = await supabase.from("meta_oauth_states").select("id").limit(0);
  const storageReady = !storage.error || !/does not exist|schema cache|could not find/i.test(storage.error.message);
  let connection: { name: string; state: "connected" | "reauth_required" | "revoked"; tasks: string[] } | null = null;
  let instagram: { status: "hidden" | "linked" | "unlinked" | "unavailable"; username: string; name: string } = {
    status: "hidden",
    username: "",
    name: "",
  };
  if (brand.data) {
    const page = await supabase
      .from("facebook_pages")
      .select("id, meta_page_id, name, connection_state, page_tasks")
      .eq("brand_id", brand.data.id)
      .neq("connection_state", "revoked")
      .maybeSingle();
    if (page.data && (page.data.connection_state === "connected" || page.data.connection_state === "reauth_required")) {
      connection = {
        name: page.data.name,
        state: page.data.connection_state,
        tasks: Array.isArray(page.data.page_tasks) ? page.data.page_tasks.filter((task) => typeof task === "string") : [],
      };
    }
    if (page.data && page.data.connection_state === "connected") {
      const linked = await readLinkedInstagram(page.data.id, page.data.meta_page_id);
      instagram =
        linked.status === "linked"
          ? { status: "linked", username: linked.username, name: linked.name }
          : { status: linked.status, username: "", name: "" };
    }
  }
  const threadsRow = await supabase
    .from("threads_connections")
    .select("username, name")
    .eq("connection_state", "connected")
    .limit(1)
    .maybeSingle();
  const threadsStorageReady = !threadsRow.error || !/does not exist|schema cache|could not find/i.test(threadsRow.error.message);
  const threadsAccount = threadsRow.data ? { username: threadsRow.data.username, name: threadsRow.data.name ?? "" } : null;
  const threadsReady = threadsSetup(process.env);
  const candidates = state && meta === "choose" ? (await readMetaCandidates(state)).pages : [];
  const savedBrand = brand.data ? savedBrandFrom(brand.data) : null;
  return (
    <AccountSettings
      automaticPosting={savedBrand?.rules.automaticPosting ?? true}
      brandId={brand.data?.id ?? null}
      brandName={brand.data?.name ?? null}
      savedBrand={savedBrand}
      hasOrganization={Boolean(membership.data)}
      setupNotice={brandSetupNotice(setupCode)}
      candidates={candidates}
      connection={connection}
      instagram={instagram}
      loginUsesConfig={Boolean(setup.configId)}
      notice={noticeFor(meta ?? null)}
      threadsAccount={threadsAccount}
      threadsNotice={threadsNoticeFor(threads ?? null)}
      threadsReady={threadsReady.ready}
      threadsRedirect={threadsReady.redirectUri}
      threadsStorageReady={threadsStorageReady}
      testPublishing={process.env.ENABLE_META_PUBLISH === "true" && process.env.PUBLISH_MODE === "test_page"}
      ready={setup.ready}
      storageReady={storageReady}
      state={state ?? null}
    />
  );
}

function savedBrandFrom(row: {
  id: string;
  name: string;
  niche: string | null;
  audience_description: string | null;
  tone: string | null;
  timezone: string;
  content_rules: unknown;
  default_hashtags: string[] | null;
}) {
  const rules = brandRulesSchema.safeParse(row.content_rules ?? {});
  if (!rules.success) return null;
  return {
    id: row.id,
    name: row.name,
    niche: row.niche ?? "",
    audienceDescription: row.audience_description ?? "",
    tone: row.tone ?? "",
    timezone: row.timezone,
    hashtags: row.default_hashtags ?? [],
    rules: rules.data,
  } satisfies {
    id: string;
    name: string;
    niche: string;
    audienceDescription: string;
    tone: string;
    timezone: string;
    hashtags: string[];
    rules: BrandRules;
  };
}
