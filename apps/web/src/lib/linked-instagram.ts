import "server-only";

import { linkedInstagramFromBody, type LinkedInstagram } from "@pulse/meta";

import { readPageAccessToken } from "./page-token";

const cache = new Map<string, { at: number; value: LinkedInstagram }>();

export async function readLinkedInstagram(pageRowId: string, metaPageId: string): Promise<LinkedInstagram> {
  const hit = cache.get(pageRowId);
  if (hit && Date.now() - hit.at < 60_000) return hit.value;
  if (!/^[0-9]{5,32}$/.test(metaPageId)) return { status: "unavailable" };
  const token = await readPageAccessToken(pageRowId);
  if (!token) return { status: "unavailable" };
  const version = process.env.META_GRAPH_VERSION?.trim() || "v27.0";
  const url = new URL(`https://graph.facebook.com/${version}/${metaPageId}`);
  url.searchParams.set("fields", "instagram_business_account{id,username,name},connected_instagram_account{id,username,name}");
  url.searchParams.set("access_token", token);
  try {
    const response = await fetch(url, { method: "GET" });
    const value = linkedInstagramFromBody(await response.json().catch(() => null));
    if (value.status !== "unavailable") cache.set(pageRowId, { at: Date.now(), value });
    return value;
  } catch {
    return { status: "unavailable" };
  }
}
