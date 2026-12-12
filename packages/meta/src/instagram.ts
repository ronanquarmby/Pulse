export type LinkedInstagram =
  | { status: "linked"; id: string; username: string; name: string }
  | { status: "unlinked" }
  | { status: "unavailable" };

function accountFrom(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const row = value as { id?: string | number; username?: string; name?: string };
  const id = row.id === undefined || row.id === null ? "" : String(row.id);
  if (!/^[0-9]{5,32}$/.test(id)) return null;
  const username = typeof row.username === "string" ? row.username.replace(/^@/, "").trim() : "";
  const name = typeof row.name === "string" ? row.name.trim() : "";
  if (username && !/^[A-Za-z0-9._]{1,30}$/.test(username)) return { id, username: "", name: name.slice(0, 80) };
  return { id, username, name: name.slice(0, 80) };
}

/** Reads the professional Instagram account Meta attaches to a Page. A missing account is not an error. */
export function linkedInstagramFromBody(body: unknown): LinkedInstagram {
  if (!body || typeof body !== "object") return { status: "unavailable" };
  const record = body as {
    error?: unknown;
    instagram_business_account?: unknown;
    connected_instagram_account?: unknown;
  };
  if (record.error) return { status: "unavailable" };
  const linked = accountFrom(record.instagram_business_account) ?? accountFrom(record.connected_instagram_account);
  if (!linked) return { status: "unlinked" };
  return { status: "linked", ...linked };
}
