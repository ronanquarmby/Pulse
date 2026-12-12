"use client";

import { useId, type ReactElement, cloneElement } from "react";

export function Tooltip({ label, children }: { label: string; children: ReactElement<{ "aria-describedby"?: string }> }) {
  const id = useId();
  return (
    <span className="pulse-tooltip">
      {cloneElement(children, { "aria-describedby": id })}
      <span className="pulse-tooltip-bubble" id={id} role="tooltip">
        {label}
      </span>
    </span>
  );
}
