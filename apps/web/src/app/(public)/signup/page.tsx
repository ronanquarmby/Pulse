import type { Metadata } from "next";

import { Button } from "@pulse/ui";

import { AuthForm } from "@/components/auth-form";
import { AuthScreen } from "@/components/auth-screen";
import { PublicPage } from "@/components/public-page";
import { signUp } from "@/lib/auth-actions";
import { isAuthConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a Mirevana account when Supabase auth is configured.",
};

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const query = await searchParams;
  if (!isAuthConfigured(process.env)) {
    return (
      <PublicPage
        eyebrow="Account"
        lede="Account creation is not enabled until the Supabase anon key is configured. No card is collected."
        title="Create account"
      >
        <Button href="/join" variant="secondary">
          Read the beta terms
        </Button>
      </PublicPage>
    );
  }

  return (
    <AuthScreen
      eyebrow="Account"
      lede="Creating an account does not connect Facebook, issue credits, or start billing."
      title="Create account"
    >
      <AuthForm action={signUp} error={query.error} submitLabel="Create account" />
      <Button href="/login" variant="secondary">
        Log in
      </Button>
    </AuthScreen>
  );
}
