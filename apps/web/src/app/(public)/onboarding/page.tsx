import type { Metadata } from "next";

import { Button } from "@pulse/ui";

import { AuthScreen } from "@/components/auth-screen";
import { BrandSetupForm } from "@/components/brand-setup-form";
import { brandSetupNotice } from "@/lib/brand-setup-notice";
import { PublicPage } from "@/components/public-page";
import { isAuthConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Create your brand",
  description: "Name the brand for this account. The workspace and an empty wallet are created with it.",
};

function nextPath(value: string | undefined) {
  if (!value || !value.startsWith("/app") || value.startsWith("//")) return "/app/overview";
  return value;
}

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; setup?: string; next?: string }>;
}) {
  const query = await searchParams;
  const next = nextPath(query.next);
  if (!isAuthConfigured(process.env)) {
    return (
      <PublicPage
        eyebrow="Account"
        lede="Brand setup waits until Supabase auth is configured."
        title="Create your brand"
      >
        <Button href="/login" variant="secondary">
          Back to log in
        </Button>
      </PublicPage>
    );
  }

  return (
    <AuthScreen
      eyebrow="Account"
      lede="Name the brand while the account is created. Skip this step and the same form stays on the dashboard. This does not connect a Facebook Page."
      title="Create your brand"
    >
      <BrandSetupForm
        from={`/onboarding?next=${encodeURIComponent(next)}`}
        hasOrganization={false}
        next={next}
        notice={brandSetupNotice(query.setup) ?? query.error ?? null}
      />
      <Button href={next} variant="secondary">
        Skip for now
      </Button>
    </AuthScreen>
  );
}
