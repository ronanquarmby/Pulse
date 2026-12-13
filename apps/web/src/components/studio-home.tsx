"use client";

import { motionLibrary } from "@/content/motion-library";
import { useLocale } from "@/lib/locale";
import { studioModels, MODEL_STORAGE_KEY, type StudioModel } from "@/lib/models";
import { studioDesks, toolHref, type DeskId } from "@/lib/studio-controls";

import { MotionLibraryGrid } from "./motion-library-grid";
import { applyModelTheme, useSelectedModel } from "./model-theme";

const features: { id: DeskId; size: string; kicker: string; copy: string; still: string; position?: string }[] = [
  { id: "image", size: "feature", kicker: "Image", copy: "Describe a picture. You can switch the model in the prompt box.", still: "/home/models/chatgpt-image.jpg" },
  { id: "video", size: "tall", kicker: "Video", copy: "Start from text, a picture, or a motion reference.", still: "/home/models/seedance.jpg" },
  { id: "image-edit", size: "square", kicker: "Image", copy: "Change a picture you already have.", still: "/home/models/qwen.jpg" },
  { id: "video-edit", size: "square", kicker: "Video", copy: "Change a clip with a prompt, or continue it.", still: "/home/models/kling.jpg" },
  { id: "motion", size: "square", kicker: "Reference", copy: "Browse motions, then use one as a reference.", still: "/home/models/wan.jpg" },
  { id: "marketing", size: "band", kicker: "Studio", copy: "Product stills from a prompt, an avatar, and a product.", still: "/home/models/grok.jpg" },
  { id: "ads", size: "band", kicker: "Studio", copy: "Still ad concepts from one brief.", still: "/home/models/kling.jpg", position: "left center" },
  { id: "cinema", size: "band", kicker: "Studio", copy: "A cinema still, or a clip with camera, light, and palette.", still: "/home/models/chatgpt-image.jpg", position: "center" },
];

const workflows: { desk: DeskId; workflow: string; size: string; still: string; position: string }[] = [
  { desk: "image", workflow: "Text to image", size: "tile", still: "/home/models/qwen.jpg", position: "right center" },
  { desk: "image", workflow: "Character reference", size: "tile", still: "/home/models/seedance.jpg", position: "center 30%" },
  { desk: "image-edit", workflow: "Image edit", size: "tile", still: "/home/models/chatgpt-image.jpg", position: "right top" },
  { desk: "video", workflow: "Text to video", size: "tile", still: "/home/models/seedance.jpg", position: "left center" },
  { desk: "video", workflow: "Image to video", size: "tile", still: "/home/models/grok.jpg", position: "70% center" },
  { desk: "video", workflow: "Motion transfer", size: "tile", still: "/home/models/wan.jpg", position: "left center" },
  { desk: "video", workflow: "Object swap", size: "tile", still: "/home/models/kling.jpg", position: "right center" },
  { desk: "video", workflow: "Restyle", size: "tile", still: "/home/models/qwen.jpg", position: "left top" },
  { desk: "video-edit", workflow: "Motion control", size: "tile", still: "/home/models/wan.jpg", position: "center top" },
];

const popularIds = ["chatgpt-image", "soul-2", "genjutsu", "kling-3", "seedance-2", "wan-2-7", "grok-image-2", "qwen-image-3"];

export function StudioHome() {
  const { t } = useLocale();
  const selected = useSelectedModel();
  return (
    <section className="studio-stage studio-home-stage">
      <h1 className="pulse-visually-hidden">{t("AI Studio")}</h1>
      <div className="studio-home">
        <div className="studio-bento">
          {features.map((item) => {
            const desk = studioDesks.find((entry) => entry.id === item.id);
            if (!desk) return null;
            const href = item.id === "video-edit" ? "/app/studio/video/edit?workflow=edit-video" : desk.path;
            return (
              <a className="studio-home-card" data-size={item.size} href={href} key={item.id} style={{ backgroundImage: `linear-gradient(180deg, rgb(8 16 28 / 8%), rgb(8 16 28 / 72%)), url(${item.still})`, backgroundPosition: item.position }}>
                <span>{t(item.kicker)}</span>
                <strong>{t(desk.label)}</strong>
                <small>{t(item.copy)}</small>
              </a>
            );
          })}
          {workflows.map((item) => {
            const desk = studioDesks.find((entry) => entry.id === item.desk);
            if (!desk) return null;
            return (
              <a
                className="studio-home-card"
                data-size={item.size}
                href={toolHref(desk.path, item.workflow, selected?.id, selected?.workflows)}
                key={item.workflow}
                style={{ backgroundImage: `linear-gradient(180deg, rgb(8 16 28 / 8%), rgb(8 16 28 / 72%)), url(${item.still})`, backgroundPosition: item.position }}
              >
                <span>{t("Open")}</span>
                <strong>{t(item.workflow)}</strong>
              </a>
            );
          })}
        </div>
        <div className="studio-home-heading">
          <h2 className="pulse-visually-hidden">Popular models</h2>
          <span aria-hidden="true" className="studio-home-banner">
            <span className="studio-home-banner-set">
              <span>Popular models</span>
              <span>Popular models</span>
              <span>Popular models</span>
              <span>Popular models</span>
            </span>
            <span className="studio-home-banner-set">
              <span>Popular models</span>
              <span>Popular models</span>
              <span>Popular models</span>
              <span>Popular models</span>
            </span>
          </span>
        </div>
        <div className="studio-model-grid">
          {popularIds.map((id) => {
            const model = studioModels.find((item) => item.id === id);
            if (!model) return null;
            return <ModelCard key={model.id} model={model} selected={selected?.id === model.id} />;
          })}
        </div>
      </div>
    </section>
  );
}

export function MotionBoard() {
  const { t } = useLocale();
  return (
    <section className="studio-stage studio-home-stage">
      <div className="studio-home">
        <header className="studio-home-intro">
          <p>{t("Reference")}</p>
          <h1>{t("Explore motion")}</h1>
          <span>Use one of these clips as a reference when you create a video. Live video calls stay off.</span>
        </header>
        <MotionLibraryGrid clips={motionLibrary} />
      </div>
    </section>
  );
}

function ModelCard({ model, selected }: { model: StudioModel; selected: boolean }) {
  const workflow = model.workflows[0];
  const desk = studioDesks.find((item) => workflow && item.workflows.includes(workflow) && item.canvas !== "hub" && item.canvas !== "motion");
  function choose() {
    window.localStorage.setItem(MODEL_STORAGE_KEY, model.id);
    applyModelTheme(model.id);
    window.dispatchEvent(new Event("pulse-model"));
  }
  return (
    <article className={selected ? "studio-model-card is-set" : "studio-model-card"}>
      <button onClick={choose} type="button">
        <span className="studio-model-still">
          <img alt="" src={model.still} />
        </span>
        <span>
          <strong>{model.name}</strong>
          <small>{selected ? "Set for content" : workflow}</small>
        </span>
      </button>
      {desk && workflow ? <a href={toolHref(desk.path, workflow, model.id, model.workflows)}>Use {model.name}</a> : null}
    </article>
  );
}
