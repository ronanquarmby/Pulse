import type { Metadata } from "next";

import { AccountPost, type AccountPostDetail } from "@/components/account-post";
import { PostScreen } from "@/components/post-screen";
import { isAuthConfigured } from "@/lib/supabase/config";
import { createSupabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Post",
  description: "A person approves a post before it can be scheduled or published. Publishing sends one image only when the server allows the test Page.",
};

export default async function PostPage({ params }: { params: Promise<{ postId: string }> }) {
  const { postId } = await params;
  if (!isAuthConfigured(process.env)) return <PostScreen postId={postId.slice(0, 80)} />;
  return <AccountPost post={await loadPost(postId)} />;
}

async function loadPost(postId: string): Promise<AccountPostDetail | null> {
  try {
    const supabase = await createSupabaseServer();
    const post = await supabase
      .from("posts")
      .select("id, caption, state, revision, scheduled_for, schedule_timezone, last_error, meta_post_id, brand_id")
      .eq("id", postId)
      .maybeSingle();
    if (post.error || !post.data) return null;
    const brand = await supabase.from("brands").select("timezone").eq("id", post.data.brand_id).maybeSingle();
    return {
      id: post.data.id,
      caption: post.data.caption,
      state: post.data.state,
      revision: post.data.revision,
      scheduledFor: post.data.scheduled_for,
      timezone: post.data.schedule_timezone || brand.data?.timezone || "Africa/Johannesburg",
      lastError: post.data.last_error,
      metaPostId: post.data.meta_post_id,
    };
  } catch {
    return null;
  }
}
