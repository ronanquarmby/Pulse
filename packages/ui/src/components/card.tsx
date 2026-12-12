import type { ReactNode } from "react";

import { cx } from "../cx";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx("pulse-card", className)}>{children}</section>;
}
