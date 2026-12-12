export const appNav = [
  { href: "/app/overview", label: "Overview", icon: "overview" },
  { href: "/app/studio", label: "AI Studio", icon: "studio" },
  { href: "/app/library", label: "Content Library", icon: "library" },
  { href: "/app/calendar", label: "Calendar", icon: "calendar" },
  { href: "/app/queue", label: "Publishing Queue", icon: "queue" },
  { href: "/app/analytics", label: "Facebook Analytics", icon: "analytics" },
  { href: "/app/brand", label: "Brand DNA", icon: "brand" },
  { href: "/app/settings", label: "Settings & Billing", icon: "settings" },
] as const;

export const ownerNav = {
  href: "/app/operations",
  label: "Operations",
  icon: "operations",
} as const;

export type AppIconName = (typeof appNav)[number]["icon"] | (typeof ownerNav)["icon"];

export const demoSessionKey = "pulse-demo-workspace";
