export function captionWithHashtags(caption: string, hashtags: string[], limit: number) {
  const ceiling = Math.min(Math.max(limit, 20), 2200);
  let next = caption.trim();
  const seen = next.toLowerCase();
  const tags = hashtags
    .map((tag) => tag.trim().replace(/^#+/, ""))
    .filter((tag) => tag.length > 0)
    .slice(0, 3)
    .map((tag) => `#${tag}`)
    .filter((tag) => !seen.includes(tag.toLowerCase()));
  for (const tag of tags) {
    const candidate = next.length > 0 ? `${next} ${tag}` : tag;
    if (candidate.length > ceiling) break;
    next = candidate;
  }
  return next;
}
