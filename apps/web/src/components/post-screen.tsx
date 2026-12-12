"use client";

import { useState } from "react";
import Image from "next/image";

import { Button, Card, EmptyState, Select, Stack, StatusPill, Textarea, useToast } from "@pulse/ui";

import { canSaveSampleTime, postById } from "@/content/workspace-demo";
import { SampleFrame } from "./sample-frame";
import { ScheduleDialog } from "./schedule-dialog";
import { approvePost, asPillStatus, patchPost, useWorkspaceDraft } from "./workspace-store";

export function PostScreen({ postId }: { postId: string }) {
  const base = postById(postId);
  const draft = useWorkspaceDraft();
  const toast = useToast();
  const [pickerOpen, setPickerOpen] = useState(false);
  const stored = base ? draft.posts[base.id] : undefined;

  if (!base || !stored) {
    return (
      <SampleFrame
        description="This address is not one of the demo posts."
        emptyDescription="The empty post view has no caption and no image."
        emptyTitle="No sample post"
        errorMessage="This sample view failed on purpose."
        errorTitle="Sample unavailable"
        loadingLabel="Loading post sample"
        title="Post"
      >
        <EmptyState description={`No demo post matches ${postId.slice(0, 80)}.`} title="Sample post not found" />
      </SampleFrame>
    );
  }

  const allowed = canSaveSampleTime(stored.status);

  return (
    <SampleFrame
      description="Caption edits stay in this tab. Changing an approved or scheduled caption returns it to review. Publishing is off."
      emptyDescription="The empty composer has no image and no caption."
      emptyTitle="No sample post"
      errorMessage="This sample view failed on purpose. The post was not sent."
      errorTitle="Sample unavailable"
      loadingLabel="Loading post sample"
      title="Post"
    >
      <div className="app-studio">
        <Card>
          <div className="app-shot">
            <Image alt="Sample post image. It was not published." fill sizes="(min-width: 1024px) 40vw, 100vw" src={base.src} />
          </div>
          <p className="pulse-compact">{base.title}</p>
        </Card>
        <Stack>
          <StatusPill status={asPillStatus(stored.status)} />
          <Textarea
            label="Caption"
            onChange={(event) => {
              const caption = event.target.value;
              const willClear = caption !== stored.approvedCaption && (stored.status === "approved" || stored.status === "scheduled");
              patchPost(base.id, { caption });
              if (willClear) toast("Editing this caption clears approval in the demo.");
            }}
            value={stored.caption}
          />
          <Select disabled label="Facebook Page" value="none">
            <option value="none">Not connected</option>
          </Select>
          <p className="pulse-compact">Due: {base.when}</p>
          {draft.scheduleLabel ? <p className="pulse-prose">Sample time: {draft.scheduleLabel}</p> : null}
          <div className="app-actions">
            <Button
              onClick={() => {
                approvePost(base.id);
                toast("Sample marked approved in this tab. It is not scheduled or published.");
              }}
              variant="secondary"
            >
              Approve sample
            </Button>
            <Button onClick={() => setPickerOpen(true)} variant="secondary">
              Choose sample time
            </Button>
            <Button
              onClick={() => {
                patchPost(base.id, { status: "cancelled" });
                toast("Sample marked cancelled in this tab. Nothing was withdrawn from Facebook.");
              }}
              variant="tertiary"
            >
              Cancel sample
            </Button>
            <Button disabled variant="primary">
              Publish unavailable
            </Button>
          </div>
        </Stack>
      </div>
      <ScheduleDialog
        allowed={allowed}
        onClose={() => setPickerOpen(false)}
        onSaved={(label) => toast(`Sample time kept in this tab: ${label}`)}
        open={pickerOpen}
      />
    </SampleFrame>
  );
}
