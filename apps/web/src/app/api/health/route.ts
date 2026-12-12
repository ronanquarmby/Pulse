import { buildHealthReport } from "@pulse/core";
import { readServerEnv } from "@pulse/core/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(): Response {
  try {
    return Response.json(buildHealthReport(readServerEnv()));
  } catch {
    return Response.json({ status: "degraded", service: "pulse-web" }, { status: 500 });
  }
}
