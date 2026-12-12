import type { Metadata } from "next";

import { AccountBrand } from "@/components/account-brand";
import { BrandScreen } from "@/components/brand-screen";
import { isAuthConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Brand DNA",
  description: "Optional brand notes for voice, audience, colors, and hashtags. Nothing here is posted on its own.",
};

export default async function BrandPage({ searchParams }: { searchParams: Promise<{ setup?: string }> }) {
  if (!isAuthConfigured(process.env)) return <BrandScreen />;
  const query = await searchParams;
  return <AccountBrand setup={query.setup} />;
}
