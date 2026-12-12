import type { AppIconName } from "@/content/app-nav";

const iconPaths: Record<AppIconName, string> = {
  overview: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  studio: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z",
  library: "M4 5h6v14H4zM14 5h6v14h-6z",
  calendar: "M5 6h14v13H5zM8 4v4M16 4v4M5 10h14",
  queue: "M5 7h14M5 12h14M5 17h10",
  analytics: "M5 19V10M12 19V5M19 19v-7",
  brand: "M12 4c2 3 5 5 5 9a5 5 0 0 1-10 0c0-4 3-6 5-9z",
  settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 12h3M17 12h3M12 4v3M12 17v3",
  operations: "M3 12h4l2-6 3 12 2-6h7",
};

export function NavIcon({ name }: { name: AppIconName }) {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18">
      <path
        d={iconPaths[name]}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}
