import { workflowSlug } from "./studio-controls";

export type VideoControls = {
  prompt: "required" | "optional";
  resolutions?: readonly string[];
  aspects?: readonly string[];
  duration?: { min: number; max: number; default: number };
  audio?: boolean;
  modes?: readonly string[];
  durationSteps?: readonly number[];
  bitrate?: readonly string[];
  formats?: readonly string[];
  video?: { minSeconds?: number; maxSeconds?: number };
  images?: { min: number; max: number; label: string; maxBytes?: number };
  orientations?: readonly string[];
  stylePreset?: boolean;
};

const genjutsuVideo = { minSeconds: 4, maxSeconds: 30 } as const;
const genjutsuResolutions = ["480p", "720p", "1080p"] as const;
const wideAspects = ["16:9", "4:3", "1:1", "3:4", "9:16", "21:9"] as const;

const videoControls: Record<string, VideoControls> = {
  "genjutsu:motion-transfer": {
    prompt: "optional",
    resolutions: genjutsuResolutions,
    video: genjutsuVideo,
    images: { min: 1, max: 8, label: "Characters, products, or clothes" },
  },
  "genjutsu:object-swap": {
    prompt: "optional",
    resolutions: genjutsuResolutions,
    video: genjutsuVideo,
    images: { min: 1, max: 8, label: "Characters, products, or clothes" },
  },
  "genjutsu:restyle": {
    prompt: "optional",
    resolutions: genjutsuResolutions,
    video: genjutsuVideo,
    images: { min: 0, max: 5, label: "Character pictures" },
    stylePreset: true,
  },
  "seedance-2:text-to-video": {
    prompt: "required",
    duration: { min: 4, max: 15, default: 5 },
    resolutions: ["480p", "720p", "1080p", "4k"],
    aspects: wideAspects,
    audio: true,
  },
  "seedance-2:image-to-video": {
    prompt: "required",
    duration: { min: 4, max: 15, default: 5 },
    resolutions: ["480p", "720p", "1080p", "4k"],
    images: { min: 1, max: 1, label: "Starting picture" },
  },
  "seedance-2-5:text-to-video": {
    prompt: "required",
    duration: { min: 4, max: 30, default: 5 },
    resolutions: ["480p", "720p", "1080p"],
    aspects: wideAspects,
    audio: true,
    bitrate: ["standard", "high"],
    formats: ["mp4", "mov"],
  },
  "seedance-2-5:image-to-video": {
    prompt: "required",
    duration: { min: 4, max: 30, default: 5 },
    resolutions: ["480p", "720p", "1080p"],
    bitrate: ["standard", "high"],
    images: { min: 1, max: 1, label: "Starting picture" },
  },
  "wan-2-7:text-to-video": {
    prompt: "required",
    duration: { min: 2, max: 15, default: 5 },
    resolutions: ["720p", "1080p"],
    aspects: ["16:9", "9:16", "1:1", "4:3", "3:4"],
  },
  "wan-2-7:image-to-video": {
    prompt: "required",
    duration: { min: 2, max: 15, default: 5 },
    resolutions: ["720p", "1080p"],
    images: { min: 1, max: 1, label: "Starting picture" },
  },
  "wan-2-6:text-to-video": {
    prompt: "required",
    duration: { min: 5, max: 15, default: 5 },
    durationSteps: [5, 10, 15],
    resolutions: ["720p", "1080p"],
  },
  "wan-2-6:image-to-video": {
    prompt: "required",
    duration: { min: 5, max: 15, default: 5 },
    durationSteps: [5, 10, 15],
    resolutions: ["480p", "720p", "1080p"],
    images: { min: 1, max: 1, label: "Starting picture" },
  },
  "wan-3:text-to-video": {
    prompt: "required",
    duration: { min: 2, max: 30, default: 5 },
    resolutions: ["480p", "720p", "1080p"],
  },
  "wan-3:image-to-video": {
    prompt: "required",
    duration: { min: 2, max: 30, default: 5 },
    resolutions: ["480p", "720p", "1080p"],
    images: { min: 1, max: 1, label: "Starting picture" },
  },
  "wan-3-prime:text-to-video": {
    prompt: "required",
    duration: { min: 2, max: 30, default: 5 },
    resolutions: ["480p", "720p", "1080p"],
  },
  "wan-3-prime:image-to-video": {
    prompt: "required",
    duration: { min: 2, max: 30, default: 5 },
    resolutions: ["480p", "720p", "1080p"],
    images: { min: 1, max: 1, label: "Starting picture" },
  },
  "kling-2-5-turbo:text-to-video": {
    prompt: "required",
    duration: { min: 5, max: 10, default: 5 },
    durationSteps: [5, 10],
    resolutions: ["720p"],
  },
  "kling-2-5-turbo:image-to-video": {
    prompt: "required",
    duration: { min: 5, max: 10, default: 5 },
    durationSteps: [5, 10],
    resolutions: ["720p"],
    images: { min: 1, max: 1, label: "Starting picture" },
  },
  "kling-2-6:text-to-video": {
    prompt: "required",
    duration: { min: 5, max: 10, default: 5 },
    durationSteps: [5, 10],
    resolutions: ["1080p"],
    audio: true,
  },
  "kling-2-6:image-to-video": {
    prompt: "required",
    duration: { min: 5, max: 10, default: 5 },
    durationSteps: [5, 10],
    resolutions: ["1080p"],
    audio: true,
    images: { min: 1, max: 1, label: "Starting picture" },
  },
  "kling-2-6-motion-control:motion-control": {
    prompt: "optional",
    modes: ["pro", "std"],
    resolutions: ["1080p"],
    orientations: ["video", "image"],
    audio: true,
    video: { minSeconds: 3, maxSeconds: 30 },
    images: { min: 1, max: 1, label: "Character picture", maxBytes: 10 * 1024 * 1024 },
  },
  "kling-3:text-to-video": {
    prompt: "required",
    duration: { min: 3, max: 15, default: 5 },
    resolutions: ["720p", "1080p", "4k"],
    audio: true,
  },
  "kling-3:image-to-video": {
    prompt: "required",
    duration: { min: 3, max: 15, default: 5 },
    resolutions: ["720p", "1080p", "4k"],
    audio: true,
    images: { min: 1, max: 1, label: "Starting picture" },
  },
  "kling-3-motion-control:motion-control": {
    prompt: "optional",
    modes: ["pro", "std"],
    resolutions: ["1080p"],
    orientations: ["video", "image"],
    audio: true,
    video: { minSeconds: 3, maxSeconds: 30 },
    images: { min: 1, max: 1, label: "Character picture", maxBytes: 10 * 1024 * 1024 },
  },
  "kling-o3:edit-video": {
    prompt: "required",
    modes: ["pro", "std", "4k"],
    video: { minSeconds: 3, maxSeconds: 15.5 },
    images: { min: 0, max: 4, label: "Reference pictures" },
  },
  "kling-omni:edit-video": {
    prompt: "required",
    modes: ["pro", "std"],
    video: { minSeconds: 3, maxSeconds: 10 },
    images: { min: 0, max: 4, label: "Reference pictures" },
  },
  "seedance-2-5:edit-video": {
    prompt: "required",
    resolutions: ["480p", "720p", "1080p"],
    bitrate: ["standard", "high"],
    audio: true,
    video: { minSeconds: 4, maxSeconds: 30 },
    images: { min: 0, max: 30, label: "Reference pictures" },
  },
  "seedance-2-5:extend-video": {
    prompt: "required",
    duration: { min: 4, max: 30, default: 5 },
    resolutions: ["480p", "720p", "1080p"],
    bitrate: ["standard", "high"],
    audio: true,
    video: { minSeconds: 4, maxSeconds: 30 },
    images: { min: 0, max: 30, label: "Reference pictures" },
  },
  "kling-o3:image-to-video": {
    prompt: "required",
    duration: { min: 3, max: 15, default: 5 },
    resolutions: ["720p", "1080p"],
    audio: true,
    images: { min: 1, max: 1, label: "Starting picture" },
  },
  "kling-omni:image-to-video": {
    prompt: "required",
    duration: { min: 5, max: 10, default: 5 },
    durationSteps: [5, 10],
    resolutions: ["720p", "1080p"],
    images: { min: 1, max: 1, label: "Starting picture" },
  },
  "pixverse-v6:text-to-video": {
    prompt: "required",
    duration: { min: 1, max: 15, default: 5 },
    resolutions: ["360p", "540p", "720p", "1080p"],
    audio: true,
  },
  "pixverse-v6:image-to-video": {
    prompt: "required",
    duration: { min: 1, max: 15, default: 5 },
    resolutions: ["360p", "540p", "720p", "1080p"],
    audio: true,
    images: { min: 1, max: 1, label: "Starting picture" },
  },
  "grok-video-1-5:text-to-video": {
    prompt: "required",
    duration: { min: 1, max: 15, default: 5 },
    resolutions: ["480p", "720p", "1080p"],
  },
  "grok-video-1-5:image-to-video": {
    prompt: "required",
    duration: { min: 1, max: 15, default: 5 },
    resolutions: ["480p", "720p", "1080p"],
    images: { min: 1, max: 1, label: "Starting picture" },
  },
  "happy-horse-1:text-to-video": {
    prompt: "required",
    duration: { min: 3, max: 15, default: 15 },
    durationSteps: [3, 15],
    resolutions: ["1080p"],
  },
  "happy-horse-1:image-to-video": {
    prompt: "required",
    duration: { min: 3, max: 15, default: 15 },
    durationSteps: [3, 15],
    resolutions: ["1080p"],
    images: { min: 1, max: 1, label: "Starting picture" },
  },
  "happy-horse-1-1:text-to-video": {
    prompt: "required",
    duration: { min: 3, max: 15, default: 15 },
    durationSteps: [3, 15],
    resolutions: ["1080p"],
  },
  "happy-horse-1-1:image-to-video": {
    prompt: "required",
    duration: { min: 3, max: 15, default: 15 },
    durationSteps: [3, 15],
    resolutions: ["1080p"],
    images: { min: 1, max: 1, label: "Starting picture" },
  },
  "cinema-studio-4:text-to-video": {
    prompt: "required",
    duration: { min: 4, max: 30, default: 5 },
    resolutions: ["480p", "720p"],
    aspects: ["16:9", "4:3", "1:1", "3:4", "9:16", "21:9"],
  },
  "hailuo-2-3:text-to-video": {
    prompt: "required",
    duration: { min: 6, max: 10, default: 6 },
    durationSteps: [6, 10],
    resolutions: ["768p"],
  },
  "hailuo-2-3:image-to-video": {
    prompt: "required",
    duration: { min: 6, max: 10, default: 6 },
    durationSteps: [6, 10],
    resolutions: ["768p"],
    images: { min: 1, max: 1, label: "Starting picture" },
  },
  "ltx-2-5:text-to-video": {
    prompt: "required",
    modes: ["Fast", "Pro"],
    duration: { min: 6, max: 10, default: 6 },
    durationSteps: [6, 8, 10],
    resolutions: ["720p", "1080p", "2k", "4k"],
    aspects: ["16:9", "9:16"],
  },
  "ltx-2-5:image-to-video": {
    prompt: "required",
    modes: ["Fast", "Pro"],
    duration: { min: 6, max: 10, default: 6 },
    durationSteps: [6, 8, 10],
    resolutions: ["720p", "1080p", "2k", "4k"],
    images: { min: 1, max: 1, label: "Starting picture" },
  },
  "minimax-h3:text-to-video": {
    prompt: "required",
    modes: ["Highspeed", "Lite"],
    duration: { min: 4, max: 15, default: 5 },
    resolutions: ["480p", "768p"],
    aspects: ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"],
  },
  "minimax-h3:image-to-video": {
    prompt: "required",
    modes: ["Highspeed", "Lite"],
    duration: { min: 4, max: 15, default: 5 },
    resolutions: ["480p", "768p"],
    images: { min: 1, max: 1, label: "Starting picture" },
  },
};

const emptyControls: VideoControls = { prompt: "required" };
const imageFallback: VideoControls = { prompt: "required", images: { min: 1, max: 1, label: "Starting picture" } };
const motionFallback: VideoControls = {
  prompt: "optional",
  video: {},
  images: { min: 1, max: 1, label: "Reference picture" },
};
const restyleFallback: VideoControls = { prompt: "optional", video: {}, stylePreset: true };

export function videoControlsFor(modelId: string, workflow: string): VideoControls {
  const known = videoControls[`${modelId}:${workflowSlug(workflow)}`];
  if (known) return known;
  if (workflow === "Image to video") return imageFallback;
  if (workflow === "Motion control" || workflow === "Motion transfer" || workflow === "Object swap") return motionFallback;
  if (workflow === "Restyle") return restyleFallback;
  return emptyControls;
}
