"use client";

import { useState } from "react";

import {
  Badge,
  Button,
  Card,
  Dialog,
  EmptyState,
  ErrorState,
  IconButton,
  Inline,
  Input,
  PageHeader,
  PageInset,
  PulseLogo,
  Select,
  Skeleton,
  Stack,
  StatusPill,
  Tabs,
  Textarea,
  ToastProvider,
  Tooltip,
  postStatuses,
  useToast,
} from "@pulse/ui";

const swatches = [
  ["Canvas", "var(--pulse-canvas)", "Page background"],
  ["Surface", "var(--pulse-surface)", "Cards and controls"],
  ["Ink", "var(--pulse-ink)", "Body text"],
  ["Muted", "var(--pulse-muted)", "Secondary text"],
  ["Primary blue", "var(--pulse-blue)", "Primary buttons, dark label"],
  ["Light blue", "var(--pulse-blue-light)", "Soft fills and accents"],
  ["Success", "var(--pulse-success)", "Published"],
  ["Warning", "var(--pulse-warning)", "Review"],
  ["Danger", "var(--pulse-danger)", "Failed and destructive"],
  ["Info", "var(--pulse-info)", "Scheduled"],
  ["Sidebar", "var(--pulse-sidebar)", "Future app shell"],
] as const;

function CatalogueBody() {
  const [open, setOpen] = useState(false);
  const pushToast = useToast();

  return (
    <PageInset>
      <Stack>
        <PageHeader
          action={<Badge tone="accent">Development only</Badge>}
          description="Shared controls for later Mirevana screens. This route is closed in production."
          eyebrow="Design system"
          title="Mirevana components"
        />
        <PulseLogo />
        <p className="pulse-display">AI content for your Facebook Page</p>
        <p className="pulse-prose">
          A person approves every post before it can be scheduled or published.
        </p>

        <section>
          <h2 className="pulse-h2">Colour</h2>
          <div className="pulse-swatches">
            {swatches.map(([name, value, note]) => (
              <article className="pulse-swatch" key={name}>
                <div className="pulse-swatch-chip" style={{ background: value }} />
                <p>
                  <strong>{name}</strong>
                  <br />
                  {note}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section>
          <h2 className="pulse-h2">Type</h2>
          <Stack>
            <p className="pulse-h1">Heading one</p>
            <p className="pulse-h2">Heading two</p>
            <p className="pulse-h3">Heading three</p>
            <p className="pulse-prose">Body at 15/24. Line length stays within 65 characters.</p>
            <p className="pulse-compact">Compact 13/20</p>
            <p className="pulse-eyebrow">Eyebrow label</p>
          </Stack>
        </section>

        <section>
          <h2 className="pulse-h2">Actions</h2>
          <Inline>
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="tertiary">Tertiary</Button>
            <Button onClick={() => setOpen(true)} variant="destructive">
              Destructive
            </Button>
            <Button disabled>Disabled</Button>
            <Tooltip label="Closes a layer">
              <IconButton label="Close example">
                <span aria-hidden="true">×</span>
              </IconButton>
            </Tooltip>
          </Inline>
        </section>

        <section>
          <h2 className="pulse-h2">Fields</h2>
          <Stack>
            <Input hint="Visible to you before approval." label="Caption" name="caption" />
            <Input error="Caption is required" label="Caption with error" name="caption-error" />
            <Textarea label="Image brief" name="brief" />
            <Select defaultValue="4:5" label="Format" name="format">
              <option value="4:5">4:5 feed photo</option>
              <option value="1:1">Square feed photo</option>
            </Select>
          </Stack>
        </section>

        <section>
          <h2 className="pulse-h2">Tabs</h2>
          <Tabs
            label="Component examples"
            tabs={[
              { id: "tokens", label: "Tokens", content: <p className="pulse-prose">One token file owns colour, type, and space.</p> },
              { id: "states", label: "States", content: <p className="pulse-prose">Disabled controls do not fire clicks.</p> },
            ]}
          />
        </section>

        <section>
          <h2 className="pulse-h2">Status</h2>
          <Inline>
            {postStatuses.map((status) => (
              <StatusPill key={status} status={status} />
            ))}
          </Inline>
        </section>

        <Card>
          <Stack>
            <h2 className="pulse-h3">Card</h2>
            <p className="pulse-prose">Radius 18, one soft shadow, padding 20 or 24.</p>
          </Stack>
        </Card>

        <EmptyState
          description="Generated and uploaded images will appear here in a later stage."
          title="No images yet"
        />
        <ErrorState
          action={<Button variant="secondary">Retry</Button>}
          message="The catalogue cannot reach a provider because billable AI is off."
          title="Something failed"
        />
        <Skeleton />

        <Inline>
          <Button onClick={() => pushToast("Saved in this browser session only.")}>Show toast</Button>
        </Inline>

        <Dialog onClose={() => setOpen(false)} open={open} title="Delete this draft?">
          <p className="pulse-prose">This catalogue button does not delete anything.</p>
          <Inline>
            <Button onClick={() => setOpen(false)} variant="secondary">
              Keep draft
            </Button>
            <Button
              onClick={() => {
                setOpen(false);
                pushToast("Draft kept. Nothing was deleted.");
              }}
              variant="destructive"
            >
              Confirm
            </Button>
          </Inline>
        </Dialog>
      </Stack>
    </PageInset>
  );
}

export function DesignCatalogue() {
  return (
    <ToastProvider>
      <CatalogueBody />
    </ToastProvider>
  );
}
