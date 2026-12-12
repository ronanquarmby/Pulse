"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";

import { Button } from "@pulse/ui";

import { imageCreditQuote } from "@/lib/image-price";

import { ChipSelect } from "./image-studio";

const adsAspects = ["1:1", "4:5", "5:4", "16:9", "9:16", "4:3", "3:4", "21:9", "3:2", "2:3", "2:1", "1:2", "3:1", "1:3"] as const;
const marketingAspects = ["auto", "1:1", "3:2", "2:3", "4:3", "3:4", "16:9", "9:16", "21:9"] as const;
const resolutions = ["1k", "2k", "4k"] as const;
const marketingWorkflows = ["2.0 Alpha", "2.5 Flare", "2.5 Sunburst"] as const;

export function CampaignStudio({ mode }: { mode: "ads" | "marketing" }) {
  const searchParams = useSearchParams();
  const requestedWorkflow = marketingWorkflows.find((item) => slug(item) === searchParams.get("workflow"));
  const [workflow, setWorkflow] = useState<(typeof marketingWorkflows)[number]>(requestedWorkflow ?? "2.5 Flare");
  const [prompt, setPrompt] = useState("");
  const [niche, setNiche] = useState("");
  const [audience, setAudience] = useState("");
  const [language, setLanguage] = useState("en");
  const [aspect, setAspect] = useState<string>(mode === "ads" ? "1:1" : "auto");
  const [resolution, setResolution] = useState<string>("2k");
  const [quality, setQuality] = useState("high");
  const [enhance, setEnhance] = useState(false);
  const [batch, setBatch] = useState(1);
  const [productName, setProductName] = useState("");
  const [note, setNote] = useState("");
  const qualities = workflow === "2.0 Alpha" ? (enhance ? ["high"] : ["low", "medium", "high"]) : ["low", "medium", "high", "xhigh", "max"];
  const shownQuality = qualities.includes(quality) ? quality : "high";
  const quote = imageCreditQuote({
    modelId: mode === "ads" ? "ads-studio" : "marketing-studio-image",
    resolution: mode === "ads" ? "2k" : resolution,
    quality: mode === "ads" ? "high" : shownQuality,
    batch: mode === "ads" ? batch : 1,
  });
  const quoteLabel = quote.status === "ready" ? `${quote.credits} credits` : "cost not listed";

  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (prompt.trim().length === 0) {
      setNote("Write a prompt first. Nothing was sent.");
      return;
    }
    if (mode === "marketing" && enhance) {
      setNote("Enhancement needs a preset and a product picture. The preset list stays off, so nothing was sent.");
      return;
    }
    const held =
      mode === "ads"
        ? `This ad brief stays on this page for ${quoteLabel}. Live ad calls stay off.`
        : `This campaign stays on this page for ${quoteLabel}. Live campaign calls stay off.`;
    setNote(`${held} A person approves a post before it can be scheduled or published.`);
  }

  return (
    <section className="studio-stage">
      <h1 className="pulse-visually-hidden">{mode === "ads" ? "Ads Studio" : "Marketing Studio"}</h1>
      <div className="studio-board" style={{ ["--card" as string]: "220px" }}>
        <div aria-label={mode === "ads" ? "No ads yet" : "No campaign images yet"} className="studio-squares">
          {Array.from({ length: 8 }, (_, index) => (
            <div className="studio-card studio-slot" key={index} />
          ))}
        </div>
      </div>
      <form className="studio-dock" onSubmit={prepare}>
        <label className="pulse-visually-hidden" htmlFor="campaign-prompt">
          Prompt
        </label>
        <textarea
          id="campaign-prompt"
          onChange={(event) => setPrompt(event.target.value)}
          placeholder={mode === "ads" ? "Describe the ad you want" : "Describe the product scene"}
          rows={2}
          value={prompt}
        />
        {mode === "ads" ? (
          <div className="studio-brief">
            <input aria-label="Niche" maxLength={1000} onChange={(event) => setNiche(event.target.value)} placeholder="Niche" type="text" value={niche} />
            <input
              aria-label="Audience"
              maxLength={1000}
              onChange={(event) => setAudience(event.target.value)}
              placeholder="Audience"
              type="text"
              value={audience}
            />
            <input aria-label="Language" maxLength={40} onChange={(event) => setLanguage(event.target.value)} placeholder="Language" type="text" value={language} />
          </div>
        ) : (
          <div className="studio-workflows" role="group" aria-label="Workflow">
            {marketingWorkflows.map((item) => (
              <button aria-pressed={item === workflow} key={item} onClick={() => setWorkflow(item)} type="button">
                {item}
              </button>
            ))}
          </div>
        )}
        <div className="studio-tools">
          <ChipSelect label="Aspect ratio" onChange={setAspect} options={mode === "ads" ? adsAspects : marketingAspects} value={aspect} />
          {mode === "marketing" ? <ChipSelect label="Resolution" onChange={setResolution} options={resolutions} value={resolution} /> : <span className="studio-chip">Resolution 2k</span>}
          {mode === "marketing" ? <ChipSelect label="Quality" onChange={setQuality} options={qualities} value={shownQuality} /> : null}
          {mode === "marketing" ? (
            <button aria-pressed={enhance} className="studio-chip" onClick={() => setEnhance((value) => !value)} type="button">
              Enhance {enhance ? "on" : "off"}
            </button>
          ) : null}
          {mode === "ads" ? (
            <div aria-label="Count" className="studio-stepper" role="group">
              <button aria-label="Fewer ads" onClick={() => setBatch((current) => Math.max(1, current - 1))} type="button">
                −
              </button>
              <span>
                {batch}/8
              </span>
              <button aria-label="More ads" onClick={() => setBatch((current) => Math.min(8, current + 1))} type="button">
                +
              </button>
            </div>
          ) : null}
          <label className="studio-chip" htmlFor="campaign-product">
            {productName || "Product"}
          </label>
          <input
            accept="image/jpeg,image/png,image/webp"
            className="studio-file"
            id="campaign-product"
            onChange={(event) => setProductName(event.target.files?.[0]?.name ?? "")}
            onClick={(event) => event.stopPropagation()}
            type="file"
          />
          <Button type="submit">Generate · {quoteLabel}</Button>
        </div>
        <p>
          {mode === "ads"
            ? `Ads Studio · ${batch} concept${batch === 1 ? "" : "s"} at ${aspect}. Resolution stays 2k.`
            : `Marketing Studio · ${workflow}. ${enhance ? "Enhancement uses the preset ratio when the frame is auto." : "With enhancement off, auto uses a square frame."}`}{" "}
          {productName
            ? `Product “${productName}” stays on this page and is not uploaded.`
            : mode === "ads"
              ? "A product picture is optional."
              : "A product picture is optional until enhancement is on."}{" "}
          The quote is a high hold from the published token range. Live calls stay off. A person approves a post before it can be scheduled or published.
          {note ? ` ${note}` : ""}
        </p>
      </form>
    </section>
  );
}

function slug(label: string) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
