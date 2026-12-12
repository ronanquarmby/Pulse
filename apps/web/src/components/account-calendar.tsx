import { PlannerBoard, type PlannerPost } from "./planner-board";

export type CalendarPost = PlannerPost;

export function AccountCalendar({
  posts,
  timezone,
  note = "",
}: {
  posts: CalendarPost[];
  timezone: string;
  note?: string;
}) {
  return <PlannerBoard note={note} nowIso={new Date().toISOString()} posts={posts} timezone={timezone} />;
}
