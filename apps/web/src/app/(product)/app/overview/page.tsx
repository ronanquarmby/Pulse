import type { Metadata } from "next";

import { Card, Stack } from "@pulse/ui";

import { BrandSetupForm } from "@/components/brand-setup-form";
import { OverviewScreen } from "@/components/overview-screen";
import { WorkspaceOverview, type WorkspacePost } from "@/components/workspace-overview";
import { brandSetupNotice } from "@/lib/brand-setup-notice";
import { isAuthConfigured } from "@/lib/supabase/config";
import { createSupabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Overview",
  description: "Drafts, review, schedule, and the connected Facebook Page.",
};

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ setup?: string }> }) {
  if (!isAuthConfigured(process.env)) return <OverviewScreen />;
  const query = await searchParams;
  const workspace = await loadWorkspace();
  return (
    <Stack>
      {workspace.missingBrand ? (
        <Card>
          <h2 className="pulse-h3">Create your brand</h2>
          <BrandSetupForm
            from="/app/overview"
            hasOrganization={workspace.missingBrand === "organization"}
            next="/app/overview"
            notice={brandSetupNotice(query.setup)}
          />
        </Card>
      ) : null}
      <WorkspaceOverview
        brandName={workspace.brandName}
        pageName={workspace.pageName}
        posts={workspace.posts}
        timezone={workspace.timezone}
      />
    </Stack>
  );
}

async function loadWorkspace() {
  const empty = {
    brandName: null as string | null,
    missingBrand: false as false | "account" | "organization",
    pageName: null as string | null,
    posts: [] as WorkspacePost[],
    timezone: "Africa/Johannesburg",
  };
  try {
    const supabase = await createSupabaseServer();
    const brand = await supabase.from("brands").select("id, name, timezone").limit(1).maybeSingle();
    const page = await supabase.from("facebook_pages").select("name").eq("connection_state", "connected").limit(1).maybeSingle();
    if (brand.error || !brand.data) {
      const membership = await supabase.from("organization_members").select("organization_id").limit(1).maybeSingle();
      return { ...empty, missingBrand: membership.data ? "organization" : "account", pageName: page.data?.name ?? null };
    }
    const posts = await supabase
      .from("posts")
      .select("id, caption, state, scheduled_for")
      .eq("brand_id", brand.data.id)
      .order("updated_at", { ascending: false })
      .limit(40);
    return {
      brandName: brand.data.name,
      missingBrand: false as const,
      pageName: page.data?.name ?? null,
      posts: (posts.data ?? []).map((post) => ({
        id: post.id,
        caption: post.caption,
        state: post.state,
        scheduledFor: post.scheduled_for,
      })),
      timezone: brand.data.timezone || "Africa/Johannesburg",
    };
  } catch {
    return empty;
  }
}
