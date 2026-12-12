import type { ReactNode } from "react";

import { AuthWorkspace } from "@/components/auth-workspace";
import { DemoWorkspace } from "@/components/demo-workspace";
import { loadHeaderAccount } from "@/components/public-header-session";
import { isAuthConfigured } from "@/lib/supabase/config";

import "../../(public)/public.css";
import "./shell.css";

export const metadata = {
  title: {
    default: "Workspace",
    template: "%s — Mirevana",
  },
};

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  if (!isAuthConfigured(process.env)) {
    return <DemoWorkspace>{children}</DemoWorkspace>;
  }
  return <AuthWorkspace account={await loadHeaderAccount()}>{children}</AuthWorkspace>;
}
