export type ExploreLook = {
  id: string;
  kind: "image" | "video";
  src: string;
  width: number;
  height: number;
};

const portraits: ExploreLook[] = [
  { id: "ads-studio", kind: "image", src: "/home/models/ads-studio.jpg", width: 960, height: 1440 },
  { id: "cinema-studio-4", kind: "image", src: "/home/models/cinema-studio-4.jpg", width: 960, height: 1440 },
  { id: "genjutsu", kind: "image", src: "/home/models/genjutsu.jpg", width: 960, height: 1440 },
  { id: "happy-horse-1-1", kind: "image", src: "/home/models/happy-horse-1-1.jpg", width: 960, height: 1138 },
  { id: "ideogram-4", kind: "image", src: "/home/models/ideogram-4.jpg", width: 960, height: 1440 },
  { id: "kling-2-6-motion-control", kind: "image", src: "/home/models/kling-2-6-motion-control.jpg", width: 960, height: 1440 },
  { id: "kling-3", kind: "image", src: "/home/models/kling-3.jpg", width: 960, height: 1440 },
  { id: "kling-3-motion-control", kind: "image", src: "/home/models/kling-3-motion-control.jpg", width: 960, height: 1440 },
  { id: "ltx-2-5", kind: "image", src: "/home/models/ltx-2-5.jpg", width: 960, height: 1440 },
  { id: "minimax-h3", kind: "image", src: "/home/models/minimax-h3.jpg", width: 960, height: 1709 },
  { id: "pixverse-v6", kind: "image", src: "/home/models/pixverse-v6.jpg", width: 960, height: 1279 },
  { id: "recraft-v4-1-pro", kind: "image", src: "/home/models/recraft-v4-1-pro.jpg", width: 960, height: 1437 },
  { id: "recraft-v4-1-utility", kind: "image", src: "/home/models/recraft-v4-1-utility.jpg", width: 960, height: 1440 },
  { id: "recraft-v4-1-utility-pro", kind: "image", src: "/home/models/recraft-v4-1-utility-pro.jpg", width: 960, height: 1440 },
  { id: "seedance-2-5", kind: "image", src: "/home/models/seedance-2-5.jpg", width: 960, height: 1440 },
  { id: "soul-2", kind: "image", src: "/home/models/soul-2.jpg", width: 960, height: 1440 },
  { id: "soul-cinema", kind: "image", src: "/home/models/soul-cinema.jpg", width: 960, height: 1200 },
  { id: "soul-standard", kind: "image", src: "/home/models/soul-standard.jpg", width: 960, height: 1200 },
  { id: "wan-3", kind: "image", src: "/home/models/wan-3.jpg", width: 960, height: 1462 },
  { id: "z-image-turbo", kind: "image", src: "/home/models/z-image-turbo.jpg", width: 960, height: 1440 },
  { id: "hero-flame", kind: "image", src: "/home/pulse-hero-flame.jpg", width: 1024, height: 1024 },
  { id: "hero-group", kind: "image", src: "/home/pulse-hero-group.jpg", width: 1024, height: 1024 },
];

const landscapes: ExploreLook[] = [
  { id: "extend", kind: "video", src: "/studio/edit-extend.mp4", width: 1280, height: 720 },
  { id: "chatgpt-image", kind: "image", src: "/home/models/chatgpt-image.jpg", width: 1280, height: 720 },
  { id: "grade", kind: "video", src: "/studio/edit-grade.mp4", width: 1280, height: 720 },
  { id: "grok", kind: "image", src: "/home/models/grok.jpg", width: 1280, height: 720 },
  { id: "grok-image-2", kind: "image", src: "/home/models/grok-image-2.jpg", width: 1280, height: 720 },
  { id: "grok-video-1-5", kind: "image", src: "/home/models/grok-video-1-5.jpg", width: 960, height: 640 },
  { id: "hailuo-2-3", kind: "image", src: "/home/models/hailuo-2-3.jpg", width: 960, height: 640 },
  { id: "happy-horse-1", kind: "image", src: "/home/models/happy-horse-1.jpg", width: 960, height: 640 },
  { id: "kling", kind: "image", src: "/home/models/kling.jpg", width: 1280, height: 720 },
  { id: "kling-2-5-turbo", kind: "image", src: "/home/models/kling-2-5-turbo.jpg", width: 1280, height: 720 },
  { id: "kling-2-6", kind: "image", src: "/home/models/kling-2-6.jpg", width: 960, height: 640 },
  { id: "kling-o3", kind: "image", src: "/home/models/kling-o3.jpg", width: 960, height: 640 },
  { id: "kling-omni", kind: "image", src: "/home/models/kling-omni.jpg", width: 960, height: 634 },
  { id: "motion", kind: "video", src: "/studio/edit-motion.mp4", width: 1280, height: 720 },
  { id: "marketing-studio-image", kind: "image", src: "/home/models/marketing-studio-image.jpg", width: 960, height: 720 },
  { id: "qwen", kind: "image", src: "/home/models/qwen.jpg", width: 1280, height: 720 },
  { id: "qwen-image-3", kind: "image", src: "/home/models/qwen-image-3.jpg", width: 1280, height: 720 },
  { id: "recraft-v4-1", kind: "image", src: "/home/models/recraft-v4-1.jpg", width: 960, height: 640 },
  { id: "seedance", kind: "image", src: "/home/models/seedance.jpg", width: 1280, height: 720 },
  { id: "seedance-2", kind: "image", src: "/home/models/seedance-2.jpg", width: 1280, height: 720 },
  { id: "soul-id", kind: "image", src: "/home/models/soul-id.jpg", width: 960, height: 640 },
  { id: "wan", kind: "image", src: "/home/models/wan.jpg", width: 1280, height: 720 },
  { id: "wan-2-6", kind: "image", src: "/home/models/wan-2-6.jpg", width: 1280, height: 720 },
  { id: "wan-2-7", kind: "image", src: "/home/models/wan-2-7.jpg", width: 960, height: 721 },
  { id: "wan-3-prime", kind: "image", src: "/home/models/wan-3-prime.jpg", width: 960, height: 641 },
  { id: "hero-main", kind: "image", src: "/home/pulse-hero-main.jpg", width: 1280, height: 720 },
];

export const exploreLooks: ExploreLook[] = weave(portraits, landscapes);

function weave(tall: ExploreLook[], wide: ExploreLook[]) {
  const looks: ExploreLook[] = [];
  const limit = Math.max(tall.length, wide.length);
  for (let index = 0; index < limit; index += 1) {
    const portrait = tall[index];
    const landscape = wide[index];
    if (portrait) looks.push(portrait);
    if (landscape) looks.push(landscape);
  }
  return looks;
}
