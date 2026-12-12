import type { ReactNode } from "react";

import { PageHeader, Stack } from "@pulse/ui";

import { PublicHeaderSession } from "./public-header-session";

export function PublicPage({
  eyebrow,
  title,
  lede,
  children,
}: {
  eyebrow: string;
  title: string;
  lede: string;
  children?: ReactNode;
}) {
  return (
    <div className="pub-page">
      <PublicHeaderSession />
      <main className="pub-page-main">
        <Stack>
          <PageHeader description={lede} eyebrow={eyebrow} title={title} />
          {children}
        </Stack>
      </main>
    </div>
  );
}
