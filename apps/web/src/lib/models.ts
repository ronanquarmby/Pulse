import { markedUpUsd } from "@pulse/creative";

export const MODEL_STORAGE_KEY = "pulse-model";

export type ModelKind = "image" | "video" | "character";

type Palette = {
  accent: string;
  accentHover: string;
  accentLight: string;
  accentSubtle: string;
};

const teal: Palette = { accent: "#0f766e", accentHover: "#115e59", accentLight: "#ccfbf1", accentSubtle: "#f0fdfa" };
const indigo: Palette = { accent: "#1d4ed8", accentHover: "#1e3a8a", accentLight: "#dbeafe", accentSubtle: "#eff6ff" };
const amber: Palette = { accent: "#b45309", accentHover: "#92400e", accentLight: "#ffedd5", accentSubtle: "#fff7ed" };
const cyan: Palette = { accent: "#0e7490", accentHover: "#155e75", accentLight: "#cffafe", accentSubtle: "#ecfeff" };
const green: Palette = { accent: "#166534", accentHover: "#14532d", accentLight: "#dcfce7", accentSubtle: "#f0fdf4" };
const rust: Palette = { accent: "#9a3412", accentHover: "#7c2d12", accentLight: "#ffedd5", accentSubtle: "#fff7ed" };
const slate: Palette = { accent: "#334155", accentHover: "#1e293b", accentLight: "#e2e8f0", accentSubtle: "#f8fafc" };

export type StudioModel = {
  id: string;
  name: string;
  kind: ModelKind;
  workflows: string[];
  accent: string;
  accentHover: string;
  accentLight: string;
  accentSubtle: string;
  still: string;
  /** Illustrative provider USD for one output. Null until a price is confirmed. */
  providerUsd: number | null;
};

function model(
  id: string,
  name: string,
  kind: ModelKind,
  workflows: string[],
  palette: Palette,
  providerUsd: number | null = null,
): StudioModel {
  return { id, name, kind, workflows, ...palette, still: `/home/models/${id}.jpg`, providerUsd };
}

const image = ["Text to image"];
const imageEdit = ["Text to image", "Image edit"];
const video = ["Text to video", "Image to video"];

export const studioModels: StudioModel[] = [
  model("chatgpt-image", "ChatGPT Image", "image", imageEdit, teal, 0.084),
  model("soul-standard", "SOUL", "image", image, teal),
  model("soul-2", "SOUL V2", "image", image, teal),
  model("soul-cinema", "SOUL Cinema", "image", image, slate),
  model("soul-id", "Soul ID", "character", ["Character reference"], teal),
  model("marketing-studio-image", "Marketing Studio", "image", ["2.0 Alpha", "2.5 Flare", "2.5 Sunburst"], green),
  model("ads-studio", "Ads Studio", "image", ["Generate ads"], amber),
  model("grok-image-2", "Grok Image 2.0", "image", imageEdit, rust),
  model("recraft-v4-1", "Recraft V4.1", "image", image, green),
  model("recraft-v4-1-pro", "Recraft V4.1 Pro", "image", image, green),
  model("recraft-v4-1-utility", "Recraft V4.1 Utility", "image", image, slate),
  model("recraft-v4-1-utility-pro", "Recraft V4.1 Utility Pro", "image", image, slate),
  model("qwen-image-3", "Qwen Image 3", "image", imageEdit, green),
  model("ideogram-4", "Ideogram 4.0", "image", image, indigo),
  model("z-image-turbo", "Z-Image Turbo", "image", image, cyan),
  model("genjutsu", "Genjutsu", "video", ["Motion transfer", "Object swap", "Restyle"], indigo),
  model("seedance-2", "Seedance 2.0", "video", video, amber),
  model("seedance-2-5", "Seedance 2.5", "video", [...video, "Edit video", "Extend video"], amber),
  model("kling-2-5-turbo", "Kling 2.5 Turbo", "video", video, indigo),
  model("kling-2-6", "Kling 2.6", "video", video, indigo),
  model("kling-2-6-motion-control", "Kling 2.6 Motion", "video", ["Motion control"], indigo),
  model("kling-3", "Kling 3.0", "video", video, indigo),
  model("kling-3-motion-control", "Kling 3.0 Motion", "video", ["Motion control"], indigo),
  model("kling-o3", "Kling O3", "video", [...video, "Edit video"], indigo),
  model("kling-omni", "Kling Omni", "video", [...video, "Edit video"], indigo),
  model("happy-horse-1", "Happy Horse 1.0", "video", video, amber),
  model("happy-horse-1-1", "HappyHorse 1.1", "video", video, amber),
  model("wan-2-6", "Wan 2.6", "video", video, cyan),
  model("wan-2-7", "Wan 2.7", "video", video, cyan),
  model("wan-3", "Wan 3.0", "video", video, cyan),
  model("wan-3-prime", "Wan 3.0 Prime", "video", video, cyan),
  model("cinema-studio-4", "Cinema Studio 4.0", "video", ["Text to video"], slate),
  model("ltx-2-5", "LTX-2.5", "video", video, cyan),
  model("minimax-h3", "MiniMax H3", "video", video, indigo),
  model("hailuo-2-3", "Hailuo 2.3", "video", video, cyan),
  model("pixverse-v6", "PixVerse V6", "video", video, amber),
  model("grok-video-1-5", "Grok Imagine Video 1.5", "video", video, rust),
];

export function findModel(id: string | null | undefined) {
  return studioModels.find((item) => item.id === id) ?? null;
}

export function modelPrice(item: StudioModel) {
  if (item.providerUsd === null) return null;
  return {
    usd: markedUpUsd(item.providerUsd),
    credits: Math.max(1, Math.round(markedUpUsd(item.providerUsd) * 100)),
  };
}

export function createsImages(item: StudioModel) {
  return item.workflows.some((workflow) => workflow === "Text to image" || workflow === "Image edit");
}
