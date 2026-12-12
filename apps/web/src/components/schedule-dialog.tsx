"use client";

import { useState } from "react";

import { Button, Dialog, Select } from "@pulse/ui";

import { demoTimezone } from "@/content/workspace-demo";
import { patchDraft } from "./workspace-store";

const days = ["Wednesday 9 December", "Thursday 10 December", "Friday 11 December"] as const;
const times = ["09:00", "10:00", "15:00"] as const;

export function ScheduleDialog({
  open,
  allowed,
  onClose,
  onSaved,
}: {
  open: boolean;
  allowed: boolean;
  onClose: () => void;
  onSaved: (label: string) => void;
}) {
  const [day, setDay] = useState<(typeof days)[number] | "">("");
  const [time, setTime] = useState<(typeof times)[number] | "">("");

  function save() {
    if (!day || !time || !allowed) return;
    const label = `${day} 2026, ${time} (${demoTimezone})`;
    patchDraft({ scheduleLabel: label });
    onSaved(label);
    onClose();
  }

  return (
    <Dialog onClose={onClose} open={open} title="Sample time">
      <p className="pulse-prose">
        Times use {demoTimezone}. Saving a time here keeps it in this tab. It does not schedule a Facebook post.
      </p>
      {allowed ? null : (
        <p className="pulse-prose">Approve the sample before a time can be saved. Publishing stays off.</p>
      )}
      <Select label="Day" onChange={(event) => setDay(event.target.value as (typeof days)[number])} value={day}>
        <option value="">Choose a day</option>
        {days.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </Select>
      <Select label="Time" onChange={(event) => setTime(event.target.value as (typeof times)[number])} value={time}>
        <option value="">Choose a time</option>
        {times.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </Select>
      <Button disabled={!allowed || !day || !time} onClick={save}>
        Save sample time
      </Button>
    </Dialog>
  );
}
