import { metaConnectSchema } from "@pulse/db/meta";

import { apiError } from "@/lib/content-http";
import { startThreadsConnect } from "@/lib/threads-server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const parsed = metaConnectSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("validation", "Choose a brand before connecting Threads.");
  return startThreadsConnect(parsed.data.brandId);
}
