import "server-only";

import { parseEnv, type ServerEnv } from "./env";

export function readServerEnv(): ServerEnv {
  return parseEnv(process.env);
}
