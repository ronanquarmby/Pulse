"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

import type { GenerationSettings } from "@/lib/generation-quote";
import { quoteGeneration } from "@/lib/generation-quote";
import { storeGenerationFiles } from "@/lib/store-generation-file";

import { ChipSelect } from "./image-studio";
import { closeStudioMenu, StudioMenu } from "./studio-menu";

const shots = [
  "/home/models/wan.jpg",
  "/home/models/kling.jpg",
  "/home/models/seedance.jpg",
  "/home/models/qwen.jpg",
  "/home/models/grok.jpg",
  "/home/models/chatgpt-image.jpg",
] as const;

const imageAspects = ["16:9", "9:16", "4:3", "3:4", "1:1", "3:2", "2:3"] as const;
const videoAspects = ["16:9", "4:3", "1:1", "3:4", "9:16", "21:9"] as const;
const imageResolutions = ["720p", "1080p"] as const;
const videoResolutions = ["480p", "720p"] as const;
const genres = ["Genre", "Epic", "Drama", "Noir", "Comedy", "Horror", "Action"] as const;
const eras = ["Era", "1960s", "1980s", "1990s", "2000s", "2020s"] as const;
const lights = ["Light", "Silhouette", "Practicals", "Window", "Overhead fall", "Contre jour", "Soft cross"] as const;
const paces = ["Pacing", "Chaotic", "Dynamic", "Calm", "Single shot"] as const;
const lenses = ["Lens", "Clean sharp", "Anamorphic", "Vintage anamorphic", "Warm vintage", "Halation vintage"] as const;
const cameras = ["Camera", "Modern", "35mm film", "8mm film", "DV camcorder"] as const;
const apertures = ["Aperture", "Wide open", "Moderate", "Deep focus"] as const;
const movements = [
  "Movement",
  "Static shot",
  "Dolly in",
  "Dolly out",
  "Pan left",
  "Pan right",
  "Tilt up",
  "Tilt down",
  "Crane up",
  "Crane down",
  "Pedestal up",
  "Pedestal down",
  "Truck left",
  "Truck right",
  "Slider left",
  "Slider right",
  "Arc left",
  "Arc right",
  "Side tracking",
  "Tracking",
  "Handheld",
  "Snorricam",
  "POV",
  "Rack focus",
  "Dolly zoom",
  "Crush zoom",
  "Slow zoom in",
  "Slow zoom out",
  "Whip pan",
  "Bullet time",
  "Drone orbit",
  "Aerial pullback",
  "Helicopter shot",
  "Robot arm",
] as const;
const palettes = [
  "Palette",
  "Static noon",
  "Twilight fable",
  "Back row kissing seats",
  "On the other side of the porthole",
  "The emerald ambush",
  "Highway standoff",
  "The faded fresco",
  "Oil ochre",
  "The mountain convent",
  "Ghost in the code",
  "Pink velvet",
  "Two days to the horizon",
  "Industrial fog",
  "Stairs go up",
  "Field post",
  "Home is the next gas station",
  "Glossy flesh",
  "The crimson ballet",
  "Neon rain at midnight",
  "The morning after rain",
  "The iron borough",
  "The ground",
  "The investigation",
  "Turquoise mirage",
  "A dream in color",
  "Breakfast on schedule",
  "Favela gold",
  "A hotel for one",
  "After dark",
  "Crimson vigi",
  "The neighbors saw everything",
  "The grey channel",
  "Mirage at noon",
  "Bubblegum boulevard",
  "Yellow room",
  "The earth keeps things reluctantly",
  "Tropic fever dream",
  "Bioluminescent night",
  "Don't turn it off I'm watching",
  "The silk curtain falls",
  "The butterfly",
  "Playtime",
  "Wallpaper romance",
  "Overtime",
  "The way home is longer",
  "Everyone speaks in whispers",
  "Runaway summer",
  "Amber wasteland",
  "The circus",
  "Gasoline sunset",
] as const;

type Mode = "image" | "video";
type Project = { id: string; name: string; prompt: string; mode: Mode };

const projectKey = "pulse-cinema-projects";
const omitted = new Set(["Genre", "Era", "Light", "Pacing", "Lens", "Camera", "Aperture", "Movement", "Palette"]);
const brandLine = "Save a brand before a job can be queued.";

export function CinemaStudio({
  brandId,
  credits,
  hasBrand,
  notice,
  onGenerate,
}: {
  brandId: string;
  credits: number;
  hasBrand: boolean;
  notice?: string;
  onGenerate?: (kind: "image" | "video", prompt: string, modelId: string, settings: GenerationSettings) => Promise<boolean>;
}) {
  const [mode, setMode] = useState<Mode>("video");
  const [prompt, setPrompt] = useState("");
  const [aspect, setAspect] = useState("16:9");
  const [resolution, setResolution] = useState("720p");
  const [batch, setBatch] = useState(1);
  const [duration, setDuration] = useState(5);
  const [audio, setAudio] = useState(true);
  const [genre, setGenre] = useState<string>("Genre");
  const [era, setEra] = useState<string>("Era");
  const [light, setLight] = useState<string>("Light");
  const [pace, setPace] = useState<string>("Pacing");
  const [lens, setLens] = useState<string>("Lens");
  const [camera, setCamera] = useState<string>("Camera");
  const [aperture, setAperture] = useState<string>("Aperture");
  const [movement, setMovement] = useState<string>("Movement");
  const [palette, setPalette] = useState<string>("Palette");
  const [dialog, setDialog] = useState<"references" | "film" | "camera" | "palette" | "light" | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [clipFiles, setClipFiles] = useState<File[]>([]);
  const [sounds, setSounds] = useState(0);
  const [storing, setStoring] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectName, setProjectName] = useState("");
  const [naming, setNaming] = useState(false);
  const [note, setNote] = useState("");
  const [stored, setStored] = useState(false);
  const [spot, setSpot] = useState(0);
  const nameRef = useRef<HTMLInputElement>(null);
  const quote =
    mode === "image"
      ? quoteGeneration("soul-cinema", { resolution, aspect, batch })
      : quoteGeneration("cinema-studio-4", { workflow: "Text to video", resolution, aspect, durationSeconds: duration, audio });
  const quoteLabel = quote.status === "ready" ? `${quote.credits} credits` : "cost not listed";
  const references = imageFiles.length + clipFiles.length + sounds;
  const hero = [shots[spot % shots.length], shots[(spot + 1) % shots.length], shots[(spot + 2) % shots.length]];

  useEffect(() => {
    setProjects(readProjects());
    setStored(true);
  }, []);

  useEffect(() => {
    if (!stored) return;
    window.localStorage.setItem(projectKey, JSON.stringify(projects));
  }, [projects, stored]);

  useEffect(() => {
    if (!dialog) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setDialog(null);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [dialog]);

  function switchMode(next: Mode) {
    setMode(next);
    setResolution("720p");
    setAspect("16:9");
    setNote("");
    if (next === "image") setBatch(1);
  }

  function addFiles(kind: "image" | "clip" | "sound", files: File[]) {
    const caps = { image: 30, clip: 10, sound: 10 };
    const current = { image: imageFiles.length, clip: clipFiles.length, sound: sounds };
    const room = Math.min(caps[kind] - current[kind], 50 - references, files.length);
    if (room <= 0) {
      setNote("The reference limit is 30 pictures, 10 clips, and 10 sounds, 50 in total. Nothing was added.");
      return;
    }
    const accepted = files.slice(0, room);
    if (kind === "image") setImageFiles((currentFiles) => [...currentFiles, ...accepted]);
    if (kind === "clip") setClipFiles((currentFiles) => [...currentFiles, ...accepted]);
    if (kind === "sound") setSounds((value) => value + room);
    setNote(kind === "sound" ? "Sound stays on this page. It is not stored with the job." : "Added. Pictures and clips are stored for the job when you generate.");
  }

  async function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const brief = [prompt.trim(), ...lookLines()].filter(Boolean).join(" ").slice(0, 5000);
    if (brief.length === 0) {
      setNote("Describe the scene first. Nothing was sent.");
      return;
    }
    if (quote.status !== "ready" || !onGenerate) {
      setNote(`${quoteLabel}. Nothing was sent.`);
      return;
    }
    const attachments = [
      ...imageFiles.map((file) => ({ role: "image" as const, file })),
      ...clipFiles.map((file) => ({ role: "clip" as const, file })),
    ];
    let media: GenerationSettings["media"];
    if (attachments.length > 0) {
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
    const soundNote = sounds > 0 ? "Sound stays on this page and is not stored. " : "";
    if (mode === "image") {
      const queued = await onGenerate("image", brief, "soul-cinema", { resolution, aspect, batch, media });
      if (!queued) return;
      setNote(`Queued a SOUL Cinema still for ${quoteLabel}. ${soundNote}Live calls stay off. A person approves a post before it can be scheduled or published.`);
      return;
    }
    const queued = await onGenerate("video", brief, "cinema-studio-4", {
      workflow: "Text to video",
      resolution,
      aspect,
      durationSeconds: duration,
      audio,
      media,
    });
    if (!queued) return;
    setNote(
      `Queued a Cinema Studio 4.0 clip for ${quoteLabel}. ${attachments.length > 0 ? "Pictures and clips are stored for this job and the link expires in 15 minutes. " : ""}${soundNote}Live calls stay off. A person approves a post before it can be scheduled or published.`,
    );
  }

  function lookLines() {
    if (mode === "image") return [];
    return [genre, era, light, pace, lens, camera, aperture, movement, palette].filter((item) => !omitted.has(item));
  }

  function saveProject() {
    const name = projectName.trim().slice(0, 40);
    if (!name) {
      setNote("Name the project first. Nothing was saved.");
      return;
    }
    setProjects((current) => [{ id: crypto.randomUUID(), name, prompt, mode }, ...current].slice(0, 12));
    setProjectName("");
    setNaming(false);
    setNote(`${name} is saved in this browser.`);
  }

  return (
    <section className="studio-stage cinema-stage">
      <h1 className="pulse-visually-hidden">Cinema Studio</h1>
      <StudioMenu>
        <p>Studio</p>
        <a href="/app/studio" onClick={closeStudioMenu}>
          Home
        </a>
        <p>Projects</p>
        <button
          onClick={() => {
            setNaming(true);
            closeStudioMenu();
            window.setTimeout(() => nameRef.current?.focus(), 0);
          }}
          type="button"
        >
          New project
        </button>
        <a href="/app/settings" onClick={closeStudioMenu}>
          Plans
        </a>
        <a href="/app/account" onClick={closeStudioMenu}>
          Account
        </a>
      </StudioMenu>
      <div className="cinema-main">
        <div className="cinema-hero" aria-label="Sample scenes">
          {hero.map((src, index) => (
            <button key={`${src}-${index}`} onClick={() => setSpot((value) => value + 1)} type="button">
              <img alt="" src={src ?? shots[0]} />
              <span>Sample</span>
            </button>
          ))}
        </div>
        <h2>Bring your stories to life</h2>
        <form className="cinema-composer" onSubmit={(event) => void prepare(event)}>
          <div className="cinema-kind" role="group" aria-label="Output">
            <button aria-pressed={mode === "image"} onClick={() => switchMode("image")} type="button">
              <ImageMark />
              Image
            </button>
            <button aria-pressed={mode === "video"} onClick={() => switchMode("video")} type="button">
              <VideoMark />
              Video
            </button>
          </div>
          <div className="cinema-panel">
            {mode === "video" ? (
              <div className="cinema-pills">
                <LookButton icon={<PlusMark />} label="References" onClick={() => setDialog("references")} value={`${references}/50`} />
                <LookButton icon={<FilmMark />} label="Film setup" onClick={() => setDialog("film")} value={firstSet(genre, era, pace)} />
                <LookButton icon={<CameraMark />} label="Camera" onClick={() => setDialog("camera")} value={firstSet(movement, camera, lens, aperture)} />
                <LookButton icon={<PaletteMark />} label="Color palette" onClick={() => setDialog("palette")} value={labelOf(palette)} />
                <LookButton icon={<LightMark />} label="Lighting" onClick={() => setDialog("light")} value={labelOf(light)} />
              </div>
            ) : null}
            <div className="cinema-row">
              <div className="cinema-stack">
                <input
                  aria-label="Scene"
                  maxLength={5000}
                  onChange={(event) => setPrompt(event.target.value)}
                  placeholder={mode === "image" ? "Describe what you want to create..." : "Describe your scene"}
                  value={prompt}
                />
                <div className="cinema-tools">
                  <strong>{mode === "image" ? "SOUL Cinema" : "Cinema Studio 4.0"}</strong>
                  <ChipSelect label="Resolution" onChange={setResolution} options={mode === "image" ? imageResolutions : videoResolutions} value={resolution} />
                  <ChipSelect label="Aspect ratio" onChange={setAspect} options={mode === "image" ? imageAspects : videoAspects} value={aspect} />
                  {mode === "image" ? (
                    <>
                      <button onClick={() => setBatch((value) => (value === 1 ? 4 : 1))} type="button">
                        {batch}/4
                      </button>
                      <button
                        onClick={() => setNote("A saved character reference is required before a person can be sent. None is saved on this account.")}
                        type="button"
                      >
                        Character
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="cinema-stepper" aria-label="Duration">
                        <button aria-label="Shorter clip" onClick={() => setDuration((value) => Math.max(4, value - 1))} type="button">
                          −
                        </button>
                        <span>{duration}s</span>
                        <button aria-label="Longer clip" onClick={() => setDuration((value) => Math.min(30, value + 1))} type="button">
                          +
                        </button>
                      </div>
                      <button aria-pressed={audio} onClick={() => setAudio((value) => !value)} type="button">
                        Sound {audio ? "on" : "off"}
                      </button>
                    </>
                  )}
                </div>
              </div>
              <button className="cinema-generate" disabled={storing} type="submit">
                {storing ? "Storing…" : "Generate"}
                <small>{quoteLabel}</small>
              </button>
            </div>
          </div>
        </form>
        {dialog === "references" ? (
          <Popup label="References" onClose={() => setDialog(null)}>
            <p>Add pictures, clips, or sound. Pictures and clips are stored for the job. Sound stays on this page. The limit is 30 pictures, 10 clips, 10 sounds, and 50 in total.</p>
            <div className="cinema-files">
              <FileCount accept="image/jpeg,image/png,image/webp" count={imageFiles.length} label="Pictures" max={30} onAdd={(files) => addFiles("image", files)} />
              <FileCount accept="video/mp4,video/quicktime,video/webm" count={clipFiles.length} label="Clips" max={10} onAdd={(files) => addFiles("clip", files)} />
              <FileCount accept="audio/mpeg,audio/wav,audio/mp4" count={sounds} label="Sound" max={10} onAdd={(files) => addFiles("sound", files)} />
            </div>
          </Popup>
        ) : null}
        {dialog === "film" ? (
          <Popup
            label="Film setup"
            onClose={() => setDialog(null)}
            onReset={() => {
              setGenre("Genre");
              setEra("Era");
              setPace("Pacing");
            }}
          >
            <ChoiceGroup empty="Genre" label="Genre" onPick={setGenre} options={genres} value={genre} />
            <ChoiceGroup empty="Era" label="Era" onPick={setEra} options={eras} value={era} />
            <ChoiceGroup empty="Pacing" label="Pacing" onPick={setPace} options={paces} value={pace} />
          </Popup>
        ) : null}
        {dialog === "camera" ? (
          <CameraPopup
            aperture={aperture}
            camera={camera}
            lens={lens}
            movement={movement}
            onAperture={setAperture}
            onCamera={setCamera}
            onClose={() => setDialog(null)}
            onLens={setLens}
            onMovement={setMovement}
            onReset={() => {
              setLens("Lens");
              setCamera("Camera");
              setAperture("Aperture");
              setMovement("Movement");
            }}
          />
        ) : null}
        {dialog === "palette" ? (
          <Popup label="Color palette" onClose={() => setDialog(null)} onReset={() => setPalette("Palette")}>
            <ChoiceGroup empty="Palette" label="Palette" onPick={setPalette} options={palettes} value={palette} />
          </Popup>
        ) : null}
        {dialog === "light" ? (
          <Popup label="Lighting" onClose={() => setDialog(null)} onReset={() => setLight("Light")}>
            <ChoiceGroup empty="Light" label="Light" onPick={setLight} options={lights} value={light} />
          </Popup>
        ) : null}
        <p className="cinema-note">
          {hasBrand ? "" : `${brandLine} `}
          Image is SOUL Cinema, at 720p or 1080p, one or four stills. Video is Cinema Studio 4.0, at 480p or 720p, for 4 to 30 seconds. Auto leaves that setting out of the request. Live calls stay off. A person approves a post before it can be scheduled or published.
          {note ? ` ${note}` : ""}
          {notice && notice !== brandLine ? ` ${notice}` : ""}
        </p>
        <section aria-label="My projects" className="cinema-projects">
          <h3>My projects</h3>
          <div>
            <button
              onClick={() => {
                setNaming(true);
                window.setTimeout(() => nameRef.current?.focus(), 0);
              }}
              type="button"
            >
              Create new project
            </button>
            {naming ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  saveProject();
                }}
              >
                <input aria-label="Project name" maxLength={40} onChange={(event) => setProjectName(event.target.value)} ref={nameRef} value={projectName} />
                <button type="submit">Save</button>
              </form>
            ) : null}
            {projects.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setPrompt(item.prompt);
                  setMode(item.mode);
                  setNote(`${item.name} is open. Nothing was sent.`);
                }}
                type="button"
              >
                <strong>{item.name}</strong>
                <small>{item.mode === "image" ? "Image" : "Video"}</small>
              </button>
            ))}
          </div>
        </section>
        <p className="cinema-credits">
          Credits available {credits}. <a href="/app/settings">Plans</a>
        </p>
      </div>
    </section>
  );
}

function firstSet(...values: string[]) {
  return values.find((item) => !omitted.has(item)) ?? "Auto";
}

function labelOf(value: string) {
  return omitted.has(value) ? "Auto" : value;
}

function LookButton({ icon, label, onClick, value }: { icon: ReactNode; label: string; onClick: () => void; value: string }) {
  return (
    <button className="cinema-pill" onClick={onClick} type="button">
      <span className="cinema-pill-icon">{icon}</span>
      <span>
        <small>{label}</small>
        <strong>{value}</strong>
      </span>
    </button>
  );
}

function Popup({ children, label, onClose, onReset }: { children: ReactNode; label: string; onClose: () => void; onReset?: () => void }) {
  return (
    <div className="market-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }} role="presentation">
      <div aria-label={label} className="cinema-pop" role="dialog">
        <header>
          <strong>{label}</strong>
          <div>
            {onReset ? (
              <button onClick={onReset} type="button">
                Reset
              </button>
            ) : null}
            <button
              aria-label="Close"
              onMouseDown={(event) => {
                event.preventDefault();
                onClose();
              }}
              type="button"
            >
              ×
            </button>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}

function ChoiceGroup({
  empty,
  label,
  onPick,
  options,
  value,
}: {
  empty: string;
  label: string;
  onPick: (value: string) => void;
  options: readonly string[];
  value: string;
}) {
  const choices = options.filter((option) => option !== empty);
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="cinema-choices">
        {choices.map((option) => (
          <button aria-pressed={option === value} key={option} onClick={() => onPick(option === value ? empty : option)} type="button">
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function CameraPopup({
  aperture,
  camera,
  lens,
  movement,
  onAperture,
  onCamera,
  onClose,
  onLens,
  onMovement,
  onReset,
}: {
  aperture: string;
  camera: string;
  lens: string;
  movement: string;
  onAperture: (value: string) => void;
  onCamera: (value: string) => void;
  onClose: () => void;
  onLens: (value: string) => void;
  onMovement: (value: string) => void;
  onReset: () => void;
}) {
  const [tab, setTab] = useState<"setup" | "movement">("movement");
  return (
    <div className="market-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }} role="presentation">
      <div aria-label="Camera" className="cinema-pop cinema-pop-wide" role="dialog">
        <header>
          <strong>Camera</strong>
          <div>
            <button onClick={onReset} type="button">
              Reset
            </button>
            <button
              aria-label="Close"
              onMouseDown={(event) => {
                event.preventDefault();
                onClose();
              }}
              type="button"
            >
              ×
            </button>
          </div>
        </header>
        <div className="cinema-camera">
          <div className="cinema-camera-nav" role="tablist">
            <button aria-selected={tab === "setup"} onClick={() => setTab("setup")} role="tab" type="button">
              Setup
            </button>
            <button aria-selected={tab === "movement"} onClick={() => setTab("movement")} role="tab" type="button">
              Movement
            </button>
          </div>
          {tab === "setup" ? (
            <div>
              <ChoiceGroup empty="Camera" label="Camera body" onPick={onCamera} options={cameras} value={camera} />
              <ChoiceGroup empty="Lens" label="Lens" onPick={onLens} options={lenses} value={lens} />
              <ChoiceGroup empty="Aperture" label="Aperture" onPick={onAperture} options={apertures} value={aperture} />
            </div>
          ) : (
            <div>
              <p>Choose one move. It is written into the scene and sent with the clip.</p>
              <ChoiceGroup empty="Movement" label="Movement" onPick={onMovement} options={movements} value={movement} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FileCount({ accept, count, label, max, onAdd }: { accept: string; count: number; label: string; max: number; onAdd: (files: File[]) => void }) {
  return (
    <label className="cinema-file">
      <PlusMark />
      <span>
        {label}
        <small>
          {count}/{max}
        </small>
      </span>
      <input
        accept={accept}
        multiple
        onChange={(event) => {
          onAdd([...(event.target.files ?? [])]);
          event.target.value = "";
        }}
        type="file"
      />
    </label>
  );
}

function ImageMark() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <rect height="10" rx="2" stroke="currentColor" strokeWidth="1.4" width="12" x="2" y="3" />
      <circle cx="6" cy="6.5" r="1" fill="currentColor" />
      <path d="M3 11.5 6.2 8.4 8.4 10.2 10 8.8 13 11.5" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.4" />
    </svg>
  );
}

function VideoMark() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <rect height="10" rx="2" stroke="currentColor" strokeWidth="1.4" width="10" x="2" y="3" />
      <path d="M12 6.5 14.2 5.2v5.6L12 9.5" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.4" />
    </svg>
  );
}

function PlusMark() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M8 3.5v9M3.5 8h9" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
    </svg>
  );
}

function FilmMark() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <rect height="11" rx="1.5" stroke="currentColor" strokeWidth="1.4" width="12" x="2" y="2.5" />
      <path d="M5 2.5v11M11 2.5v11M2 6h3M2 10h3M11 6h3M11 10h3" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function CameraMark() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M2.5 5.5h2.2l1-1.5h4.6l1 1.5h2.2v7H2.5v-7Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.4" />
      <circle cx="8" cy="8.8" r="2" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function PaletteMark() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M8 2.4a5.6 5.6 0 1 0 0 11.2c.8 0 1.3-.6 1.3-1.3 0-.5-.3-.8-.6-1.1-.3-.3-.6-.6-.6-1.1 0-.7.6-1.2 1.3-1.2H11a2.6 2.6 0 0 0 2.6-2.6A3.9 3.9 0 0 0 8 2.4Z" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="5.2" cy="6.2" r=".7" fill="currentColor" />
      <circle cx="7.4" cy="4.8" r=".7" fill="currentColor" />
      <circle cx="5" cy="8.8" r=".7" fill="currentColor" />
    </svg>
  );
}

function LightMark() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M8 1.8v1.4M8 12.8v1.4M2.6 8H1.2M14.8 8h-1.4M3.8 3.8 2.8 2.8M13.2 13.2l-1-1M12.2 3.8l1-1M2.8 13.2l1-1" stroke="currentColor" strokeLinecap="round" strokeWidth="1.4" />
      <circle cx="8" cy="8" r="2.4" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function readProjects() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(projectKey) ?? "[]") as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const record = item as { id?: unknown; name?: unknown; prompt?: unknown; mode?: unknown };
      if (typeof record.id !== "string" || typeof record.name !== "string") return [];
      return [{ id: record.id, name: record.name, prompt: typeof record.prompt === "string" ? record.prompt : "", mode: record.mode === "image" ? "image" : "video" } satisfies Project];
    });
  } catch {
    return [];
  }
}
