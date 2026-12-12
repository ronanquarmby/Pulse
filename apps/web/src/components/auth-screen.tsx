import type { ReactNode } from "react";

import { PublicHeaderSession } from "./public-header-session";

export function AuthScreen({
  eyebrow,
  title,
  lede,
  children,
}: {
  eyebrow: string;
  title: string;
  lede: string;
  children: ReactNode;
}) {
  return (
    <div className="pub-page">
      <PublicHeaderSession />
      <main className="auth-screen">
        <section className="auth-card">
          <p className="auth-eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="auth-lede">{lede}</p>
          {children}
        </section>
      </main>
    </div>
  );
}
