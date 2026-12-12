"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { dayKeyInZone, hourInZone, utcFromZoned } from "@/lib/schedule-time";

export type PlannerPost = {
  id: string;
  caption: string;
  state: string;
  revision: number;
  scheduledFor: string | null;
  timezone: string | null;
};

type ViewId = "day" | "week-schedule" | "week-overview" | "month";

const views: { id: ViewId; label: string }[] = [
  { id: "day", label: "Day" },
  { id: "week-schedule", label: "Week: Schedule" },
  { id: "week-overview", label: "Week: Overview" },
  { id: "month", label: "Month" },
];

const hours = Array.from({ length: 24 }, (_, hour) => hour);

export function PlannerBoard({
  posts,
  timezone,
  nowIso,
  note = "",
}: {
  posts: PlannerPost[];
  timezone: string;
  nowIso: string;
  note?: string;
}) {
  const menuId = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  const today = dayKeyInZone(nowIso, timezone);
  const [anchor, setAnchor] = useState(today);
  const [view, setView] = useState<ViewId>("week-schedule");
  const [menuOpen, setMenuOpen] = useState(false);
  const [slot, setSlot] = useState<{ date: string; time: string } | null>(null);
  const now = new Date(nowIso).getTime();

  useEffect(() => {
    if (!menuOpen) return;
    function close(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const placed = posts.filter((post) => post.scheduledFor);
  const week = weekDates(anchor, timezone);
  const days = view === "day" ? [anchor] : week;
  const current = views.find((item) => item.id === view) ?? views[1];

  function move(step: number) {
    if (view === "month") setAnchor(addMonths(anchor, step));
    else if (view === "day") setAnchor(addDays(anchor, step));
    else setAnchor(addDays(anchor, step * 7));
    setSlot(null);
  }

  function chooseSlot(date: string, hour: number) {
    if (!slotIsOpen(date, hour, timezone, now)) return;
    setSlot({ date, time: `${String(hour).padStart(2, "0")}:00` });
  }

  return (
    <div className="desk planner">
      <div className="planner-bar">
        <div className="planner-nav">
          <button aria-label="Previous" className="planner-icon" onClick={() => move(-1)} type="button">
            ‹
          </button>
          <button className="planner-today" onClick={() => { setAnchor(today); setSlot(null); }} type="button">
            Today
          </button>
          <button aria-label="Next" className="planner-icon" onClick={() => move(1)} type="button">
            ›
          </button>
          <h1>{rangeLabel(view, anchor, week, timezone)}</h1>
        </div>
        <div className="planner-menu" ref={menuRef}>
          <button
            aria-controls={menuId}
            aria-expanded={menuOpen}
            className="planner-menu-button"
            onClick={() => setMenuOpen((open) => !open)}
            type="button"
          >
            {current?.label}
            <span aria-hidden="true">▾</span>
          </button>
          {menuOpen ? (
            <div className="planner-menu-panel" id={menuId} role="menu">
              {views.map((item) => (
                <button
                  aria-checked={item.id === view}
                  key={item.id}
                  onClick={() => {
                    setView(item.id);
                    setMenuOpen(false);
                    setSlot(null);
                  }}
                  role="menuitemradio"
                  type="button"
                >
                  {item.label}
                  <span className="planner-radio" />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <p className="pulse-compact">{timezone}. Nothing is sent to Facebook from this planner. A person approves a post before it can be scheduled or published.</p>
      {note ? <p role="status">{note}</p> : null}
      <div className="planner-stage">
        {view === "month" ? (
          <MonthGrid
            anchor={anchor}
            onOpen={(date) => {
              setAnchor(date);
              setView("day");
            }}
            posts={placed}
            timezone={timezone}
            today={today}
          />
        ) : view === "week-overview" ? (
          <WeekOverview
            days={week}
            onCreate={(date) => {
              const hour = nextOpenHour(date, timezone, now);
              if (hour === null) return;
              setSlot({ date, time: `${String(hour).padStart(2, "0")}:00` });
            }}
            posts={placed}
            timezone={timezone}
            today={today}
            now={now}
          />
        ) : (
          <HourGrid
            days={days}
            now={now}
            onCreate={chooseSlot}
            posts={placed}
            timezone={timezone}
            today={today}
          />
        )}
        {slot ? <CreatePanel onClose={() => setSlot(null)} slot={slot} timezone={timezone} /> : null}
      </div>
    </div>
  );
}

function HourGrid({
  days,
  posts,
  timezone,
  today,
  now,
  onCreate,
}: {
  days: string[];
  posts: PlannerPost[];
  timezone: string;
  today: string;
  now: number;
  onCreate: (date: string, hour: number) => void;
}) {
  return (
    <div className="planner-scroll">
      <div className="planner-sheet" style={{ gridTemplateColumns: `64px repeat(${days.length}, minmax(0, 1fr))` }}>
        <div className="planner-corner" />
        {days.map((date) => (
          <DayHead date={date} key={date} timezone={timezone} today={today} />
        ))}
        {hours.map((hour) => (
          <HourRow days={days} hour={hour} key={hour} now={now} onCreate={onCreate} posts={posts} timezone={timezone} />
        ))}
      </div>
    </div>
  );
}

function HourRow({
  hour,
  days,
  posts,
  timezone,
  now,
  onCreate,
}: {
  hour: number;
  days: string[];
  posts: PlannerPost[];
  timezone: string;
  now: number;
  onCreate: (date: string, hour: number) => void;
}) {
  return (
    <>
      <div className="planner-hour">{hourLabel(hour)}</div>
      {days.map((date) => {
        const open = slotIsOpen(date, hour, timezone, now);
        const items = posts.filter(
          (post) => post.scheduledFor && dayKeyInZone(post.scheduledFor, post.timezone || timezone) === date && hourInZone(post.scheduledFor, post.timezone || timezone) === hour,
        );
        return (
          <div className="planner-cell" data-open={open ? "true" : "false"} key={`${date}-${hour}`}>
            {items.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
            {open && items.length === 0 ? (
              <button aria-label={`Create a post for ${spokenSlot(date, hour, timezone)}`} className="planner-pencil" onClick={() => onCreate(date, hour)} type="button">
                <PencilIcon />
              </button>
            ) : null}
          </div>
        );
      })}
    </>
  );
}

function WeekOverview({
  days,
  posts,
  timezone,
  today,
  now,
  onCreate,
}: {
  days: string[];
  posts: PlannerPost[];
  timezone: string;
  today: string;
  now: number;
  onCreate: (date: string) => void;
}) {
  return (
    <div className="planner-scroll">
      <div className="planner-overview">
        {days.map((date) => {
          const items = posts.filter((post) => post.scheduledFor && dayKeyInZone(post.scheduledFor, post.timezone || timezone) === date);
          const open = nextOpenHour(date, timezone, now) !== null;
          return (
            <section key={date}>
              <DayHead date={date} timezone={timezone} today={today} />
              {open ? (
                <button className="planner-pencil" onClick={() => onCreate(date)} type="button" aria-label={`Create a post on ${spokenDay(date, timezone)}`}>
                  <PencilIcon />
                </button>
              ) : null}
              {items.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function MonthGrid({
  anchor,
  posts,
  timezone,
  today,
  onOpen,
}: {
  anchor: string;
  posts: PlannerPost[];
  timezone: string;
  today: string;
  onOpen: (date: string) => void;
}) {
  const monthKey = anchor.slice(0, 7);
  const noon = utcFromZoned(`${monthKey}-01`, "12:00", timezone);
  const first = noon.ok ? new Date(noon.utc) : new Date();
  const weekday = new Intl.DateTimeFormat("en-US", { timeZone: timezone, weekday: "short" }).format(first);
  const start = Math.max(0, ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekday));
  const count = new Date(Date.UTC(Number(monthKey.slice(0, 4)), Number(monthKey.slice(5, 7)), 0)).getUTCDate();
  const cells = Array.from({ length: start + count }, (_, index) => (index < start ? "" : `${monthKey}-${String(index - start + 1).padStart(2, "0")}`));
  return (
    <div className="planner-month" aria-label={rangeLabel("month", anchor, [anchor], timezone)}>
      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((name) => (
        <div className="planner-month-name" key={name}>{name}</div>
      ))}
      {cells.map((date, index) => {
        const items = date ? posts.filter((post) => post.scheduledFor && dayKeyInZone(post.scheduledFor, post.timezone || timezone) === date) : [];
        return (
          <div className="planner-month-day" data-today={date === today ? "true" : "false"} key={`${date}-${index}`}>
            {date ? (
              <button onClick={() => onOpen(date)} type="button">
                {Number(date.slice(8))}
              </button>
            ) : null}
            {items.slice(0, 3).map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        );
      })}
    </div>
  );
}

function DayHead({ date, timezone, today }: { date: string; timezone: string; today: string }) {
  const zoned = utcFromZoned(date, "12:00", timezone);
  const instant = zoned.ok ? new Date(zoned.utc) : null;
  const week = instant ? new Intl.DateTimeFormat("en-US", { timeZone: timezone, weekday: "short" }).format(instant) : "";
  const day = instant ? new Intl.DateTimeFormat("en-US", { timeZone: timezone, day: "numeric" }).format(instant) : "";
  return (
    <div className="planner-dayhead" data-today={date === today ? "true" : "false"}>
      <span>{week}</span>
      <strong>{day}</strong>
    </div>
  );
}

function PostCard({ post }: { post: PlannerPost }) {
  return (
    <Link className="planner-post" data-state={post.state} href={`/app/posts/${post.id}`}>
      <span>{post.caption || "Untitled post"}</span>
      {post.state === "published" ? (
        <span className="planner-views">
          <EyeIcon />
          Views unavailable
        </span>
      ) : (
        <span className="planner-state">{post.state === "draft" || post.state === "review" ? "Needs approval" : post.state}</span>
      )}
    </Link>
  );
}

function CreatePanel({
  slot,
  timezone,
  onClose,
}: {
  slot: { date: string; time: string };
  timezone: string;
  onClose: () => void;
}) {
  const query = `date=${slot.date}&time=${slot.time}`;
  return (
    <aside className="planner-create">
      <div className="planner-create-head">
        <h2>Create</h2>
        <button aria-label="Close" onClick={onClose} type="button">
          ×
        </button>
      </div>
      <p>{spokenSlot(slot.date, Number(slot.time.slice(0, 2)), timezone)}</p>
      <Link href={`/app/studio/image?${query}`}>Create image</Link>
      <Link href={`/app/studio/video?${query}`}>Create video</Link>
      <p className="pulse-compact">The finished image draft is placed in this hour, with the caption and saved hashtags. A person approves it before it can be scheduled or published.</p>
    </aside>
  );
}

function PencilIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18">
      <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.6" />
      <path d="M13.5 6.5l3 3" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="12" viewBox="0 0 24 24" width="12">
      <path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function slotIsOpen(date: string, hour: number, timezone: string, now: number) {
  const zoned = utcFromZoned(date, `${String(hour).padStart(2, "0")}:00`, timezone);
  return zoned.ok && new Date(zoned.utc).getTime() > now + 60_000;
}

function nextOpenHour(date: string, timezone: string, now: number) {
  return hours.find((hour) => slotIsOpen(date, hour, timezone, now)) ?? null;
}

function addDays(key: string, count: number) {
  const [year, month, day] = key.split("-").map(Number);
  const next = new Date(Date.UTC(year ?? 2026, (month ?? 1) - 1, (day ?? 1) + count));
  return next.toISOString().slice(0, 10);
}

function addMonths(key: string, count: number) {
  const [year, month] = key.split("-").map(Number);
  const next = new Date(Date.UTC(year ?? 2026, (month ?? 1) - 1 + count, 1));
  return next.toISOString().slice(0, 10);
}

function weekDates(anchor: string, timezone: string) {
  const zoned = utcFromZoned(anchor, "12:00", timezone);
  const instant = zoned.ok ? new Date(zoned.utc) : new Date();
  const weekday = new Intl.DateTimeFormat("en-US", { timeZone: timezone, weekday: "short" }).format(instant);
  const index = Math.max(0, ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekday));
  const start = addDays(anchor, -index);
  return Array.from({ length: 7 }, (_, day) => addDays(start, day));
}

function rangeLabel(view: ViewId, anchor: string, week: string[], timezone: string) {
  if (view === "day") return spokenDay(anchor, timezone);
  if (view === "month") {
    const zoned = utcFromZoned(`${anchor.slice(0, 7)}-01`, "12:00", timezone);
    return zoned.ok ? new Intl.DateTimeFormat("en-US", { timeZone: timezone, month: "long", year: "numeric" }).format(new Date(zoned.utc)) : anchor;
  }
  const start = week[0] ?? anchor;
  const end = week[6] ?? anchor;
  return `${shortDay(start, timezone)} – ${shortDay(end, timezone, true)}`;
}

function shortDay(date: string, timezone: string, withYear = false) {
  const zoned = utcFromZoned(date, "12:00", timezone);
  if (!zoned.ok) return date;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    month: "short",
    day: "numeric",
    year: withYear ? "numeric" : undefined,
  }).format(new Date(zoned.utc));
}

function spokenDay(date: string, timezone: string) {
  const zoned = utcFromZoned(date, "12:00", timezone);
  if (!zoned.ok) return date;
  return new Intl.DateTimeFormat("en-US", { timeZone: timezone, weekday: "long", month: "short", day: "numeric", year: "numeric" }).format(new Date(zoned.utc));
}

function spokenSlot(date: string, hour: number, timezone: string) {
  return `${spokenDay(date, timezone)} at ${hourLabel(hour)}`;
}

function hourLabel(hour: number) {
  const suffix = hour < 12 ? "AM" : "PM";
  const value = hour % 12 === 0 ? 12 : hour % 12;
  return `${value} ${suffix}`;
}
