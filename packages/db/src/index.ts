export const DB_STATUS = "migration-ready" as const;

export const supabaseProjectRef = "gekfkcocszqqnckyrzsf";

export const memberRoles = ["owner", "editor", "viewer"] as const;

export type MemberRole = (typeof memberRoles)[number];

const roleRank: Record<MemberRole, number> = {
  viewer: 1,
  editor: 2,
  owner: 3,
};

export function roleAllows(actual: MemberRole, required: MemberRole) {
  return roleRank[actual] >= roleRank[required];
}

export function assertMemberRole(actual: MemberRole | null, required: MemberRole) {
  if (actual === null || !roleAllows(actual, required)) {
    return {
      ok: false as const,
      error: { code: "forbidden", message: "This action needs a higher role in the organization." },
    };
  }
  return { ok: true as const };
}

const secretKeys = ["token_secret_ref", "access_token", "refresh_token", "service_role_key"] as const;

export function redactSecrets<T extends Record<string, unknown>>(row: T) {
  const copy: Record<string, unknown> = { ...row };
  for (const key of secretKeys) {
    delete copy[key];
  }
  return copy;
}
