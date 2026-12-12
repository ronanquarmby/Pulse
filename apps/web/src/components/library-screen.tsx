"use client";

import { useState } from "react";
import Image from "next/image";

import { Button, Card, Dialog, EmptyState, Input, Stack } from "@pulse/ui";

import { libraryAssets } from "@/content/workspace-demo";
import { SampleFrame } from "./sample-frame";

const filters = ["All", "Generated", "Uploaded"] as const;

export function LibraryScreen() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [openId, setOpenId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const selected = libraryAssets.find((asset) => asset.id === openId) ?? null;
  const visible = libraryAssets.filter((asset) => {
    const matchesKind = filter === "All" || asset.kind === filter;
    const matchesQuery = asset.title.toLowerCase().includes(query.trim().toLowerCase());
    return matchesKind && matchesQuery;
  });

  return (
    <SampleFrame
      description="These cards are local stills. Search and filters work in this tab. Uploads are not stored."
      emptyDescription="The empty library has no sample stills. Uploads are not connected."
      emptyTitle="No sample assets"
      errorMessage="This sample view failed on purpose. No files were requested."
      errorTitle="Sample unavailable"
      loadingLabel="Loading library sample"
      title="Content Library"
    >
      <Stack>
        <div className="app-actions">
          <Input label="Search samples" onChange={(event) => setQuery(event.target.value)} value={query} />
          <div aria-label="Asset kind" className="pulse-tabs" role="group">
            {filters.map((item) => (
              <button
                aria-pressed={filter === item}
                className="pulse-tab"
                key={item}
                onClick={() => setFilter(item)}
                type="button"
              >
                {item}
              </button>
            ))}
          </div>
          <Button onClick={() => setUploadOpen(true)} variant="secondary">
            Upload
          </Button>
        </div>
        {visible.length === 0 ? (
          <EmptyState description="No sample matches that search. The library was not changed." title="No matching sample" />
        ) : (
          <div className="app-cards">
            {visible.map((asset) => (
              <Card key={asset.id}>
                <button className="app-asset" onClick={() => setOpenId(asset.id)} type="button">
                  <span className="app-shot">
                    <Image alt="" fill sizes="240px" src={asset.src} />
                  </span>
                  <span className="pulse-h3">{asset.title}</span>
                  <span className="pulse-compact">{asset.kind}</span>
                </button>
              </Card>
            ))}
          </div>
        )}
      </Stack>
      <Dialog onClose={() => setOpenId(null)} open={selected !== null} title={selected?.title ?? "Asset"}>
        {selected ? (
          <Stack>
            <div className="app-shot">
              <Image alt="" fill sizes="480px" src={selected.src} />
            </div>
            <p className="pulse-prose">{selected.note}</p>
            <p className="pulse-compact">{selected.kind} sample</p>
          </Stack>
        ) : null}
      </Dialog>
      <Dialog onClose={() => setUploadOpen(false)} open={uploadOpen} title="Upload">
        <EmptyState
          description="There is no file picker in this demo. Nothing is uploaded, stored, or sent."
          title="Uploads are not connected"
        />
        <Button onClick={() => setUploadOpen(false)} variant="secondary">
          Close
        </Button>
      </Dialog>
    </SampleFrame>
  );
}
