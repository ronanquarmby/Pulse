"use client";

import { useState } from "react";

import { Button, Card, Dialog, Stack } from "@pulse/ui";

import { SampleFrame } from "./sample-frame";

const health = [
  ["Meta publish", "Off"],
  ["Billable AI", "Off"],
  ["Stripe live", "Off"],
  ["Publish mode", "Mock"],
  ["Facebook Page", "Not connected"],
  ["Reconciliation", "No attempt is waiting"],
] as const;

export function OperationsScreen() {
  const [open, setOpen] = useState(false);

  return (
    <SampleFrame
      description="This screen is in the owner section of the workspace menu. It is not on the public site. These labels describe the demo. They are not live switches."
      emptyDescription="The empty operations view has no health rows."
      emptyTitle="No sample health"
      errorMessage="This sample view failed on purpose. No reconciliation ran."
      errorTitle="Sample unavailable"
      loadingLabel="Loading operations sample"
      title="Operations"
    >
      <Stack>
        <Card>
          <h2 className="pulse-h3">Demo health</h2>
          <dl className="app-health">
            {health.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <div className="app-actions">
          <Button onClick={() => setOpen(true)} variant="secondary">
            Review sample
          </Button>
          <Button href="/app/queue" variant="tertiary">
            Open queue
          </Button>
        </div>
      </Stack>
      <Dialog onClose={() => setOpen(false)} open={open} title="Review sample">
        <p className="pulse-prose">No publish attempt exists to reconcile. This demo does not retry or mark a post as sent.</p>
        <Button onClick={() => setOpen(false)} variant="secondary">
          Close
        </Button>
      </Dialog>
    </SampleFrame>
  );
}
