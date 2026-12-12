import type { Metadata } from "next";

import { Button } from "@pulse/ui";

import { AuthForm } from "@/components/auth-form";
import { AuthScreen } from "@/components/auth-screen";
import { PublicPage } from "@/components/public-page";
import { signIn } from "@/lib/auth-actions";
import { isAuthConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Log in",
  description: "Sign in to a Mirevana account when Supabase auth is configured.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string; next?: string }>;
}) {
  const query = await searchParams;
  if (!isAuthConfigured(process.env)) {
    return (
      <PublicPage
        eyebrow="Account"
        lede="Sign-in is not enabled. There is no password form because the Supabase anon key is not configured."
        title="Log in"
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
      lede="Use the email and password for this Mirevana project. This does not connect a Facebook Page."
      title="Log in"
    >
      <AuthForm
        action={signIn}
        error={query.error}
        nextPath={query.next}
        notice={query.notice}
        submitLabel="Log in"
      />
      <Button href="/signup" variant="secondary">
        Create an account
      </Button>
    </AuthScreen>
  );
}
