"use client";

import { useRef, useState, type FormEvent } from "react";

import type { GenerationSettings } from "@/lib/generation-quote";
import { imageCreditQuote } from "@/lib/image-price";
import { storeGenerationFiles } from "@/lib/store-generation-file";

import { ChipSelect } from "./image-studio";
import { closeStudioMenu, StudioMenu } from "./studio-menu";

const aspects = ["1:1", "4:5", "5:4", "16:9", "9:16", "4:3", "3:4", "21:9", "3:2", "2:3", "2:1", "1:2", "3:1", "1:3"] as const;

const shots = [
  "/home/models/qwen.jpg",
  "/home/models/chatgpt-image.jpg",
  "/home/models/grok.jpg",
  "/home/models/kling.jpg",
  "/home/models/seedance.jpg",
  "/home/models/wan.jpg",
] as const;

type Style = {
  id: string;
  name: string;
  line: string;
  image: string;
  position: string;
  aspect: (typeof aspects)[number];
  featured?: "story" | "product";
};

const styles: readonly Style[] = [
  { id: "story", name: "Story", line: "A short story ad, product in the first frame, one clear headline.", image: shots[0], position: "center", aspect: "9:16", featured: "story" },
  { id: "closeup", name: "Closeup", line: "A product closeup ad, label readable, quiet background.", image: shots[1], position: "center", aspect: "4:5", featured: "product" },
  { id: "lifestyle", name: "Lifestyle", line: "A lifestyle ad, the product in everyday use, natural light.", image: shots[2], position: "center 30%", aspect: "4:5", featured: "story" },
  { id: "packshot", name: "Packshot", line: "A clean packshot ad, product centered, room for a short headline.", image: shots[3], position: "center", aspect: "1:1", featured: "product" },
  { id: "poster", name: "Poster", line: "A poster ad, bold type area, product large in the frame.", image: shots[4], position: "top", aspect: "4:5" },
  { id: "testimonial", name: "Testimonial", line: "A testimonial ad, one person speaking about the product.", image: shots[5], position: "center", aspect: "9:16", featured: "story" },
  { id: "street", name: "Street", line: "A street ad, the product outside, daylight, simple headline.", image: shots[0], position: "left center", aspect: "16:9" },
  { id: "studio", name: "Studio", line: "A studio ad, controlled light, product on a plain surface.", image: shots[1], position: "right center", aspect: "1:1", featured: "product" },
];

export function AdsStudio({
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
  onGenerate?: (prompt: string, settings: GenerationSettings) => Promise<boolean>;
}) {
  const [prompt, setPrompt] = useState("");
  const [styleId, setStyleId] = useState(styles[0]?.id ?? "");
  const [niche, setNiche] = useState("");
  const [audience, setAudience] = useState("");
  const [language, setLanguage] = useState("en");
  const [aspect, setAspect] = useState<string>("1:1");
  const [batch, setBatch] = useState(1);
  const [productName, setProductName] = useState("");
  const [productFile, setProductFile] = useState<File | null>(null);
  const [storing, setStoring] = useState(false);
  const [avatar, setAvatar] = useState(false);
  const [styleOpen, setStyleOpen] = useState(false);
  const [note, setNote] = useState("");
  const [spot, setSpot] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const style = styles.find((item) => item.id === styleId);
  const hero = styles[spot] ?? styles[0];
  const quote = imageCreditQuote({ modelId: "ads-studio", resolution: "2k", quality: "high", batch });
  const quoteLabel = quote.status === "ready" ? `${quote.credits} credits` : "cost not listed";

  function chooseStyle(item: Style, index = styles.findIndex((entry) => entry.id === item.id)) {
    setStyleId(item.id);
    setAspect(item.aspect);
    if (index >= 0) setSpot(index);
    setStyleOpen(false);
    setNote(`${item.name} is a sample look. It is written into the brief. This API has no style id.`);
    formRef.current?.scrollIntoView({ block: "center" });
  }

  function cycle(step: number) {
    const count = styles.length;
    const next = (spot + step + count) % count;
    const item = styles[next];
    if (item) chooseStyle(item, next);
  }

  async function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const brief = [
      style ? style.line : "",
      prompt.trim(),
      avatar ? "Include a person in the ad." : "",
      niche.trim() ? `Niche: ${niche.trim()}` : "",
      audience.trim() ? `Audience: ${audience.trim()}` : "",
      language.trim() ? `Language: ${language.trim()}` : "",
    ]
      .filter(Boolean)
      .join(" ")
      .slice(0, 5000);
    if (brief.trim().length === 0) {
      setNote("Describe the ad first. Nothing was sent.");
      return;
    }
    if (quote.status !== "ready" || !onGenerate) {
      setNote(`${quoteLabel}. Nothing was sent.`);
      return;
    }
    let media: GenerationSettings["media"];
    if (productFile) {
      setStoring(true);
      try {
        media = await storeGenerationFiles(brandId, [{ role: "image", file: productFile }]);
      } catch (error) {
        setNote(error instanceof Error ? `${error.message} Nothing was sent.` : "The product picture was not stored. Nothing was sent.");
        return;
      } finally {
        setStoring(false);
      }
    }
    const settings: GenerationSettings = { workflow: "Generate ads", resolution: "2k", quality: "high", aspect, batch, media };
    const queued = await onGenerate(brief, settings);
    if (!queued) return;
    setNote(
      `Queued ${batch} still${batch === 1 ? "" : "s"} on the mock worker for ${quoteLabel}. ${productFile ? "The product picture is stored for this job and the link expires in 15 minutes. " : "No product picture was attached. "}Live ad calls stay off. A person approves a post before it can be scheduled or published.`,
    );
  }

  const neighbors = [-2, -1, 1, 2].map((offset) => styles[(spot + offset + styles.length) % styles.length]).filter((item): item is Style => Boolean(item));

  return (
    <section className="studio-stage ads-stage">
      <h1 className="pulse-visually-hidden">Ads Studio</h1>
      <StudioMenu>
        <p>Studio</p>
        <a href="/app/studio" onClick={closeStudioMenu}>
          Home
        </a>
        <button
          onClick={() => {
            document.querySelector(".ads-explore")?.scrollIntoView({ block: "start" });
            closeStudioMenu();
          }}
          type="button"
        >
          Explore styles
        </button>
        <a href="/app/settings" onClick={closeStudioMenu}>
          Plans
        </a>
        <a href="/app/account" onClick={closeStudioMenu}>
          Account
        </a>
      </StudioMenu>
      <div className="ads-main">
        <div className="ads-hero">
          <div className="ads-sides">
            {neighbors.slice(0, 2).map((item) => (
              <button key={item.id} onClick={() => chooseStyle(item)} type="button">
                <img alt="" src={item.image} style={{ objectPosition: item.position }} />
              </button>
            ))}
          </div>
          {hero ? (
            <figure className="ads-frame">
              <img alt="" src={hero.image} style={{ objectPosition: hero.position }} />
              <figcaption>
                <small>Sample</small>
                {hero.name}
              </figcaption>
              <button aria-label="Previous sample" className="ads-nav ads-nav-prev" onClick={() => cycle(-1)} type="button">
                ‹
              </button>
              <button aria-label="Next sample" className="ads-nav ads-nav-next" onClick={() => cycle(1)} type="button">
                ›
              </button>
            </figure>
          ) : null}
          <div className="ads-sides">
            {neighbors.slice(2).map((item) => (
              <button key={item.id} onClick={() => chooseStyle(item)} type="button">
                <img alt="" src={item.image} style={{ objectPosition: item.position }} />
              </button>
            ))}
          </div>
        </div>
        <h2>
          Every ad format,
          <br />
          ready to review
        </h2>
        <p className="ads-lead">Still ad concepts from one brief. The ads API returns images at a fixed 2k size. A person approves a post before it can be scheduled or published.</p>
        <form className="ads-composer" onSubmit={(event) => void prepare(event)} ref={formRef}>
          <div className="ads-prompt">
            {style ? (
              <span className="ads-token">
                {style.name}
                <button aria-label="Clear style" onClick={() => setStyleId("")} type="button">
                  ×
                </button>
              </span>
            ) : null}
            <input
              aria-label="Ad brief"
              maxLength={5000}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Paste a script or describe your ad"
              value={prompt}
            />
          </div>
          <div className="ads-tools">
            <div className="ads-style">
              <button aria-expanded={styleOpen} onClick={() => setStyleOpen((open) => !open)} type="button">
                Style
              </button>
              {styleOpen ? (
                <div className="ads-style-menu" role="listbox" aria-label="Sample styles">
                  {styles.map((item) => (
                    <button aria-selected={item.id === styleId} key={item.id} onClick={() => chooseStyle(item)} role="option" type="button">
                      {item.name}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <label className="ads-chip">
              {productName || "Product"}
              <input
                accept="image/jpeg,image/png,image/webp"
                className="ads-file"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  setProductFile(file);
                  setProductName(file?.name ?? "");
                }}
                type="file"
              />
            </label>
            <button aria-pressed={avatar} className="ads-chip" onClick={() => setAvatar((value) => !value)} type="button">
              Avatar
            </button>
            <ChipSelect label="Aspect ratio" onChange={setAspect} options={aspects} value={aspect} />
            <div aria-label="Count" className="ads-stepper" role="group">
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
            <button className="ads-generate" disabled={storing} type="submit">
              {storing ? "Storing…" : "Generate"}
              <small>{quoteLabel}</small>
            </button>
          </div>
          <div className="ads-brief">
            <input aria-label="Niche" maxLength={1000} onChange={(event) => setNiche(event.target.value)} placeholder="Niche" value={niche} />
            <input aria-label="Audience" maxLength={2000} onChange={(event) => setAudience(event.target.value)} placeholder="Audience" value={audience} />
            <input aria-label="Language" maxLength={80} onChange={(event) => setLanguage(event.target.value)} placeholder="Language" value={language} />
          </div>
        </form>
        <p className="ads-note">
          {hasBrand ? "" : "Save a brand before a job can be queued. "}
          {productName ? `Product “${productName}” is stored when you generate. ` : "A product picture is optional. "}
          A style is sample direction in the brief. Live ad calls stay off.
          {note ? ` ${note}` : ""}
          {notice ? ` ${notice}` : ""}
        </p>
        <Featured title="Story ads" kicker="Sample" styles={styles.filter((item) => item.featured === "story")} onUse={chooseStyle} />
        <Featured title="Product ads" kicker="Sample" styles={styles.filter((item) => item.featured === "product")} onUse={chooseStyle} />
        <section aria-label="Explore styles" className="ads-explore">
          <h3>Explore styles</h3>
          <div className="ads-grid">
            {styles.map((item) => (
              <article key={item.id}>
                <button onClick={() => chooseStyle(item)} type="button">
                  <img alt="" src={item.image} style={{ objectPosition: item.position }} />
                  <span>
                    <small>Sample</small>
                    {item.name}
                  </span>
                </button>
              </article>
            ))}
          </div>
        </section>
        <section className="ads-setup" aria-label="Account setup">
          <article>
            <h3>Facebook Page</h3>
            <p>Not connected. Connecting a Page is not started from this page.</p>
            <a href="/app/settings">Account</a>
          </article>
          <article>
            <h3>Brand</h3>
            <p>{hasBrand ? "A brand is saved for this account." : "Save a brand before a job can be queued."}</p>
            <a href="/app/brand">Brand</a>
          </article>
        </section>
        <p className="ads-credits">
          Credits available {credits}. <a href="/app/settings">Plans</a>
        </p>
      </div>
    </section>
  );
}

function Featured({
  title,
  kicker,
  styles: items,
  onUse,
}: {
  title: string;
  kicker: string;
  styles: readonly Style[];
  onUse: (item: Style) => void;
}) {
  const first = items[0];
  return (
    <article className="ads-feature">
      <div>
        <p>{kicker}</p>
        <h3>{title}</h3>
        <p>These looks are examples. Choosing one writes that direction into the brief. The ads API does not take a style id, and it does not return a video.</p>
        {first ? (
          <button className="ads-use" onClick={() => onUse(first)} type="button">
            Use this style
          </button>
        ) : null}
      </div>
      <div className="ads-feature-row">
        {items.map((item) => (
          <button key={item.id} onClick={() => onUse(item)} type="button">
            <img alt="" src={item.image} style={{ objectPosition: item.position }} />
            <span>{item.name}</span>
          </button>
        ))}
      </div>
    </article>
  );
}
