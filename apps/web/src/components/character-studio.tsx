"use client";

import { useEffect, useRef, useState } from "react";

import { imageCreditQuote } from "@/lib/image-price";

type Picture = { name: string; url: string; file: File };
type SavedCharacter = { id: string; name: string; image: string; portrait: string; family: string; photos: number };

const characterModel = { id: "soul-2", label: "SOUL V2", version: "v2" } as const;

const previews = [
  "/studio/characters/character-good-1.jpg",
  "/studio/characters/character-good-2.jpg",
  "/studio/characters/character-good-3.jpg",
  "/studio/characters/character-good-4.jpg",
];

const fanPool = [
  ...previews,
  "/studio/characters/character-good-5.jpg",
  "/studio/characters/character-good-6.jpg",
  "/studio/characters/character-good-7.jpg",
  "/studio/characters/character-good-8.jpg",
];

const avoid = [
  "/studio/characters/character-avoid-1.jpg",
  "/studio/characters/character-avoid-2.jpg",
  "/studio/characters/character-avoid-3.jpg",
  "/studio/characters/character-avoid-4.jpg",
];

const maxPictures = 100;
const CHARACTER_KEY = "pulse-characters";
const COUNT_KEY = "pulse-character-counts";
const PORTRAIT_KEY = "pulse-character-portraits";

export function CharacterStudio() {
  const [step, setStep] = useState<"home" | "new">("home");
  const [saved, setSaved] = useState<SavedCharacter[]>([]);
  const [name, setName] = useState("");
  const [pictures, setPictures] = useState<Picture[]>([]);
  const [note, setNote] = useState("");
  const [training, setTraining] = useState<{ name: string; photos: number } | null>(null);
  const readyToTrain = pictures.length > 20;
  const quote = imageCreditQuote({ modelId: "soul-id", resolution: "", quality: "", batch: 1 });
  const quoteLabel = quote.status === "ready" ? `${quote.credits} credits` : "Cost not listed";

  const picturesRef = useRef(pictures);
  picturesRef.current = pictures;

  useEffect(() => {
    setSaved(readCharacters());
  }, [step]);

  useEffect(() => {
    return () => {
      for (const picture of picturesRef.current) URL.revokeObjectURL(picture.url);
    };
  }, []);

  function addPictures(files: File[]) {
    const room = maxPictures - pictures.length;
    const next = files.slice(0, room).map((file) => ({ name: file.name, url: URL.createObjectURL(file), file }));
    setPictures((current) => [...current, ...next]);
    if (files.length > room) setNote(`A character takes at most ${maxPictures} pictures. The extra files were left out.`);
  }

  async function save() {
    const trimmed = name.trim().slice(0, 100);
    if (!trimmed) {
      setNote("Enter a name.");
      return;
    }
    if (pictures.length <= 20) return;
    const source = pictures[0]?.file;
    const image = await frame(source, 160, 160, 0.72, 20000);
    const portrait = await frame(source, 720, 960, 0.86, 240000);
    if (!image) {
      setNote("This picture is too large to save in this browser. Nothing was uploaded.");
      return;
    }
    const id = crypto.randomUUID();
    const current = readCharacters();
    const next = [{ id, name: trimmed, image, family: characterModel.id, photos: pictures.length }, ...current].slice(0, 8);
    window.localStorage.setItem(
      CHARACTER_KEY,
      JSON.stringify(next.map(({ id: savedId, name: savedName, image: savedImage, family: savedFamily }) => ({ id: savedId, name: savedName, image: savedImage, family: savedFamily }))),
    );
    const counts = readCounts();
    counts[id] = pictures.length;
    window.localStorage.setItem(COUNT_KEY, JSON.stringify(counts));
    if (portrait) {
      const portraits = readPortraits();
      portraits[id] = portrait;
      window.localStorage.setItem(PORTRAIT_KEY, JSON.stringify(portraits));
    }
    setTraining({ name: trimmed, photos: pictures.length });
    setNote("");
  }

  function removePicture(url: string) {
    if (training) return;
    setPictures((current) => {
      const found = current.find((item) => item.url === url);
      if (found) URL.revokeObjectURL(found.url);
      return current.filter((item) => item.url !== url);
    });
  }

  return (
    <section className="studio-stage character-stage">
      <h1 className="pulse-visually-hidden">Create character</h1>
      <header className="studio-top is-split">
        <nav aria-label="Image" className="studio-desks">
          <a href="/app/studio/image">Create image</a>
          <a href="/app/studio/edit">Edit image</a>
          <a aria-current="page" href="/app/studio/character">
            Create character
          </a>
        </nav>
      </header>
      {step === "home" ? (
        <div className="character-home">
          <SampleFan />
          <p className="character-sample">Sample looks</p>
          <h2>Make your own character</h2>
          <p className="character-lead">
            Upload pictures from more than one angle.
            <br />
            A finished character is used with SOUL V2.
          </p>
          <button className="character-create" onClick={() => setStep("new")} type="button">
            Create character
            <ArrowIcon />
          </button>
          {saved.length > 0 ? (
            <ul className="character-cards">
              {saved.map((item) => (
                <li key={item.id}>
                  <img alt="" src={item.portrait || item.image} />
                  <div>
                    <span>{item.photos} {item.photos === 1 ? "picture" : "pictures"}</span>
                    <strong>{item.name}</strong>
                    <small>{characterModel.label}</small>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="character-empty">Saved characters appear here. Nothing is listed until you save one in this browser.</p>
          )}
          {note ? <p role="status">{note}</p> : null}
        </div>
      ) : (
        <div className={pictures.length > 0 ? "character-new is-board" : "character-new"}>
          <div className="character-setup">
          <p className="character-crumb">
            <button onClick={() => setStep("home")} type="button">
              Characters
            </button>
            <span>/</span>
            New
          </p>
          <div className="character-panel">
            <label className="character-upload">
              <PictureIcon />
              Upload
              <input
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(event) => {
                  addPictures([...(event.target.files ?? [])]);
                  event.target.value = "";
                }}
                type="file"
              />
            </label>
            <p className="character-hint">Upload 20+ photos for best results</p>
            {note && pictures.length === 0 ? <p role="status">{note}</p> : null}
          </div>
          <div className="character-guide">
            <article>
              <p>
                <Mark kind="yes" />
                <span>
                  <b>20+ photos recommended:</b> one person, clear face, multiple angles.
                </span>
              </p>
              <div>
                {previews.map((src) => (
                  <img alt="Sample portrait" key={src} src={src} />
                ))}
              </div>
            </article>
            <article>
              <p>
                <Mark kind="no" />
                <span>
                  <b>Avoid:</b> duplicates, group shots, filters, face coverings (masks/sunglasses).
                </span>
              </p>
              <div className="is-avoid">
                {avoid.map((src) => (
                  <img alt="Sample to avoid" key={src} src={src} />
                ))}
              </div>
            </article>
          </div>
          </div>
          {pictures.length > 0 ? (
            <PhotoBoard
              locked={Boolean(training)}
              name={name}
              note={note}
              onAdd={addPictures}
              onName={setName}
              onRemove={removePicture}
              onSave={() => void save()}
              pictures={pictures}
              quoteLabel={quoteLabel}
              ready={readyToTrain && quote.status === "ready"}
              training={training}
            />
          ) : null}
        </div>
      )}
    </section>
  );
}

function PhotoBoard({
  locked,
  name,
  note,
  onAdd,
  onName,
  onRemove,
  onSave,
  pictures,
  quoteLabel,
  ready,
  training,
}: {
  locked: boolean;
  name: string;
  note: string;
  onAdd: (files: File[]) => void;
  onName: (value: string) => void;
  onRemove: (url: string) => void;
  onSave: () => void;
  pictures: Picture[];
  quoteLabel: string;
  ready: boolean;
  training: { name: string; photos: number } | null;
}) {
  const remaining = Math.max(0, 21 - pictures.length);
  const atLimit = pictures.length >= maxPictures;
  return (
    <aside aria-label="Uploaded photos" className="character-board">
      <header>
        <strong>Your photos</strong>
        <span>
          {pictures.length} / {maxPictures}
        </span>
      </header>
      <ul>
        {pictures.map((picture) => (
          <li key={picture.url}>
            <img alt="" src={picture.url} />
            {locked ? null : (
              <button aria-label={`Remove ${picture.name}`} onClick={() => onRemove(picture.url)} type="button">
                ×
              </button>
            )}
          </li>
        ))}
      </ul>
      <footer>
        <label>
          Name
          <input disabled={locked} maxLength={100} onChange={(event) => onName(event.target.value)} value={name} />
        </label>
        {locked ? null : (
          <label className={atLimit ? "character-more is-off" : "character-more"}>
            Add more
            <input
              accept="image/jpeg,image/png,image/webp"
              disabled={atLimit}
              multiple
              onChange={(event) => {
                onAdd([...(event.target.files ?? [])]);
                event.target.value = "";
              }}
              type="file"
            />
          </label>
        )}
        <button className="character-upload character-generate" disabled={!ready || locked || name.trim().length === 0} onClick={onSave} type="button">
          Generate character · {quoteLabel}
        </button>
        {remaining > 0 && !locked ? <p>Add {remaining} more {remaining === 1 ? "photo" : "photos"}. Generate stays off until there are more than 20.</p> : null}
        {ready && name.trim().length === 0 && !locked ? <p>Enter a name. It can be up to 100 characters.</p> : null}
        {note ? <p role="status">{note}</p> : null}
        {training ? <TrainingProgress name={training.name} photos={training.photos} /> : null}
      </footer>
    </aside>
  );
}

function TrainingProgress({ name, photos }: { name: string; photos: number }) {
  const steps = [
    { label: "Pictures added", detail: `${photos} pictures are on this page.`, done: true },
    { label: "Queued", detail: "Not started.", done: false },
    { label: "In progress", detail: "Not started.", done: false },
    { label: "Completed", detail: "Ready to use only at this step.", done: false },
  ];
  return (
    <div className="character-progress" role="status">
      <strong>{name}</strong>
      <ol>
        {steps.map((step) => (
          <li key={step.label}>
            <span>{step.done ? "Done" : "Waiting"}</span>
            <b>{step.label}</b>
            <small>{step.detail}</small>
          </li>
        ))}
      </ol>
      <p>A character can be used when training is completed. No ready time is published. Live training is off, so this one has not started.</p>
    </div>
  );
}

function SampleFan() {
  const [frames, setFrames] = useState(() => fanPool.slice(0, 4));
  const cursor = useRef(4);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    const id = window.setInterval(() => {
      setFrames((current) => {
        const next = current.slice();
        const slot = cursor.current % next.length;
        const incoming = fanPool[cursor.current % fanPool.length];
        if (incoming) next[slot] = incoming;
        cursor.current += 1;
        return next;
      });
    }, 2600);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div aria-hidden="true" className="character-fan">
      {frames.map((src, index) => (
        <figure className={`is-shape-${index + 1}`} key={index}>
          <img alt="" key={src} src={src} />
        </figure>
      ))}
    </div>
  );
}

function ArrowIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}

function PictureIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 18 18" width="18">
      <rect height="12" rx="2" stroke="currentColor" strokeWidth="1.6" width="14" x="2" y="3" />
      <circle cx="6.2" cy="7" r="1.1" fill="currentColor" />
      <path d="M3.5 13.2 7 9.6l2.2 2.2 1.6-1.5L14.5 13" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}

function Mark({ kind }: { kind: "yes" | "no" }) {
  return (
    <svg aria-hidden="true" className={kind === "yes" ? "is-yes" : "is-no"} height="22" viewBox="0 0 22 22" width="22">
      <circle cx="11" cy="11" fill="currentColor" r="11" />
      {kind === "yes" ? (
        <path d="M6.2 11.3 9.3 14.4 15.8 7.8" fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      ) : (
        <path d="M7.2 7.2 14.8 14.8M14.8 7.2 7.2 14.8" fill="none" stroke="#fff" strokeLinecap="round" strokeWidth="1.8" />
      )}
    </svg>
  );
}

function readCharacters(): SavedCharacter[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(CHARACTER_KEY) ?? "[]") as unknown;
    if (!Array.isArray(parsed)) return [];
    const counts = readCounts();
    const portraits = readPortraits();
    return parsed.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const record = item as Record<string, unknown>;
      if (typeof record.id !== "string" || typeof record.name !== "string" || typeof record.image !== "string") return [];
      if (!record.image.startsWith("data:image/")) return [];
      const photos = counts[record.id];
      return [
        {
          id: record.id,
          name: record.name,
          image: record.image,
          portrait: portraits[record.id] ?? "",
          family: typeof record.family === "string" ? record.family : "",
          photos: typeof photos === "number" && photos > 0 ? photos : 1,
        },
      ];
    });
  } catch {
    return [];
  }
}

function readCounts() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(COUNT_KEY) ?? "{}") as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {} as Record<string, number>;
    return parsed as Record<string, number>;
  } catch {
    return {} as Record<string, number>;
  }
}

function readPortraits() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(PORTRAIT_KEY) ?? "{}") as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {} as Record<string, string>;
    const portraits: Record<string, string> = {};
    for (const [id, value] of Object.entries(parsed)) {
      if (typeof value === "string" && value.startsWith("data:image/jpeg;base64,") && value.length <= 240000) portraits[id] = value;
    }
    return portraits;
  } catch {
    return {} as Record<string, string>;
  }
}

async function frame(file: File | undefined, width: number, height: number, quality: number, limit: number) {
  if (!file) return null;
  try {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) {
      bitmap.close();
      return null;
    }
    const scale = Math.max(width / bitmap.width, height / bitmap.height);
    const drawnWidth = bitmap.width * scale;
    const drawnHeight = bitmap.height * scale;
    context.drawImage(bitmap, (width - drawnWidth) / 2, (height - drawnHeight) / 2, drawnWidth, drawnHeight);
    bitmap.close();
    let nextQuality = quality;
    let data = canvas.toDataURL("image/jpeg", nextQuality);
    while (data.length > limit && nextQuality > 0.52) {
      nextQuality = Math.round((nextQuality - 0.08) * 100) / 100;
      data = canvas.toDataURL("image/jpeg", nextQuality);
    }
    if (!data.startsWith("data:image/jpeg;base64,") || data.length > limit) return null;
    return data;
  } catch {
    return null;
  }
}
