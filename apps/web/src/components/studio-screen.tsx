"use client";

import Image from "next/image";

import { Button, Card, Select, Stack, Textarea, useToast } from "@pulse/ui";

import { stylePresets } from "@/content/workspace-demo";
import { SampleFrame } from "./sample-frame";
import { useSelectedModel } from "./model-theme";
import { patchDraft, useWorkspaceDraft } from "./workspace-store";

export function StudioScreen() {
  const draft = useWorkspaceDraft();
  const toast = useToast();
  const model = useSelectedModel();
  const preset = stylePresets.find((item) => item.id === draft.preset) ?? stylePresets[0];

  function showPreview() {
    if (draft.prompt.trim().length === 0) {
      toast("Add a sample prompt first. No model is called.");
      return;
    }
    patchDraft({ preview: true });
    toast("Sample preview only. No model was called, and no credit was spent.");
  }

  return (
    <SampleFrame
      description={
        model
          ? `${model.name} stays selected for ${model.workflows.join(" and ").toLowerCase()}. This sample does not call it. You approve a post before it can be scheduled or published.`
          : "Prompts, presets, and captions stay in this tab. The preview is a still sample. Image generation is off."
      }
      emptyDescription="The empty studio has no prompt and no sample still. Generation stays off."
      emptyTitle="No sample prompt"
      errorMessage="This sample view failed on purpose. Nothing was sent to an image model."
      errorTitle="Sample unavailable"
      loadingLabel="Loading studio sample"
      title="AI Studio"
    >
      <div className="app-studio">
        <Stack>
          <Textarea
            hint="A future image would use 1 credit. Credits are not issued, so this preview does not spend one."
            label="Prompt"
            onChange={(event) => patchDraft({ prompt: event.target.value, preview: false })}
            value={draft.prompt}
          />
          <Select
            label="Style preset"
            onChange={(event) => patchDraft({ preset: event.target.value })}
            value={draft.preset}
          >
            {stylePresets.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </Select>
          <Textarea
            hint={`${draft.studioCaption.length} / ${draft.brand.limit} characters in the sample caption.`}
            label="Caption"
            onChange={(event) => patchDraft({ studioCaption: event.target.value })}
            value={draft.studioCaption}
          />
          <div className="app-actions">
            <Button onClick={showPreview}>Show sample preview</Button>
            <Button
              onClick={() => toast("Sample draft kept in this tab. It was not saved to an account.")}
              variant="secondary"
            >
              Save sample draft
            </Button>
          </div>
        </Stack>
        <Card>
          <h2 className="pulse-h3">Preview</h2>
          <p className="pulse-compact">Preset: {preset?.label ?? "Clean product"}</p>
          {draft.preview ? (
            <div className="app-shot">
              <Image
                alt="Sample still. No image was generated."
                fill
                sizes="(min-width: 1024px) 40vw, 100vw"
                src="/home/pulse-hero-jar.jpg"
              />
            </div>
          ) : (
            <p className="pulse-prose">No sample is showing yet. The button reveals a still. It does not generate one.</p>
          )}
          <p className="pulse-prose">{draft.studioCaption}</p>
        </Card>
      </div>
    </SampleFrame>
  );
}
