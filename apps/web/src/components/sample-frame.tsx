"use client";

import { useState, type ReactNode } from "react";

import { Badge, Button, EmptyState, ErrorState, PageHeader, Skeleton, Stack } from "@pulse/ui";

const sampleStates = [
  { id: "demo", label: "Demo data" },
  { id: "loading", label: "Loading" },
  { id: "empty", label: "Empty" },
  { id: "error", label: "Error" },
] as const;

type SampleState = (typeof sampleStates)[number]["id"];

export function SampleFrame({
  title,
  description,
  emptyTitle,
  emptyDescription,
  errorTitle,
  errorMessage,
  loadingLabel,
  children,
}: {
  title: string;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
  errorTitle: string;
  errorMessage: string;
  loadingLabel: string;
  children: ReactNode;
}) {
  const [sampleState, setSampleState] = useState<SampleState>("demo");

  return (
    <Stack>
      <PageHeader action={<Badge tone="accent">Demo data</Badge>} description={description} eyebrow="Demo data" title={title} />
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
      <p className="app-banner">Facebook Page is not connected. This demo cannot publish or spend credits.</p>
      {sampleState === "loading" ? <Skeleton label={loadingLabel} /> : null}
      {sampleState === "empty" ? <EmptyState description={emptyDescription} title={emptyTitle} /> : null}
      {sampleState === "error" ? (
        <ErrorState
          action={
            <Button onClick={() => setSampleState("demo")} variant="secondary">
              Show demo data
            </Button>
          }
          message={errorMessage}
          title={errorTitle}
        />
      ) : null}
      {sampleState === "demo" ? children : null}
    </Stack>
  );
}
