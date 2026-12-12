"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { Button, Input, Stack, Textarea } from "@pulse/ui";

import type { DeskId } from "@/lib/studio-controls";
import { studioDesks } from "@/lib/studio-controls";

import { AdsStudio } from "./ads-studio";
import { CinemaStudio } from "./cinema-studio";
import { MarketingStudio } from "./marketing-studio";
import type { GenerationSettings } from "@/lib/generation-quote";

import { CharacterStudio } from "./character-studio";
import { ImageEditStudio } from "./image-edit-studio";
import { ImageStudio, type StudioCard } from "./image-studio";
import { MotionBoard, StudioHome } from "./studio-home";
import { VideoStudio } from "./video-studio";

type Idea = { id?: string; topic: string; angle: string; label?: string; source: "saved" | "mock" };
type Post = { id: string; caption: string; state: string; revision: number };
type Job = StudioCard & {
  resultText: string | null;
  attemptCount: number;
};

export function AccountStudio({
  desk = "image",
  brandId,
  ideas,
  suggestions,
  posts,
  credits,
  reserved,
  jobsReady,
  jobs,
  pageNote = "",
}: {
  desk?: DeskId;
  brandId: string;
  ideas: Idea[];
  suggestions: Idea[];
  posts: Post[];
  credits: number;
  reserved: number;
  jobsReady: boolean;
  jobs: Job[];
  pageNote?: string;
}) {
  const [topic, setTopic] = useState("");
  const [caption, setCaption] = useState("");
  const [prompt, setPrompt] = useState("");
  const [savedIdeas, setSavedIdeas] = useState(ideas);
  const [drafts, setDrafts] = useState(posts);
  const [history, setHistory] = useState(jobs);
  const [hold, setHold] = useState(reserved);
  const [message, setMessage] = useState("");
  const router = useRouter();
  const params = useSearchParams();
  const planDate = params.get("date") ?? "";
  const planTime = params.get("time") ?? "";
  const planned = /^\d{4}-\d{2}-\d{2}$/.test(planDate) && /^\d{2}:\d{2}$/.test(planTime);
  const plannedNotice = planned
    ? `This image will be placed on ${planDate} at ${planTime}. A person approves it before it can be scheduled or published.`
    : "";
  const notice = message || [pageNote, plannedNotice].filter(Boolean).join(" ");
  const studioDesk = studioDesks.find((item) => item.id === desk) ?? studioDesks[0];
  if (!studioDesk) return null;

  async function generate(kind: "caption" | "image" | "video", nextPrompt = prompt, modelId?: string, settings?: GenerationSettings) {
    if (!brandId) {
      setMessage("Save a brand before a job can be queued.");
      return false;
    }
    const requestKey = crypto.randomUUID();
    const queued = await fetch("/api/generations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        brandId,
        kind,
        prompt: nextPrompt,
        requestKey,
        modelId,
        settings: planned ? { ...settings, planDate, planTime } : settings,
      }),
    });
    const body = (await queued.json()) as { id?: string; estimatedCredits?: number; error?: { message: string } };
    if (!queued.ok || !body.id) {
      setMessage(body.error?.message ?? "The job was not queued.");
      return false;
    }
    const estimate = "estimatedCredits" in body && typeof body.estimatedCredits === "number" ? body.estimatedCredits : kind === "image" ? 20 : 2;
    setHold(reserved + estimate);
    setHistory((current) => [
      {
        id: body.id ?? "",
        status: "queued",
        kind,
        prompt: nextPrompt,
        resultText: null,
        resultUrl: null,
        error: null,
        attemptCount: 0,
        createdAt: new Date().toISOString(),
        model: modelId,
        settings: settings
          ? {
              workflow: settings.workflow,
              resolution: settings.resolution,
              aspect: settings.aspect,
              durationSeconds: settings.durationSeconds,
              clipSeconds: settings.clipSeconds,
              audio: settings.audio,
              quality: settings.quality,
            }
          : null,
      },
      ...current,
    ]);
    let job: { status?: string; result_text?: string | null; result_url?: string | null; post_id?: string | null; error?: string | null } = { status: "queued" };
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const status = await fetch(`/api/generations/${body.id}`);
      if (!status.ok) {
        setMessage("The job status could not be read.");
        return true;
      }
      job = (await status.json()) as typeof job;
      if (job.status && job.status !== "queued" && job.status !== "running" && job.status !== "retry") break;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    if (kind === "caption" && job.result_text) setCaption(job.result_text);
    setHistory((current) =>
      current.map((item) =>
        item.id === body.id
          ? { ...item, status: job.status ?? item.status, resultText: job.result_text ?? null, resultUrl: job.result_url ?? null, error: job.error ?? null }
          : item,
      ),
    );
    const waiting = job.status === "queued" || job.status === "running" || job.status === "retry";
    setHold(waiting ? reserved + estimate : reserved);
    if (job.status === "succeeded" && job.post_id && planned && kind === "image") {
      const placed = await fetch(`/api/posts/${job.post_id}/plan`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ date: planDate, time: planTime }),
      });
      const placeBody = (await placed.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!placed.ok) {
        setMessage(placeBody?.error?.message ?? "The draft was saved, and it was not placed on that hour.");
        return true;
      }
      router.push("/app/calendar?placed=1");
      return true;
    }
    setMessage(
      job.status === "succeeded" && job.post_id
        ? "Saved as a draft. A person still approves it before it can be scheduled or published. No model was billed."
        : planned && kind === "video"
          ? "A video is not placed on the planner yet. Nothing was added to that hour."
        : job.status === "succeeded"
          ? "Mock job finished. The hold was released because no model was billed."
        : waiting
          ? planned
            ? "Queued for the worker. Stay on this page so the draft can be placed on that hour."
            : "Queued for the worker. This page does not call a model."
          : "The job did not succeed. The wallet releases any unused hold.",
    );
    return true;
  }

  async function saveIdea() {
    if (!brandId) {
      setMessage("Save a brand before an idea can be saved.");
      return;
    }
    const response = await fetch("/api/ideas", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ brandId, topic, angle: "", audienceHook: "" }),
    });
    const body = (await response.json()) as { id?: string; error?: { message: string } };
    if (!response.ok || !body.id) {
      setMessage(body.error?.message ?? "The idea was not saved.");
      return;
    }
    setSavedIdeas((current) => [...current, { id: body.id, topic, angle: "", source: "saved" }]);
    setTopic("");
    setMessage("Idea saved. It was typed here, not generated.");
  }

  async function saveDraft() {
    if (!brandId) {
      setMessage("Save a brand before a draft can be saved.");
      return;
    }
    const response = await fetch("/api/posts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ brandId, caption, assetId: null, ideaId: null }),
    });
    const body = (await response.json()) as { id?: string; revision?: number; state?: string; error?: { message: string } };
    if (!response.ok || !body.id || !body.revision || !body.state) {
      setMessage(body.error?.message ?? "The draft was not saved.");
      return;
    }
    setDrafts((current) => [...current, { id: body.id ?? "", caption, state: body.state ?? "draft", revision: body.revision ?? 1 }]);
    setCaption("");
    setMessage("Draft saved. Approval still needs a ready image.");
  }

  async function approve(post: Post) {
    const response = await fetch(`/api/posts/${post.id}/approve`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ expectedRevision: post.revision }),
    });
    const body = (await response.json()) as { state?: string; error?: { message: string } };
    if (!response.ok || !body.state) {
      setMessage(body.error?.message ?? "The post was not approved.");
      return;
    }
    setDrafts((current) => current.map((item) => (item.id === post.id ? { ...item, state: body.state ?? item.state } : item)));
    setMessage("Post approved.");
  }

  const draftsPanel = (
        <Stack>
          <p className="pulse-prose">
            A person approves a post before it can be scheduled or published. Pulse can prepare a caption and a draft, and nothing posts on its own.
          </p>
          <p className="pulse-compact">Available credits: {credits}. Held: {hold}. A caption hold is 2 credits ($0.02). An image hold is 20 credits ($0.20).</p>
          <Textarea label="Caption prompt" onChange={(event) => setPrompt(event.target.value)} value={prompt} />
          <Button onClick={() => void generate("caption")} type="button" variant="secondary">
            Generate caption
          </Button>
          {history.map((job) => (
            <div key={job.id}>
              <p className="pulse-compact">
                {job.kind} {job.status} attempt {job.attemptCount}: {job.prompt}
              </p>
              {job.resultText ? <p className="pulse-compact">{job.resultText}</p> : null}
              {job.resultUrl ? (
                <p className="pulse-compact">
                  <a href={job.resultUrl}>Generated sample. This is not a copyright certificate.</a>
                </p>
              ) : null}
              {job.error ? <p className="pulse-compact">Job error: {job.error}</p> : null}
            </div>
          ))}
          {suggestions.map((idea) => (
            <p className="pulse-compact" key={idea.topic}>
              {idea.label} {idea.topic}
            </p>
          ))}
          {savedIdeas.map((idea) => (
            <p className="pulse-compact" key={idea.id ?? idea.topic}>
              Saved idea: {idea.topic}
            </p>
          ))}
          <Input label="Idea topic" onChange={(event) => setTopic(event.target.value)} value={topic} />
          <Button onClick={() => void saveIdea()} type="button" variant="secondary">
            Save idea
          </Button>
          <Textarea label="Draft caption" onChange={(event) => setCaption(event.target.value)} value={caption} />
          <Button onClick={() => void saveDraft()} type="button" variant="secondary">
            Save draft
          </Button>
          {drafts.map((post) => (
            <p className="pulse-compact" key={post.id}>
              {post.state} revision {post.revision}: {post.caption}{" "}
              <Button onClick={() => void approve(post)} type="button" variant="secondary">
                Approve
              </Button>
            </p>
          ))}
          {message ? <p className="pulse-compact">{message}</p> : null}
        </Stack>
  );

  if (studioDesk.canvas === "hub") return <StudioHome />;
  if (studioDesk.canvas === "motion") return <MotionBoard />;
  if (studioDesk.id === "marketing") {
    return (
      <MarketingStudio
        brandId={brandId}
        credits={credits}
        notice={notice}
        onGenerate={(nextPrompt, settings) => generate("image", nextPrompt, "marketing-studio-image", settings)}
      />
    );
  }
  if (studioDesk.id === "cinema") {
    return (
      <CinemaStudio
        brandId={brandId}
        credits={credits}
        hasBrand={Boolean(brandId)}
        notice={notice}
        onGenerate={(kind, nextPrompt, modelId, settings) => generate(kind, nextPrompt, modelId, settings)}
      />
    );
  }
  if (studioDesk.canvas === "campaign") {
    return (
      <AdsStudio
        brandId={brandId}
        credits={credits}
        hasBrand={Boolean(brandId)}
        notice={notice}
        onGenerate={(nextPrompt, settings) => generate("image", nextPrompt, "ads-studio", settings)}
      />
    );
  }
  if (studioDesk.canvas === "video") {
    return (
      <VideoStudio
        brandId={brandId}
        desk={studioDesk}
        drafts={draftsPanel}
        jobs={history}
        notice={notice}
        onGenerate={(nextPrompt, modelId, settings) => generate("video", nextPrompt, modelId, settings)}
      />
    );
  }

  if (studioDesk.id === "character") return <CharacterStudio />;

  if (studioDesk.id === "image-edit") {
    return (
      <ImageEditStudio
        brandId={brandId}
        jobs={history}
        notice={notice}
        onGenerate={(nextPrompt, modelId, settings) => generate("image", nextPrompt, modelId, settings)}
      />
    );
  }

  return (
    <ImageStudio
      brandId={brandId}
      credits={credits}
      desk={studioDesk}
      drafts={draftsPanel}
      jobs={history}
      jobsReady={jobsReady}
      notice={notice}
      onGenerate={(nextPrompt, modelId, settings) => generate("image", nextPrompt, modelId, settings)}
      reserved={hold}
    />
  );
}
