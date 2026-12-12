"use client";

import type { ReactNode } from "react";

import { PublicHeader, type HeaderSession } from "./public-header";

export function AppShell({ children, session }: { children: ReactNode; session?: HeaderSession }) {
  return (
    <div className="app-shell">
      <a className="home-skip" href="#workspace">
        Skip to content
      </a>
      <PublicHeader session={session} />
      <main className="app-content" id="workspace">
        {children}
      </main>
    </div>
  );
}
