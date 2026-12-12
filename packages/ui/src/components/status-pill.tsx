import {
  Ban,
  Calendar,
  Check,
  CircleAlert,
  CircleCheck,
  Eye,
  FileText,
  LoaderCircle,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

export const postStatuses = [
  "draft",
  "review",
  "approved",
  "scheduled",
  "publishing",
  "published",
  "failed",
  "needs_review",
  "cancelled",
] as const;

export type PostStatus = (typeof postStatuses)[number];

const statusMeta: Record<PostStatus, { label: string; icon: LucideIcon }> = {
  draft: { label: "Draft", icon: FileText },
  review: { label: "Review", icon: Eye },
  approved: { label: "Approved", icon: Check },
  scheduled: { label: "Scheduled", icon: Calendar },
  publishing: { label: "Publishing", icon: LoaderCircle },
  published: { label: "Published", icon: CircleCheck },
  failed: { label: "Failed", icon: CircleAlert },
  needs_review: { label: "Needs review", icon: TriangleAlert },
  cancelled: { label: "Cancelled", icon: Ban },
};

export function StatusPill({ status }: { status: PostStatus }) {
  const meta = statusMeta[status];
  const Icon = meta.icon;
  return (
    <span className={`pulse-status pulse-status-${status}`}>
      <Icon
        aria-hidden="true"
        className={status === "publishing" ? "pulse-spin" : undefined}
        size={18}
        strokeWidth={1.8}
      />
      {meta.label}
    </span>
  );
}

export function Badge({ children, tone = "neutral" }: { children: string; tone?: "neutral" | "accent" }) {
  return <span className={tone === "accent" ? "pulse-badge pulse-badge-accent" : "pulse-badge"}>{children}</span>;
}
