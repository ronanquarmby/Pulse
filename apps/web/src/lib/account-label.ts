export type HeaderNetwork = "facebook" | "instagram" | "threads";

export type HeaderConnection = {
  network: HeaderNetwork;
  name: string;
};

export type HeaderAccount = {
  name: string;
  email: string;
  avatarUrl: string | null;
  connections: HeaderConnection[];
  credits: number;
};

export function shortAccountLabel(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0];
  if (!first) return "Page";
  if (words.length === 1 || first.length <= 10) return first.slice(0, 12);
  return words
    .slice(0, 3)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}
