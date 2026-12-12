import type { Metadata } from "next";

import { CreditOffer } from "@/components/credit-offer";
import { PlansBoard } from "@/components/plans-board";
import { PublicHeader } from "@/components/public-header";
import { loadHeaderSession } from "@/components/public-header-session";

export const metadata: Metadata = {
  title: "Plans",
  description: "Monthly credit plans and top-up packs. Billing is off, and no card is collected.",
};

export default async function PricingPage() {
  const session = await loadHeaderSession();
  return (
    <div className="pub-page">
      <PublicHeader session={session} />
      <main className="plan-page">
        <PlansBoard />
      </main>
      {session?.kind === "account" && session.credits <= 0 ? <CreditOffer /> : null}
    </div>
  );
}
