import type { Metadata } from "next";

import { OperationsScreen } from "@/components/operations-screen";

export const metadata: Metadata = {
  title: "Operations",
  description: "Owner-only demo health. Publish, AI, and billing stay off.",
};

export default function OperationsPage() {
  return <OperationsScreen />;
}
