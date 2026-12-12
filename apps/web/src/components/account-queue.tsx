import Link from "next/link";

import { StatusPill, postStatuses, type PostStatus } from "@pulse/ui";

import { formatInZone } from "@/lib/schedule-time";
import { UnscheduleButton } from "./schedule-controls";

export type QueueJob = {
  id: string;
  status: string;
  dueAt: string;
  error: string | null;
  postId: string;
  caption: string;
  state: string;
  revision: number;
  metaPostId: string | null;
};

const labels: Record<string, string> = {
  queued: "scheduled",
  running: "publishing",
  retry: "scheduled",
  succeeded: "published",
  needs_review: "needs review",
  dead: "needs review",
  cancelled: "cancelled",
};

export function AccountQueue({ jobs, timezone }: { jobs: QueueJob[]; timezone: string }) {
  return (
    <div className="desk">
      <header className="desk-head">
        <div>
          <p className="pulse-eyebrow">{timezone}</p>
          <h1 className="pulse-h1">Publishing Queue</h1>
        </div>
      </header>
      <p className="pulse-prose">
        These rows are the real queue for this brand. Mock mode marks a due post published without sending it to Facebook. An unclear result stays here and is not sent again.
      </p>
      {jobs.length === 0 ? <p className="pulse-prose">Nothing is in the queue.</p> : null}
      <ul className="app-post-list">
        {jobs.map((job) => (
          <li className="app-row" key={job.id}>
            <div>
              <Link href={`/app/posts/${job.postId}`}>{job.caption || "Untitled post"}</Link>
              <p className="pulse-compact">
                {formatInZone(job.dueAt, timezone)} · {timezone}
              </p>
              {job.status === "succeeded" && !job.metaPostId ? (
                <p className="pulse-compact">Marked published in mock mode. Nothing was sent to Facebook.</p>
              ) : null}
              {job.error ? <p className="pulse-compact">{job.error}</p> : null}
            </div>
            <StatusPill status={pillStatus(job.state)} />
            <p className="pulse-compact">{labels[job.status] ?? job.status}</p>
            {job.state === "scheduled" ? <UnscheduleButton postId={job.postId} revision={job.revision} /> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function pillStatus(state: string): PostStatus {
  return postStatuses.find((item) => item === state) ?? "scheduled";
}
