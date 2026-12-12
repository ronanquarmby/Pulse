import { oauthReturn } from "@/lib/oauth-return";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return oauthReturn(request);
}
