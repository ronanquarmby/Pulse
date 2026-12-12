const endpoints = {
  soul: "https://fnf-api-gw.higgsfield.ai/fnf/soul/presets",
  "soul-2": "https://fnf-api-gw.higgsfield.ai/fnf/soul-v2/presets",
} as const;

export type StyleFamily = keyof typeof endpoints;

export type CatalogStyle = {
  id: string;
  name: string;
  description: string;
  image: string;
};

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const styleLimit = 120;

type CacheEntry = { expires: number; styles: CatalogStyle[] };
const cache = new Map<StyleFamily, CacheEntry>();

function readImage(record: Record<string, unknown>) {
  if (typeof record.preview_url === "string") return record.preview_url;
  const media = record.media;
  if (media && typeof media === "object") {
    const url = (media as Record<string, unknown>).url;
    if (typeof url === "string") return url;
  }
  if (typeof media === "string") return media;
  if (!Array.isArray(record.medias)) return "";
  const first = record.medias[0];
  if (!first || typeof first !== "object") return "";
  const url = (first as Record<string, unknown>).url;
  return typeof url === "string" ? url : "";
}

function readStyle(item: unknown): CatalogStyle | null {
  if (!item || typeof item !== "object") return null;
  const record = item as Record<string, unknown>;
  if (typeof record.id !== "string" || !uuid.test(record.id)) return null;
  if (typeof record.name !== "string") return null;
  const name = record.name.trim().slice(0, 80);
  if (!name) return null;
  let image: URL;
  try {
    image = new URL(readImage(record));
  } catch {
    return null;
  }
  if (image.protocol !== "https:") return null;
  const description = typeof record.description === "string" ? record.description.trim().slice(0, 180) : "";
  return { id: record.id, name, description, image: image.toString() };
}

export function parseStyleCatalog(payload: unknown): CatalogStyle[] {
  const records = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object" && Array.isArray((payload as { items?: unknown }).items)
      ? (payload as { items: unknown[] }).items
      : [];
  const styles: CatalogStyle[] = [];
  for (const item of records) {
    const style = readStyle(item);
    if (!style) continue;
    styles.push(style);
    if (styles.length >= styleLimit) break;
  }
  return styles;
}

function nextCursor(payload: unknown) {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as { has_more?: unknown; cursor?: unknown };
  if (record.has_more !== true || typeof record.cursor !== "string" || record.cursor.length === 0) return null;
  return record.cursor.slice(0, 200);
}

async function fetchStylePage(family: StyleFamily, cursor: string | null) {
  const url = new URL(endpoints[family]);
  url.searchParams.set("size", "100");
  if (cursor) url.searchParams.set("cursor", cursor);
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
  });
  if (!response.ok) return null;
  return response.json() as Promise<unknown>;
}

const restyleCatalog = "https://api.higgsfield.ai/models/higgsfield/genjutsu/restyle/v1.0/presets";
let restyleCache: CacheEntry | null = null;

export async function loadRestyleCatalog() {
  if (restyleCache && restyleCache.expires > Date.now()) {
    return { available: true, styles: restyleCache.styles, message: "" };
  }
  const keyId = process.env.HF_API_KEY_ID;
  const keySecret = process.env.HF_API_KEY_SECRET;
  if (!keyId || !keySecret) {
    return {
      available: false,
      styles: [] as CatalogStyle[],
      message: "The Restyle catalog needs the provider key on the server.",
    };
  }
  try {
    const response = await fetch(restyleCatalog, {
      headers: { Accept: "application/json", Authorization: `Key ${keyId}:${keySecret}` },
      signal: AbortSignal.timeout(12000),
      cache: "no-store",
    });
    if (!response.ok) {
      return {
        available: false,
        styles: [] as CatalogStyle[],
        message: "The Restyle catalog could not be loaded. Nothing was changed.",
      };
    }
    const styles = parseStyleCatalog(await response.json());
    restyleCache = { expires: Date.now() + 10 * 60 * 1000, styles };
    return {
      available: styles.length > 0,
      styles,
      message: styles.length === 0 ? "No Restyle presets were returned." : "",
    };
  } catch {
    return {
      available: false,
      styles: [] as CatalogStyle[],
      message: "The Restyle catalog could not be loaded. Nothing was changed.",
    };
  }
}

export async function loadStyleCatalog(family: StyleFamily) {
  const cached = cache.get(family);
  if (cached && cached.expires > Date.now()) {
    return { available: true, styles: cached.styles, message: "" };
  }
  try {
    const styles: CatalogStyle[] = [];
    let cursor: string | null = null;
    for (let page = 0; page < 4 && styles.length < styleLimit; page += 1) {
      const payload = await fetchStylePage(family, cursor);
      if (!payload) {
        return {
          available: false,
          styles: [] as CatalogStyle[],
          message: "Curated styles could not be loaded. Nothing was changed.",
        };
      }
      for (const style of parseStyleCatalog(payload)) {
        if (styles.some((item) => item.id === style.id)) continue;
        styles.push(style);
        if (styles.length >= styleLimit) break;
      }
      cursor = nextCursor(payload);
      if (!cursor) break;
    }
    cache.set(family, { expires: Date.now() + 10 * 60 * 1000, styles });
    return {
      available: true,
      styles,
      message: styles.length === 0 ? "No curated styles were returned." : "",
    };
  } catch {
    return {
      available: false,
      styles: [] as CatalogStyle[],
      message: "Curated styles could not be loaded. Nothing was changed.",
    };
  }
}
