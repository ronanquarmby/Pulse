"use client";

import { useSyncExternalStore, type ReactNode } from "react";

import { Button, PageHeader, PageInset, PulseLogo, Stack, ToastProvider } from "@pulse/ui";

import { demoSessionKey } from "@/content/app-nav";
import { AppShell } from "./app-shell";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function snapshot() {
  return window.sessionStorage.getItem(demoSessionKey) === "1";
}

function serverSnapshot() {
  return false;
}

function writeDemo(open: boolean) {
  if (open) window.sessionStorage.setItem(demoSessionKey, "1");
  else window.sessionStorage.removeItem(demoSessionKey);
  for (const listener of listeners) listener();
}

export function DemoWorkspace({ children }: { children: ReactNode }) {
  const open = useSyncExternalStore(subscribe, snapshot, serverSnapshot);

  if (!open) {
    return (
      <div className="app-gate">
        <PageInset>
          <Stack>
            <PulseLogo />
            <PageHeader
              description="Authentication is not enabled. This opens a labeled sample of the workspace. It does not create an account, connect a Facebook Page, or issue credits."
              eyebrow="Demo"
              title="Demo workspace"
            />
            <Button onClick={() => writeDemo(true)}>Open demo workspace</Button>
            <Button href="/" variant="secondary">
              Back to home
            </Button>
          </Stack>
        </PageInset>
      </div>
    );
  }

  return (
    <ToastProvider>
      <AppShell session={{ kind: "demo", onLeave: () => writeDemo(false) }}>{children}</AppShell>
    </ToastProvider>
  );
}
