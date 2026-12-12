import type { Metadata } from "next";

import { AccountSettingsPage } from "@/components/account-settings-page";
import { SettingsScreen } from "@/components/settings-screen";
import { isAuthConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Settings",
  description: "Facebook Page connection, credits, and privacy. Publishing stays off.",
};

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ meta?: string; state?: string; setup?: string; threads?: string }>;
}) {
  if (!isAuthConfigured(process.env)) return <SettingsScreen />;
  const query = await searchParams;
  return (
    <section className="settings-board">
      <header className="settings-head">
        <p className="settings-kicker">Workspace</p>
        <h1>Settings</h1>
        <p>Connection, posting, credits, and privacy for this account.</p>
      </header>
      <AccountSettingsPage meta={query.meta} setup={query.setup} state={query.state} threads={query.threads} />
    </section>
  );
}
