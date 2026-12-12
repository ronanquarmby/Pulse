import Link from "next/link";

import { Button, Card, Stack, StatusPill, postStatuses, type PostStatus } from "@pulse/ui";

export type WorkspacePost = {
  id: string;
  caption: string;
  state: string;
  scheduledFor: string | null;
};

export function WorkspaceOverview({
  brandName,
  pageName,
  posts,
  timezone,
}: {
  brandName: string | null;
  pageName: string | null;
  posts: WorkspacePost[];
  timezone: string;
}) {
  const known = posts.filter((post): post is WorkspacePost & { state: PostStatus } => isStatus(post.state));
  const drafts = known.filter((post) => post.state === "draft");
  const review = known.filter((post) => post.state === "review" || post.state === "needs_review");
  const scheduled = known.filter((post) => post.state === "scheduled" || post.state === "publishing" || post.state === "approved");
  const failed = known.filter((post) => post.state === "failed");
  const groups = [
    { heading: "Next scheduled", posts: scheduled },
    { heading: "Pending approval", posts: review },
    { heading: "Needs attention", posts: failed },
  ].filter((group) => group.posts.length > 0);

  return (
    <div className="desk">
      <header className="desk-head">
        <div>
          <p className="pulse-eyebrow">{brandName ?? "Workspace"}</p>
          <h1 className="pulse-h1">Overview</h1>
        </div>
        <Button href="/app/studio">Create</Button>
      </header>

      <section className="desk-page">
        <p className="pulse-eyebrow">Facebook Page</p>
        <div className="desk-page-row">
          <div>
            <h2 className="pulse-h2">{pageName ?? "No Page"}</h2>
            <p className={pageName ? "desk-live" : "pulse-compact"}>{pageName ? "Connected" : "Not connected"}</p>
          </div>
          <div className="pulse-inline">
            <Button href="/app/analytics" variant="secondary">
              Analytics
            </Button>
            <Button href="/app/settings" variant="secondary">
              Settings
            </Button>
          </div>
        </div>
      </section>

      <div className="desk-metrics">
        <Metric label="Drafts" value={drafts.length} />
        <Metric label="In review" value={review.length} />
        <Metric label="Scheduled" value={scheduled.length} />
        <Metric label="Failed" value={failed.length} />
      </div>

      {groups.length === 0 ? (
        <Card>
          <h2 className="pulse-h3">Nothing waiting</h2>
          <p className="pulse-prose">Create a post in AI Studio. A person approves it before it can be scheduled or published.</p>
        </Card>
      ) : (
        <Stack>
          {groups.map((group) => (
            <Card key={group.heading}>
              <h2 className="pulse-h3">{group.heading}</h2>
              <ul className="app-post-list">
                {group.posts.slice(0, 5).map((post) => (
                  <li key={post.id}>
                    <Link className="app-post" href={`/app/posts/${post.id}`}>
                      <span>{titleFor(post.caption)}</span>
                      <StatusPill status={post.state} />
                      <span className="pulse-compact">{whenFor(post, timezone)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </Stack>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <p className="desk-metric-value">{value}</p>
      <p className="pulse-compact">{label}</p>
    </Card>
  );
}

function isStatus(value: string): value is PostStatus {
  return (postStatuses as readonly string[]).includes(value);
}

function titleFor(caption: string) {
  const title = caption.replace(/\s+/g, " ").trim();
  return title ? title.slice(0, 90) : "Untitled post";
}

function whenFor(post: WorkspacePost, timezone: string) {
  if (!post.scheduledFor) return "No time set";
  const date = new Date(post.scheduledFor);
  if (Number.isNaN(date.getTime())) return "No time set";
  return date.toLocaleString("en-ZA", { dateStyle: "medium", timeStyle: "short", timeZone: timezone });
}
