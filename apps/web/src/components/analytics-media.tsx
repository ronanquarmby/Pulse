import Image from "next/image";

export function AnalyticsMedia({
  compact = false,
  previewUrl,
  videoUrl,
  views,
}: {
  compact?: boolean;
  previewUrl: string | null;
  videoUrl?: string | null;
  views: number | null;
}) {
  if (!previewUrl && !videoUrl) return <ViewsBadge inline value={views} />;
  return (
    <div className={compact ? "analytics-media-wrap is-compact" : "analytics-media-wrap"}>
      {videoUrl ? (
        <video className="analytics-media" controls playsInline poster={previewUrl ?? undefined} src={videoUrl} />
      ) : previewUrl ? (
        <Image alt="" className="analytics-media" height={960} src={previewUrl} unoptimized width={960} />
      ) : null}
      <ViewsBadge value={views} />
    </div>
  );
}

function ViewsBadge({ inline = false, value }: { inline?: boolean; value: number | null }) {
  const label = value === null ? "Views unavailable" : `${value} views`;
  return (
    <span className={inline ? "analytics-view-badge is-inline" : "analytics-view-badge"} aria-label={label}>
      <EyeIcon />
      {value === null ? "—" : value}
    </span>
  );
}

function EyeIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="14" viewBox="0 0 16 16" width="14">
      <path d="M1.6 8s2.2-4.2 6.4-4.2S14.4 8 14.4 8 12.2 12.2 8 12.2 1.6 8 1.6 8Z" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="8" cy="8" r="1.8" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}
