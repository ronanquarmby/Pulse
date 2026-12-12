import { mockIdeaSuggestions } from "@pulse/db/content";

import { hasSavedPageSummary, savedPageTopics } from "@/lib/page-context";
import type { DeskId } from "@/lib/studio-controls";
import { createSupabaseServer } from "@/lib/supabase/server";

import { AccountStudio } from "./account-studio";

export async function AccountStudioPage({ desk }: { desk: DeskId }) {
  const supabase = await createSupabaseServer();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return <p className="pulse-prose">Sign in before saving ideas or drafts.</p>;
  }
  const brand = await supabase.from("brands").select("id, organization_id, niche, audience_description").limit(1).maybeSingle();
  const pageTopics = brand.data ? await savedPageTopics(supabase, brand.data.organization_id) : [];
  const pageSaved = brand.data ? await hasSavedPageSummary(supabase, brand.data.organization_id) : false;
  if (brand.error || !brand.data) {
    return (
      <AccountStudio
        brandId=""
        credits={0}
        desk={desk}
        ideas={[]}
        jobs={[]}
        jobsReady={!brand.error}
        posts={[]}
        reserved={0}
        suggestions={[]}
      />
    );
  }
  const ideas = await supabase.from("content_ideas").select("id, topic, angle").eq("brand_id", brand.data.id);
  const posts = await supabase.from("posts").select("id, caption, state, revision").eq("brand_id", brand.data.id);
  const wallet = await supabase
    .from("credit_wallets")
    .select("credit_balance, credits_reserved")
    .eq("organization_id", brand.data.organization_id)
    .maybeSingle();
  const jobs = await supabase
    .from("generation_jobs")
    .select("id, status, kind, prompt, result_text, result_url, error, attempt_count, created_at, model, settings")
    .eq("brand_id", brand.data.id)
    .order("created_at", { ascending: false })
    .limit(8);
  const suggestions = mockIdeaSuggestions({
    niche: brand.data.niche ?? "",
    audienceDescription: brand.data.audience_description ?? "",
    pageTopics,
  });
  return (
    <AccountStudio
      desk={desk}
      brandId={brand.data.id}
      pageNote={pageSaved ? "A create uses the saved Page summary with the brand rules. A person approves a post before it can be scheduled or published." : ""}
      ideas={(ideas.data ?? []).map((idea) => ({ id: idea.id, topic: idea.topic, angle: idea.angle ?? "", source: "saved" as const }))}
      posts={(posts.data ?? []).map((post) => ({ id: post.id, caption: post.caption, state: post.state, revision: post.revision }))}
      suggestions={suggestions}
      credits={wallet.data?.credit_balance ?? 0}
      reserved={wallet.data?.credits_reserved ?? 0}
      jobsReady={!jobs.error}
      jobs={(jobs.data ?? []).map((job) => ({
        id: job.id,
        status: job.status,
        kind: job.kind,
        prompt: job.prompt,
        resultText: job.result_text,
        resultUrl: job.result_url,
        error: job.error,
        attemptCount: job.attempt_count,
        createdAt: job.created_at,
        model: job.model,
        settings: readJobSettings(job.settings),
      }))}
    />
  );
}

function readJobSettings(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const text = (key: string) => (typeof record[key] === "string" ? record[key] : undefined);
  const seconds = (key: string) => (typeof record[key] === "number" ? record[key] : undefined);
  return {
    workflow: text("workflow"),
    resolution: text("resolution"),
    aspect: text("aspect"),
    quality: text("quality"),
    durationSeconds: seconds("durationSeconds"),
    clipSeconds: seconds("clipSeconds"),
    audio: typeof record.audio === "boolean" ? record.audio : undefined,
  };
}
