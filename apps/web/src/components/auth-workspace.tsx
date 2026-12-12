"use client";

import type { ReactNode } from "react";

import { ToastProvider } from "@pulse/ui";

import { signOut } from "@/lib/auth-actions";
import type { HeaderAccount } from "@/lib/account-label";
import { AppShell } from "./app-shell";

export function AuthWorkspace({ children, account }: { children: ReactNode; account?: HeaderAccount }) {
  return (
    <ToastProvider>
      <AppShell session={account ? { kind: "account", ...account, onLeave: () => void signOut() } : undefined}>{children}</AppShell>
    </ToastProvider>
  );
}
