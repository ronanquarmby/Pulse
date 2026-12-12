import type { Metadata } from "next";

import { PlansBoard } from "@/components/plans-board";
import { PublicHeaderSession } from "@/components/public-header-session";

export const metadata: Metadata = {
  title: "Plans",
  description: "Monthly credit plans and top-up packs. Billing is off, and no card is collected.",
};

export default function PricingPage() {
  return (
    <div className="pub-page">
      <PublicHeaderSession />
      <main className="plan-page">
        <PlansBoard />
      </main>
    </div>
  );
}
