"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { Button, Dialog } from "@pulse/ui";

import {
  controlsFor,
  modelsForDesk,
  workflowSlug,
  workflowsFor,
  type StudioDesk,
} from "@/lib/studio-controls";
import type { GenerationSettings } from "@/lib/generation-quote";
import { imageCreditQuote } from "@/lib/image-price";
import { storeGenerationFile } from "@/lib/store-generation-file";
import { MODEL_STORAGE_KEY, findModel } from "@/lib/models";

import { applyModelTheme, useSelectedModel } from "./model-theme";
import { LiquidGlass } from "./ui/liquid-glass";

export const VIDEO_STILL_KEY = "pulse-video-still";

export type StudioCard = {
  id: string;
  status: string;
  kind: string;
  prompt: string;
  resultUrl: string | null;
  error: string | null;
  createdAt: string | null;
  sample?: boolean;
  modelId?: string;
  model?: string;
  settings?: {
    workflow?: string;
    resolution?: string;
    aspect?: string;
    durationSeconds?: number;
    clipSeconds?: number;
    audio?: boolean;
    quality?: string;
  } | null;
};

export function ImageStudio({
  desk,
  jobs,
  jobsReady,
  credits,
  reserved,
  notice,
  onGenerate,
  drafts,
  brandId = "",
}: {
  desk: StudioDesk;
  jobs: StudioCard[];
  jobsReady: boolean;
  credits: number;
  reserved: number;
  notice: string;
  brandId?: string;
  onGenerate: (prompt: string, modelId: string, settings: GenerationSettings) => Promise<boolean>;
  drafts: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const models = useMemo(() => modelsForDesk(desk), [desk]);
  const workflows = useMemo(() => workflowsFor(desk, models), [desk, models]);
  const stored = useSelectedModel();
  const requestedModel = findModel(searchParams.get("model"));
  const active =
    requestedModel && models.some((item) => item.id === requestedModel.id)
      ? requestedModel
      : stored && models.some((item) => item.id === stored.id)
        ? stored
        : models[0] ?? null;
  const requestedWorkflow = workflows.find((item) => workflowSlug(item) === searchParams.get("workflow"));
  const workflow = requestedWorkflow && active?.workflows.includes(requestedWorkflow) ? requestedWorkflow : active?.workflows.find((item) => workflows.includes(item)) ?? workflows[0] ?? "";
  const controls = controlsFor(active?.id ?? "");
  const [prompt, setPrompt] = useState("");
  const [negative, setNegative] = useState("");
  const [aspect, setAspect] = useState(controls.aspects?.[0] ?? "");
  const [resolution, setResolution] = useState(controls.resolutions?.[0] ?? "");
  const [quality, setQuality] = useState(controls.qualities?.[0] ?? "");
  const [speed, setSpeed] = useState(controls.speeds?.[0] ?? "");
  const [batch, setBatch] = useState(controls.batches?.[0] ?? 1);
  const [format, setFormat] = useState(controls.formats?.[0] ?? "");
  const [reasoning, setReasoning] = useState(controls.reasoning?.[0] ?? "");
  const [enhance, setEnhance] = useState(false);
  const [layout, setLayout] = useState<"squares" | "masonry">("squares");
  const [splitByDate, setSplitByDate] = useState(false);
  const [cardSize, setCardSize] = useState(220);
  const [filterOpen, setFilterOpen] = useState(false);
  const [modelsOpen, setModelsOpen] = useState(false);
  const [note, setNote] = useState("");
  const [draftsOpen, setDraftsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [referenceName, setReferenceName] = useState("");
  const [characters, setCharacters] = useState<SoulCharacter[]>([]);
  const [selectedCharacterId, setSelectedCharacterId] = useState("");
  const [charactersOpen, setCharactersOpen] = useState(false);
  const [characterQuery, setCharacterQuery] = useState("");
  const [curated, setCurated] = useState<CatalogStyle[]>([]);
  const [savedStyles, setSavedStyles] = useState<SavedPicture[]>([]);
  const [selectedStyleId, setSelectedStyleId] = useState("");
  const [stylesOpen, setStylesOpen] = useState(false);
  const [styleTab, setStyleTab] = useState<"curated" | "saved">("curated");
  const [styleQuery, setStyleQuery] = useState("");
  const [styleNote, setStyleNote] = useState("");
  const [stylesLoading, setStylesLoading] = useState(false);
  const [styleName, setStyleName] = useState("");
  const [buildingStyle, setBuildingStyle] = useState(false);
  const [pendingStyle, setPendingStyle] = useState<File | null>(null);
  const stylePictureId = useId();
  const promptField = useRef<HTMLTextAreaElement>(null);
  const toolScroll = useRef<HTMLDivElement>(null);
  const [moreTools, setMoreTools] = useState(false);
  const modelButton = useRef<HTMLButtonElement>(null);
  const [modelPlace, setModelPlace] = useState({ bottom: 0, left: 0 });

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
    setCharacters(readCharacters());
    setSavedStyles(readSaved(STYLE_KEY));
  }, []);

  useEffect(() => {
    if (!charactersOpen) return;
    setCharacters(readCharacters());
  }, [charactersOpen]);

  useEffect(() => {
    const field = promptField.current;
    if (!field) return;
    field.style.height = "0px";
    field.style.height = `${field.scrollHeight}px`;
  }, [prompt]);

  useLayoutEffect(() => {
    const row = toolScroll.current;
    if (!row) return;
    const update = () => {
      const next = row.scrollWidth - row.clientWidth - row.scrollLeft > 8;
      setMoreTools((current) => (current === next ? current : next));
    };
    update();
    row.addEventListener("scroll", update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(row);
    const mutations = new MutationObserver(update);
    mutations.observe(row, { childList: true, subtree: true, characterData: true });
    return () => {
      row.removeEventListener("scroll", update);
      resize.disconnect();
      mutations.disconnect();
    };
  }, []);

  function showMoreTools() {
    const row = toolScroll.current;
    if (!row) return;
    row.scrollBy({ left: Math.max(120, Math.round(row.clientWidth * 0.6)), behavior: "smooth" });
  }

  useEffect(() => {
    const row = toolScroll.current;
    if (!row) return;
    const onWheel = (event: WheelEvent) => {
      if (row.scrollWidth <= row.clientWidth) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      row.scrollLeft += event.deltaY;
      event.preventDefault();
    };
    row.addEventListener("wheel", onWheel, { passive: false });
    return () => row.removeEventListener("wheel", onWheel);
  }, []);

  useEffect(() => {
    if (!modelsOpen) return;
    const row = toolScroll.current;
    if (!row) return;
    const close = () => setModelsOpen(false);
    row.addEventListener("scroll", close);
    return () => row.removeEventListener("scroll", close);
  }, [modelsOpen]);

  useEffect(() => {
    if (!charactersOpen && !stylesOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setCharactersOpen(false);
      setStylesOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [charactersOpen, stylesOpen]);

  const styleFamily = active?.id === "soul-2" ? "soul-2" : active?.id === "soul-standard" ? "soul" : null;

  useEffect(() => {
    if (!styleFamily) {
      setCurated([]);
      setSelectedStyleId("");
      return;
    }
    let cancel = false;
    setStylesLoading(true);
    setStyleNote("");
    void fetch(`/api/studio/styles?family=${styleFamily}`)
      .then(async (response) => {
        const body = (await response.json().catch(() => null)) as { styles?: unknown; message?: unknown } | null;
        if (cancel) return;
        const styles = Array.isArray(body?.styles) ? body.styles.flatMap(readCatalogStyle) : [];
        if (!response.ok) {
          setCurated([]);
          setStyleNote("Curated styles could not be loaded. Nothing was changed.");
          return;
        }
        setCurated(styles);
        setStyleNote(typeof body?.message === "string" ? body.message : "");
        setSelectedStyleId((current) => {
          if (current && styles.some((item) => item.id === current)) return current;
          return styles.find((item) => item.name.toLowerCase() === "general")?.id ?? "";
        });
      })
      .catch(() => {
        if (cancel) return;
        setCurated([]);
        setStyleNote("Curated styles could not be loaded. Nothing was changed.");
      })
      .finally(() => {
        if (!cancel) setStylesLoading(false);
      });
    return () => {
      cancel = true;
    };
  }, [styleFamily]);

  useEffect(() => {
    setAspect(controls.aspects?.[0] ?? "");
    setResolution(controls.resolutions?.[0] ?? "");
    setQuality(controls.qualities?.[0] ?? "");
    setSpeed(controls.speeds?.[0] ?? "");
    setBatch(controls.batches?.[0] ?? 1);
    setFormat(controls.formats?.[0] ?? "");
    setReasoning(controls.reasoning?.[0] ?? "");
    setEnhance(false);
    setReferenceName("");
    setStyleNote("");
  }, [active?.id, controls]);

  function chooseModel(id: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("model", id);
    const next = findModel(id);
    const nextWorkflow = next?.workflows.find((item) => workflows.includes(item));
    if (nextWorkflow) params.set("workflow", workflowSlug(nextWorkflow));
    window.localStorage.setItem(MODEL_STORAGE_KEY, id);
    applyModelTheme(id);
    window.dispatchEvent(new Event("pulse-model"));
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    setModelsOpen(false);
  }

  function chooseWorkflow(label: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("workflow", workflowSlug(label));
    if (active && !active.workflows.includes(label)) {
      const match = models.find((item) => item.workflows.includes(label));
      if (match) params.set("model", match.id);
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  async function generate() {
    if (!active || desk.canvas !== "image") return;
    if (prompt.trim().length === 0) {
      setNote("Write a prompt first. Nothing was queued.");
      return;
    }
    const character = characters.find((item) => item.id === selectedCharacterId) ?? null;
    if (workflow === "Character reference" && !character) {
      setCharactersOpen(true);
      setNote("Choose a character first. Nothing was queued.");
      return;
    }
    if (!price || price.status !== "ready") {
      setNote("That combination does not have a listed price. Nothing was queued.");
      return;
    }
    setBusy(true);
    try {
      const queued = await onGenerate(prompt.trim(), active.id, { workflow, resolution, quality, aspect, batch });
      if (!queued) return;
      const referenced = character ? ` Referenced ${character.name}. The picture stays in this browser.` : "";
      const style = [...curated, ...savedStyles].find((item) => item.id === selectedStyleId) ?? null;
      const styled = style ? ` Style “${style.name}” stays on this page until a live call is connected.` : "";
      setNote(`Queued on the mock worker. No live model was called.${referenced}${styled} A person approves a post before it can be scheduled or published.`);
    } finally {
      setBusy(false);
    }
  }

  const selectedCharacter = characters.find((item) => item.id === selectedCharacterId) ?? null;
  const selectedStyle = [...curated, ...savedStyles].find((item) => item.id === selectedStyleId) ?? null;

  async function addStyle(file: File | undefined) {
    const name = styleName.trim().slice(0, 40);
    if (!name) {
      setStyleNote("Enter a moodboard name.");
      return;
    }
    if (!file) {
      setStyleNote("Choose a picture for this moodboard.");
      return;
    }
    if (savedStyles.length >= 12) {
      setStyleNote("Remove a saved moodboard before adding another. Nothing was uploaded.");
      return;
    }
    const image = await characterImage(file);
    if (!image) {
      setStyleNote("Use a smaller JPEG, PNG, or WebP. Nothing was uploaded.");
      return;
    }
    const stored = await keepAccountFile(brandId, file);
    if (!stored.ok) {
      setStyleNote(stored.message);
      return;
    }
    const next = [...savedStyles, { id: crypto.randomUUID(), name, image }];
    setSavedStyles(next);
    writeSaved(STYLE_KEY, next);
    setSelectedStyleId(next[next.length - 1]?.id ?? "");
    setStyleName("");
    setPendingStyle(null);
    setBuildingStyle(false);
    setStyleTab("saved");
    setStyleNote(`${name} is saved for this account.`);
  }

  function removeStyle(id: string) {
    const next = savedStyles.filter((item) => item.id !== id);
    setSavedStyles(next);
    writeSaved(STYLE_KEY, next);
    if (selectedStyleId === id) setSelectedStyleId("");
  }

  async function downloadImage(card: StudioCard) {
    if (!card.resultUrl) return;
    const filename = `${card.prompt.trim().slice(0, 40).replace(/[^\w.-]+/g, "-") || "image"}.jpg`;
    try {
      const response = await fetch(card.resultUrl);
      if (!response.ok) throw new Error("download failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setNote("This image could not be downloaded from here.");
    }
  }

  function useAsReference(card: StudioCard) {
    if (!card.resultUrl) return;
    const name = card.prompt.trim().slice(0, 40) || "Reference";
    setReferenceName(name);
    setNote(`${name} is the reference for the next image. It stays on this page and is not uploaded.`);
  }

  async function useAsCharacter(card: StudioCard) {
    if (!card.resultUrl) return;
    if (characters.length >= 8) {
      setNote("Remove a character before adding another. Nothing was saved.");
      return;
    }
    try {
      const response = await fetch(card.resultUrl);
      if (!response.ok) throw new Error("picture unavailable");
      const blob = await response.blob();
      const file = new File([blob], "character.jpg", { type: blob.type || "image/jpeg" });
      const image = await characterImage(file);
      if (!image) {
        setNote("This picture is too large to save as a character.");
        return;
      }
      const stored = await keepAccountFile(brandId, file);
      if (!stored.ok) {
        setNote(stored.message);
        return;
      }
      const name = card.prompt.trim().slice(0, 40) || "Character";
      const next = [...characters, { id: crypto.randomUUID(), name, image, family: "" }];
      setCharacters(next);
      writeCharacters(next);
      setSelectedCharacterId(next[next.length - 1]?.id ?? "");
      setNote(`${name} is saved for this account. Live character training stays off.`);
    } catch {
      setNote("This picture could not be saved as a character. Nothing was uploaded.");
    }
  }

  function useInVideo(card: StudioCard) {
    if (!card.resultUrl) return;
    window.sessionStorage.setItem(
      VIDEO_STILL_KEY,
      JSON.stringify({ name: card.prompt.trim().slice(0, 40) || "Still", url: card.resultUrl }),
    );
    router.push("/app/studio/video");
  }

  function removeCharacter(id: string) {
    const next = characters.filter((item) => item.id !== id);
    setCharacters(next);
    writeCharacters(next);
    if (selectedCharacterId === id) setSelectedCharacterId("");
  }

  const imageJobs = jobs.filter((job) => job.kind === "image");
  const groups = splitByDate ? groupCards(imageJobs) : [{ label: "", cards: imageJobs }];
  const price = active ? imageCreditQuote({ modelId: active.id, resolution, quality, batch }) : null;

  return (
    <section className="studio-stage">
      <h1 className="pulse-visually-hidden">{desk.label}</h1>
      <header className={desk.id === "image" ? "studio-top is-split" : "studio-top"}>
        {desk.id === "image" ? (
          <nav aria-label="Image" className="studio-desks">
            <a aria-current="page" href="/app/studio/image">
              Create image
            </a>
            <a href="/app/studio/edit">Edit image</a>
            <a href="/app/studio/character">Create character</a>
          </nav>
        ) : null}
        <div className="studio-top-actions">
          <button aria-label="Drafts" className="studio-icon" onClick={() => setDraftsOpen(true)} type="button">
            <DraftsIcon />
          </button>
          <button
            aria-expanded={filterOpen}
            aria-label="Filter"
            className="studio-icon"
            onClick={() => setFilterOpen((open) => !open)}
            type="button"
          >
            <FilterIcon />
          </button>
          {filterOpen ? (
            <div className="studio-filter">
              <LiquidGlass aberration={14} bevelDepth={28} contentClassName="studio-filter-body" frost={0.45} radius={22} scale={40} tint={0.62}>
                <fieldset>
                  <legend>Layout</legend>
                  <label>
                    <input checked={layout === "squares"} name="layout" onChange={() => setLayout("squares")} type="radio" />
                    Squares
                  </label>
                  <label>
                    <input checked={layout === "masonry"} name="layout" onChange={() => setLayout("masonry")} type="radio" />
                    Masonry
                  </label>
                </fieldset>
                <label className="studio-check">
                  <input checked={splitByDate} onChange={(event) => setSplitByDate(event.target.checked)} type="checkbox" />
                  Split by date
                </label>
                <label className="studio-size">
                  Card size
                  <input
                    max={320}
                    min={160}
                    onChange={(event) => setCardSize(Number(event.target.value))}
                    style={{ ["--size" as string]: `${((cardSize - 160) / 160) * 100}%` }}
                    type="range"
                    value={cardSize}
                  />
                </label>
              </LiquidGlass>
            </div>
          ) : null}
        </div>
      </header>
      <div className="studio-board" style={{ ["--card" as string]: `${cardSize}px` }}>
        {desk.canvas === "later" ? (
          <p className="studio-later">
            The video canvas is next. {active ? `${active.name} stays in the address for ${workflow.toLowerCase()}.` : "Pick a model to keep it in the address."}{" "}
            Live video calls stay off. A person approves a post before it can be scheduled or published.
          </p>
        ) : null}
        {!jobsReady ? <p className="studio-later">Generation storage is not available until the reviewed migration is applied.</p> : null}
        {imageJobs.length === 0 ? (
          <div aria-label="No images yet" className="studio-squares">
            {Array.from({ length: 12 }, (_, index) => (
              <div className="studio-card studio-slot" key={index} />
            ))}
          </div>
        ) : (
          groups.map((group) => (
            <section key={group.label || "all"}>
              {group.label ? <h2>{group.label}</h2> : null}
              <div className={layout === "masonry" ? "studio-masonry" : "studio-squares"}>
                {group.cards.map((card) => (
                  <article className="studio-card" key={card.id}>
                    {card.resultUrl ? <img alt={card.prompt} src={card.resultUrl} /> : <div className="studio-card-empty">{card.status}</div>}
                    {card.resultUrl ? (
                      <div className="studio-card-actions">
                        <button aria-label="Download" onClick={() => void downloadImage(card)} type="button">
                          <DownloadIcon />
                        </button>
                        <button aria-label="Use as reference" onClick={() => useAsReference(card)} type="button">
                          <ReferenceIcon />
                        </button>
                        <button aria-label="Use as character" onClick={() => void useAsCharacter(card)} type="button">
                          <CharacterIcon />
                        </button>
                        <button aria-label="Use in a video" onClick={() => useInVideo(card)} type="button">
                          <VideoIcon />
                        </button>
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
      <form
        className="studio-dock"
        onSubmit={(event) => {
          event.preventDefault();
          void generate();
        }}
      >
        {charactersOpen && controls.character ? (
          <section aria-label="Choose a character" className="studio-picker">
            <div className="studio-picker-head">
              <div>
                <h2>Choose a character</h2>
                <p>Saved characters show here. Pick one to use as a reference.</p>
              </div>
              <button aria-label="Close characters" className="studio-icon" onClick={() => setCharactersOpen(false)} type="button">
                <CloseIcon />
              </button>
            </div>
            <a className="studio-picker-action" href="/app/studio/character">
              Create character
            </a>
            <div className="studio-picker-bar">
              <input
                aria-label="Search characters"
                className="studio-picker-search"
                onChange={(event) => setCharacterQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.preventDefault();
                }}
                placeholder="Search"
                type="search"
                value={characterQuery}
              />
            </div>
            <ul className="studio-picker-grid">
              {characters
                .filter((item) => item.name.toLowerCase().includes(characterQuery.trim().toLowerCase()))
                .map((item) => (
                  <li key={item.id}>
                    <button
                      aria-pressed={item.id === selectedCharacterId}
                      className="studio-picker-card"
                      data-shape="portrait"
                      onClick={() => {
                        setSelectedCharacterId(item.id);
                        setCharactersOpen(false);
                      }}
                      type="button"
                    >
                      <span>
                        <img alt="" src={item.image} />
                        {item.id === selectedCharacterId ? <span className="studio-picker-check">✓</span> : null}
                      </span>
                      {item.name}
                    </button>
                    <button aria-label={`Remove ${item.name}`} className="studio-picker-remove" onClick={() => removeCharacter(item.id)} type="button">
                      Remove
                    </button>
                  </li>
                ))}
            </ul>
            {characters.length === 0 ? <p>No characters yet. Create one, then it shows here as a reference.</p> : null}
          </section>
        ) : null}
        {stylesOpen && controls.style ? (
          <section aria-label="Choose a moodboard" className="studio-picker">
            <div className="studio-picker-head">
              <div>
                <h2>Choose a moodboard</h2>
                <p>
                  {controls.style === "fixed"
                    ? "This model uses a fixed style."
                    : "Pick a curated look, or save a picture in this browser. A saved picture is not uploaded."}
                </p>
              </div>
              <button aria-label="Close moodboards" className="studio-icon" onClick={() => setStylesOpen(false)} type="button">
                <CloseIcon />
              </button>
            </div>
            {controls.style === "general" ? (
              <button className="studio-picker-action" onClick={() => setBuildingStyle(true)} type="button">
                Build a moodboard
              </button>
            ) : null}
            {controls.style === "general" ? (
              <>
                <div className="studio-picker-bar">
                  <div className="studio-picker-tabs" role="group" aria-label="Moodboard group">
                    <button aria-pressed={styleTab === "curated"} onClick={() => setStyleTab("curated")} type="button">
                      Curated
                    </button>
                    <button aria-pressed={styleTab === "saved"} onClick={() => setStyleTab("saved")} type="button">
                      Saved here
                    </button>
                  </div>
                  <input
                    aria-label="Search moodboards"
                    className="studio-picker-search"
                    onChange={(event) => setStyleQuery(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") event.preventDefault();
                    }}
                    placeholder="Search"
                    type="search"
                    value={styleQuery}
                  />
                </div>
                {styleTab === "curated" && stylesLoading ? <p>Loading curated styles.</p> : null}
                {styleTab === "curated" && !stylesLoading && styleNote ? <p>{styleNote}</p> : null}
                <ul className="studio-picker-grid">
                  {(styleTab === "curated" ? curated : savedStyles)
                    .filter((item) => item.name.toLowerCase().includes(styleQuery.trim().toLowerCase()))
                    .map((item) => (
                      <li key={item.id}>
                        <button
                          aria-pressed={item.id === selectedStyleId}
                          className="studio-picker-card"
                          onClick={() => {
                            setSelectedStyleId(item.id);
                            setStylesOpen(false);
                          }}
                          type="button"
                        >
                          <span>
                            <img alt="" src={item.image} />
                            {item.id === selectedStyleId ? <span className="studio-picker-check">✓</span> : null}
                          </span>
                          {item.name}
                        </button>
                        {styleTab === "saved" ? (
                          <button aria-label={`Remove ${item.name}`} className="studio-picker-remove" onClick={() => removeStyle(item.id)} type="button">
                            Remove
                          </button>
                        ) : null}
                      </li>
                    ))}
                </ul>
                {buildingStyle ? (
                  <div className="studio-picker-form">
                    <label>
                      Name
                      <input maxLength={40} onChange={(event) => setStyleName(event.target.value)} value={styleName} />
                    </label>
                    <label className="studio-chip" htmlFor={stylePictureId}>
                      {pendingStyle ? pendingStyle.name : "Add picture"}
                    </label>
                    <input
                      accept="image/jpeg,image/png,image/webp"
                      className="studio-file"
                      id={stylePictureId}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (!file) return;
                        if (!styleName.trim()) {
                          setPendingStyle(file);
                          setStyleNote("Enter a moodboard name, then save it.");
                          return;
                        }
                        void addStyle(file);
                      }}
                      onClick={(event) => event.stopPropagation()}
                      type="file"
                    />
                    {pendingStyle && styleName.trim() ? (
                      <button className="studio-chip" onClick={() => void addStyle(pendingStyle)} type="button">
                        Save moodboard
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </>
            ) : null}
          </section>
        ) : null}
        <div className="studio-prompt-row">
          <label className="pulse-visually-hidden" htmlFor="studio-prompt">
            Prompt
          </label>
          <textarea
            id="studio-prompt"
            onChange={(event) => setPrompt(event.target.value)}
            placeholder={desk.canvas === "image" ? "Describe the scene you imagine" : "Video prompts open with the video canvas"}
            ref={promptField}
            rows={1}
            value={prompt}
          />
        </div>
        {controls.negative ? (
          <input
            aria-label="Negative prompt"
            className="studio-negative"
            onChange={(event) => setNegative(event.target.value)}
            placeholder="Leave out"
            value={negative}
          />
        ) : null}
        <div className="studio-tools">
          <div className="studio-tool-line">
          <div className="studio-tool-scroll" ref={toolScroll}>
          <div className="studio-workflows" role="group" aria-label="Workflow">
            {workflows.map((item) => (
              <button aria-pressed={item === workflow} key={item} onClick={() => chooseWorkflow(item)} type="button">
                {item}
              </button>
            ))}
          </div>
          <div className="studio-model">
            <button
              aria-expanded={modelsOpen}
              onClick={() => {
                const box = modelButton.current?.getBoundingClientRect();
                if (!box) return;
                setModelPlace({
                  bottom: Math.max(8, window.innerHeight - box.top + 6),
                  left: Math.min(Math.max(8, box.left), window.innerWidth - 248),
                });
                setModelsOpen((open) => !open);
              }}
              ref={modelButton}
              type="button"
            >
              {active?.name ?? "Choose a model"}
            </button>
            {modelsOpen
              ? createPortal(
                  <ul className="studio-model-menu" style={{ bottom: modelPlace.bottom, left: modelPlace.left }}>
                    {models.map((item) => (
                      <li key={item.id}>
                        <button aria-pressed={item.id === active?.id} onClick={() => chooseModel(item.id)} type="button">
                          {item.name}
                        </button>
                      </li>
                    ))}
                  </ul>,
                  document.body,
                )
              : null}
          </div>
          {controls.aspects ? <ChipSelect label="Aspect ratio" onChange={setAspect} options={controls.aspects} value={aspect} /> : null}
          {controls.resolutions ? <ChipSelect label="Resolution" onChange={setResolution} options={controls.resolutions} value={resolution} /> : null}
          {controls.lockedResolution ? <span className="studio-chip">Resolution {controls.lockedResolution}</span> : null}
          {controls.qualities ? <ChipSelect label="Quality" onChange={setQuality} options={controls.qualities} value={quality} /> : null}
          {controls.speeds ? <ChipSelect label="Rendering speed" onChange={setSpeed} options={controls.speeds} value={speed} /> : null}
          {controls.formats ? <ChipSelect label="Format" onChange={setFormat} options={controls.formats} value={format} /> : null}
          {controls.reasoning ? (
            <ChipSelect
              label="Prompt reasoning"
              onChange={setReasoning}
              options={workflow === "Image edit" ? controls.reasoning.filter((item) => item === "direct") : controls.reasoning}
              value={workflow === "Image edit" ? "direct" : reasoning}
            />
          ) : null}
          {controls.enhance ? (
            <button aria-pressed={enhance} className="studio-chip" onClick={() => setEnhance((value) => !value)} type="button">
              Enhance {enhance ? "on" : "off"}
            </button>
          ) : null}
          {controls.batches ? (
            <div aria-label="Count" className="studio-stepper" role="group">
              <button
                aria-label="Fewer images"
                onClick={() => {
                  const least = controls.batches?.[0] ?? 1;
                  setBatch((current) => Math.max(least, current - 1));
                }}
                type="button"
              >
                −
              </button>
              <span>
                {batch}/{controls.batches[controls.batches.length - 1]}
              </span>
              <button
                aria-label="More images"
                onClick={() => {
                  const most = controls.batches?.[controls.batches.length - 1] ?? batch;
                  setBatch((current) => Math.min(most, current + 1));
                }}
                type="button"
              >
                +
              </button>
            </div>
          ) : null}
          {desk.id === "image-edit" ? (
            <>
              <label className="studio-chip" htmlFor="studio-reference">
                {referenceName || "Reference"}
              </label>
              <input
                accept="image/jpeg,image/png,image/webp"
                className="studio-file"
                id="studio-reference"
                onChange={(event) => setReferenceName(event.target.files?.[0]?.name ?? "")}
                onClick={(event) => event.stopPropagation()}
                type="file"
              />
            </>
          ) : null}
          </div>
          {moreTools ? (
            <button aria-label="Show more options" className="studio-tool-more" onClick={showMoreTools} type="button">
              ›
            </button>
          ) : null}
          </div>
          <div className="studio-generate">
            {controls.character ? (
              <button
                aria-expanded={charactersOpen}
                aria-pressed={Boolean(selectedCharacter)}
                className={selectedCharacter ? "studio-pick studio-pick-photo" : "studio-pick studio-pick-photo is-plain"}
                onClick={() => {
                  setStylesOpen(false);
                  setModelsOpen(false);
                  setCharactersOpen((open) => !open);
                }}
                type="button"
              >
                <span className="studio-pick-photo-frame">
                  {selectedCharacter ? <img alt="" src={selectedCharacter.image} /> : <span className="studio-pick-mark">+</span>}
                  <span className="studio-pick-caption">{selectedCharacter?.name ?? "Character"}</span>
                </span>
              </button>
            ) : null}
            {controls.style ? (
              <button
                aria-expanded={stylesOpen}
                aria-pressed={Boolean(selectedStyle && selectedStyle.name.toLowerCase() !== "general")}
                className={selectedStyle ? "studio-pick studio-pick-photo" : "studio-pick"}
                onClick={() => {
                  setCharactersOpen(false);
                  setModelsOpen(false);
                  setStylesOpen((open) => !open);
                }}
                type="button"
              >
                {selectedStyle ? (
                  <span className="studio-pick-photo-frame">
                    <img alt="" src={selectedStyle.image} />
                    <span aria-label="Change" className="studio-pick-change" role="img">
                      <PencilIcon />
                    </span>
                    <span className="studio-pick-caption">{selectedStyle.name}</span>
                  </span>
                ) : (
                  <>
                    <span className="studio-pick-frame">Aa</span>
                    {controls.style === "fixed" ? "Fixed" : "General"}
                  </>
                )}
              </button>
            ) : null}
            <Button disabled={busy || desk.canvas !== "image" || !active} type="submit">
              {desk.canvas === "image" ? (
                <span className="studio-generate-copy">
                  <strong>Generate</strong>
                  <small>{price?.status === "ready" ? `${price.credits} credits` : "cost not listed"}</small>
                </span>
              ) : (
                "Video is next"
              )}
            </Button>
          </div>
        </div>
        <p>
          {active ? `${active.name} · ${workflow}` : "No model on this desk"}. Credits available {credits}, held {reserved}.
          {referenceName ? ` Reference “${referenceName}” stays on this page and is not uploaded.` : ""}{" "}
          {controls.references ? `This model accepts up to ${controls.references} reference images when a live call is connected.` : ""}{" "}
          Live model calls stay off. A person approves a post before it can be scheduled or published.
          {notice ? ` ${notice}` : ""}
          {note ? ` ${note}` : ""}
        </p>
      </form>
      <Dialog onClose={() => setDraftsOpen(false)} open={draftsOpen} title="Ideas and drafts">
        {drafts}
      </Dialog>
    </section>
  );
}

type SoulCharacter = { id: string; name: string; image: string; family: string };
type SavedPicture = { id: string; name: string; image: string };
type CatalogStyle = { id: string; name: string; description: string; image: string };

const CHARACTER_KEY = "pulse-characters";
const STYLE_KEY = "pulse-moodboards";

function readCharacters() {
  return readSaved(CHARACTER_KEY, true).slice(0, 8);
}

function readSaved(key: string, withFamily = false): Array<SavedPicture & { family: string }> {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) ?? "[]") as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const record = item as Record<string, unknown>;
      if (typeof record.id !== "string" || typeof record.name !== "string" || typeof record.image !== "string") return [];
      if (!record.image.startsWith("data:image/jpeg;base64,") || record.image.length > 20000) return [];
      const name = record.name.trim().slice(0, 40);
      if (!name) return [];
      const family = withFamily && typeof record.family === "string" ? record.family.slice(0, 40) : "";
      return [{ id: record.id, name, image: record.image, family }];
    });
  } catch {
    return [];
  }
}

function writeSaved(key: string, items: Array<{ id: string; name: string; image: string; family?: string }>) {
  const limit = key === CHARACTER_KEY ? 8 : 12;
  window.localStorage.setItem(key, JSON.stringify(items.slice(0, limit)));
}

function readCatalogStyle(item: unknown): CatalogStyle[] {
  if (!item || typeof item !== "object") return [];
  const record = item as Record<string, unknown>;
  if (typeof record.id !== "string" || typeof record.name !== "string" || typeof record.image !== "string") return [];
  if (!record.image.startsWith("https://")) return [];
  const name = record.name.trim().slice(0, 80);
  if (!name) return [];
  const description = typeof record.description === "string" ? record.description.slice(0, 180) : "";
  return [{ id: record.id, name, description, image: record.image }];
}

async function keepAccountFile(brandId: string, file: File) {
  if (!brandId) return { ok: false as const, message: "Save a brand before this picture can be stored." };
  try {
    await storeGenerationFile(brandId, file, "image");
    return { ok: true as const };
  } catch (error) {
    return { ok: false as const, message: error instanceof Error ? error.message : "The picture was not stored." };
  }
}

function writeCharacters(items: SoulCharacter[]) {
  window.localStorage.setItem(CHARACTER_KEY, JSON.stringify(items.slice(0, 8)));
}

async function characterImage(file: File) {
  try {
    const bitmap = await createImageBitmap(file);
    const size = 160;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) return null;
    const scale = Math.max(size / bitmap.width, size / bitmap.height);
    const width = bitmap.width * scale;
    const height = bitmap.height * scale;
    context.drawImage(bitmap, (size - width) / 2, (size - height) / 2, width, height);
    bitmap.close();
    const data = canvas.toDataURL("image/jpeg", 0.72);
    if (!data.startsWith("data:image/jpeg;base64,") || data.length > 20000) return null;
    return data;
  } catch {
    return null;
  }
}

function CloseIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
    </svg>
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

function FilterIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M2.5 3.5h11l-4.2 5.1v3.6L6.7 13.5V8.6L2.5 3.5Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
    </svg>
  );
}

export function ChipSelect({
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
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState({ top: 0, left: 0, maxHeight: 240 });

  function toggle() {
    setOpen((current) => {
      if (current) return false;
      const box = root.current?.getBoundingClientRect();
      if (!box) return false;
      const width = Math.max(148, box.width);
      const left = Math.min(Math.max(8, box.left), window.innerWidth - width - 8);
      const top = box.bottom + 8;
      const maxHeight = Math.max(120, Math.min(240, window.innerHeight - top - 12));
      setPlace({ top, left, maxHeight });
      return true;
    });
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
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="studio-chip-select" ref={root}>
      <button aria-controls={listId} aria-expanded={open} aria-haspopup="listbox" aria-label={label} onClick={toggle} type="button">
        <span className="studio-chip-value">
          <FrameMark ratio={value} />
          {value}
        </span>
        <CaretIcon />
      </button>
      {open
        ? createPortal(
            <div className="studio-chip-menu" ref={menu} style={{ top: place.top, left: place.left }}>
              <LiquidGlass aberration={14} bevelDepth={28} frost={0.45} radius={18} scale={40} tint={0.62}>
                <ul aria-label={label} id={listId} role="listbox" style={{ maxHeight: place.maxHeight }}>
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
                </ul>
              </LiquidGlass>
            </div>,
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

function DownloadIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M8 2.5v7M5.5 7.5 8 10l2.5-2.5M3.5 12.5h9" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
    </svg>
  );
}

function ReferenceIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <rect height="8" rx="1.5" stroke="currentColor" strokeWidth="1.5" width="8" x="2.5" y="5.5" />
      <path d="M6 5.5V4.2A1.2 1.2 0 0 1 7.2 3h4.6A1.2 1.2 0 0 1 13 4.2v5.1a1.2 1.2 0 0 1-1.2 1.2H10.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function CharacterIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <circle cx="8" cy="5.5" r="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3.8 12.5c.6-2 2.2-3 4.2-3s3.6 1 4.2 3" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
    </svg>
  );
}

function VideoIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <rect height="9" rx="1.5" stroke="currentColor" strokeWidth="1.5" width="10" x="2" y="3.5" />
      <path d="M7 6.2v3.6L9.6 8 7 6.2Z" fill="currentColor" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="10" viewBox="0 0 12 12" width="10">
      <path d="M7.2 2.2 9.8 4.8 4.4 10.2H1.8V7.6L7.2 2.2Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.2" />
    </svg>
  );
}

function CaretIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="12" viewBox="0 0 12 12" width="12">
      <path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
    </svg>
  );
}

function groupCards(cards: StudioCard[]) {
  const groups = new Map<string, StudioCard[]>();
  for (const card of cards) {
    const label = card.createdAt ? new Date(card.createdAt).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" }) : "Samples";
    const list = groups.get(label) ?? [];
    list.push(card);
    groups.set(label, list);
  }
  return [...groups.entries()].map(([label, grouped]) => ({ label, cards: grouped }));
}
