import type { Metadata } from "next";

import { PlansBoard } from "@/components/plans-board";

export const metadata: Metadata = {
  title: "Plans",
  description: "Monthly credit plans and top-up packs. Billing is off, and no card is collected.",
};

export default function AppPlansPage() {
  return (
    <div className="plan-page">
      <PlansBoard />
    </div>
  );
}
