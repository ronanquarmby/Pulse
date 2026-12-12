"use client";

import { Button, Card, Input, Stack, Textarea, useToast } from "@pulse/ui";

import { findBanned } from "@/content/workspace-demo";
import { SampleFrame } from "./sample-frame";
import { patchBrand, useWorkspaceDraft } from "./workspace-store";

export function BrandScreen() {
  const draft = useWorkspaceDraft();
  const toast = useToast();
  const brand = draft.brand;
  const banned = findBanned(brand.caption, brand.banned);
  const overLimit = brand.caption.length > brand.limit;
  const preview = overLimit ? `${brand.caption.slice(0, brand.limit)}…` : brand.caption;

  return (
    <SampleFrame
      description="These rules stay in this tab. The preview shows the caption limit and banned words. Nothing is saved to an account."
      emptyDescription="The empty brand form has no name, audience, or caption rules."
      emptyTitle="No sample brand"
      errorMessage="This sample view failed on purpose. Brand rules were not saved."
      errorTitle="Sample unavailable"
      loadingLabel="Loading brand sample"
      title="Brand DNA"
    >
      <div className="app-studio">
        <Stack>
          <Input label="Brand name" onChange={(event) => patchBrand({ name: event.target.value })} value={brand.name} />
          <Input label="Niche" onChange={(event) => patchBrand({ niche: event.target.value })} value={brand.niche} />
          <Input
            label="Audience"
            onChange={(event) => patchBrand({ audience: event.target.value })}
            value={brand.audience}
          />
          <Input label="Tone" onChange={(event) => patchBrand({ tone: event.target.value })} value={brand.tone} />
          <Input
            label="Timezone"
            onChange={(event) => patchBrand({ timezone: event.target.value })}
            value={brand.timezone}
          />
          <Input
            label="Overlay style"
            onChange={(event) => patchBrand({ overlay: event.target.value })}
            value={brand.overlay}
          />
          <Input
            hint="The preview stops at this many characters."
            label="Caption limit"
            min={20}
            onChange={(event) => patchBrand({ limit: Number(event.target.value) || brand.limit })}
            type="number"
            value={brand.limit}
          />
          <Input
            hint="Separate words with commas."
            label="Banned words"
            onChange={(event) => patchBrand({ banned: event.target.value })}
            value={brand.banned}
          />
          <Textarea
            label="Sample caption"
            onChange={(event) => patchBrand({ caption: event.target.value })}
            value={brand.caption}
          />
          <Button onClick={() => toast("Sample brand rules kept in this tab.")} variant="secondary">
            Save sample rules
          </Button>
        </Stack>
        <Card>
          <h2 className="pulse-h3">How the rules apply</h2>
          <p className="pulse-compact">{brand.name}</p>
          <p className="pulse-prose">
            {brand.tone} voice for {brand.audience}. Niche: {brand.niche}.
          </p>
          <p className="pulse-compact">
            {brand.overlay}. Timezone {brand.timezone}.
          </p>
          <p className="pulse-prose">{preview}</p>
          <p className="pulse-compact">
            {brand.caption.length} / {brand.limit}
          </p>
          {overLimit ? <p className="pulse-field-error">Caption is over the sample limit.</p> : null}
          {banned ? <p className="pulse-field-error">Banned word in this sample: {banned}</p> : null}
        </Card>
      </div>
    </SampleFrame>
  );
}
