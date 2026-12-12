"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export function closeStudioMenu() {
  window.dispatchEvent(new Event("pulse-menu-close"));
}

export function StudioMenu({ children }: { children: ReactNode }) {
  const [host, setHost] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setHost(document.getElementById("studio-menu"));
  }, []);

  if (!host) return null;
  return createPortal(children, host);
}
