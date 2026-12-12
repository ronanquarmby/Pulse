import { studioModels, type StudioModel } from "./models";

export type DeskId = "hub" | "image" | "image-edit" | "character" | "video" | "video-edit" | "motion" | "ads" | "marketing" | "cinema";

export type StudioDesk = {
  id: DeskId;
  label: string;
  path: string;
  workflows: readonly string[];
  canvas: "hub" | "image" | "video" | "motion" | "campaign";
};

export const studioDesks: readonly StudioDesk[] = [
  { id: "hub", label: "AI Studio", path: "/app/studio", workflows: [], canvas: "hub" },
  { id: "image", label: "Create image", path: "/app/studio/image", workflows: ["Text to image", "Character reference"], canvas: "image" },
  { id: "image-edit", label: "Edit image", path: "/app/studio/edit", workflows: ["Image edit"], canvas: "image" },
  { id: "character", label: "Create character", path: "/app/studio/character", workflows: ["Character reference"], canvas: "image" },
  {
    id: "video",
    label: "Create video",
    path: "/app/studio/video",
    workflows: ["Text to video", "Image to video", "Motion transfer", "Object swap", "Restyle"],
    canvas: "video",
  },
  {
    id: "video-edit",
    label: "Edit video",
    path: "/app/studio/video/edit",
    workflows: ["Edit video", "Extend video", "Motion control"],
    canvas: "video",
  },
  {
    id: "motion",
    label: "Explore motion",
    path: "/app/studio/motion",
    workflows: ["Motion transfer", "Motion control", "Object swap", "Restyle"],
    canvas: "motion",
  },
  { id: "ads", label: "Ads Studio", path: "/app/studio/ads", workflows: ["Generate ads"], canvas: "campaign" },
  { id: "cinema", label: "Cinema Studio", path: "/app/studio/cinema", workflows: ["Text to video"], canvas: "video" },
  {
    id: "marketing",
    label: "Marketing Studio",
    path: "/app/studio/marketing",
    workflows: ["2.0 Alpha", "2.5 Flare", "2.5 Sunburst"],
    canvas: "campaign",
  },
];

function deskById(id: DeskId) {
  return studioDesks.find((item) => item.id === id) ?? null;
}

export function parseDesk(parts: string[] | undefined): StudioDesk | null {
  if (!parts || parts.length === 0) return deskById("hub");
  if (parts.length === 1 && parts[0] === "image") return deskById("image");
  if (parts.length === 1 && parts[0] === "edit") return deskById("image-edit");
  if (parts.length === 1 && parts[0] === "character") return deskById("character");
  if (parts.length === 1 && parts[0] === "video") return deskById("video");
  if (parts.length === 1 && parts[0] === "motion") return deskById("motion");
  if (parts.length === 1 && parts[0] === "ads") return deskById("ads");
  if (parts.length === 1 && parts[0] === "marketing") return deskById("marketing");
  if (parts.length === 1 && parts[0] === "cinema") return deskById("cinema");
  if (parts.length === 2 && parts[0] === "video" && parts[1] === "edit") return deskById("video-edit");
  return null;
}

export function toolHref(path: string, workflow: string, modelId?: string | null, modelWorkflows?: readonly string[]) {
  const params = new URLSearchParams();
  params.set("workflow", workflowSlug(workflow));
  if (modelId && modelWorkflows?.includes(workflow)) params.set("model", modelId);
  return `${path}?${params.toString()}`;
}

export function workflowSlug(label: string) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function modelsForDesk(desk: StudioDesk) {
  return studioModels.filter((item) => item.workflows.some((workflow) => desk.workflows.includes(workflow)));
}

export function workflowsFor(desk: StudioDesk, models: readonly StudioModel[]) {
  return desk.workflows.filter((workflow) => models.some((item) => item.workflows.includes(workflow)));
}

export type ModelControls = {
  aspects?: readonly string[];
  resolutions?: readonly string[];
  qualities?: readonly string[];
  speeds?: readonly string[];
  batches?: readonly number[];
  enhance?: boolean;
  negative?: boolean;
  reasoning?: readonly string[];
  formats?: readonly string[];
  references?: number;
  style?: "general" | "fixed";
  character?: boolean;
  lockedResolution?: string;
};

const soulAspects = ["1:1", "3:4", "4:3", "2:3", "3:2", "9:16", "16:9"] as const;
const soulResolutions = ["720p", "1080p"] as const;

const controls: Record<string, ModelControls> = {
  "chatgpt-image": { aspects: ["1:1", "3:4", "4:3", "9:16", "16:9"] },
  "soul-standard": {
    aspects: soulAspects,
    resolutions: soulResolutions,
    batches: [1, 2, 3, 4],
    enhance: true,
    style: "general",
    character: true,
  },
  "soul-2": {
    aspects: soulAspects,
    resolutions: soulResolutions,
    batches: [1, 2, 3, 4],
    enhance: true,
    style: "general",
    character: true,
  },
  "soul-cinema": {
    aspects: soulAspects,
    resolutions: soulResolutions,
    batches: [1, 2, 3, 4],
    style: "fixed",
    character: true,
  },
  "soul-id": { character: true },
  "marketing-studio-image": {
    aspects: ["auto", "1:1", "3:2", "2:3", "4:3", "3:4", "16:9", "9:16", "21:9"],
    resolutions: ["1k", "2k", "4k"],
    qualities: ["low", "medium", "high"],
    enhance: true,
    references: 16,
  },
  "ads-studio": {
    aspects: ["1:1", "4:5", "5:4", "16:9", "9:16", "4:3", "3:4", "21:9", "3:2", "2:3", "2:1", "1:2", "3:1", "1:3"],
    batches: [1, 2, 3, 4, 5, 6, 7, 8],
    references: 10,
    lockedResolution: "2k",
  },
  "grok-image-2": {
    aspects: ["auto", "1:1", "1:2", "2:1", "3:2", "2:3", "4:3", "3:4", "16:9", "9:16"],
    resolutions: ["1k", "2k"],
    qualities: ["low", "medium"],
    references: 10,
  },
  "recraft-v4-1": {
    aspects: ["1:1", "2:1", "1:2", "3:2", "2:3", "4:3", "3:4", "5:4", "4:5", "6:10", "14:10", "10:14", "16:9", "9:16"],
    resolutions: ["1k"],
    formats: ["jpg", "png", "webp"],
  },
  "recraft-v4-1-pro": {
    aspects: ["1:1", "2:1", "1:2", "3:2", "2:3", "4:3", "3:4", "5:4", "4:5", "6:10", "14:10", "10:14", "16:9", "9:16"],
    resolutions: ["2k"],
    formats: ["jpg", "png", "webp"],
  },
  "recraft-v4-1-utility": {
    aspects: ["1:1", "2:1", "1:2", "3:2", "2:3", "4:3", "3:4", "5:4", "4:5", "6:10", "14:10", "10:14", "16:9", "9:16"],
    resolutions: ["1k"],
    formats: ["jpg", "png", "webp"],
  },
  "recraft-v4-1-utility-pro": {
    aspects: ["1:1", "2:1", "1:2", "3:2", "2:3", "4:3", "3:4", "5:4", "4:5", "6:10", "14:10", "10:14", "16:9", "9:16"],
    resolutions: ["2k"],
    formats: ["jpg", "png", "webp"],
  },
  "qwen-image-3": {
    aspects: ["1:1", "2:3", "3:2", "3:4", "4:3", "7:9", "9:7", "9:16", "16:9", "21:9"],
    resolutions: ["1k", "2k"],
    negative: true,
    reasoning: ["direct", "agent"],
    references: 3,
  },
  "ideogram-4": {
    aspects: ["1:1", "3:4", "4:3", "2:3", "3:2", "4:5", "5:4", "9:16", "16:9", "1:2", "2:1", "1:3", "3:1"],
    speeds: ["TURBO", "DEFAULT", "QUALITY"],
    references: 1,
  },
  "z-image-turbo": {
    resolutions: ["1k", "2k"],
    enhance: true,
  },
};

const emptyControls: ModelControls = {};

export function controlsFor(modelId: string) {
  return controls[modelId] ?? emptyControls;
}
