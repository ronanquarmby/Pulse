export const featureLinks = [
  { href: "/", label: "Home" },
  { href: "/preview/studio", label: "AI Studio" },
  { href: "/preview/calendar", label: "Calendar" },
  { href: "/preview/publishing", label: "Facebook Publishing" },
  { href: "/preview/analytics", label: "Analytics" },
  { href: "/pricing", label: "Pricing" },
] as const;

export const previews = {
  studio: {
    title: "AI Studio",
    lede: "Draft one original image and a caption, then edit the overlay before anything is approved.",
    points: [
      "One image per request. Video, Reels, and avatars are out of scope.",
      "Captions and overlay text stay editable. The image model does not bake the layout into the picture.",
      "Exports are 4:5 and square. Brand rules cover voice, length, and forbidden words.",
      "Generation stays mocked until a person enables billing. Each request is capped.",
    ],
  },
  calendar: {
    title: "Calendar",
    lede: "Plan posts in the Page timezone. The server stores the due time in UTC.",
    points: [
      "Week and month views show draft, review, approved, and scheduled posts.",
      "You choose the local time. A tooltip shows the UTC instant.",
      "Editing an approved or scheduled post clears the approval and cancels the queued job.",
      "Nothing here is a live calendar yet. Sign-in arrives in a later stage.",
    ],
  },
  publishing: {
    title: "Facebook Publishing",
    lede: "One approved photo and caption can go to a Facebook Page you manage. No Page is connected in this build.",
    points: [
      "Mirevana publishes when the post is due. Facebook scheduled time is not used.",
      "Only an approved revision can be queued. Published posts are not edited in place.",
      "If the request times out after it is sent, the post is marked needs review and is not posted again automatically.",
      "Instagram, TikTok, YouTube, and X are not part of this product.",
    ],
  },
  analytics: {
    title: "Analytics",
    lede: "Read reactions, comments, and shares when Facebook returns them. Unsupported numbers stay unavailable.",
    points: [
      "A missing count is blank, not zero.",
      "Views and reach are shown only after a tested metric supports them.",
      "The product does not estimate revenue, growth, or the effect of a boost.",
      "This screen has no sample chart, because a chart here would look like live results.",
    ],
  },
} as const;

export type PreviewSlug = keyof typeof previews;
