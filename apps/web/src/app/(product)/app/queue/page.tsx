import type { Metadata } from "next";

import { AccountQueue, type QueueJob } from "@/components/account-queue";
import { QueueScreen } from "@/components/queue-screen";
import { isAuthConfigured } from "@/lib/supabase/config";
import { createSupabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Publishing Queue",
  description: "The real publishing queue. Mock mode does not send posts to Facebook, and an unclear result is not retried.",
};

export default async function QueuePage() {
  if (!isAuthConfigured(process.env)) return <QueueScreen />;
  const workspace = await loadQueue();
  return <AccountQueue jobs={workspace.jobs} timezone={workspace.timezone} />;
}

async function loadQueue() {
  const empty = { jobs: [] as QueueJob[], timezone: "Africa/Johannesburg" };
  try {
    const supabase = await createSupabaseServer();
    const brand = await supabase.from("brands").select("id, timezone").limit(1).maybeSingle();
    if (brand.error || !brand.data) return empty;
    const brandId = brand.data.id;
    const timezone = brand.data.timezone || "Africa/Johannesburg";
    const jobs = await supabase
      .from("publish_jobs")
      .select("id, status, due_at, last_error_text, posts!inner(id, caption, state, revision, meta_post_id, brand_id)")
      .order("due_at", { ascending: true })
      .limit(40);
    return {
      timezone,
      jobs: (jobs.data ?? []).flatMap((job) => {
        const post = Array.isArray(job.posts) ? job.posts[0] : job.posts;
        if (!post || post.brand_id !== brandId) return [];
        return [{
          id: job.id,
          status: job.status,
          dueAt: job.due_at,
          error: job.last_error_text,
          postId: post.id,
          caption: post.caption,
          state: post.state,
          revision: post.revision,
          metaPostId: post.meta_post_id,
        }];
      }),
    };
  } catch {
    return empty;
  }
}
