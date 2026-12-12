"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@pulse/ui";

export function ScheduleForm({ postId, revision }: { postId: string; revision: number }) {
  const router = useRouter();
  const [date, setDate] = useState("");
  const [time, setTime] = useState("10:00");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setNote("");
    const response = await fetch(`/api/posts/${postId}/schedule`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ expectedRevision: revision, date, time }),
    });
    const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    setPending(false);
    if (!response.ok) {
      setNote(body?.error?.message ?? "Could not schedule that post.");
      return;
    }
    setNote("Scheduled in the brand timezone. Nothing is sent to Facebook in mock mode.");
    router.refresh();
  }

  return (
    <form className="app-actions" onSubmit={submit}>
      <label className="pulse-field">
        Date
        <input className="pulse-input" onChange={(event) => setDate(event.target.value)} required type="date" value={date} />
      </label>
      <label className="pulse-field">
        Time
        <input className="pulse-input" onChange={(event) => setTime(event.target.value)} required type="time" value={time} />
      </label>
      <Button disabled={pending} type="submit">
        {pending ? "Scheduling" : "Schedule"}
      </Button>
      {note ? <p role="status">{note}</p> : null}
    </form>
  );
}

export function ApproveButton({ postId, revision }: { postId: string; revision: number }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);

  async function approve() {
    setPending(true);
    setNote("");
    const response = await fetch(`/api/posts/${postId}/approve`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ expectedRevision: revision }),
    });
    const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    setPending(false);
    if (!response.ok) {
      setNote(body?.error?.message ?? "Could not approve that post.");
      return;
    }
    setNote("Approved. Pick a time before it can be scheduled. Nothing is sent to Facebook.");
    router.refresh();
  }

  return (
    <div>
      <Button disabled={pending} onClick={approve} type="button">
        {pending ? "Approving" : "Approve"}
      </Button>
      {note ? <p role="status">{note}</p> : null}
    </div>
  );
}

export function UnscheduleButton({ postId, revision }: { postId: string; revision: number }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);

  async function cancel() {
    setPending(true);
    setNote("");
    const response = await fetch(`/api/posts/${postId}/cancel`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ expectedRevision: revision }),
    });
    const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    setPending(false);
    if (!response.ok) {
      setNote(body?.error?.message ?? "Could not unschedule that post.");
      return;
    }
    setNote("Moved back to approved. Nothing was sent to Facebook.");
    router.refresh();
  }

  return (
    <div>
      <Button disabled={pending} onClick={cancel} type="button" variant="secondary">
        {pending ? "Updating" : "Unschedule"}
      </Button>
      {note ? <p role="status">{note}</p> : null}
    </div>
  );
}

export function PublishOnce({
  postId,
  revision,
  caption,
}: {
  postId: string;
  revision: number;
  caption: string;
}) {
  const router = useRouter();
  const [armed, setArmed] = useState(false);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);

  async function send() {
    setPending(true);
    setNote("");
    const response = await fetch(`/api/posts/${postId}/publish`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ expectedRevision: revision, confirm: "publish-once" }),
    });
    const body = (await response.json().catch(() => null)) as {
      error?: { message?: string };
      photoId?: string;
      postId?: string;
      sent?: boolean;
    } | null;
    setPending(false);
    setArmed(false);
    if (!response.ok || body?.sent !== true || !body.photoId || !body.postId) {
      setNote(body?.error?.message ?? "Nothing was sent to Facebook.");
      if (response.ok) router.refresh();
      return;
    }
    setNote(`Published. Facebook returned post ${body.postId}.`);
    router.refresh();
  }

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(caption);
      setNote("Caption copied. The image stays in the library. That is not a Facebook publish.");
    } catch {
      setNote("The caption could not be copied. The image stays in the library. That is not a Facebook publish.");
    }
  }

  return (
    <div>
      <p className="pulse-prose">
        Publish once sends this approved image and caption to the connected test Page. It sends nothing when publishing is off.
      </p>
      {armed ? (
        <Button disabled={pending} onClick={() => void send()} type="button">
          {pending ? "Sending" : "Send to the test Page"}
        </Button>
      ) : (
        <Button onClick={() => setArmed(true)} type="button" variant="secondary">
          Publish once
        </Button>
      )}
      <Button onClick={() => void copyCaption()} type="button" variant="secondary">
        Copy caption
      </Button>
      <p className="pulse-compact">
        If this Page cannot accept the post, copy the caption and use the image from the library. That is not a Facebook publish.
      </p>
      {note ? <p role="status">{note}</p> : null}
    </div>
  );
}
