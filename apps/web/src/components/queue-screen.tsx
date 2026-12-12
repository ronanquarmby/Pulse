"use client";

import { useState } from "react";
import Link from "next/link";

import { Button, Dialog, Stack, StatusPill } from "@pulse/ui";

import { demoPosts, queueStatuses } from "@/content/workspace-demo";
import { SampleFrame } from "./sample-frame";
import { asPillStatus, useWorkspaceDraft } from "./workspace-store";

export function QueueScreen() {
  const draft = useWorkspaceDraft();
  const [filter, setFilter] = useState<string>("all");
  const [reviewId, setReviewId] = useState<string | null>(null);
  const queueList: readonly string[] = queueStatuses;
  const rows = demoPosts.filter((post) => queueList.includes(post.status));
  const visible = rows.filter((post) => filter === "all" || post.status === filter);
  const review = rows.find((post) => post.id === reviewId) ?? null;

  return (
    <SampleFrame
      description="These rows are labeled samples. Failed and unclear samples are not sent again. There is no live queue."
      emptyDescription="The empty queue has no sample rows and no Page connection."
      emptyTitle="No sample queue"
      errorMessage="This sample view failed on purpose. No publish attempt was made."
      errorTitle="Sample unavailable"
      loadingLabel="Loading queue sample"
      title="Publishing Queue"
    >
      <Stack>
        <div aria-label="Queue status" className="pulse-tabs" role="group">
          <button aria-pressed={filter === "all"} className="pulse-tab" onClick={() => setFilter("all")} type="button">
            All
          </button>
          {queueStatuses.map((status) => (
            <button
              aria-pressed={filter === status}
              className="pulse-tab"
              key={status}
              onClick={() => setFilter(status)}
              type="button"
            >
              {status === "publishing" ? "Processing" : status === "needs_review" ? "Needs review" : status}
            </button>
          ))}
        </div>
        <ul className="app-post-list">
          {visible.map((post) => {
            const stored = draft.posts[post.id];
            const status = stored?.status ?? post.status;
            return (
              <li className="app-row" key={post.id}>
                <div>
                  <Link href={`/app/posts/${post.id}`}>{post.title}</Link>
                  <p className="pulse-compact">{post.when}</p>
                  {post.status === "publishing" ? <p className="pulse-compact">Processing. No request is in flight.</p> : null}
                </div>
                <StatusPill status={asPillStatus(status)} />
                {post.status === "needs_review" ? (
                  <Button onClick={() => setReviewId(post.id)} variant="secondary">
                    Keep for review
                  </Button>
                ) : null}
                {post.status === "failed" ? (
                  <Button disabled variant="secondary">
                    Retry unavailable
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      </Stack>
      <Dialog onClose={() => setReviewId(null)} open={review !== null} title="Keep for review">
        <p className="pulse-prose">
          {review ? review.title : "This sample"} stays with a person. It is not sent to Facebook again, and this demo
          does not retry an unclear result.
        </p>
        <Button onClick={() => setReviewId(null)} variant="secondary">
          Close
        </Button>
      </Dialog>
    </SampleFrame>
  );
}
