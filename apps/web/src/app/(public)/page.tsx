import type { Metadata } from "next";

import { HomeScreen } from "@/components/home-screen";

export const metadata: Metadata = {
  title: { absolute: "Mirevana — AI content for your Facebook Page" },
  description:
    "Create original images and captions for one Facebook Page. You approve a post before it is scheduled or published.",
};

export default function PublicHomePage() {
  return <HomeScreen />;
}
