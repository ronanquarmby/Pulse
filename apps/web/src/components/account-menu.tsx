"use client";

import { useActionState, useEffect, useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { updateAccount, type ProfileResult } from "@/lib/auth-actions";
import { useLocale } from "@/lib/locale";

type DemoProfile = {
  name: string;
  email: string;
  avatarUrl: string | null;
};

export function AccountMenu({
  kind,
  name,
  email,
  avatarUrl,
  onLeave,
  onDemoChange,
}: {
  kind: "account" | "demo";
  name: string;
  email: string;
  avatarUrl: string | null;
  onLeave: () => void;
  onDemoChange?: (next: DemoProfile) => void;
}) {
  const { t } = useLocale();
  const [demoProfile, setDemoProfile] = useState<DemoProfile | null>(kind === "demo" ? null : { name, email, avatarUrl });

  useEffect(() => {
    if (kind !== "demo") return;
    const storedName = window.sessionStorage.getItem("pulse-demo-name") || "Demo";
    const storedEmail = window.sessionStorage.getItem("pulse-demo-email") || "";
    const storedAvatar = window.sessionStorage.getItem("pulse-demo-avatar");
    // Session storage is read after mount so the server and client markup match.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only account draft
    setDemoProfile({
      name: storedName,
      email: storedEmail,
      avatarUrl: storedAvatar && storedAvatar.startsWith("data:image/jpeg;base64,") && storedAvatar.length <= 12000 ? storedAvatar : null,
    });
  }, [kind]);

  if (!demoProfile) return <p className="pulse-prose">{t("Loading account")}</p>;

  return (
    <section className="account-page">
      <header className="account-head">
        <p className="pub-menu-label">{t("Account")}</p>
        <h1>{t("Your details")}</h1>
        <p className="account-lead">
          {kind === "account"
            ? t("A person approves a post before it can be scheduled or published.")
            : t("This demo does not save an account. Details stay in this browser tab.")}
        </p>
      </header>
      {kind === "account" ? (
        <AccountForms avatarUrl={avatarUrl} email={email} name={name} />
      ) : (
        <DemoForms
          avatarUrl={demoProfile.avatarUrl}
          email={demoProfile.email}
          name={demoProfile.name}
          onDemoChange={(next) => {
            setDemoProfile(next);
            onDemoChange?.(next);
          }}
        />
      )}
      <button className="account-leave" onClick={onLeave} type="button">
        <LeaveIcon />
        {kind === "account" ? t("Log out") : t("Leave demo")}
      </button>
    </section>
  );
}

function AccountForms({ name, email, avatarUrl }: { name: string; email: string; avatarUrl: string | null }) {
  const { t } = useLocale();
  const router = useRouter();
  const nameId = useId();
  const emailId = useId();
  const [state, save, pending] = useActionState(updateAccount, null);
  const [draftPicture, setDraftPicture] = useState<string | null>(null);
  const [cleared, setCleared] = useState(false);
  const [pictureNote, setPictureNote] = useState("");
  const preview = cleared ? null : draftPicture ?? avatarUrl;

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [router, state]);

  return (
    <form action={save} className="account-fields" key={`${name}:${email}:${avatarUrl ?? ""}`}>
      <PictureField
        avatarUrl={preview}
        note={pictureNote}
        onPick={async (file) => {
          const next = await pictureData(file);
          if (!next) {
            setPictureNote(t("Use a smaller JPEG, PNG, or WebP."));
            return;
          }
          setPictureNote("");
          setCleared(false);
          setDraftPicture(next);
        }}
        onRemove={preview ? () => { setCleared(true); setDraftPicture(null); setPictureNote(""); } : undefined}
      />
      <input name="avatar" type="hidden" value={draftPicture ?? ""} />
      <input name="clear" type="hidden" value={cleared ? "1" : ""} />
      <label htmlFor={nameId}>{t("Name")}</label>
      <input autoComplete="name" defaultValue={name} id={nameId} maxLength={80} name="name" />
      <label htmlFor={emailId}>{t("Email")}</label>
      <input autoComplete="email" defaultValue={email} id={emailId} maxLength={160} name="email" type="email" />
      <button className="account-save" disabled={pending} type="submit">
        {pending ? t("Saving") : t("Save")}
      </button>
      <Result state={state} />
    </form>
  );
}

function DemoForms({
  name,
  email,
  avatarUrl,
  onDemoChange,
}: DemoProfile & { onDemoChange?: (next: DemoProfile) => void }) {
  const { t } = useLocale();
  const nameId = useId();
  const emailId = useId();
  const [notice, setNotice] = useState("");
  const [pictureNote, setPictureNote] = useState("");
  const [draftPicture, setDraftPicture] = useState<string | null>(null);
  const [cleared, setCleared] = useState(false);

  const preview = cleared ? null : draftPicture ?? avatarUrl;

  function saveAll(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const nextName = String(data.get("name") ?? "").trim();
    const nextEmail = String(data.get("email") ?? "").trim();
    if (!nextName) {
      setNotice(t("Enter a name."));
      return;
    }
    if (nextEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
      setNotice(t("Enter a valid email address."));
      return;
    }
    const next = { name: nextName.slice(0, 80), email: nextEmail.slice(0, 160), avatarUrl: preview };
    window.sessionStorage.setItem("pulse-demo-name", next.name);
    window.sessionStorage.setItem("pulse-demo-email", next.email);
    if (next.avatarUrl) window.sessionStorage.setItem("pulse-demo-avatar", next.avatarUrl);
    else window.sessionStorage.removeItem("pulse-demo-avatar");
    window.dispatchEvent(new Event("pulse-account"));
    onDemoChange?.(next);
    setNotice(t("Saved in this browser tab."));
  }

  return (
    <form className="account-fields" onSubmit={saveAll}>
      <PictureField
        avatarUrl={preview}
        note={pictureNote}
        onPick={async (file) => {
          const next = await pictureData(file);
          if (!next) {
            setPictureNote(t("Use a smaller JPEG, PNG, or WebP."));
            return;
          }
          setPictureNote("");
          setCleared(false);
          setDraftPicture(next);
        }}
        onRemove={preview ? () => { setCleared(true); setDraftPicture(null); setPictureNote(""); } : undefined}
      />
      <label htmlFor={nameId}>{t("Name")}</label>
      <input autoComplete="name" defaultValue={name} id={nameId} maxLength={80} name="name" />
      <label htmlFor={emailId}>{t("Email")}</label>
      <input autoComplete="email" defaultValue={email} id={emailId} maxLength={160} name="email" type="email" />
      <button className="account-save" type="submit">
        {t("Save")}
      </button>
      {notice ? <p className="pub-account-note">{notice}</p> : null}
    </form>
  );
}

function PictureField({
  avatarUrl,
  note,
  onPick,
  onRemove,
}: {
  avatarUrl: string | null;
  note: string;
  onPick: (file: File) => Promise<void>;
  onRemove?: () => void;
}) {
  const { t } = useLocale();
  const inputId = useId();
  const preview = safeAvatar(avatarUrl);
  return (
    <div className="account-picture">
      <span className="pub-menu-label">{t("Profile picture")}</span>
      <div className="pub-picture-row">
        {preview ? (
          <img alt="" className="account-avatar" src={preview} />
        ) : (
          <span aria-hidden="true" className="account-avatar">
            <PictureIcon />
          </span>
        )}
        <div className="account-picture-actions">
          <label aria-label={t("Choose picture")} className="account-picture-icon" htmlFor={inputId} title={t("Choose picture")}>
            <UploadIcon />
          </label>
          <input
            accept="image/jpeg,image/png,image/webp"
            id={inputId}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void onPick(file);
            }}
            type="file"
          />
          {onRemove && preview ? (
            <button aria-label={t("Remove picture")} className="account-picture-icon" onClick={onRemove} title={t("Remove picture")} type="button">
              <TrashIcon />
            </button>
          ) : null}
        </div>
      </div>
      {note ? <p className="pub-account-note">{note}</p> : null}
    </div>
  );
}

function Result({ state }: { state: ProfileResult | null }) {
  if (!state) return null;
  return <p className="pub-account-note">{state.message}</p>;
}

function safeAvatar(value: string | null) {
  if (!value) return null;
  if (value.startsWith("data:image/jpeg;base64,") && value.length <= 12000) return value;
  return null;
}

async function pictureData(file: File) {
  try {
    const bitmap = await createImageBitmap(file);
    const size = 96;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) return null;
    const scale = Math.max(size / bitmap.width, size / bitmap.height);
    const width = bitmap.width * scale;
    const height = bitmap.height * scale;
    context.drawImage(bitmap, (size - width) / 2, (size - height) / 2, width, height);
    bitmap.close();
    const data = canvas.toDataURL("image/jpeg", 0.72);
    if (!data.startsWith("data:image/jpeg;base64,") || data.length > 12000) return null;
    return data;
  } catch {
    return null;
  }
}

function PictureIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <rect height="9" rx="1.4" stroke="currentColor" strokeWidth="1.6" width="11" x="2.5" y="3.5" />
      <circle cx="6" cy="6.6" r=".8" fill="currentColor" />
      <path d="M3.4 11.2 6.4 8.4 8.3 10.2 9.8 8.8l2.8 2.4" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M8 10.2V3.6M5.5 6 8 3.5 10.5 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
      <path d="M3.5 9.2v2.4h9V9.2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M3.8 4.8h8.4M6.2 4.7V3.5h3.6v1.2M5.2 4.8l.5 7.4h4.6l.5-7.4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}

function LeaveIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M6 3.5H3.5v9H6M7 8h6.2M10.6 5.2 13.4 8l-2.8 2.8" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}
