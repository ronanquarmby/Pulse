"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import type { GenerationSettings } from "@/lib/generation-quote";
import { imageCreditQuote } from "@/lib/image-price";
import { storeGenerationFiles } from "@/lib/store-generation-file";

import { ChipSelect } from "./image-studio";
import { closeStudioMenu, StudioMenu } from "./studio-menu";

const looks = ["Closeup", "Lifestyle", "Packshot", "Poster", "Wide"] as const;
const aspects = ["3:4", "1:1", "4:5", "9:16", "16:9", "4:3", "3:2", "2:3", "21:9", "auto"] as const;
const resolutions = ["1k", "2k", "4k"] as const;
const workflows = ["2.0 Alpha", "2.5 Flare", "2.5 Sunburst"] as const;
const groups = ["All", "Product shot", "Motion", "UGC", "TikTok", "Ads", "Posters", "Marketplace"] as const;

type Look = (typeof looks)[number];
type Group = (typeof groups)[number];
type Media = "still" | "clip";
type Mode = "product" | "avatar";
type Panel = "home" | "generations" | "favorites" | "projects";

type Template = {
  id: string;
  title: string;
  group: Exclude<Group, "All">;
  media: Media;
  image: string;
  prompt: string;
  aspect: string;
  look: Look;
  mode: Mode;
  position?: string;
  featured?: boolean;
};

type Project = {
  id: string;
  name: string;
  prompt: string;
  look: Look;
  aspect: string;
  resolution: string;
  workflow: string;
  mode: Mode;
};

type LocalGeneration = { id: string; prompt: string; credits: number; at: string };

const sampleImages = [
  "/home/models/qwen.jpg",
  "/home/models/chatgpt-image.jpg",
  "/home/models/grok.jpg",
  "/home/models/kling.jpg",
  "/home/models/seedance.jpg",
  "/home/models/wan.jpg",
  "/home/pulse-hero-group.jpg",
  "/home/pulse-hero-main.jpg",
  "/home/pulse-hero-flame.jpg",
] as const;
const sampleCrops = ["center", "top", "bottom", "left center", "right center", "center 20%", "center 80%", "30% 40%"] as const;
const galleryGroups = ["Product shot", "Motion", "UGC", "TikTok", "Ads", "Posters", "Marketplace"] as const;
const stillNames = ["Closeup", "Daylight", "Shelf", "Hero", "Detail", "Soft light", "Studio", "Table"] as const;
const clipNames = ["Turn", "Pan", "Hold", "Intro", "Push", "Settle", "Reveal", "End card"] as const;
const pageSize = 12;

const templates: readonly Template[] = galleryGroups.flatMap((group, groupIndex) =>
  (["still", "clip"] as const).flatMap((media) =>
    stillNames.map((_, index) => {
      const image = sampleImages[(groupIndex * 2 + index) % sampleImages.length] ?? "/home/models/qwen.jpg";
      const names = media === "still" ? stillNames : clipNames;
      return {
        id: `${group}-${media}-${index}`,
        title: `${group} ${names[index] ?? "Look"}`,
        group,
        media,
        image,
        position: sampleCrops[(groupIndex + index) % sampleCrops.length],
        prompt:
          media === "still"
            ? `A ${group.toLowerCase()} still, ${names[index]?.toLowerCase() ?? "look"}, product ready to post.`
            : `A short ${group.toLowerCase()} clip, ${names[index]?.toLowerCase() ?? "look"}, held on the product and ready to post.`,
        aspect: group === "TikTok" || group === "Motion" ? "9:16" : group === "Marketplace" ? "1:1" : group === "Ads" ? "4:5" : "3:4",
        look: group === "UGC" || group === "TikTok" ? "Lifestyle" : group === "Posters" ? "Poster" : group === "Marketplace" ? "Packshot" : group === "Motion" ? "Wide" : "Closeup",
        mode: group === "UGC" || group === "TikTok" ? "avatar" : "product",
        featured: media === "still" && index === 0,
      } satisfies Template;
    }),
  ),
);

const featuredLooks = templates.filter((item) => item.featured);
const favoriteKey = "pulse-marketing-favorites";
const projectKey = "pulse-marketing-projects";

export function MarketingStudio({
  brandId,
  credits,
  notice,
  onGenerate,
}: {
  brandId: string;
  credits: number;
  notice?: string;
  onGenerate?: (prompt: string, settings: GenerationSettings) => Promise<boolean>;
}) {
  const [panel, setPanel] = useState<Panel>("home");
  const [media, setMedia] = useState<Media>("still");
  const [group, setGroup] = useState<Group>("All");
  const [prompt, setPrompt] = useState("");
  const [look, setLook] = useState<Look>("Closeup");
  const [aspect, setAspect] = useState("3:4");
  const [resolution, setResolution] = useState("2k");
  const [workflow, setWorkflow] = useState<(typeof workflows)[number]>("2.5 Flare");
  const [mode, setMode] = useState<Mode>("product");
  const [productName, setProductName] = useState("");
  const [productFile, setProductFile] = useState<File | null>(null);
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [draftReferenceFile, setDraftReferenceFile] = useState<File | null>(null);
  const [storing, setStoring] = useState(false);
  const [spot, setSpot] = useState(3);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [productLink, setProductLink] = useState("");
  const [linkLine, setLinkLine] = useState("");
  const [referenceName, setReferenceName] = useState("");
  const [referenceLine, setReferenceLine] = useState("");
  const [uploads, setUploads] = useState<string[]>([]);
  const [dialog, setDialog] = useState<null | "reference" | "link">(null);
  const [draftReference, setDraftReference] = useState("");
  const [draftLink, setDraftLink] = useState("");
  const [draftMode, setDraftMode] = useState<Mode>("product");
  const [dialogNote, setDialogNote] = useState("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectName, setProjectName] = useState("");
  const [generations, setGenerations] = useState<LocalGeneration[]>([]);
  const [note, setNote] = useState("");
  const [stored, setStored] = useState(false);
  const projectNameRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const toolsRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(pageSize);
  const quote = imageCreditQuote({ modelId: "marketing-studio-image", resolution, quality: "high", batch: 1 });
  const quoteLabel = quote.status === "ready" ? `${quote.credits} credits` : "cost not listed";
  const visible = templates.filter((item) => {
    if (item.media !== media) return false;
    if (panel === "favorites" && !favorites.includes(item.id)) return false;
    if (group !== "All" && item.group !== group) return false;
    return true;
  });

  const shownItems = visible.slice(0, shown);
  const hasMore = shown < visible.length;

  useEffect(() => {
    setShown(pageSize);
  }, [group, media, panel]);

  useEffect(() => {
    const node = sentinelRef.current;
    const root = mainRef.current;
    if (!node || !root || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setShown((count) => Math.min(count + pageSize, visible.length));
      },
      { root, rootMargin: "320px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, shown, visible.length]);

  useEffect(() => {
    setFavorites(readList(favoriteKey));
    setProjects(readProjects());
    setStored(true);
  }, []);

  useEffect(() => {
    if (!stored) return;
    window.localStorage.setItem(favoriteKey, JSON.stringify(favorites));
  }, [favorites, stored]);

  useEffect(() => {
    if (!stored) return;
    window.localStorage.setItem(projectKey, JSON.stringify(projects));
  }, [projects, stored]);

  useEffect(() => {
    if (!toolsOpen) return;
    function onPointer(event: PointerEvent) {
      if (!(event.target instanceof Node) || toolsRef.current?.contains(event.target)) return;
      setToolsOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setToolsOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [toolsOpen]);

  useEffect(() => {
    if (!dialog) return;
    dialogRef.current?.querySelector<HTMLElement>("input, button")?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setDialog(null);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [dialog]);

  function applyTemplate(item: Template) {
    setPrompt([referenceLine, linkLine, item.prompt].filter(Boolean).join(" "));
    setLook(item.look);
    setAspect(item.aspect);
    setMode(item.mode);
    setMedia(item.media);
    const featuredIndex = featuredLooks.findIndex((entry) => entry.id === item.id);
    if (featuredIndex >= 0) setSpot(featuredIndex);
    setPanel((current) => (current === "generations" || current === "projects" ? "home" : current));
    setNote(`${item.title} is a sample look. The picture stays on this page.`);
  }

  function focusFeatured(index: number) {
    const count = featuredLooks.length;
    if (count === 0) return;
    const next = ((index % count) + count) % count;
    const item = featuredLooks[next];
    if (!item) return;
    setSpot(next);
    applyTemplate(item);
  }

  function moveResolution(step: -1 | 1) {
    const index = resolutions.indexOf(resolution as (typeof resolutions)[number]);
    const next = resolutions[index + step];
    if (next) setResolution(next);
  }

  function toggleFavorite(id: string) {
    setFavorites((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function saveProject() {
    const name = projectName.trim().slice(0, 40);
    if (!name) {
      setNote("Name the project first. Nothing was saved.");
      return;
    }
    const next: Project = {
      id: crypto.randomUUID(),
      name,
      prompt,
      look,
      aspect,
      resolution,
      workflow,
      mode,
    };
    setProjects((current) => [next, ...current].slice(0, 12));
    setProjectName("");
    setPanel("projects");
    setNote(`${name} is saved in this browser.`);
  }

  function openProject(item: Project) {
    setPrompt(item.prompt);
    setReferenceLine("");
    setReferenceName("");
    setLinkLine("");
    setProductLink("");
    setLook(item.look);
    setAspect(item.aspect);
    setResolution(item.resolution);
    if (workflows.includes(item.workflow as (typeof workflows)[number])) setWorkflow(item.workflow as (typeof workflows)[number]);
    setMode(item.mode);
    setPanel("home");
    setNote(`${item.name} is open. Nothing was sent.`);
  }

  function openReference() {
    setDraftReference(referenceName);
    setDraftMode(mode);
    setDialogNote("");
    setDialog("reference");
  }

  function openLink() {
    setDraftLink(productLink);
    setDraftMode(mode);
    setDialogNote("");
    setDialog("link");
  }

  function applyReference() {
    if (!draftReference) {
      setDialogNote("Choose a reference video first. Nothing was added.");
      return;
    }
    const line = `Reference ad “${draftReference}”: same hook, same energy, now selling this product.`;
    setPrompt((current) => swapLine(current, referenceLine, line));
    setReferenceLine(line);
    setReferenceName(draftReference);
    setReferenceFile(draftReferenceFile);
    setMode(draftMode);
    setDialog(null);
    setPanel("home");
    setNote("The reference ad is in the prompt. The clip is stored when you generate a still.");
  }

  function applyLink() {
    const url = normalizeLink(draftLink);
    if (!url) {
      setDialogNote("Paste a product address first. Nothing was added.");
      return;
    }
    const line = `Product link ${url}: turn this product into ready to post content.`;
    setPrompt((current) => swapLine(current, linkLine, line));
    setLinkLine(line);
    setProductLink(url);
    setDraftLink(url);
    setMode(draftMode);
    setDialog(null);
    setPanel("home");
    setNote("The product link is in the prompt. The address is not opened or fetched.");
  }

  function removeReference() {
    setPrompt((current) => swapLine(current, referenceLine, ""));
    setReferenceLine("");
    setReferenceName("");
    setReferenceFile(null);
    setNote("The reference ad was removed from the prompt.");
  }

  function removeLink() {
    setPrompt((current) => swapLine(current, linkLine, ""));
    setLinkLine("");
    setProductLink("");
    setNote("The product link was removed from the prompt.");
  }

  async function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (media === "clip") {
      setNote("Video samples stay on this page. A clip is not sent, and live video stays off.");
      return;
    }
    if (prompt.trim().length === 0) {
      setNote("Describe the product scene first. Nothing was sent.");
      return;
    }
    if (quote.status !== "ready" || !onGenerate) {
      setNote(`${quoteLabel}. Nothing was sent.`);
      return;
    }
    const attachments = [
      ...(productFile ? [{ role: "image" as const, file: productFile }] : []),
      ...(referenceFile ? [{ role: "clip" as const, file: referenceFile }] : []),
    ];
    let storedMedia: GenerationSettings["media"];
    if (attachments.length > 0) {
      setStoring(true);
      try {
        storedMedia = await storeGenerationFiles(brandId, attachments);
      } catch (error) {
        setNote(error instanceof Error ? `${error.message} Nothing was sent.` : "The file was not stored. Nothing was sent.");
        return;
      } finally {
        setStoring(false);
      }
    }
    const settings: GenerationSettings = { workflow, resolution, quality: "high", aspect, batch: 1, media: storedMedia };
    const queued = await onGenerate(prompt.trim(), settings);
    if (!queued) return;
    setGenerations((current) => [{ id: crypto.randomUUID(), prompt: prompt.trim(), credits: quote.credits, at: new Date().toISOString() }, ...current].slice(0, 12));
    setNote(
      `Queued on the mock worker for ${quoteLabel}. ${attachments.length > 0 ? "The attached file is stored for this job and the link expires in 15 minutes. " : "No picture was uploaded. "}Live campaign calls stay off. A person approves a post before it can be scheduled or published.`,
    );
  }

  return (
    <section className="studio-stage market-stage">
      <h1 className="pulse-visually-hidden">Marketing Studio</h1>
      <StudioMenu>
        <p>Studio</p>
        <button aria-current={panel === "home" ? "page" : undefined} onClick={() => { setPanel("home"); closeStudioMenu(); }} type="button">
          Home
        </button>
        <button aria-current={panel === "generations" ? "page" : undefined} onClick={() => { setPanel("generations"); closeStudioMenu(); }} type="button">
          My generations
        </button>
        <button aria-current={panel === "favorites" ? "page" : undefined} onClick={() => { setPanel("favorites"); closeStudioMenu(); }} type="button">
          My favorites
        </button>
        <p>Tools</p>
        <button onClick={() => { openReference(); closeStudioMenu(); }} type="button">
          Ad reference
        </button>
        <button onClick={() => { openLink(); closeStudioMenu(); }} type="button">
          Product link
        </button>
        <p>Projects</p>
        <button
          onClick={() => {
            setPanel("projects");
            closeStudioMenu();
            window.setTimeout(() => projectNameRef.current?.focus(), 0);
          }}
          type="button"
        >
          New project
        </button>
        <button aria-current={panel === "projects" ? "page" : undefined} onClick={() => { setPanel("projects"); closeStudioMenu(); }} type="button">
          All projects
        </button>
        <a href="/app/settings" onClick={closeStudioMenu}>
          Plans
        </a>
        <a href="/app/account" onClick={closeStudioMenu}>
          Account
        </a>
      </StudioMenu>
      <div className="market-main" ref={mainRef}>
        <div className="market-hero">
          <p className="market-badge">Marketing Studio</p>
          <div
            className="market-cover"
            role="group"
            aria-label="Sample looks"
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") {
                event.preventDefault();
                focusFeatured(spot + 1);
              }
              if (event.key === "ArrowLeft") {
                event.preventDefault();
                focusFeatured(spot - 1);
              }
            }}
          >
            {[-2, -1, 0, 1, 2].map((offset) => {
              const count = featuredLooks.length;
              const index = (spot + offset + count) % count;
              const item = featuredLooks[index];
              if (!item) return null;
              return (
                <button
                  aria-current={offset === 0 ? "true" : undefined}
                  data-slot={offset}
                  key={item.id}
                  onClick={() => focusFeatured(index)}
                  type="button"
                >
                  <img alt="" src={item.image} style={item.position ? { objectPosition: item.position } : undefined} />
                  <span>{item.group}</span>
                </button>
              );
            })}
          </div>
        </div>
        <h2>
          Turn any product
          <br />
          into ready to post content
        </h2>
        <form className="market-composer" onSubmit={(event) => void prepare(event)}>
          <div className="market-kind" role="group" aria-label="Output">
            <button aria-pressed={media === "still"} onClick={() => setMedia("still")} type="button">
              <ImageIcon />
              Image
            </button>
            <button aria-pressed={media === "clip"} onClick={() => setMedia("clip")} type="button">
              <FilmIcon />
              Video
            </button>
          </div>
          <div className="market-prompt-stack">
            <div className="market-prompt">
              {referenceName ? (
                <span className="market-token">
                  <span>Reference · {referenceName}</span>
                  <button aria-label="Remove ad reference" onClick={removeReference} type="button">
                    ×
                  </button>
                </span>
              ) : null}
              {productLink ? (
                <span className="market-token">
                  <span>{productLink.replace(/^https?:\/\//, "")}</span>
                  <button aria-label="Remove product link" onClick={removeLink} type="button">
                    ×
                  </button>
                </span>
              ) : null}
              <input
                aria-label="Prompt"
                maxLength={5000}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder="Describe what you want to create..."
                value={prompt}
              />
            </div>
            <div className="market-tools">
              <div className="market-plus" ref={toolsRef}>
                <button aria-expanded={toolsOpen} aria-label={`Workflow ${workflow}`} onClick={() => setToolsOpen((open) => !open)} type="button">
                  <PlusIcon />
                </button>
                {toolsOpen ? (
                  <div className="market-plus-menu" role="listbox" aria-label="Workflow">
                    {workflows.map((item) => (
                      <button
                        aria-selected={item === workflow}
                        key={item}
                        onClick={() => {
                          setWorkflow(item);
                          setToolsOpen(false);
                        }}
                        role="option"
                        type="button"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              <ChipSelect label="Look" onChange={(value) => setLook(value as Look)} options={looks} value={look} />
              <ChipSelect label="Aspect ratio" onChange={setAspect} options={aspects} value={aspect} />
              <div className="market-stepper" aria-label="Resolution">
                <button aria-label="Lower resolution" disabled={resolution === resolutions[0]} onClick={() => moveResolution(-1)} type="button">
                  −
                </button>
                <span>{resolution}</span>
                <button aria-label="Higher resolution" disabled={resolution === resolutions[resolutions.length - 1]} onClick={() => moveResolution(1)} type="button">
                  +
                </button>
              </div>
            </div>
          </div>
          <div className="market-side">
            <button aria-pressed={mode === "avatar"} className="market-box" onClick={() => setMode("avatar")} type="button">
              <PlusIcon />
              <span>Avatar</span>
            </button>
            <div className={mode === "product" ? "market-box is-on" : "market-box"}>
              <button aria-pressed={mode === "product"} className="market-box-hit" onClick={() => setMode("product")} type="button">
                <PlusIcon />
                <span>Product</span>
              </button>
              <label className="market-box-file">
                <span className="pulse-visually-hidden">{productName ? `Product picture ${productName}` : "Add product picture"}</span>
                <input
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    setProductFile(file);
                    setProductName(file?.name ?? "");
                    setMode("product");
                  }}
                  type="file"
                />
              </label>
            </div>
            <button className="market-generate" disabled={storing} type="submit">
              <span>{storing ? "Storing…" : "Generate"}</span>
              <small>{quoteLabel}</small>
            </button>
          </div>
        </form>
        <p className="market-note">
          {productName ? `Product “${productName}” is stored when you generate. ` : "A product picture is optional. "}
          {productLink ? `Link “${productLink}” is not opened. ` : ""}
          Samples are example looks, not finished ads. A person approves a post before it can be scheduled or published.
          {note ? ` ${note}` : ""}
          {notice ? ` ${notice}` : ""}
        </p>
        {panel === "generations" ? (
          <section aria-label="My generations" className="market-list">
            <h3>My generations</h3>
            {generations.length === 0 ? <p>No campaigns yet. Generate one and it will be listed here for this visit.</p> : null}
            {generations.map((item) => (
              <article key={item.id}>
                <strong>{item.credits} credits</strong>
                <p>{item.prompt}</p>
              </article>
            ))}
          </section>
        ) : null}
        {panel === "projects" ? (
          <section aria-label="Projects" className="market-list">
            <h3>Projects</h3>
            <div className="market-project-form">
              <input aria-label="Project name" maxLength={40} onChange={(event) => setProjectName(event.target.value)} placeholder="Project name" ref={projectNameRef} value={projectName} />
              <button onClick={saveProject} type="button">
                Save project
              </button>
            </div>
            {projects.length === 0 ? <p>No projects yet. A project keeps this prompt in this browser.</p> : null}
            {projects.map((item) => (
              <article key={item.id}>
                <button onClick={() => openProject(item)} type="button">
                  <strong>{item.name}</strong>
                  <p>{item.prompt || "Empty prompt"}</p>
                </button>
              </article>
            ))}
          </section>
        ) : null}
        {panel === "home" || panel === "favorites" ? (
          <section aria-label="Explore templates">
            <div className="market-explore">
              <h3>Explore templates</h3>
              <div className="market-filters" role="group" aria-label="Template group">
                {groups.map((item) => {
                  const preview = templates.find((template) => (item === "All" ? template.featured : template.group === item && template.media === "still"));
                  return (
                    <button aria-pressed={item === group} key={item} onClick={() => setGroup(item)} type="button">
                      <img alt="" src={preview?.image ?? ""} style={preview?.position ? { objectPosition: preview.position } : undefined} />
                      <span>{item}</span>
                    </button>
                  );
                })}
              </div>
              <div className="market-media" role="group" aria-label="Template media">
                <button aria-pressed={media === "still"} onClick={() => setMedia("still")} type="button">
                  <ShapeIcon />
                  <small>Shapes</small>
                </button>
                <button aria-pressed={media === "clip"} onClick={() => setMedia("clip")} type="button">
                  <PlayIcon />
                  <small>Videos</small>
                </button>
              </div>
            </div>
            {visible.length === 0 ? <p className="market-note">No samples in this group yet.</p> : null}
            <div className="market-grid">
              {shownItems.map((item) => (
                <article className="market-card" key={item.id}>
                  <button onClick={() => applyTemplate(item)} type="button">
                    <img alt="" src={item.image} style={item.position ? { objectPosition: item.position } : undefined} />
                    {item.media === "clip" ? (
                      <i className="market-play" aria-hidden="true">
                        <PlayIcon />
                      </i>
                    ) : null}
                    <span>
                      <small>Sample</small>
                      {item.title}
                    </span>
                  </button>
                  <button
                    aria-label={favorites.includes(item.id) ? `Remove ${item.title} from favorites` : `Save ${item.title} to favorites`}
                    aria-pressed={favorites.includes(item.id)}
                    className="market-star"
                    onClick={() => toggleFavorite(item.id)}
                    type="button"
                  >
                    {favorites.includes(item.id) ? "Saved" : "Save"}
                  </button>
                </article>
              ))}
            </div>
            {hasMore ? (
              <div className="market-more" ref={sentinelRef}>
                Loading more samples
              </div>
            ) : null}
          </section>
        ) : null}
        <p className="market-credits">
          Credits available {credits}. <a href="/app/settings">Plans</a>
        </p>
      </div>
      {dialog ? (
        <div className="market-backdrop" onClick={() => setDialog(null)} role="presentation">
          <div
            aria-labelledby="market-dialog-title"
            aria-modal="true"
            className="market-dialog"
            onClick={(event) => event.stopPropagation()}
            ref={dialogRef}
            role="dialog"
          >
            <header>
              <strong>{dialog === "reference" ? "Ad reference" : "Product link"}</strong>
              <button aria-label="Close" onClick={() => setDialog(null)} type="button">
                ×
              </button>
            </header>
            <div className="market-dialog-icon" aria-hidden="true">
              {dialog === "reference" ? <FilmIcon /> : <LinkIcon />}
            </div>
            <h2 id="market-dialog-title">{dialog === "reference" ? "Get inspiration from a reference ad" : "Start from a product page"}</h2>
            <p>
              {dialog === "reference"
                ? "Add a reference clip and turn that hook toward your product. The clip is stored when you generate a still."
                : "Paste the product address. It is added to the prompt and is not opened or fetched."}
            </p>
            {dialog === "reference" ? (
              <div className="market-reference-box">
                <p>Reference ad video</p>
                <label className="market-upload-row">
                  Upload your video
                  <small>Stored when you generate a still</small>
                  <input
                    accept="video/mp4,video/quicktime,video/webm"
                    className="market-file"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      const name = file?.name ?? "";
                      if (!file || !name) return;
                      setDraftReferenceFile(file);
                      setUploads((current) => [name, ...current.filter((item) => item !== name)].slice(0, 8));
                      setDraftReference(name);
                      setDialogNote("");
                    }}
                    type="file"
                  />
                </label>
                <p>Choose from uploads or generations</p>
                <div className="market-picks" role="listbox" aria-label="Reference videos">
                  {uploads.map((name) => (
                    <button aria-selected={draftReference === name} key={name} onClick={() => setDraftReference(name)} role="option" type="button">
                      {name}
                    </button>
                  ))}
                  {generations.map((item) => {
                    const label = `Generation · ${item.prompt.slice(0, 48)}`;
                    return (
                      <button aria-selected={draftReference === label} key={item.id} onClick={() => setDraftReference(label)} role="option" type="button">
                        {label}
                      </button>
                    );
                  })}
                  {uploads.length === 0 && generations.length === 0 ? <small>Nothing here yet. Upload a video, or generate a campaign first.</small> : null}
                </div>
              </div>
            ) : (
              <input
                aria-label="Product address"
                className="market-link-input"
                maxLength={500}
                onChange={(event) => setDraftLink(event.target.value)}
                placeholder="https://example.com/product"
                value={draftLink}
              />
            )}
            <div className="market-modes" role="group" aria-label="Subject">
              <button aria-pressed={draftMode === "product"} onClick={() => setDraftMode("product")} type="button">
                Product
              </button>
              <button aria-pressed={draftMode === "avatar"} onClick={() => setDraftMode("avatar")} type="button">
                Avatar
              </button>
            </div>
            {dialogNote ? <p className="market-dialog-note">{dialogNote}</p> : null}
            <button className="market-dialog-continue" onClick={dialog === "reference" ? applyReference : applyLink} type="button">
              Continue
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function swapLine(current: string, previous: string, next: string) {
  const cleared = (previous ? current.replace(previous, " ") : current).replace(/\s{2,}/g, " ").trim();
  if (!next || cleared.includes(next)) return cleared;
  return cleared ? `${next} ${cleared}` : next;
}

function normalizeLink(value: string) {
  const trimmed = value.trim().slice(0, 500);
  if (!trimmed) return "";
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    if (!url.hostname.includes(".")) return "";
    return url.toString();
  } catch {
    return "";
  }
}

function readList(key: string) {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) ?? "[]") as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string").slice(0, 40) : [];
  } catch {
    return [];
  }
}

function readProjects() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(projectKey) ?? "[]") as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const record = item as Record<string, unknown>;
      if (typeof record.id !== "string" || typeof record.name !== "string") return [];
      return [
        {
          id: record.id,
          name: record.name.slice(0, 40),
          prompt: typeof record.prompt === "string" ? record.prompt.slice(0, 5000) : "",
          look: looks.includes(record.look as Look) ? (record.look as Look) : "Closeup",
          aspect: typeof record.aspect === "string" ? record.aspect : "3:4",
          resolution: typeof record.resolution === "string" ? record.resolution : "2k",
          workflow: typeof record.workflow === "string" ? record.workflow : "2.5 Flare",
          mode: record.mode === "avatar" ? "avatar" : "product",
        } satisfies Project,
      ];
    }).slice(0, 12);
  } catch {
    return [];
  }
}

function ShapeIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <rect height="6.5" rx="1.4" stroke="currentColor" strokeWidth="1.4" width="6.5" x="2" y="2" />
      <rect height="6.5" rx="1.4" stroke="currentColor" strokeWidth="1.4" width="6.5" x="7.5" y="7.5" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <rect height="12" rx="2.2" stroke="currentColor" strokeWidth="1.4" width="12" x="2" y="2" />
      <path d="M7 5.6v4.8L11 8 7 5.6Z" fill="currentColor" />
    </svg>
  );
}

function FilmIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="22" viewBox="0 0 24 24" width="22">
      <rect height="16" rx="2" stroke="currentColor" strokeWidth="1.8" width="18" x="3" y="4" />
      <path d="M8 4v16M16 4v16M3 9h18M3 15h18" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="22" viewBox="0 0 24 24" width="22">
      <path d="M10 13a5 5 0 0 0 7.1.1l2.1-2.1a5 5 0 0 0-7.1-7.1L10.5 5.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M14 11a5 5 0 0 0-7.1-.1L4.8 13a5 5 0 0 0 7.1 7.1l1.6-1.6" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M8 3.2v9.6M3.2 8h9.6" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
    </svg>
  );
}

function ImageIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18">
      <rect height="14" rx="2" stroke="currentColor" strokeWidth="1.8" width="18" x="3" y="5" />
      <path d="M7 15l3.2-3.2a1 1 0 0 1 1.4 0L15 15" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="9" cy="9" r="1" fill="currentColor" />
    </svg>
  );
}
