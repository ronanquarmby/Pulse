import { Card } from "@pulse/ui";
import { brandRulesSchema } from "@pulse/db/content";

import { createSupabaseServer } from "@/lib/supabase/server";

import { AccountBrandForm } from "./account-brand-form";
import { brandSetupNotice } from "@/lib/brand-setup-notice";

import { BrandSetupForm } from "./brand-setup-form";

export async function AccountBrand({ setup }: { setup?: string }) {
  const supabase = await createSupabaseServer();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return <p className="pulse-prose">Sign in before saving brand rules. Image generation and publishing stay off.</p>;
  }
  const membership = await supabase.from("organization_members").select("organization_id").limit(1).maybeSingle();
  if (membership.error) {
    return <p className="pulse-prose">Brand storage is not available until the reviewed database migration is applied.</p>;
  }
  if (!membership.data) {
    return (
      <section>
        <h1 className="pulse-h2">Brand DNA</h1>
        <Card>
          <BrandSetupForm
            from="/app/brand"
            hasOrganization={false}
            next="/app/brand"
            notice={brandSetupNotice(setup)}
          />
        </Card>
      </section>
    );
  }
  const brands = await supabase.from("brands").select("*").eq("organization_id", membership.data.organization_id).limit(1);
  const row = brands.data?.[0];
  const brand = row
    ? {
        id: row.id,
        organizationId: row.organization_id,
        name: row.name,
        niche: row.niche ?? "",
        audienceDescription: row.audience_description ?? "",
        tone: row.tone ?? "",
        timezone: row.timezone,
        rules: brandRulesSchema.parse(row.content_rules ?? {}),
        hashtags: row.default_hashtags ?? [],
      }
    : null;
  return <AccountBrandForm brand={brand} organizationId={membership.data.organization_id} />;
}
