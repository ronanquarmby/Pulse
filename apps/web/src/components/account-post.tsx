import { Stack } from "@pulse/ui";

import { formatInZone } from "@/lib/schedule-time";
import { ApproveButton, PublishOnce, ScheduleForm, UnscheduleButton } from "./schedule-controls";

export type AccountPostDetail = {
  id: string;
  caption: string;
  state: string;
  revision: number;
  scheduledFor: string | null;
  timezone: string;
  lastError: string | null;
  metaPostId: string | null;
};

export function AccountPost({ post }: { post: AccountPostDetail | null }) {
  if (!post) {
    return (
      <Stack>
        <h1 className="pulse-h1">Post</h1>
        <p className="pulse-prose">That post was not found.</p>
      </Stack>
    );
  }
  return (
    <Stack>
      <div>
        <p className="pulse-eyebrow">{post.timezone}</p>
        <h1 className="pulse-h1">Post</h1>
        <p className="pulse-prose">{post.caption || "Untitled post"}</p>
        <p className="pulse-compact">
          {post.state}
          {post.scheduledFor ? ` · ${formatInZone(post.scheduledFor, post.timezone)} · ${post.timezone}` : ` · ${post.timezone}`}
        </p>
        {post.state === "published" && !post.metaPostId ? (
          <p className="pulse-prose">Marked published in mock mode. Nothing was sent to Facebook.</p>
        ) : null}
        {post.metaPostId ? <p className="pulse-prose">Facebook post id {post.metaPostId}.</p> : null}
        {post.state === "publishing" ? (
          <p className="pulse-prose">This post is being sent. It will not be sent again from here.</p>
        ) : null}
        {post.state === "needs_review" ? (
          <p className="pulse-prose">A person needs to check Facebook before this post can be sent again.</p>
        ) : null}
        {post.lastError ? <p className="pulse-prose">{post.lastError}</p> : null}
      </div>
      {post.state === "approved" ? (
        <>
          <PublishOnce caption={post.caption} postId={post.id} revision={post.revision} />
          <ScheduleForm postId={post.id} revision={post.revision} />
        </>
      ) : null}
      {post.state === "scheduled" ? <UnscheduleButton postId={post.id} revision={post.revision} /> : null}
      {post.state === "draft" || post.state === "review" ? (
        <>
          <p className="pulse-prose">A person approves this post before it can be scheduled or published.</p>
          <ApproveButton postId={post.id} revision={post.revision} />
        </>
      ) : null}
    </Stack>
  );
}
