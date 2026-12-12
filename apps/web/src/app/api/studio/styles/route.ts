import { apiError, requireSession } from "@/lib/content-http";
import { loadRestyleCatalog, loadStyleCatalog, type StyleFamily } from "@/lib/style-catalog";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const family = new URL(request.url).searchParams.get("family");
  if (family === "restyle") return Response.json(await loadRestyleCatalog());
  if (family !== "soul" && family !== "soul-2") return apiError("validation", "Choose a style family.");
  const catalog = await loadStyleCatalog(family as StyleFamily);
  return Response.json(catalog);
}
