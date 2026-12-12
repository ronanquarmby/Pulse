"use client";

import { Card, Stack } from "@pulse/ui";

import { analyticsPosts, unavailableMetrics } from "@/content/workspace-demo";
import { SampleFrame } from "./sample-frame";

const maxReactions = Math.max(...analyticsPosts.map((post) => post.reactions));

export function AnalyticsScreen() {
  return (
    <SampleFrame
      description="Every number on this page is demo data. Reach, views, and monetization are unavailable. The Page is not connected."
      emptyDescription="The empty analytics view has no demo counts. Reach and views would still be unavailable."
      emptyTitle="No sample interactions"
      errorMessage="This sample view failed on purpose. Facebook was not asked for metrics."
      errorTitle="Sample unavailable"
      loadingLabel="Loading analytics sample"
      title="Facebook Analytics"
    >
      <Stack>
        <div className="app-metrics">
          {unavailableMetrics.map((metric) => (
            <Card key={metric}>
              <p className="pulse-eyebrow">{metric}</p>
              <p className="app-metric-value">Unavailable</p>
              <p className="pulse-compact">Not shown as a number</p>
            </Card>
          ))}
          <Card>
            <p className="pulse-eyebrow">Demo reactions</p>
            <p className="app-metric-value">{analyticsPosts.reduce((sum, post) => sum + post.reactions, 0)}</p>
            <p className="pulse-compact">Demo count, not a Facebook total</p>
          </Card>
        </div>
        <Card>
          <h2 className="pulse-h3">Demo reactions</h2>
          <ul aria-label="Demo reactions by post" className="app-chart">
            {analyticsPosts.map((post) => (
              <li key={post.id}>
                <span>{post.title}</span>
                <span className="app-bar-track">
                  <span className="app-bar" style={{ width: `${Math.round((post.reactions / maxReactions) * 100)}%` }} />
                </span>
                <span className="pulse-compact">{post.reactions} demo reactions</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="pulse-h3">Demo interactions</h2>
          <ul className="app-post-list">
            {analyticsPosts.map((post) => (
              <li className="app-row" key={post.id}>
                <span>{post.title}</span>
                <span className="pulse-compact">
                  {post.reactions} reactions, {post.comments} comments, {post.shares} shares. Demo count.
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </Stack>
    </SampleFrame>
  );
}
