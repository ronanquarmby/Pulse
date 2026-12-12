import type { Metadata } from "next";

import { AccountLibraryPage } from "@/components/account-library-page";
import { LibraryScreen } from "@/components/library-screen";
import { isAuthConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Content Library",
  description: "Private images, overlay text, and exact 4:5 or square exports.",
};

export default function LibraryPage() {
  if (!isAuthConfigured(process.env)) return <LibraryScreen />;
  return <AccountLibraryPage />;
}
