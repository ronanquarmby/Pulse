import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="pulse-page-header">
      <div className="pulse-page-header-copy">
        {eyebrow ? <p className="pulse-eyebrow">{eyebrow}</p> : null}
        <h1 className="pulse-h1">{title}</h1>
        {description ? <p className="pulse-prose">{description}</p> : null}
      </div>
      {action}
    </header>
  );
}
