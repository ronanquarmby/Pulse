"use client";

import { useState } from "react";
import Image from "next/image";

import { Button, Card, Input, Textarea } from "@pulse/ui";

type LibraryAsset = {
  id: string;
  origin: string;
  width: number | null;
  height: number | null;
  prompt: string | null;
  previewUrl: string | null;
  title: string;
  footer: string;
};

export function AssetLibrary({
  brandId,
  ready,
  assets,
}: {
  brandId: string;
  ready: boolean;
  storageMode: "local" | "supabase";
  assets: LibraryAsset[];
}) {
  const [items, setItems] = useState(assets);
  const [selectedId, setSelectedId] = useState(assets[0]?.id ?? "");
  const selected = items.find((asset) => asset.id === selectedId) ?? null;
  const [title, setTitle] = useState(selected?.title ?? "");
  const [footer, setFooter] = useState(selected?.footer ?? "");
  const [outline, setOutline] = useState(true);
  const [shadow, setShadow] = useState(false);
  const [aspect, setAspect] = useState<"4:5" | "1:1">("4:5");
  const [margin, setMargin] = useState(64);
  const [scale, setScale] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [format, setFormat] = useState<"png" | "jpeg">("png");
  const [rights, setRights] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(selected?.previewUrl ?? "");
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);

  function choose(asset: LibraryAsset) {
    setSelectedId(asset.id);
    setTitle(asset.title);
    setFooter(asset.footer);
    setPreviewUrl(asset.previewUrl ?? "");
    setRights(false);
  }

  async function upload() {
    if (!file) {
      setMessage("Choose an image first.");
      return;
    }
    const body = new FormData();
    body.set("file", file);
    body.set("brandId", brandId);
    body.set("rightsConfirmed", rights ? "true" : "false");
    const response = await fetch("/api/assets", { method: "POST", body });
    const payload = (await response.json()) as { id?: string; previewUrl?: string; error?: { message: string } };
    if (!response.ok || !payload.id) {
      setMessage(payload.error?.message ?? "The image was not stored.");
      return;
    }
    const next = { id: payload.id, origin: "uploaded", width: null, height: null, prompt: null, previewUrl: payload.previewUrl ?? null, title: "", footer: "" };
    setItems((current) => [next, ...current]);
    choose(next);
    setFile(null);
    setMessage("Image saved.");
  }

  async function render() {
    if (!selected) return;
    if (!rights) {
      setMessage("Confirm that you have the right to use this image.");
      return;
    }
    const response = await fetch(`/api/assets/${selected.id}/overlay`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ aspect, title, footer, outline, shadow, margin, scale, offsetX, offsetY, format, rightsConfirmed: true }),
    });
    const payload = (await response.json()) as { previewUrl?: string; title?: string; footer?: string; error?: { message: string } };
    if (!response.ok || !payload.previewUrl) {
      setMessage(payload.error?.message ?? "The overlay was not rendered.");
      return;
    }
    setTitle(payload.title ?? title);
    setFooter(payload.footer ?? footer);
    setPreviewUrl(payload.previewUrl);
    setMessage("Text applied.");
  }

  async function saveDraft() {
    if (!selected) return;
    if (!rights) {
      setMessage("Confirm that you have the right to use this image.");
      return;
    }
    const created = await fetch("/api/posts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ brandId, assetId: selected.id, ideaId: null, caption: title }),
    });
    const post = (await created.json()) as { id?: string; revision?: number; error?: { message: string } };
    if (!created.ok || !post.id || !post.revision) {
      setMessage(post.error?.message ?? "The draft was not saved.");
      return;
    }
    const linked = await fetch(`/api/assets/${selected.id}/link`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ postId: post.id, expectedRevision: post.revision }),
    });
    const result = (await linked.json()) as { revision?: number; error?: { message: string } };
    if (!linked.ok) {
      setMessage(result.error?.message ?? "The overlay was not saved on the draft.");
      return;
    }
    setMessage("Draft saved.");
  }

  return (
    <div className="library-page">
      <header className="library-hero">
        <div className="library-hero-top">
          <p className="pulse-eyebrow">Content</p>
          <p className="library-count">{items.length === 0 ? "No images" : `${items.length} ${items.length === 1 ? "image" : "images"}`}</p>
        </div>
        <h1 className="pulse-h1">Library</h1>
      </header>
      {ready ? null : <p className="library-note">Storage is not ready yet.</p>}
      {message ? <p className="library-note">{message}</p> : null}
      <div className="library-board">
        <section aria-labelledby="library-images" className="library-column">
          <h2 className="pulse-h3" id="library-images">Images</h2>
          {items.length === 0 ? (
            <Card className="library-empty">
              <p className="pulse-h3">No images yet</p>
            </Card>
          ) : (
            <div className="library-grid">
              {items.map((asset) => (
                <button
                  aria-pressed={asset.id === selectedId}
                  className="library-tile"
                  key={asset.id}
                  onClick={() => choose(asset)}
                  type="button"
                >
                  <span className="library-thumb">
                    {asset.previewUrl ? <Image alt="" fill sizes="240px" src={asset.previewUrl} unoptimized /> : null}
                  </span>
                  <span className="pulse-compact">
                    {asset.origin === "generated" ? "Generated" : "Uploaded"}
                    {asset.width && asset.height ? ` · ${asset.width}×${asset.height}` : ""}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
        <section aria-labelledby="library-add" className="library-column">
          <h2 className="pulse-h3" id="library-add">Add</h2>
          <Card className="library-add">
            <label className="library-drop">
              <input
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                type="file"
              />
              <span>{file ? file.name : "JPEG, PNG, or WebP"}</span>
            </label>
            <label className="library-check">
              <input checked={rights} onChange={(event) => setRights(event.target.checked)} type="checkbox" />
              <span>I have the right to use this image.</span>
            </label>
            <Button className="library-upload" disabled={!ready} onClick={() => void upload()} type="button">
              Upload
            </Button>
          </Card>
        </section>
      </div>
      {selected ? (
        <section aria-labelledby="library-edit" className="library-column">
          <h2 className="pulse-h3" id="library-edit">Edit</h2>
          <Card>
            <div className="library-editor">
              <div className="library-preview">
                {previewUrl ? (
                  <Image alt={title || "Selected image"} height={aspect === "1:1" ? 360 : 450} src={previewUrl} unoptimized width={360} />
                ) : (
                  <p className="pulse-compact">No preview</p>
                )}
              </div>
              <div className="library-controls">
                <Textarea label="Title" onChange={(event) => setTitle(event.target.value)} value={title} />
                <Textarea label="Footer" onChange={(event) => setFooter(event.target.value)} value={footer} />
                <div className="library-options">
                  <label className="library-check">
                    <input checked={outline} onChange={(event) => setOutline(event.target.checked)} type="checkbox" />
                    <span>Outline</span>
                  </label>
                  <label className="library-check">
                    <input checked={shadow} onChange={(event) => setShadow(event.target.checked)} type="checkbox" />
                    <span>Shadow</span>
                  </label>
                </div>
                <div className="library-pair">
                  <label className="library-field">
                    <span className="pulse-label">Shape</span>
                    <select className="pulse-select" onChange={(event) => setAspect(event.target.value === "1:1" ? "1:1" : "4:5")} value={aspect}>
                      <option value="4:5">Portrait</option>
                      <option value="1:1">Square</option>
                    </select>
                  </label>
                  <label className="library-field">
                    <span className="pulse-label">File</span>
                    <select className="pulse-select" onChange={(event) => setFormat(event.target.value === "jpeg" ? "jpeg" : "png")} value={format}>
                      <option value="png">PNG</option>
                      <option value="jpeg">JPEG</option>
                    </select>
                  </label>
                </div>
                <div className="library-sliders">
                  <Input label="Margin" max={160} min={32} onChange={(event) => setMargin(Number(event.target.value))} type="range" value={margin} />
                  <Input label="Scale" max={2} min={1} onChange={(event) => setScale(Number(event.target.value))} step={0.1} type="range" value={scale} />
                  <Input label="Horizontal" max={400} min={-400} onChange={(event) => setOffsetX(Number(event.target.value))} type="range" value={offsetX} />
                  <Input label="Vertical" max={400} min={-400} onChange={(event) => setOffsetY(Number(event.target.value))} type="range" value={offsetY} />
                </div>
                <div className="library-actions">
                  <Button onClick={() => void render()} type="button" variant="secondary">
                    Apply text
                  </Button>
                  <Button onClick={() => void saveDraft()} type="button">
                    Save draft
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        </section>
      ) : null}
    </div>
  );
}
