export type ZonedTimeResult =
  | { ok: true; utc: string }
  | { ok: false; reason: "invalid" | "missing" | "ambiguous" };

const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;
const timePattern = /^(\d{2}):(\d{2})$/;

function zoneParts(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return {
    key: `${value("year")}-${value("month")}-${value("day")}T${value("hour")}:${value("minute")}`,
  };
}

export function utcFromZoned(date: string, time: string, timeZone: string): ZonedTimeResult {
  const dateMatch = datePattern.exec(date);
  const timeMatch = timePattern.exec(time);
  if (!dateMatch || !timeMatch) return { ok: false, reason: "invalid" };
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return { ok: false, reason: "invalid" };
  const check = new Date(Date.UTC(year, month - 1, day, hour, minute));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return { ok: false, reason: "invalid" };
  const wanted = `${date}T${time}`;
  const wall = Date.UTC(year, month - 1, day, hour, minute);
  const matches: number[] = [];
  try {
    for (let offsetMinutes = -14 * 60; offsetMinutes <= 14 * 60; offsetMinutes += 1) {
      const utc = wall - offsetMinutes * 60_000;
      if (zoneParts(new Date(utc), timeZone).key === wanted) matches.push(utc);
    }
  } catch {
    return { ok: false, reason: "invalid" };
  }
  const unique = matches.filter((utc, index) => matches.indexOf(utc) === index);
  if (unique.length > 1) return { ok: false, reason: "ambiguous" };
  const utc = unique[0];
  if (utc === undefined) return { ok: false, reason: "missing" };
  return { ok: true, utc: new Date(utc).toISOString() };
}

export function formatInZone(iso: string, timeZone: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "No time set";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function hourInZone(iso: string, timeZone: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const value = new Intl.DateTimeFormat("en-US", { timeZone, hour: "2-digit", hourCycle: "h23" })
    .formatToParts(date)
    .find((part) => part.type === "hour")?.value;
  const hour = Number(value);
  if (!Number.isInteger(hour)) return null;
  return hour === 24 ? 0 : hour;
}

export function dayKeyInZone(iso: string, timeZone: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}
