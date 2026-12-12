"use client";

import { useState } from "react";
import Link from "next/link";

import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
  Skeleton,
  Stack,
  StatusPill,
  type PostStatus,
} from "@pulse/ui";

import { overviewDemo } from "@/content/overview-demo";

const sampleStates = [
  { id: "demo", label: "Demo data" },
  { id: "loading", label: "Loading" },
  { id: "empty", label: "Empty" },
  { id: "error", label: "Error" },
] as const;

type SampleState = (typeof sampleStates)[number]["id"];

export function OverviewScreen({ pageName }: { pageName?: string | null }) {
  const [sampleState, setSampleState] = useState<SampleState>("demo");
  const connected = pageName?.trim() || "";

  return (
    <Stack>
      <PageHeader
        action={<Badge tone="accent">Demo data</Badge>}
        description={
          connected
            ? `These counts are a labeled sample. ${connected} is the connected Page. Nothing here is scheduled for real.`
            : "These counts are a labeled sample. The Facebook Page is not connected, and nothing here is scheduled for real. Two draft samples are counted and not listed."
        }
        eyebrow="Demo data"
        title="Overview"
      />
      <div aria-label="Sample state" className="pulse-tabs" role="group">
        {sampleStates.map((item) => (
          <button
            aria-pressed={sampleState === item.id}
            className="pulse-tab"
            key={item.id}
            onClick={() => setSampleState(item.id)}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </div>
      {sampleState === "loading" ? <LoadingSample /> : null}
      {sampleState === "empty" ? (
        <EmptyState
          action={
            <Button href="/app/studio" variant="secondary">
              Open AI Studio
            </Button>
          }
          description="This empty state is a preview. It is not a live workspace, and no Page is connected."
          title="No sample posts"
        />
      ) : null}
      {sampleState === "error" ? (
        <ErrorState
          action={
            <Button onClick={() => setSampleState("demo")} variant="secondary">
              Show demo data
            </Button>
          }
          message="This sample view failed on purpose. Nothing was requested from Facebook."
          title="Sample unavailable"
        />
      ) : null}
      {sampleState === "demo" ? <DemoSample pageName={connected} /> : null}
    </Stack>
  );
}

function LoadingSample() {
  return (
    <div className="app-metrics">
      <Skeleton label="Loading draft count" />
      <Skeleton label="Loading review count" />
      <Skeleton label="Loading schedule count" />
      <Skeleton label="Loading failed count" />
    </div>
  );
}

function DemoSample({ pageName }: { pageName: string }) {
  return (
    <Stack>
      <div className="app-metrics">
        {overviewDemo.counts.map((count) => (
          <Card key={count.id}>
            <p className="pulse-eyebrow">Demo count</p>
            <p className="app-metric-value">{count.value}</p>
            <p className="pulse-compact">{count.label}</p>
          </Card>
        ))}
      </div>
      <div className="app-split">
        <Stack>
          <PostGroup heading="Next scheduled" posts={overviewDemo.scheduled} />
          <PostGroup heading="Pending approval" posts={overviewDemo.approvals} />
          <PostGroup heading="Needs attention" posts={overviewDemo.attention} />
        </Stack>
        <Stack>
          <Card>
            <h2 className="pulse-h3">Facebook Page</h2>
            <p className="pulse-prose">
              {pageName ? `Connected to ${pageName}.` : "Not connected. This demo cannot publish."}
            </p>
            <Button href="/app/settings" variant="secondary">
              Connection settings
            </Button>
          </Card>
          <Card>
            <h2 className="pulse-h3">Quick actions</h2>
            <div className="pulse-inline">
              <Button href="/app/studio" variant="secondary">
                Open AI Studio
              </Button>
              <Button href="/app/calendar" variant="secondary">
                Open calendar
              </Button>
              <Button href="/app/queue" variant="secondary">
                Open queue
              </Button>
            </div>
          </Card>
        </Stack>
      </div>
    </Stack>
  );
}

function PostGroup({
  heading,
  posts,
}: {
  heading: string;
  posts: ReadonlyArray<{
    id: string;
    title: string;
    status: PostStatus;
    when: string;
  }>;
}) {
  return (
    <Card>
      <h2 className="pulse-h3">{heading}</h2>
      <ul className="app-post-list">
        {posts.map((post) => (
          <li key={post.id}>
            <Link className="app-post" href={`/app/posts/${post.id}`}>
              <span>{post.title}</span>
              <StatusPill status={post.status} />
              <span className="pulse-compact">{post.when}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
