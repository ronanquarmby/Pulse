"use client";

import { useState } from "react";

import { applyModelTheme } from "@/components/model-theme";
import { MODEL_STORAGE_KEY, studioModels, type StudioModel } from "@/lib/models";
import { studioDesks, toolHref, type DeskId } from "@/lib/studio-controls";
import { useLocale } from "@/lib/locale";

type Card = {
  label: string;
  image: string;
  href?: string;
  workflow?: string;
  desk?: DeskId;
  model?: string;
};

type Row = { label: string; href: string; icon: IconName };

const imageCards: Card[] = [
  { label: "Create image", href: "/app/studio/image", image: still("chatgpt-image") },
  { label: "Edit image", href: "/app/studio/edit", image: still("qwen-image-3") },
  { label: "Soul ID", href: "/app/studio/character", image: still("soul-id") },
  { label: "Text to image", workflow: "Text to image", desk: "image", image: still("soul-2") },
];

const videoCards: Card[] = [
  { label: "Create video", href: "/app/studio/video", image: still("seedance-2-5") },
  { label: "Edit video", href: "/app/studio/video/edit?workflow=edit-video", image: still("kling-3-motion-control") },
  { label: "Cinema Studio", href: "/app/studio/cinema", image: still("cinema-studio-4") },
  { label: "Genjutsu", model: "genjutsu", image: still("genjutsu") },
];

const imageFeatures: Row[] = [
  { label: "Text to image", href: toolHref("/app/studio/image", "Text to image"), icon: "image" },
  { label: "Image edit", href: "/app/studio/edit", icon: "edit" },
  { label: "Create character", href: "/app/studio/character", icon: "person" },
  { label: "Character reference", href: toolHref("/app/studio/image", "Character reference"), icon: "person" },
];

const videoFeatures: Row[] = [
  { label: "Text to video", href: toolHref("/app/studio/video", "Text to video"), icon: "video" },
  { label: "Image to video", href: toolHref("/app/studio/video", "Image to video"), icon: "film" },
  { label: "Motion transfer", href: toolHref("/app/studio/motion", "Motion transfer"), icon: "motion" },
  { label: "Object swap", href: toolHref("/app/studio/video", "Object swap"), icon: "swap" },
  { label: "Restyle", href: toolHref("/app/studio/video", "Restyle"), icon: "spark" },
  { label: "Motion control", href: toolHref("/app/studio/video/edit", "Motion control"), icon: "layers" },
  { label: "Explore motion", href: "/app/studio/motion", icon: "motion" },
];

const studioCards: Card[] = [
  { label: "Ads Studio", href: "/app/studio/ads", image: still("ads-studio") },
  { label: "Marketing Studio", href: "/app/studio/marketing", image: still("marketing-studio-image") },
];

const featureCards: Card[] = [
  { label: "AI Studio", href: "/app/studio", image: still("chatgpt-image") },
  { label: "Explore motion", href: "/app/studio/motion", image: still("genjutsu") },
  { label: "Text to image", workflow: "Text to image", desk: "image", image: still("grok-image-2") },
  { label: "Image to video", workflow: "Image to video", desk: "video", image: still("seedance-2-5") },
  { label: "Character reference", workflow: "Character reference", desk: "image", image: still("soul-cinema") },
  { label: "Motion control", workflow: "Motion control", desk: "video-edit", image: still("kling-2-6-motion-control") },
];

const studios = [
  { label: "Ads Studio", group: "Marketing", href: "/app/studio/ads", image: still("ads-studio") },
  { label: "Marketing Studio", group: "Marketing", href: "/app/studio/marketing", image: still("marketing-studio-image") },
  { label: "Cinema Studio", group: "Film", href: "/app/studio/cinema", image: still("cinema-studio-4") },
] as const;

const imageModels = ordered(
  studioModels.filter((item) => (item.kind === "image" || item.kind === "character") && item.id !== "ads-studio" && item.id !== "marketing-studio-image"),
  ["soul-2", "soul-standard", "chatgpt-image", "grok-image-2", "qwen-image-3"],
);
const videoModels = ordered(
  studioModels.filter((item) => item.kind === "video"),
  ["seedance-2-5", "seedance-2", "genjutsu", "wan-3", "kling-3"],
);

export function CatalogNav({ pathname, modelId, modelWorkflows }: { pathname: string; modelId?: string | null; modelWorkflows?: readonly string[] }) {
  const { t } = useLocale();
  return (
    <nav aria-label={t("Create")} className="pub-nav">
      <MegaMenu
        cards={imageCards}
        current={pathname === "/app/studio/image" || pathname === "/app/studio/edit"}
        features={imageFeatures}
        footer={imageModels[0] ?? null}
        href="/app/studio/image"
        label={t("Image")}
        modelId={modelId}
        modelWorkflows={modelWorkflows}
        models={imageModels}
      />
      <MegaMenu
        cards={videoCards}
        current={pathname.startsWith("/app/studio/video")}
        features={videoFeatures}
        footer={videoModels[0] ?? null}
        href="/app/studio/video"
        label={t("Video")}
        modelId={modelId}
        modelWorkflows={modelWorkflows}
        models={videoModels}
      />
      <StudioMenu current={pathname === "/app/studio/ads" || pathname === "/app/studio/marketing" || pathname === "/app/studio/cinema"} />
      <Menu
        cards={featureCards}
        current={pathname === "/app/studio/motion"}
        href="/app/studio"
        label={t("Features")}
        modelId={modelId}
        modelWorkflows={modelWorkflows}
      />
      <a aria-current={pathname === "/pricing" || pathname === "/app/plans" ? "page" : undefined} href={pathname.startsWith("/app") ? "/app/plans" : "/pricing"}>
        {t("Plans")}
      </a>
    </nav>
  );
}

function MegaMenu({
  label,
  href,
  current,
  cards,
  features,
  models,
  footer,
  modelId,
  modelWorkflows,
}: {
  label: string;
  href: string;
  current: boolean;
  cards: readonly Card[];
  features: readonly Row[];
  models: readonly StudioModel[];
  footer: StudioModel | null;
  modelId?: string | null;
  modelWorkflows?: readonly string[];
}) {
  const { t } = useLocale();
  const [openFeatures, setOpenFeatures] = useState(false);
  const [openModels, setOpenModels] = useState(false);
  const shownFeatures = openFeatures ? features : features.slice(0, 5);
  const shownModels = openModels ? models : models.slice(0, 5);
  return (
    <div className="pub-create">
      <a aria-current={current ? "page" : undefined} href={href}>
        {label}
        <CaretIcon />
      </a>
      <div className="pub-create-menu">
        <div className="pub-mega">
          <div className="pub-mega-cards">
            {cards.map((card) => {
              const model = card.model ? studioModels.find((item) => item.id === card.model) : null;
              return (
                <a href={model ? modelHref(model) : cardHref(card, modelId, modelWorkflows)} key={card.label} onClick={model ? () => rememberModel(model) : undefined}>
                  <img alt="" src={card.image} />
                  <span>{t(card.label)}</span>
                </a>
              );
            })}
          </div>
          <div className="pub-mega-cols">
            <div>
              <p>{t("Features")}</p>
              {shownFeatures.map((item) => (
                <a href={item.href} key={item.label}>
                  <NavIcon name={item.icon} />
                  {t(item.label)}
                </a>
              ))}
              {features.length > 5 ? (
                <button onClick={() => setOpenFeatures((value) => !value)} type="button">
                  {openFeatures ? t("Less") : t("More")}
                  <CaretIcon />
                </button>
              ) : null}
            </div>
            <div>
              <p>{t("Models")}</p>
              {shownModels.map((model) => (
                <a href={modelHref(model)} key={model.id} onClick={() => rememberModel(model)}>
                  <img alt="" src={model.still} />
                  {model.name}
                </a>
              ))}
              {models.length > 5 ? (
                <button onClick={() => setOpenModels((value) => !value)} type="button">
                  {openModels ? t("Less") : t("More")}
                  <CaretIcon />
                </button>
              ) : null}
            </div>
          </div>
          {footer ? (
            <a className="pub-mega-foot" href={modelHref(footer)} onClick={() => rememberModel(footer)}>
              <img alt="" src={footer.still} />
              <strong>{footer.name}</strong>
              <span>{t(footer.workflows[0] ?? "Open")}</span>
              <em>{t("Open")}</em>
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function StudioMenu({ current }: { current: boolean }) {
  const { t } = useLocale();
  const [group, setGroup] = useState("All");
  const groups = ["All", ...new Set(studios.map((item) => item.group))];
  const shown = studios.filter((item) => group === "All" || item.group === group);
  return (
    <div className="pub-create">
      <a aria-current={current ? "page" : undefined} href="/app/studio/ads">
        {t("Studio")}
        <CaretIcon />
      </a>
      <div className="pub-create-menu">
        <div className="pub-studio">
          <p className="pub-studio-title">
            <NavIcon name="spark" />
            {t("Studios")}
          </p>
          <div className="pub-studio-filters" role="group" aria-label={t("Studio group")}>
            {groups.map((item) => (
              <button aria-pressed={item === group} key={item} onClick={() => setGroup(item)} type="button">
                {t(item)}
              </button>
            ))}
          </div>
          <div className="pub-studio-grid">
            {shown.map((item) => {
              const model = "modelId" in item ? studioModels.find((entry) => entry.id === item.modelId) : null;
              return (
                <a href={model ? modelHref(model) : item.href} key={item.label} onClick={model ? () => rememberModel(model) : undefined}>
                  <img alt="" src={item.image} />
                  <span>{t(item.label)}</span>
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function Menu({
  label,
  href,
  cards,
  current,
  modelId,
  modelWorkflows,
}: {
  label: string;
  href: string;
  cards: readonly Card[];
  current: boolean;
  modelId?: string | null;
  modelWorkflows?: readonly string[];
}) {
  const { t } = useLocale();
  return (
    <div className={cards.length <= 2 ? "pub-create is-pair" : "pub-create"}>
      <a aria-current={current ? "page" : undefined} href={href}>
        {label}
        <CaretIcon />
      </a>
      <div className="pub-create-menu">
        <div className="pub-create-panel">
          {cards.map((card) => (
            <a className="pub-nav-card" href={cardHref(card, modelId, modelWorkflows)} key={card.label} style={{ backgroundImage: `url("${card.image}")` }}>
              <span>{t(card.label)}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

function cardHref(card: Card, modelId?: string | null, modelWorkflows?: readonly string[]) {
  if (card.workflow && card.desk) {
    const desk = studioDesks.find((item) => item.id === card.desk);
    if (!desk) return card.href ?? "/app/studio";
    return toolHref(desk.path, card.workflow, modelId, modelWorkflows);
  }
  return card.href ?? "/app/studio";
}

function modelHref(model: StudioModel) {
  const workflow = model.workflows[0];
  if (!workflow) return "/app/studio";
  const desk = studioDesks.find((item) => item.id === deskFor(workflow));
  if (!desk) return "/app/studio";
  return toolHref(desk.path, workflow, model.id, model.workflows);
}

function deskFor(workflow: string): DeskId {
  if (workflow === "Generate ads") return "ads";
  if (workflow === "2.0 Alpha" || workflow === "2.5 Flare" || workflow === "2.5 Sunburst") return "marketing";
  if (workflow === "Image edit") return "image-edit";
  if (workflow === "Text to image" || workflow === "Character reference") return "image";
  if (workflow === "Motion control" || workflow === "Edit video" || workflow === "Extend video") return "video-edit";
  return "video";
}

function ordered(items: StudioModel[], first: string[]) {
  const rank = new Map(first.map((id, index) => [id, index]));
  return [...items].sort((left, right) => (rank.get(left.id) ?? 100) - (rank.get(right.id) ?? 100) || left.name.localeCompare(right.name));
}

function rememberModel(model: StudioModel) {
  window.localStorage.setItem(MODEL_STORAGE_KEY, model.id);
  applyModelTheme(model.id);
  window.dispatchEvent(new Event("pulse-model"));
}

function still(id: string) {
  return studioModels.find((item) => item.id === id)?.still ?? "/home/models/chatgpt-image.jpg";
}

type IconName = "image" | "edit" | "person" | "video" | "film" | "motion" | "swap" | "spark" | "layers" | "model";

function NavIcon({ name }: { name: IconName }) {
  const paths: Record<IconName, string> = {
    image: "M4 6.5h12v9H4zM7 13.5l2-2 3 3",
    edit: "M5 13.5 12.5 6l1.5 1.5L6.5 15H5z",
    person: "M9 8.2a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM5 15c.4-2 1.8-3 4-3s3.6 1 4 3",
    video: "M4 6h8v7H4zM12 9l3-1.5v6L12 12",
    film: "M4 5h12v10H4zM7 5v10M13 5v10",
    motion: "M4 12h8M9 8l3 4-3 4",
    swap: "M5 7h8M11 4l3 3-3 3M15 13H7M9 10l-3 3 3 3",
    spark: "M9 3.5 10.2 7 13.5 8.2 10.2 9.4 9 13 7.8 9.4 4.5 8.2 7.8 7Z",
    layers: "M9 4 15 7 9 10 3 7ZM4 11l5 3 5-3M4 14l5 3 5-3",
    model: "M6 4v10M12 4v10M6 9h6",
  };
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 18 18" width="16">
      <path d={paths[name]} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.4" />
    </svg>
  );
}

function CaretIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="14" viewBox="0 0 14 14" width="14">
      <path d="M3 5.2 7 9l4-3.8" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}
