import type { Metadata } from "next";

import { AccountCalendar, type CalendarPost } from "@/components/account-calendar";
import { CalendarScreen } from "@/components/calendar-screen";
import { isAuthConfigured } from "@/lib/supabase/config";
import { createSupabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Calendar",
  description: "Plan an image or video into an open hour. A person approves a post before it can be scheduled or published.",
};

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ placed?: string }> }) {
  const query = await searchParams;
  if (!isAuthConfigured(process.env)) return <CalendarScreen />;
  const workspace = await loadCalendar();
  const note = query.placed === "1" ? "Draft placed in that hour. A person approves it before it can be scheduled or published." : "";
  return <AccountCalendar note={note} posts={workspace.posts} timezone={workspace.timezone} />;
}

async function loadCalendar() {
  const empty = { posts: [] as CalendarPost[], timezone: "Africa/Johannesburg" };
  try {
    const supabase = await createSupabaseServer();
    const brand = await supabase.from("brands").select("id, timezone").limit(1).maybeSingle();
    if (brand.error || !brand.data) return empty;
    const posts = await supabase
      .from("posts")
      .select("id, caption, state, revision, scheduled_for, schedule_timezone")
      .eq("brand_id", brand.data.id)
      .order("updated_at", { ascending: false })
      .limit(80);
    return {
      timezone: brand.data.timezone || "Africa/Johannesburg",
      posts: (posts.data ?? []).map((post) => ({
        id: post.id,
        caption: post.caption,
        state: post.state,
        revision: post.revision,
        scheduledFor: post.scheduled_for,
        timezone: post.schedule_timezone,
      })),
    };
  } catch {
    return empty;
  }
}
