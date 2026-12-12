"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { Dialog } from "@pulse/ui";

import { findModel, MODEL_STORAGE_KEY, type StudioModel } from "@/lib/models";
import { modelsForDesk, workflowSlug, type StudioDesk } from "@/lib/studio-controls";
import { videoControlsFor } from "@/lib/video-controls";
import type { GenerationSettings } from "@/lib/generation-quote";
import { storeGenerationFiles } from "@/lib/store-generation-file";
import { videoCreditQuote } from "@/lib/video-price";

import { applyModelTheme, useSelectedModel } from "./model-theme";
import { VIDEO_STILL_KEY, type StudioCard } from "./image-studio";

type Preview = { name: string; url: string; file?: File };

const motionCategories = ["All", "Lifestyle", "Fun", "Pets", "With friends", "Music videos", "Sports"] as const;
const FAVORITE_KEY = "pulse-video-favorites";

const motionClips = [
  { src: "/studio/edit-motion.mp4", title: "Scene motion" },
  { src: "/studio/edit-grade.mp4", title: "Light change" },
  { src: "/studio/edit-extend.mp4", title: "Traveling shot" },
] as const;

export function VideoStudio({
  brandId,
  desk,
  jobs,
  notice,
  drafts,
  onGenerate,
}: {
  brandId: string;
  desk: StudioDesk;
  jobs: StudioCard[];
  notice: string;
  drafts: ReactNode;
  onGenerate?: (prompt: string, modelId: string, settings: GenerationSettings) => Promise<boolean>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const models = useMemo(() => modelsForDesk(desk), [desk]);
  const stored = useSelectedModel();
  const requested = findModel(searchParams.get("model"));
  const requestedWorkflowLabel = desk.workflows.find((item) => workflowSlug(item) === searchParams.get("workflow"));
  function fits(model: ReturnType<typeof findModel>) {
    if (!model || !models.some((item) => item.id === model.id)) return false;
    return !requestedWorkflowLabel || model.workflows.includes(requestedWorkflowLabel);
  }
  const active = fits(requested)
    ? requested
    : fits(stored)
      ? stored
      : models.find((item) => !requestedWorkflowLabel || item.workflows.includes(requestedWorkflowLabel)) ?? models[0] ?? null;
  const modelWorkflows = active?.workflows.filter((item) => desk.workflows.includes(item)) ?? [];
  const requestedWorkflow = modelWorkflows.find((item) => workflowSlug(item) === searchParams.get("workflow"));
  const workflow = requestedWorkflow ?? modelWorkflows[0] ?? "";
  const controls = videoControlsFor(active?.id ?? "", workflow);
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState(controls.modes?.[0] ?? "");
  const [resolution, setResolution] = useState(controls.resolutions?.[1] ?? controls.resolutions?.[0] ?? "");
  const [aspect, setAspect] = useState(controls.aspects?.[0] ?? "");
  const [duration, setDuration] = useState(controls.duration?.default ?? 5);
  const [bitrate, setBitrate] = useState(controls.bitrate?.[1] ?? controls.bitrate?.[0] ?? "");
  const [format, setFormat] = useState(controls.formats?.[0] ?? "");
  const [audio, setAudio] = useState(true);
  const [videoName, setVideoName] = useState("");
  const [clipFile, setClipFile] = useState<File | null>(null);
  const [videoBytes, setVideoBytes] = useState(0);
  const [storing, setStoring] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");
  const [clipSeconds, setClipSeconds] = useState<number | null>(null);
  const [images, setImages] = useState<Preview[]>([]);
  const [imageBytes, setImageBytes] = useState(0);
  const [orientation, setOrientation] = useState(controls.orientations?.[0] ?? "video");
  const previewUrls = useRef<string[]>([]);
  const promptBox = useRef<HTMLTextAreaElement>(null);
  const [modelsOpen, setModelsOpen] = useState(false);
  const [modelQuery, setModelQuery] = useState("");
  const [menuBox, setMenuBox] = useState({ top: 12, left: 12 });
  const pickerRef = useRef<HTMLButtonElement>(null);
  const [panel, setPanel] = useState<"library" | "history" | "styles" | "guide">("library");
  const [category, setCategory] = useState<(typeof motionCategories)[number]>("All");
  const [order, setOrder] = useState<"latest" | "trending">("latest");
  const [liked, setLiked] = useState<string[]>([]);
  const [likedReady, setLikedReady] = useState(false);
  const [likedOnly, setLikedOnly] = useState(false);
  const [menuId, setMenuId] = useState("");
  const pendingMotion = useRef<(typeof motionClips)[number] | null>(null);
  const [draftsOpen, setDraftsOpen] = useState(false);
  const [note, setNote] = useState("");
  const [styleCards, setStyleCards] = useState<{ id: string; name: string; image: string }[]>([]);
  const [stylesNote, setStylesNote] = useState("");
  const [stylesLoading, setStylesLoading] = useState(false);

  useEffect(() => {
    if (!active) return;
    const params = new URLSearchParams(searchParams.toString());
    let changed = false;
    if (params.get("model") !== active.id) {
      params.set("model", active.id);
      changed = true;
    }
    if (workflow && params.get("workflow") !== workflowSlug(workflow)) {
      params.set("workflow", workflowSlug(workflow));
      changed = true;
    }
    if (!changed) return;
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [active, pathname, router, searchParams, workflow]);

  useEffect(() => {
    setMode(controls.modes?.[0] ?? "");
    setResolution(controls.resolutions?.includes("720p") ? "720p" : controls.resolutions?.[0] ?? "");
    setAspect(controls.aspects?.[0] ?? "");
    setDuration(controls.duration?.default ?? 5);
    setBitrate(controls.bitrate?.includes("high") ? "high" : controls.bitrate?.[0] ?? "");
    setFormat(controls.formats?.[0] ?? "");
    setAudio(true);
    setOrientation(controls.orientations?.[0] ?? "video");
    setImageBytes(0);
    setClipFile(null);
    setVideoName("");
    setVideoBytes(0);
    setClipSeconds(null);
    setVideoUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return "";
    });
    setImages((current) => {
      for (const item of current) {
        if (item.url.startsWith("blob:")) URL.revokeObjectURL(item.url);
      }
      return [];
    });
    setNote("");
    const clip = pendingMotion.current;
    if (!clip || workflow !== "Motion transfer") return;
    let alive = true;
    void attachMotion(clip, () => alive).then((added) => {
      if (added) pendingMotion.current = null;
    });
    return () => {
      alive = false;
    };
  }, [active?.id, controls, workflow]);

  useEffect(() => {
    const still = readVideoStill();
    if (!still) return;
    setImages([still]);
    setNote("This still is the reference picture. It stays in this tab, and nothing was sent.");
    return () => {
      window.sessionStorage.setItem(VIDEO_STILL_KEY, JSON.stringify(still));
      window.setTimeout(() => window.sessionStorage.removeItem(VIDEO_STILL_KEY), 0);
    };
  }, []);

  useEffect(() => {
    previewUrls.current = [videoUrl, ...images.map((item) => item.url)].filter(Boolean);
  }, [images, videoUrl]);

  useEffect(() => {
    return () => {
      for (const url of previewUrls.current) URL.revokeObjectURL(url);
    };
  }, []);

  function chooseModel(id: string) {
    const next = findModel(id);
    const allowed = workflowsForPage(desk.id, workflow);
    const nextWorkflow = next?.workflows.includes(workflow) && allowed.includes(workflow) ? workflow : next?.workflows.find((item) => allowed.includes(item));
    if (!next || !nextWorkflow) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("model", id);
    params.set("workflow", workflowSlug(nextWorkflow));
    window.localStorage.setItem(MODEL_STORAGE_KEY, id);
    applyModelTheme(id);
    window.dispatchEvent(new Event("pulse-model"));
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    setModelsOpen(false);
  }

  function chooseWorkflow(label: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("workflow", workflowSlug(label));
    if (!active?.workflows.includes(label)) {
      const next = models.find((item) => item.workflows.includes(label));
      if (next) params.set("model", next.id);
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  const quote = videoCreditQuote({
    modelId: active?.id ?? "",
    workflow,
    resolution,
    durationSeconds: controls.duration ? duration : null,
    durationRange: controls.duration ? { min: controls.duration.min, max: controls.duration.max } : null,
    clipSeconds,
    audio,
    quality: controls.modes ? mode : undefined,
  });
  const quoteLabel =
    quote.status === "ready"
      ? `${quote.credits} credits`
      : quote.status === "needs-clip"
        ? "add a clip to price"
        : quote.status === "needs-length"
          ? "set a length to price"
          : "cost not listed";

  async function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!active) return;
    if (controls.prompt === "required" && prompt.trim().length === 0) {
      setNote("Describe the video. Nothing was sent.");
      return;
    }
    if (controls.video && videoName.length === 0) {
      setNote("Add a reference video. Nothing was sent.");
      return;
    }
    if (videoBytes > 200 * 1024 * 1024) {
      setNote("Use a clip under 200 MB. Nothing was sent.");
      return;
    }
    if (controls.video?.minSeconds && clipSeconds !== null && clipSeconds < controls.video.minSeconds) {
      setNote(`Use a clip of at least ${controls.video.minSeconds} seconds. Nothing was sent.`);
      return;
    }
    if (controls.video?.maxSeconds && clipSeconds !== null && clipSeconds > controls.video.maxSeconds) {
      setNote(`Use a clip no longer than ${controls.video.maxSeconds} seconds. Nothing was sent.`);
      return;
    }
    if (controls.images && images.length < controls.images.min) {
      setNote("Add a reference picture. Nothing was sent.");
      return;
    }
    if (controls.images?.maxBytes && imageBytes > controls.images.maxBytes) {
      setNote("Use a character picture under 10 MB. Nothing was sent.");
      return;
    }
    if (controls.stylePreset && !presetId) {
      setNote("Choose a Restyle preset. Nothing was sent.");
      return;
    }
    if (quote.status !== "ready" || !onGenerate) {
      setNote(quote.status === "ready" ? "This video stays on this page. Nothing was queued." : `${quoteLabel}. Nothing was queued.`);
      return;
    }
    if (images.some((item) => !item.file)) {
      setNote("Add the picture from this device so it can be stored. Nothing was sent.");
      return;
    }
    const attachments = [
      ...(clipFile ? [{ role: "clip" as const, file: clipFile }] : []),
      ...images.flatMap((item) => (item.file ? [{ role: "image" as const, file: item.file }] : [])),
    ];
    let media: GenerationSettings["media"];
    if (attachments.length > 0) {
      if (!brandId) {
        setNote("Save a brand before a file can be stored. Nothing was sent.");
        return;
      }
      setStoring(true);
      try {
        media = await storeGenerationFiles(brandId, attachments);
      } catch (error) {
        setNote(error instanceof Error ? `${error.message} Nothing was sent.` : "The file was not stored. Nothing was sent.");
        return;
      } finally {
        setStoring(false);
      }
    }
    const queued = await onGenerate(prompt.trim() || active.name, active.id, {
      workflow,
      resolution: resolution || undefined,
      quality: controls.modes ? mode : controls.bitrate ? bitrate : undefined,
      aspect: aspect || undefined,
      durationSeconds: controls.duration ? duration : undefined,
      clipSeconds: controls.video ? (clipSeconds ?? undefined) : undefined,
      audio: controls.audio ? audio : undefined,
      presetId: controls.stylePreset ? presetId : undefined,
      orientation: controls.orientations?.includes(orientation) ? (orientation === "image" ? "image" : "video") : undefined,
      media,
    });
    if (!queued) return;
    setPanel("history");
    setNote(
      `${active.name} is queued on the mock worker for ${quote.credits} credits. ${attachments.length > 0 ? "The file is stored for this job and the link expires in 15 minutes. " : ""}No live video was sent. A person approves a post before it can be scheduled or published.`,
    );
  }

  const videoJobs = jobs.filter((job) => job.kind === "video");
  const pickerModels = models.filter((item) => {
    const allowed = item.workflows.some((itemWorkflow) => workflowsForPage(desk.id, workflow).includes(itemWorkflow));
    if (!allowed) return false;
    const query = modelQuery.trim().toLowerCase();
    return query.length === 0 || item.name.toLowerCase().includes(query);
  });
  const visibleJobs = likedOnly ? videoJobs.filter((job) => liked.includes(job.id)) : videoJobs;
  const durationLabel = controls.video?.minSeconds && controls.video.maxSeconds ? `Use ${controls.video.minSeconds} to ${controls.video.maxSeconds} seconds.` : "It is stored for this job.";
  const presetId = searchParams.get("preset") ?? "";
  const selectedStyle = styleCards.find((style) => style.id === presetId) ?? null;

  const editing = workflow === "Edit video" || workflow === "Extend video";
  const stylesAllowed = active?.id === "genjutsu";
  const shownPanel = stylesAllowed ? (panel === "guide" ? "history" : panel) : panel === "guide" ? "guide" : "history";

  useEffect(() => {
    if (!stylesAllowed && panel === "styles") setPanel("library");
  }, [panel, stylesAllowed]);

  useEffect(() => {
    setLiked(readFavorites());
    setLikedReady(true);
  }, []);

  useEffect(() => {
    if (!likedReady) return;
    try {
      window.localStorage.setItem(FAVORITE_KEY, JSON.stringify(liked));
    } catch {
      // This browser can still show the like for this visit.
    }
  }, [liked, likedReady]);

  useEffect(() => {
    if (!modelsOpen) return;
    function place() {
      const box = pickerRef.current?.getBoundingClientRect();
      if (!box) return;
      const width = 320;
      setMenuBox({
        top: Math.max(12, Math.min(box.top, window.innerHeight - 420)),
        left: Math.max(12, Math.min(box.right + 12, window.innerWidth - width - 12)),
      });
    }
    function close(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(".video-model-menu") || target.closest(".video-model-pick")) return;
      setModelsOpen(false);
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("pointerdown", close);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("pointerdown", close);
    };
  }, [modelsOpen]);

  useEffect(() => {
    if (!menuId) return;
    function close(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Element && target.closest(`[data-generation="${menuId}"]`)) return;
      setMenuId("");
    }
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [menuId]);

  useEffect(() => {
    if (panel !== "styles" || !stylesAllowed) return;
    let cancel = false;
    setStylesLoading(true);
    void fetch("/api/studio/styles?family=restyle")
      .then(async (response) => {
        const payload = (await response.json()) as { styles?: { id: string; name: string; image: string }[]; message?: string };
        if (cancel) return;
        setStyleCards(Array.isArray(payload.styles) ? payload.styles : []);
        setStylesNote(payload.message ?? "");
      })
      .catch(() => {
        if (cancel) return;
        setStyleCards([]);
        setStylesNote("The Restyle catalog could not be loaded. Nothing was changed.");
      })
      .finally(() => {
        if (!cancel) setStylesLoading(false);
      });
    return () => {
      cancel = true;
    };
  }, [panel, stylesAllowed]);

  async function attachMotion(clip: (typeof motionClips)[number], alive: () => boolean) {
    try {
      const response = await fetch(clip.src);
      if (!response.ok) throw new Error("missing");
      const blob = await response.blob();
      if (!alive()) return false;
      const file = new File([blob], clip.src.split("/").pop() || "motion.mp4", { type: blob.type || "video/mp4" });
      setClipFile(file);
      setVideoBytes(file.size);
      setClipSeconds(null);
      setVideoName(clip.title);
      setVideoUrl((current) => {
        if (current.startsWith("blob:")) URL.revokeObjectURL(current);
        return URL.createObjectURL(file);
      });
      setNote(`${clip.title} is the reference video. Nothing was sent.`);
      return true;
    } catch {
      if (alive()) setNote("That clip could not be added. Nothing was changed.");
      return false;
    }
  }

  function useMotion(clip: (typeof motionClips)[number]) {
    if (active?.id !== "genjutsu") return;
    if (workflow !== "Motion transfer") {
      pendingMotion.current = clip;
      chooseWorkflow("Motion transfer");
      return;
    }
    void attachMotion(clip, () => true);
  }

  function chooseStyle(id: string, name: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("model", "genjutsu");
    params.set("workflow", workflowSlug("Restyle"));
    params.set("preset", id);
    window.localStorage.setItem(MODEL_STORAGE_KEY, "genjutsu");
    applyModelTheme("genjutsu");
    window.dispatchEvent(new Event("pulse-model"));
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    setNote(`${name} is set for Genjutsu Restyle. The other video models do not use this preset.`);
  }

  useEffect(() => {
    const field = promptBox.current;
    if (!field) return;
    if (!editing) {
      field.style.height = "";
      return;
    }
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight}px`;
  }, [editing, prompt]);
  const modeTab = desk.id === "video" ? "create" : workflow === "Motion control" ? "motion" : "edit";

  function toggleLike(id: string) {
    setLiked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function openJob(job: StudioCard) {
    if (!job.resultUrl) {
      setNote("This generation has no file yet.");
      return;
    }
    window.open(job.resultUrl, "_blank", "noopener,noreferrer");
  }

  async function downloadJob(job: StudioCard) {
    if (!job.resultUrl) {
      setNote("This generation has no file yet.");
      return;
    }
    const base = job.prompt.trim().slice(0, 40).replace(/[^\w.-]+/g, "-") || "video";
    const extension = job.resultUrl.match(/\.(mp4|webm|mov|jpe?g|png|webp)(\?|$)/i)?.[1]?.toLowerCase() ?? "mp4";
    try {
      const response = await fetch(job.resultUrl);
      if (!response.ok) throw new Error("missing");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${base}.${extension}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setNote("This generation could not be downloaded from here.");
    }
  }

  async function copyJob(job: StudioCard) {
    if (!job.resultUrl) {
      setNote("This generation has no link yet.");
      return;
    }
    try {
      await navigator.clipboard.writeText(job.resultUrl);
      setNote("Link copied.");
      setMenuId("");
    } catch {
      setNote("The link could not be copied.");
    }
  }

  return (
    <section className="studio-stage">
      <h1 className="pulse-visually-hidden">{desk.label}</h1>
      <header className="studio-top is-split">
        <VideoModeTabs current={modeTab} />
        <button aria-label="Drafts" className="studio-icon" onClick={() => setDraftsOpen(true)} type="button">
          <DraftsIcon />
        </button>
      </header>
      <div className={editing ? "video-layout video-edit-layout" : "video-layout"}>
        {editing ? (
          <aside className="video-edit-tools">
            <p>Editing tools</p>
            <button aria-pressed={workflow === "Edit video"} onClick={() => chooseWorkflow("Edit video")} type="button">
              <strong>Edit video</strong>
              <small>Change a clip with a prompt</small>
            </button>
            <button aria-pressed={workflow === "Extend video"} onClick={() => chooseWorkflow("Extend video")} type="button">
              <strong>Extend video</strong>
              <small>Continue a clip</small>
            </button>
            <p className="video-edit-limit">Reframe, upscale, background removal, HDR, frame rate, depth, and relight are not on this API.</p>
          </aside>
        ) : null}
        <form className={editing ? "video-edit-composer" : "video-rail"} onSubmit={prepare}>
          <div className="video-model-card">
            <div className="video-model-preview">
              {active ? <img alt="" src={active.still} /> : null}
            </div>
            <button
              aria-expanded={modelsOpen}
              className="video-model-pick"
              onClick={() => {
                setModelQuery("");
                setModelsOpen((open) => !open);
              }}
              ref={pickerRef}
              type="button"
            >
              <strong>{active?.name ?? "Video"}</strong>
              <span>{workflow === "Restyle" && selectedStyle ? `Restyle · ${selectedStyle.name}` : workflow || "Choose a workflow"}</span>
              <ChevronIcon />
            </button>
            {modelsOpen
              ? createPortal(
                  <div className="video-model-menu" style={{ top: menuBox.top, left: menuBox.left }}>
                    <input
                      aria-label="Search models"
                      onChange={(event) => setModelQuery(event.target.value)}
                      placeholder="Search"
                      value={modelQuery}
                    />
                    <ul>
                      {pickerModels.map((item) => (
                        <li key={item.id}>
                          <button aria-current={item.id === active?.id ? "true" : undefined} onClick={() => chooseModel(item.id)} type="button">
                            <img alt="" src={item.still} />
                            <span>
                              <strong>{item.name}</strong>
                              <small>{modelSummary(item)}</small>
                            </span>
                            {item.id === active?.id ? <em>Selected</em> : null}
                          </button>
                        </li>
                      ))}
                    </ul>
                    {pickerModels.length === 0 ? <p>No models match that search.</p> : null}
                  </div>,
                  document.body,
                )
              : null}
          </div>
          {!editing && modelWorkflows.length > 1 ? (
            <div className="video-tabs" role="group" aria-label="Workflow">
              {modelWorkflows.filter((item) => item !== "Restyle").map((item) => (
                <button aria-pressed={item === workflow} key={item} onClick={() => chooseWorkflow(item)} type="button">
                  {item}
                </button>
              ))}
            </div>
          ) : null}
          {active?.workflows.includes("Restyle") && desk.workflows.includes("Restyle") ? (
            <button aria-pressed={workflow === "Restyle"} className="video-style" onClick={() => chooseWorkflow("Restyle")} type="button">
              <span>Style</span>
              <small>{selectedStyle ? selectedStyle.name : "Genjutsu only"}</small>
            </button>
          ) : null}
          {controls.video ? (
            <div className={videoUrl ? "video-drop has-preview" : "video-drop"}>
              {videoUrl ? (
                <video
                  className="video-preview"
                  controls
                  muted
                  playsInline
                  preload="metadata"
                  src={videoUrl}
                  onLoadedMetadata={(event) => {
                    const seconds = event.currentTarget.duration;
                    setClipSeconds(Number.isFinite(seconds) ? seconds : null);
                  }}
                />
              ) : null}
              <label>
                <strong>{videoName || "Add a reference video"}</strong>
                <span>
                  {workflow === "Motion control"
                    ? `Motion reference. ${durationLabel} The result follows this clip. It is stored for this job.`
                    : workflow === "Motion transfer"
                      ? `Extract motion from a clip. ${durationLabel}`
                      : durationLabel}
                </span>
                <input
                  accept="video/*"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    setClipSeconds(null);
                    setClipFile(file ?? null);
                    setVideoBytes(file?.size ?? 0);
                    setVideoUrl((current) => {
                      if (current) URL.revokeObjectURL(current);
                      return file ? URL.createObjectURL(file) : "";
                    });
                    setVideoName(file?.name ?? "");
                  }}
                  onClick={(event) => event.stopPropagation()}
                  type="file"
                />
              </label>
            </div>
          ) : null}
          {controls.images ? (
            <div className={images.length > 0 ? "video-drop has-preview" : "video-drop"}>
              {images.length > 0 ? (
                <div className="video-stills">
                  {images.map((item) => (
                    <img alt="" key={item.url} src={item.url} />
                  ))}
                </div>
              ) : null}
              <label>
                <strong>{images.length > 0 ? images.map((item) => item.name).join(", ") : `Add ${controls.images.label.toLowerCase()}`}</strong>
                <span>
                  Up to {controls.images.max} {controls.images.max === 1 ? "picture" : "pictures"}
                  {controls.images.maxBytes ? ", under 10 MB" : ""}. It is stored for this job.
                </span>
                <input
                  accept="image/jpeg,image/png,image/webp"
                  multiple={controls.images.max > 1}
                  onChange={(event) => {
                    const files = [...(event.target.files ?? [])].slice(0, controls.images?.max ?? 1);
                    setImageBytes(files.reduce((total, file) => total + file.size, 0));
                    setImages((current) => {
                      for (const item of current) URL.revokeObjectURL(item.url);
                      return files.map((file) => ({ name: file.name, url: URL.createObjectURL(file), file }));
                    });
                  }}
                  onClick={(event) => event.stopPropagation()}
                  type="file"
                />
              </label>
            </div>
          ) : null}
          <label className="video-prompt">
            <span>{controls.prompt === "required" ? "Prompt" : "Prompt, optional"}</span>
            <textarea
              maxLength={workflow === "Edit video" && (active?.id === "kling-o3" || active?.id === "kling-omni") ? 2500 : 5000}
              onChange={(event) => setPrompt(event.target.value)}
              ref={promptBox}
              rows={2}
              placeholder={
                workflow === "Extend video"
                  ? "Describe how the clip continues"
                  : workflow === "Edit video"
                    ? "Describe the change"
                    : workflow === "Motion control"
                      ? "Describe the character, optional"
                      : "Describe the video"
              }
              value={prompt}
            />
          </label>
          <div className="video-settings">
            {controls.modes ? <FieldSelect label="Version" onChange={setMode} options={controls.modes} value={mode} /> : null}
            {controls.resolutions ? <FieldSelect label="Quality" onChange={setResolution} options={controls.resolutions} value={resolution} /> : null}
            {controls.aspects ? <FieldSelect label="Frame" onChange={setAspect} options={controls.aspects} value={aspect} /> : null}
            {controls.orientations ? <FieldSelect label="Facing" onChange={setOrientation} options={controls.orientations} value={orientation} /> : null}
            {controls.durationSteps ? (
              <FieldSelect label="Length" onChange={(value) => setDuration(Number(value))} options={controls.durationSteps.map(String)} value={String(duration)} />
            ) : controls.duration ? (
              <label className="video-field">
                Length
                <span className="video-unit">
                  <input
                    max={controls.duration.max}
                    min={controls.duration.min}
                    onBlur={() => setDuration((current) => clampLength(current, controls.duration!))}
                    onChange={(event) => setDuration(readLength(event.target.value, duration, controls.duration!))}
                    step={1}
                    type="number"
                    value={duration}
                  />
                  <span>sec</span>
                </span>
              </label>
            ) : null}
            {controls.bitrate ? <FieldSelect label="Bitrate" onChange={setBitrate} options={controls.bitrate} value={bitrate} /> : null}
            {controls.formats ? <FieldSelect label="Format" onChange={setFormat} options={controls.formats} value={format} /> : null}
            {controls.audio ? (
              <label className="video-field">
                {workflow === "Motion control" ? "Original sound" : "Sound"}
                <span className="video-switch">
                  <input checked={audio} onChange={(event) => setAudio(event.target.checked)} type="checkbox" />
                  <span>{audio ? "On" : "Off"}</span>
                </span>
              </label>
            ) : null}
          </div>
          <button className="video-generate" disabled={storing} type="submit">
            {storing ? "Storing…" : `Generate · ${quoteLabel}`}
          </button>
          <p role="status">{note || notice || "Live video calls stay off. A person approves a post before it can be scheduled or published."}</p>
        </form>
        {editing ? (
          <div className="video-edit-stage">
            <EditReel />
          </div>
        ) : null}
        <div className="video-board" hidden={editing}>
          <div className="video-board-tabs" role="tablist" aria-label="Video library">
            <button aria-selected={shownPanel === "history"} onClick={() => setPanel("history")} type="button">
              My generations
            </button>
            {stylesAllowed ? null : (
              <button aria-selected={shownPanel === "guide"} onClick={() => setPanel("guide")} type="button">
                How it works
              </button>
            )}
            {stylesAllowed ? (
              <button aria-selected={panel === "library"} onClick={() => setPanel("library")} type="button">
                Motion library
              </button>
            ) : null}
            {stylesAllowed ? (
              <button aria-selected={panel === "styles"} onClick={() => setPanel("styles")} type="button">
                Styles
              </button>
            ) : null}
          </div>
          {shownPanel === "library" ? (
            <>
              <div className="video-headline">
                <h2>Turn one video into many</h2>
                <p>Remix community videos with your characters, locations, and products, or swap specific elements while keeping the rest untouched.</p>
              </div>
              <div className="video-categories">
                <div className="video-category-set" role="group" aria-label="Motion categories">
                  {motionCategories.map((item) => (
                    <button aria-pressed={category === item} key={item} onClick={() => setCategory(item)} type="button">
                      {item}
                    </button>
                  ))}
                </div>
                <span className="video-order">
                  <button aria-label="Trending" aria-pressed={order === "trending"} onClick={() => setOrder("trending")} type="button">
                    <TrendIcon />
                  </button>
                  <button aria-label="Latest" aria-pressed={order === "latest"} onClick={() => setOrder("latest")} type="button">
                    <ClockIcon />
                  </button>
                </span>
              </div>
              {order === "trending" ? <p className="video-note">Trend counts are unavailable.</p> : null}
              {category === "All" ? null : <p className="video-note">No clips in this category.</p>}
              <div className="video-grid">
                {(category === "All" ? motionClips : []).map((clip) => (
                  <article className="studio-card" key={clip.src}>
                    <video autoPlay loop muted playsInline preload="metadata" src={clip.src} />
                    <button className="video-card-use" onClick={() => useMotion(clip)} type="button">
                      Use motion
                    </button>
                  </article>
                ))}
              </div>
            </>
          ) : null}
          {shownPanel === "history" ? (
            videoJobs.length === 0 ? (
              <div className="video-empty">
                <p>No videos yet. Live video calls stay off.</p>
              </div>
            ) : (
              <div className="generation-list">
                <div className="generation-toolbar">
                  <button aria-pressed={!likedOnly} onClick={() => setLikedOnly(false)} type="button">
                    All
                  </button>
                  <button aria-pressed={likedOnly} onClick={() => setLikedOnly(true)} type="button">
                    Liked
                  </button>
                </div>
                {visibleJobs.length === 0 ? <p className="video-note">No liked videos yet.</p> : null}
                {visibleJobs.map((job) => (
                  <GenerationRow
                    job={job}
                    key={job.id}
                    liked={liked.includes(job.id)}
                    menuOpen={menuId === job.id}
                    onCopy={() => void copyJob(job)}
                    onDownload={() => void downloadJob(job)}
                    onLike={() => toggleLike(job.id)}
                    onMenu={() => setMenuId((current) => (current === job.id ? "" : job.id))}
                    onOpen={() => openJob(job)}
                  />
                ))}
              </div>
            )
          ) : null}
          {shownPanel === "guide" ? <HowVideoWorks /> : null}
          {stylesAllowed && shownPanel === "styles" ? (
            <div className="video-styles">
              <p className="video-note">Restyle presets for Genjutsu. Choosing one sets that workflow.</p>
              {stylesLoading ? <p className="video-note">Loading presets.</p> : null}
              {stylesNote ? <p className="video-note">{stylesNote}</p> : null}
              <div className="video-grid">
                {styleCards.map((style) => {
                  const selected = presetId === style.id && workflow === "Restyle";
                  return (
                    <article className={selected ? "studio-card is-selected" : "studio-card"} key={style.id}>
                      <img alt="" src={style.image} />
                      {selected ? <em>Selected</em> : null}
                      <span>
                        <strong>{style.name}</strong>
                      </span>
                      <button className="video-card-use" onClick={() => chooseStyle(style.id, style.name)} type="button">
                        Use style
                      </button>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>
      <Dialog onClose={() => setDraftsOpen(false)} open={draftsOpen} title="Drafts">
        {drafts}
      </Dialog>
    </section>
  );
}

const editReels = [
  { src: "/studio/edit-extend.mp4", title: "Extend", caption: "The shot keeps traveling." },
  { src: "/studio/edit-grade.mp4", title: "Recolor", caption: "The light changes in place." },
  { src: "/studio/edit-motion.mp4", title: "Motion", caption: "The frame stays while the scene moves." },
];

function EditReel() {
  const [shown, setShown] = useState(0);
  const [scramble, setScramble] = useState(false);
  const [tune, setTune] = useState(0);
  const target = useRef(0);
  const clip = editReels[shown] ?? editReels[0];
  const step = (direction: number) => {
    target.current = (target.current + direction + editReels.length) % editReels.length;
    setTune((current) => current + 1);
  };

  useEffect(() => {
    if (tune === 0) return;
    setScramble(true);
    const timer = window.setTimeout(() => {
      setShown(target.current);
      setScramble(false);
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [tune]);

  if (!clip) return null;
  return (
    <div className="video-edit-screen">
      <div className="video-edit-player">
        <button aria-label="Previous clip" className="video-edit-arrow" onClick={() => step(-1)} type="button">
          <Chevron direction="left" />
        </button>
        <div className="video-tv">
          <div aria-hidden="true" className="video-tv-antenna">
            <span />
            <span />
          </div>
          <div className="video-tv-screen">
            <video autoPlay key={clip.src} loop muted playsInline src={clip.src} />
            {scramble ? <TvSnow /> : null}
          </div>
        </div>
        <button aria-label="Next clip" className="video-edit-arrow" onClick={() => step(1)} type="button">
          <Chevron direction="right" />
        </button>
      </div>
      <p>
        <strong>{clip.title}</strong>
        <span>Sample. {clip.caption}</span>
      </p>
    </div>
  );
}

function TvSnow() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext("2d", { alpha: false });
    if (!node || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paint = (roll: number) => {
      const width = node.clientWidth;
      const height = node.clientHeight;
      if (width === 0 || height === 0) return;
      if (node.width !== width) node.width = width;
      if (node.height !== height) node.height = height;
      const image = ctx.createImageData(width, height);
      const data = image.data;
      for (let offset = 0; offset < data.length; offset += 4) {
        const y = Math.floor(offset / 4 / width);
        const band = Math.abs((y + roll) % 17) < 2 ? 70 : 0;
        const tone = Math.random() * 170 + band;
        data[offset] = tone;
        data[offset + 1] = tone;
        data[offset + 2] = tone;
        data[offset + 3] = 255;
      }
      ctx.putImageData(image, 0, 0);
    };
    if (reduce) {
      paint(0);
      return;
    }
    let roll = 0;
    let frame = 0;
    const loop = () => {
      roll = (roll + 4) % 17;
      paint(roll);
      frame = window.requestAnimationFrame(loop);
    };
    frame = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return <canvas aria-hidden="true" className="video-tv-snow" ref={canvas} />;
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path
        d={direction === "left" ? "M10 3.5 5.5 8 10 12.5" : "M6 3.5 10.5 8 6 12.5"}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function workflowsForPage(deskId: string, current: string) {
  if (deskId === "video") return ["Text to video", "Image to video", "Motion transfer", "Object swap", "Restyle"];
  if (current === "Motion control") return ["Motion control"];
  return ["Edit video", "Extend video"];
}

function VideoModeTabs({ current }: { current: "create" | "edit" | "motion" }) {
  const tabs = [
    { id: "create", label: "Create video", href: "/app/studio/video" },
    { id: "edit", label: "Edit video", href: "/app/studio/video/edit?workflow=edit-video" },
    { id: "motion", label: "Motion control", href: "/app/studio/video/edit?workflow=motion-control" },
  ] as const;
  return (
    <nav aria-label="Video" className="studio-desks">
      {tabs.map((tab) => (
        <a aria-current={tab.id === current ? "page" : undefined} href={tab.href} key={tab.id}>
          {tab.label}
        </a>
      ))}
    </nav>
  );
}

function TrendIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M2.5 11.5 6 8l2.2 2.2L13.5 4.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
      <path d="M9.5 4.5h4v4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <circle cx="8" cy="8" r="5.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 5.2V8l2 1.4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
    </svg>
  );
}

function modelSummary(item: StudioModel) {
  const controls = videoControlsFor(item.id, item.workflows[0] ?? "");
  const resolutions = controls.resolutions;
  const first = resolutions?.[0];
  const last = resolutions?.[resolutions.length - 1];
  const range = first && last ? (first === last ? first : `${first}–${last}`) : "";
  const seconds = controls.duration
    ? `${controls.duration.min}–${controls.duration.max}s`
    : controls.video?.minSeconds && controls.video.maxSeconds
      ? `${controls.video.minSeconds}–${controls.video.maxSeconds}s`
      : "";
  return [range, seconds].filter(Boolean).join(" · ");
}

function ChevronIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}

function readFavorites() {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(FAVORITE_KEY) ?? "[]") as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function GenerationRow({
  job,
  liked,
  menuOpen,
  onCopy,
  onDownload,
  onLike,
  onMenu,
  onOpen,
}: {
  job: StudioCard;
  liked: boolean;
  menuOpen: boolean;
  onCopy: () => void;
  onDownload: () => void;
  onLike: () => void;
  onMenu: () => void;
  onOpen: () => void;
}) {
  const model = findModel(job.model ?? job.modelId)?.name ?? job.model ?? "Video";
  const facts = generationFacts(job);
  const when = job.createdAt ? new Date(job.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "";
  return (
    <article className="generation-row">
      <div className="generation-stage">
        {job.resultUrl && videoResult(job.resultUrl) ? (
          <video controls playsInline preload="metadata" src={job.resultUrl} />
        ) : job.resultUrl ? (
          <img alt="" src={job.resultUrl} />
        ) : (
          <div className="generation-empty">
            <strong>{historyStatus(job.status)}</strong>
            <span>No file yet. Live video calls stay off.</span>
          </div>
        )}
        <div className={menuOpen ? "generation-tools is-open" : "generation-tools"} data-generation={job.id}>
          <button aria-label={liked ? "Remove like" : "Like"} aria-pressed={liked} onClick={onLike} type="button">
            <HeartIcon filled={liked} />
          </button>
          <button aria-label="Download" onClick={onDownload} type="button">
            <DownloadIcon />
          </button>
          <button aria-expanded={menuOpen} aria-label="More actions" onClick={onMenu} type="button">
            <MoreIcon />
          </button>
          {menuOpen ? (
            <div className="generation-menu" role="menu">
              <button onClick={onOpen} role="menuitem" type="button">
                Open
              </button>
              <button onClick={onDownload} role="menuitem" type="button">
                Download
              </button>
              <button onClick={onLike} role="menuitem" type="button">
                {liked ? "Remove like" : "Like"}
              </button>
              <button onClick={onCopy} role="menuitem" type="button">
                Copy link
              </button>
            </div>
          ) : null}
        </div>
      </div>
      <aside className="generation-meta">
        <strong>{model}</strong>
        <p>{job.prompt || "Untitled"}</p>
        {facts.length > 0 ? (
          <div>
            {facts.map((fact) => (
              <span key={fact}>{fact}</span>
            ))}
          </div>
        ) : null}
        <small>{[historyStatus(job.status), when].filter(Boolean).join(" · ")}</small>
        {job.error ? <small>{job.error}</small> : null}
      </aside>
    </article>
  );
}

function generationFacts(job: StudioCard) {
  const settings = job.settings;
  if (!settings) return [];
  const seconds = settings.clipSeconds ?? settings.durationSeconds;
  return [
    settings.workflow,
    settings.resolution,
    settings.aspect,
    settings.quality,
    seconds ? `${Math.round(seconds)}s` : "",
    settings.audio === true ? "Sound on" : settings.audio === false ? "Sound off" : "",
  ].filter((item): item is string => Boolean(item));
}

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg aria-hidden="true" fill={filled ? "currentColor" : "none"} height="16" viewBox="0 0 16 16" width="16">
      <path d="M8 13.2 3.2 8.5a2.8 2.8 0 0 1 4-4L8 5.2l.8-.7a2.8 2.8 0 0 1 4 4L8 13.2Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M8 2.5v7M5.2 7.2 8 10l2.8-2.8M3.5 13.5h9" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
    </svg>
  );
}

function MoreIcon() {
  return (
    <svg aria-hidden="true" fill="currentColor" height="16" viewBox="0 0 16 16" width="16">
      <circle cx="8" cy="3.5" r="1.1" />
      <circle cx="8" cy="8" r="1.1" />
      <circle cx="8" cy="12.5" r="1.1" />
    </svg>
  );
}

function HowVideoWorks() {
  return (
    <section className="video-guide">
      <header className="video-guide-head">
        <h2>Make your AI video in three steps</h2>
        <p>From references to a finished video</p>
      </header>
      <ol className="video-guide-steps">
        <li>
          <div className="video-guide-visual video-guide-refs">
            <img alt="" src="/home/models/soul-2.jpg" />
            <img alt="" src="/home/models/seedance.jpg" />
            <span className="video-guide-clip">
              <video autoPlay loop muted playsInline preload="metadata" src="/studio/edit-motion.mp4" />
              <small>0:05</small>
            </span>
          </div>
          <span className="video-guide-index">1</span>
          <strong>Add references</strong>
          <p>Add a picture or clip when the model asks for one.</p>
        </li>
        <li>
          <div className="video-guide-visual video-guide-prompt">
            <span>Prompt</span>
            <p>A close portrait in warm evening light, with a slow turn toward the camera.</p>
            <div>
              <em>5 sec</em>
              <em>16:9</em>
              <em>720p</em>
              <em>Sound on</em>
            </div>
          </div>
          <span className="video-guide-index">2</span>
          <strong>Prompt and adjust</strong>
          <p>Describe the video, then set the frame, length, and sound.</p>
        </li>
        <li>
          <div className="video-guide-visual video-guide-result">
            <video autoPlay loop muted playsInline preload="metadata" src="/studio/edit-extend.mp4" />
          </div>
          <span className="video-guide-index">3</span>
          <strong>Generate</strong>
          <p>The result is listed in My generations. A person approves a post before it can be scheduled or published.</p>
        </li>
      </ol>
    </section>
  );
}

function DraftsIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M4 2.5h5.2L12 5.3V13.5H4v-11Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
      <path d="M9 2.7V5.5h2.7M6 8.2h4M6 10.7h4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
    </svg>
  );
}

function FieldSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  const labelId = useId();
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState({ top: 0, left: 0, width: 0 });

  function toggle() {
    const box = root.current?.getBoundingClientRect();
    if (!box) return;
    const height = options.length * 40 + 12;
    const below = box.bottom + 8;
    const flip = below + height > window.innerHeight && box.top > height + 8;
    setPlace({ top: flip ? box.top - height - 8 : below, left: box.left, width: box.width });
    setOpen((current) => !current);
  }

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (root.current?.contains(target) || menu.current?.contains(target)) return;
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    function onScroll() {
      setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open]);

  return (
    <div className="video-field" ref={root}>
      <span id={labelId}>{label}</span>
      <button aria-controls={listId} aria-expanded={open} aria-haspopup="listbox" className="video-select" onClick={toggle} type="button">
        <span className="video-select-value">
          <FrameMark ratio={value} />
          {value}
        </span>
        <CaretIcon />
      </button>
      {open
        ? createPortal(
            <ul aria-labelledby={labelId} className="video-select-menu" id={listId} ref={menu} role="listbox" style={{ top: place.top, left: place.left, width: place.width }}>
              {options.map((option) => (
                <li key={option}>
                  <button
                    aria-selected={option === value}
                    onClick={() => {
                      onChange(option);
                      setOpen(false);
                    }}
                    role="option"
                    type="button"
                  >
                    <FrameMark ratio={option} />
                    {option}
                  </button>
                </li>
              ))}
            </ul>,
            document.body,
          )
        : null}
    </div>
  );
}

function FrameMark({ ratio }: { ratio: string }) {
  const match = /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/.exec(ratio);
  const widthRatio = Number(match?.[1]);
  const heightRatio = Number(match?.[2]);
  if (!widthRatio || !heightRatio) return null;
  const longest = 22;
  const width = widthRatio >= heightRatio ? longest : Math.max(10, Math.round((longest * widthRatio) / heightRatio));
  const height = heightRatio >= widthRatio ? longest : Math.max(10, Math.round((longest * heightRatio) / widthRatio));
  return (
    <span aria-hidden="true" className="video-frame-slot">
      <span className="video-frame-mark" style={{ width, height }} />
    </span>
  );
}

function CaretIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="14" viewBox="0 0 14 14" width="14">
      <path d="M3 5.2 7 9l4-3.8" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}

function readVideoStill(): Preview | null {
  const raw = window.sessionStorage.getItem(VIDEO_STILL_KEY);
  if (!raw) return null;
  window.sessionStorage.removeItem(VIDEO_STILL_KEY);
  try {
    const parsed = JSON.parse(raw) as { name?: unknown; url?: unknown };
    if (typeof parsed.url !== "string" || !parsed.url.startsWith("https://")) return null;
    const name = typeof parsed.name === "string" && parsed.name.trim() ? parsed.name.trim().slice(0, 40) : "Still";
    return { name, url: parsed.url };
  } catch {
    return null;
  }
}

function readLength(raw: string, current: number, range: { min: number; max: number }) {
  if (!/^\d+$/.test(raw)) return current;
  const value = Number(raw);
  if (value > range.max) return range.max;
  if (value < range.min) {
    const typed = String(value);
    if (String(range.min).startsWith(typed) || String(range.max).startsWith(typed)) return value;
    return range.min;
  }
  return value;
}

function clampLength(value: number, range: { min: number; max: number }) {
  if (!Number.isFinite(value)) return range.min;
  return Math.min(range.max, Math.max(range.min, Math.round(value)));
}

function videoResult(url: string) {
  return /\.(mp4|webm|mov)(\?|$)/i.test(url);
}

function historyStatus(status: string) {
  if (status === "queued") return "Queued";
  if (status === "running" || status === "retry") return "Working";
  if (status === "succeeded") return "Finished";
  if (status === "failed") return "Did not finish";
  return status;
}

