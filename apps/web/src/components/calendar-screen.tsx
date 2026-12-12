"use client";

import { useState } from "react";
import Link from "next/link";

import { Button, Stack, useToast } from "@pulse/ui";

import { december2026, demoTimezone, postsOnDay, weekDays } from "@/content/workspace-demo";
import { SampleFrame } from "./sample-frame";
import { ScheduleDialog } from "./schedule-dialog";
import { useWorkspaceDraft } from "./workspace-store";

export function CalendarScreen() {
  const draft = useWorkspaceDraft();
  const toast = useToast();
  const [view, setView] = useState<"week" | "month">("week");
  const [pickerOpen, setPickerOpen] = useState(false);
  const cells = Array.from({ length: december2026.startOffset + december2026.days }, (_, index) => {
    const day = index - december2026.startOffset + 1;
    return day > 0 ? day : 0;
  });

  return (
    <SampleFrame
      description={`Brand timezone: ${demoTimezone}. Week and month times use that zone. Nothing here is sent to Facebook.`}
      emptyDescription="The empty calendar has no sample posts. The timezone would still be shown once a brand exists."
      emptyTitle="No sample posts"
      errorMessage="This sample view failed on purpose. The calendar did not contact Facebook."
      errorTitle="Sample unavailable"
      loadingLabel="Loading calendar sample"
      title="Calendar"
    >
      <Stack>
        <p className="app-banner">Brand timezone: {demoTimezone}</p>
        <div className="app-actions">
          <div aria-label="Calendar view" className="pulse-tabs" role="group">
            <button aria-pressed={view === "week"} className="pulse-tab" onClick={() => setView("week")} type="button">
              Week
            </button>
            <button aria-pressed={view === "month"} className="pulse-tab" onClick={() => setView("month")} type="button">
              Month
            </button>
          </div>
          <Button onClick={() => setPickerOpen(true)} variant="secondary">
            Choose sample time
          </Button>
        </div>
        {draft.scheduleLabel ? <p className="pulse-prose">Saved in this tab: {draft.scheduleLabel}</p> : null}
        {view === "week" ? (
          <>
            <div className="app-week">
              {weekDays.map((day) => (
                <DayColumn day={day.day} key={day.day} label={day.label} />
              ))}
            </div>
            <div className="app-agenda">
              <h2 className="pulse-h3">Agenda</h2>
              <ul className="app-post-list">
                {weekDays.map((day) => {
                  const posts = postsOnDay(day.day);
                  return (
                    <li key={day.day}>
                      <p className="pulse-compact">{day.label}</p>
                      {posts.length === 0 ? <p className="pulse-prose">No sample</p> : null}
                      {posts.map((post) => (
                        <Link href={`/app/posts/${post.id}`} key={post.id}>
                          {post.title}
                        </Link>
                      ))}
                    </li>
                  );
                })}
              </ul>
            </div>
          </>
        ) : (
          <Stack>
            <h2 className="pulse-h3">{december2026.label}</h2>
            <div className="app-month" aria-label="December 2026">
              {cells.map((day, index) => (
                <div className="app-day" key={`${day}-${index}`}>
                  {day > 0 ? <span>{day}</span> : null}
                  {day > 0
                    ? postsOnDay(day).map((post) => (
                        <Link href={`/app/posts/${post.id}`} key={post.id}>
                          {post.title}
                        </Link>
                      ))
                    : null}
                </div>
              ))}
            </div>
          </Stack>
        )}
      </Stack>
      <ScheduleDialog
        allowed
        onClose={() => setPickerOpen(false)}
        onSaved={(label) => toast(`Sample time kept in this tab: ${label}`)}
        open={pickerOpen}
      />
    </SampleFrame>
  );
}

function DayColumn({ label, day }: { label: string; day: number }) {
  const posts = postsOnDay(day);
  return (
    <section className="app-day">
      <h2 className="pulse-compact">{label}</h2>
      {posts.length === 0 ? <p className="pulse-prose">No sample</p> : null}
      {posts.map((post) => (
        <Link href={`/app/posts/${post.id}`} key={post.id}>
          {post.title}
        </Link>
      ))}
    </section>
  );
}
