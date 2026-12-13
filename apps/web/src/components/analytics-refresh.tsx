"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

import { useLocale } from "@/lib/locale";

export function RefreshAnalytics() {
  const { t } = useLocale();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      aria-label={t("Refresh Page")}
      className={pending ? "analytics-refresh is-pending" : "analytics-refresh"}
      disabled={pending}
      onClick={() => start(() => router.refresh())}
      type="button"
    >
      <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
        <path d="M12.6 8a4.6 4.6 0 1 1-1.2-3.1" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
        <path d="M12.7 2.6v2.8H9.9" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
      </svg>
    </button>
  );
}
