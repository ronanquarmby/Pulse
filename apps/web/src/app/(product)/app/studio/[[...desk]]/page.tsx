import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AccountStudioPage } from "@/components/account-studio-page";
import { StudioScreen } from "@/components/studio-screen";
import { parseDesk } from "@/lib/studio-controls";
import { isAuthConfigured } from "@/lib/supabase/config";

import "../../studio-stage.css";

export const metadata: Metadata = {
  title: "AI Studio",
  description: "Create an image for one Facebook Page. Live model calls stay off until a person approves a post.",
};

export default async function StudioPage({ params }: { params: Promise<{ desk?: string[] }> }) {
  const { desk: parts } = await params;
  const desk = parseDesk(parts);
  if (!desk) notFound();
  if (!isAuthConfigured(process.env)) return <StudioScreen />;
  return (
    <Suspense fallback={<p className="pulse-prose">Loading studio</p>}>
      <AccountStudioPage desk={desk.id} />
    </Suspense>
  );
}
