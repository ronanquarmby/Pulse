import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="pulse-empty">
      <h2 className="pulse-h3">{title}</h2>
      <p className="pulse-prose">{description}</p>
      {action}
    </div>
  );
}

export function ErrorState({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="pulse-error" role="alert">
      <h2 className="pulse-h3">{title}</h2>
      <p className="pulse-prose">{message}</p>
      {action}
    </div>
  );
}

export function Skeleton({ label = "Loading" }: { label?: string }) {
  return (
    <div aria-live="polite" className="pulse-skeleton" role="status">
      <span className="pulse-visually-hidden">{label}</span>
      <span className="pulse-skeleton-bar" />
      <span className="pulse-skeleton-bar pulse-skeleton-bar-short" />
    </div>
  );
}
