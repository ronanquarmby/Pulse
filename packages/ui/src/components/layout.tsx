import type { ReactNode } from "react";

import { cx } from "../cx";

export function PageInset({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("pulse-page", className)}>{children}</div>;
}

export function Stack({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("pulse-stack", className)}>{children}</div>;
}

export function Inline({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("pulse-inline", className)}>{children}</div>;
}
