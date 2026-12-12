"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { Button, Dialog } from "@pulse/ui";

import type { GenerationSettings } from "@/lib/generation-quote";
import { imageCreditQuote } from "@/lib/image-price";
import { storeGenerationFiles } from "@/lib/store-generation-file";
import { controlsFor } from "@/lib/studio-controls";

import { ChipSelect, type StudioCard } from "./image-studio";

type Picture = { name: string; url: string; local: boolean; file?: File };

const tools = [
  {
    id: "qwen-image-3",
    name: "Qwen Image 3",
    title: "Change a picture with a prompt.",
    lines: ["One to three pictures.", "The result is 1k or 2k.", "Each picture is stored for the job."],
    still: "/home/models/qwen.jpg",
    position: "center",
    maxPictures: 3,
  },
  {
    id: "grok-image-2",
    name: "Grok Image 2.0",
    title: "Edit from up to ten pictures.",
    lines: ["A prompt plus up to ten pictures.", "Quality is low or medium, at 1k or 2k.", "One image comes back."],
    still: "/home/models/grok.jpg",
    position: "left center",
    maxPictures: 10,
  },
] as const;

export function ImageEditStudio({
  brandId,
  jobs,
  notice,
  onGenerate,
}: {
  brandId: string;
  jobs: StudioCard[];
  notice: string;
  onGenerate: (prompt: string, modelId: string, settings: GenerationSettings) => Promise<boolean>;
}) {
  const [index, setIndex] = useState(0);
  const tool = tools[index] ?? tools[0];
  const controls = controlsFor(tool.id);
  const [prompt, setPrompt] = useState("");
  const [aspect, setAspect] = useState(controls.aspects?.[0] ?? "1:1");
  const [resolution, setResolution] = useState(controls.resolutions?.[0] ?? "1k");
  const [quality, setQuality] = useState(controls.qualities?.[1] ?? controls.qualities?.[0] ?? "medium");
  const [pictures, setPictures] = useState<Picture[]>([]);
  const [picker, setPicker] = useState(false);
  const [pickerTab, setPickerTab] = useState<"uploads" | "generations">("uploads");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const localUrls = useRef<string[]>([]);

  useEffect(() => {
    setAspect(controls.aspects?.find((item) => item !== "auto") ?? "1:1");
    setResolution(controls.resolutions?.[0] ?? "1k");
    setQuality(controls.qualities?.includes("medium") ? "medium" : controls.qualities?.[0] ?? "");
    setPictures((current) => current.slice(0, tool.maxPictures));
  }, [controls, tool.id, tool.maxPictures]);

  useEffect(() => {
    localUrls.current = pictures.filter((item) => item.local).map((item) => item.url);
  }, [pictures]);

  useEffect(() => {
    return () => {
      for (const url of localUrls.current) URL.revokeObjectURL(url);
    };
  }, []);

  const quote = imageCreditQuote({
    modelId: tool.id,
    resolution,
    quality: tool.id === "grok-image-2" ? quality : "",
    batch: 1,
  });
  const generations = jobs.filter((job) => job.kind === "image" && job.resultUrl && !job.sample);
  const projects = jobs.filter((job) => job.kind === "image" && !job.sample);

  function shift(step: number) {
    setIndex((current) => (current + step + tools.length) % tools.length);
  }

  function addFiles(list: File[]) {
    const room = tool.maxPictures - pictures.length;
    const next = list.slice(0, Math.max(0, room)).map((file) => ({ name: file.name, url: URL.createObjectURL(file), local: true, file }));
    setPictures((current) => [...current, ...next].slice(0, tool.maxPictures));
    setPicker(false);
  }

  async function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (prompt.trim().length === 0) {
      setNote("Describe the change. Nothing was queued.");
      return;
    }
    if (pictures.length === 0) {
      setPicker(true);
      setNote("Add a picture first. Nothing was queued.");
      return;
    }
    if (quote.status !== "ready") {
      setNote("That combination does not have a listed price. Nothing was queued.");
      return;
    }
    if (pictures.some((item) => !item.file)) {
      setNote("Add the picture from this device so it can be stored. Nothing was queued.");
      return;
    }
    if (!brandId) {
      setNote("Save a brand before a file can be stored. Nothing was queued.");
      return;
    }
    setBusy(true);
    let media: GenerationSettings["media"];
    try {
      media = await storeGenerationFiles(
        brandId,
        pictures.flatMap((item) => (item.file ? [{ role: "image" as const, file: item.file }] : [])),
      );
    } catch (error) {
      setBusy(false);
      setNote(error instanceof Error ? `${error.message} Nothing was queued.` : "The picture was not stored. Nothing was queued.");
      return;
    }
    const queued = await onGenerate(prompt.trim(), tool.id, {
      workflow: "Image edit",
      resolution,
      quality: tool.id === "grok-image-2" ? quality : undefined,
      aspect: aspect === "auto" ? undefined : aspect,
      batch: 1,
      media,
    });
    setBusy(false);
    if (queued) setNote("The picture is stored for this job and the link expires in 15 minutes. Live image calls stay off. A person approves a post before it can be scheduled or published.");
  }

  return (
    <section className="studio-stage image-edit-stage">
      <h1 className="pulse-visually-hidden">Edit image</h1>
      <header className="studio-top is-split">
        <nav aria-label="Image" className="studio-desks">
          <a href="/app/studio/image">Create image</a>
          <a aria-current="page" href="/app/studio/edit">
            Edit image
          </a>
          <a href="/app/studio/character">Create character</a>
        </nav>
      </header>
      <div className="image-edit">
        <div className="image-edit-cover">
          {tools.map((item, itemIndex) => (
            <button aria-current={itemIndex === index ? "true" : undefined} className={itemIndex === index ? "is-current" : ""} key={item.id} onClick={() => setIndex(itemIndex)} type="button">
              <img alt="" src={item.still} style={{ objectPosition: item.position }} />
              <span>{item.name}</span>
            </button>
          ))}
        </div>
        <div className="image-edit-arrows">
          <button aria-label="Previous edit" onClick={() => shift(-1)} type="button">
            ‹
          </button>
          <button aria-label="Next edit" onClick={() => shift(1)} type="button">
            ›
          </button>
        </div>
        <div className="image-edit-copy">
          <p>{tool.name}</p>
          <h2>{tool.title}</h2>
          <div className="image-edit-lines">
            {tool.lines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </div>
          <span className="image-edit-note">Layer split, relight, and inpaint are not on this API.</span>
        </div>
        <button className="image-edit-upload" onClick={() => setPicker(true)} type="button">
          + Upload media
        </button>
        <form className="image-edit-form" onSubmit={prepare}>
          {pictures.length > 0 ? (
            <div className="image-edit-files">
              {pictures.map((item) => (
                <img alt="" key={item.url} src={item.url} />
              ))}
            </div>
          ) : null}
          <label>
            Prompt
            <textarea maxLength={5000} onChange={(event) => setPrompt(event.target.value)} placeholder="Describe the change" value={prompt} />
          </label>
          <div className="image-edit-settings">
            {controls.aspects ? <ChipSelect label="Frame" onChange={setAspect} options={controls.aspects.filter((item) => item !== "auto")} value={aspect} /> : null}
            {controls.resolutions ? <ChipSelect label="Quality" onChange={setResolution} options={controls.resolutions} value={resolution} /> : null}
            {controls.qualities ? <ChipSelect label="Detail" onChange={setQuality} options={controls.qualities} value={quality} /> : null}
            <Button disabled={busy} type="submit">
              Generate{quote.status === "ready" ? ` · ${quote.credits} credits` : ""}
            </Button>
          </div>
          <p role="status">{note || notice || "Live image calls stay off. A person approves a post before it can be scheduled or published."}</p>
        </form>
        <section className="image-edit-projects">
          <h2>My projects</h2>
          {projects.length === 0 ? (
            <div>
              <strong>Your edits will appear here</strong>
              <p>A finished edit is saved with the account. Nothing is listed until a job is queued.</p>
            </div>
          ) : (
            <ul>
              {projects.map((job) => (
                <li key={job.id}>
                  {job.resultUrl ? <img alt="" src={job.resultUrl} /> : <span>{job.status}</span>}
                  <strong>{job.prompt}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <Dialog onClose={() => setPicker(false)} open={picker} title="Choose a picture">
        <div className="image-edit-picker">
          <div aria-label="Picture source" role="tablist">
            <button aria-selected={pickerTab === "uploads"} onClick={() => setPickerTab("uploads")} type="button">
              Uploads
            </button>
            <button aria-selected={pickerTab === "generations"} onClick={() => setPickerTab("generations")} type="button">
              Generations
            </button>
          </div>
          {pickerTab === "uploads" ? (
            <label className="image-edit-drop">
              <input
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(event) => addFiles([...(event.target.files ?? [])])}
                type="file"
              />
              <span>Upload</span>
              <small>Up to {tool.maxPictures} pictures</small>
            </label>
          ) : generations.length === 0 ? (
            <p className="image-edit-empty">No finished images yet.</p>
          ) : (
            <ul>
              {generations.map((job) => (
                <li key={job.id}>
                  <button
                    onClick={() => {
                      if (!job.resultUrl) return;
                      setPictures([{ name: job.prompt, url: job.resultUrl, local: false }]);
                      setPicker(false);
                    }}
                    type="button"
                  >
                    <img alt="" src={job.resultUrl ?? ""} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Dialog>
    </section>
  );
}
