export const demoTimezone = "Africa/Johannesburg";

export const stylePresets = [
  { id: "clean", label: "Clean product" },
  { id: "warm", label: "Warm daylight" },
  { id: "editorial", label: "Editorial still" },
] as const;

export const libraryAssets = [
  {
    id: "asset-cup",
    title: "Ceramic cup still",
    kind: "Generated",
    note: "Sample still. No model was called.",
    src: "/home/pulse-hero-main.jpg",
  },
  {
    id: "asset-flame",
    title: "Single flame still",
    kind: "Generated",
    note: "Sample still. No model was called.",
    src: "/home/pulse-hero-flame.jpg",
  },
  {
    id: "asset-jar",
    title: "Glass jar still",
    kind: "Uploaded",
    note: "Sample upload. No file was stored.",
    src: "/home/pulse-hero-jar.jpg",
  },
  {
    id: "asset-group",
    title: "Grouped still",
    kind: "Uploaded",
    note: "Sample upload. No file was stored.",
    src: "/home/pulse-hero-group.jpg",
  },
] as const;

export const demoPosts = [
  {
    id: "sample-scheduled",
    title: "Sample caption queued for Wednesday",
    caption: "A short sample caption for a Wednesday post.",
    status: "scheduled",
    when: "Wednesday 9 December 2026, 10:00",
    day: 9,
    src: "/home/pulse-hero-main.jpg",
  },
  {
    id: "sample-review",
    title: "Sample caption awaiting approval",
    caption: "A sample caption waiting for a person to approve it.",
    status: "review",
    when: "No due time",
    day: 11,
    src: "/home/pulse-hero-flame.jpg",
  },
  {
    id: "sample-failed",
    title: "Sample caption that failed",
    caption: "This sample failed before it could be sent.",
    status: "failed",
    when: "Not sent again from this screen",
    day: 0,
    src: "/home/pulse-hero-jar.jpg",
  },
  {
    id: "sample-needs-review",
    title: "Sample that needs a person",
    caption: "The outcome of this sample is unclear, so it stays in review.",
    status: "needs_review",
    when: "Waiting for a person",
    day: 0,
    src: "/home/pulse-hero-group.jpg",
  },
  {
    id: "sample-published",
    title: "Sample that was published",
    caption: "This label is a demo of a published post. It was not sent.",
    status: "published",
    when: "Demo time only",
    day: 2,
    src: "/home/pulse-hero-jar.jpg",
  },
  {
    id: "sample-processing",
    title: "Sample still processing",
    caption: "This sample is marked processing. No request is in flight.",
    status: "publishing",
    when: "Not in flight",
    day: 0,
    src: "/home/pulse-hero-flame.jpg",
  },
] as const;

export const queueStatuses = ["scheduled", "publishing", "published", "failed", "needs_review"] as const;

export const analyticsPosts = [
  { id: "sample-published", title: "Sample that was published", reactions: 12, comments: 2, shares: 1 },
  { id: "sample-scheduled", title: "Sample caption queued for Wednesday", reactions: 4, comments: 0, shares: 0 },
] as const;

export const unavailableMetrics = ["Reach", "Views", "Monetization"] as const;

export const december2026 = {
  label: "December 2026",
  startOffset: 2,
  days: 31,
} as const;

export const weekDays = [
  { label: "Mon 7", day: 7 },
  { label: "Tue 8", day: 8 },
  { label: "Wed 9", day: 9 },
  { label: "Thu 10", day: 10 },
  { label: "Fri 11", day: 11 },
  { label: "Sat 12", day: 12 },
  { label: "Sun 13", day: 13 },
] as const;

export const defaultBrand = {
  name: "Sample brand",
  niche: "Home goods",
  audience: "People who buy handmade goods",
  tone: "Warm and plain",
  timezone: demoTimezone,
  overlay: "Bottom caption bar",
  limit: 120,
  banned: "guaranteed, free money",
  caption: "A short sample caption for a Wednesday post.",
};

export type BrandDraft = typeof defaultBrand;

export const editableStatuses = ["approved", "cancelled"] as const;

export type DemoStatus = (typeof demoPosts)[number]["status"] | (typeof editableStatuses)[number];

export function postById(id: string) {
  return demoPosts.find((post) => post.id === id) ?? null;
}

export function postsOnDay(day: number) {
  return demoPosts.filter((post) => post.day === day);
}

export function bannedWords(value: string) {
  return value
    .split(",")
    .map((word) => word.trim())
    .filter((word) => word.length > 0);
}

export function findBanned(caption: string, banned: string) {
  const lower = caption.toLowerCase();
  return bannedWords(banned).find((word) => lower.includes(word.toLowerCase())) ?? null;
}

export function statusAfterCaptionChange(status: DemoStatus, caption: string, approvedCaption: string): DemoStatus {
  if (caption === approvedCaption) return status;
  if (status === "approved" || status === "scheduled") return "review";
  return status;
}

export function canSaveSampleTime(status: DemoStatus) {
  return status === "approved" || status === "scheduled";
}
