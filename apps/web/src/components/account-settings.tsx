"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import type { BrandRules } from "@pulse/db/content";
import { Card } from "@pulse/ui";

import { useLocale } from "@/lib/locale";

import { BrandSetupForm } from "./brand-setup-form";

type SavedBrand = {
  id: string;
  name: string;
  niche: string;
  audienceDescription: string;
  tone: string;
  timezone: string;
  hashtags: string[];
  rules: BrandRules;
};

type PublicPage = {
  id: string;
  name: string;
  tasks: string[];
  canCreate: boolean;
};

type Connection = {
  name: string;
  state: "connected" | "reauth_required" | "revoked";
  tasks: string[];
} | null;

type InstagramLink = {
  status: "hidden" | "linked" | "unlinked" | "unavailable";
  username: string;
  name: string;
};

type ThreadsAccount = {
  username: string;
  name: string;
} | null;

export function AccountSettings({
  brandId,
  brandName,
  savedBrand,
  automaticPosting,
  hasOrganization,
  setupNotice,
  ready,
  storageReady,
  connection,
  instagram,
  loginUsesConfig,
  candidates,
  state,
  notice,
  threadsAccount,
  threadsNotice,
  threadsReady,
  threadsRedirect,
  threadsStorageReady,
  testPublishing,
}: {
  brandId: string | null;
  brandName: string | null;
  savedBrand: SavedBrand | null;
  automaticPosting: boolean;
  hasOrganization: boolean;
  setupNotice: string | null;
  ready: boolean;
  storageReady: boolean;
  connection: Connection;
  instagram: InstagramLink;
  loginUsesConfig: boolean;
  candidates: PublicPage[];
  state: string | null;
  notice: string | null;
  threadsAccount: ThreadsAccount;
  threadsNotice: string | null;
  threadsReady: boolean;
  threadsRedirect: string;
  threadsStorageReady: boolean;
  testPublishing: boolean;
}) {
  const router = useRouter();
  const { t } = useLocale();
  const [message, setMessage] = useState(notice);
  const [threadsMessage, setThreadsMessage] = useState(threadsNotice);
  const [autoNote, setAutoNote] = useState("");
  const [automatic, setAutomatic] = useState(automaticPosting);
  const [pending, setPending] = useState(false);
  const connectionKey = connection ? `${connection.state}:${connection.name}:${connection.tasks.join(",")}` : "none";
  const instagramKey = `${instagram.status}:${instagram.username}:${instagram.name}`;
  const threadsKey = threadsAccount?.username ?? "";
  const [linkKey, setLinkKey] = useState(connectionKey);
  const [link, setLink] = useState(connection);
  const [seenInstagram, setSeenInstagram] = useState(instagramKey);
  const [linkedInstagram, setLinkedInstagram] = useState(instagram);
  const [seenThreads, setSeenThreads] = useState(threadsKey);
  const [threads, setThreads] = useState(threadsAccount);
  const [pageChoices, setPageChoices] = useState(candidates);
  const [oauthState, setOauthState] = useState(state);
  const [pageId, setPageId] = useState(candidates.find((page) => page.canCreate)?.id ?? "");
  if (connectionKey !== linkKey) {
    setLinkKey(connectionKey);
    setLink(connection);
  }
  if (instagramKey !== seenInstagram) {
    setSeenInstagram(instagramKey);
    setLinkedInstagram(instagram);
  }
  if (threadsKey !== seenThreads) {
    setSeenThreads(threadsKey);
    setThreads(threadsAccount);
  }

  async function connect() {
    if (!brandId) return;
    setPending(true);
    setMessage(null);
    const response = await fetch("/api/meta/connect", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ brandId }),
    });
    const body = (await response.json()) as { authorizeUrl?: string; error?: { message?: string } };
    if (!response.ok || !body.authorizeUrl) {
      setMessage(body.error?.message ?? "Facebook connection did not start.");
      setPending(false);
      return;
    }
    window.location.assign(body.authorizeUrl);
  }

  async function choose() {
    if (!brandId || !oauthState || !pageId) return;
    setPending(true);
    const response = await fetch("/api/meta/pages", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ brandId, state: oauthState, pageId }),
    });
    const body = (await response.json()) as { error?: { message?: string } };
    if (!response.ok) {
      setMessage(body.error?.message ?? "That Page was not connected.");
      setPending(false);
      return;
    }
    const chosen = pageChoices.find((page) => page.id === pageId);
    if (chosen) setLink({ name: chosen.name, state: "connected", tasks: chosen.tasks });
    setPageChoices([]);
    setOauthState(null);
    setPending(false);
    router.refresh();
  }

  async function disconnect() {
    if (!brandId) return;
    setPending(true);
    const response = await fetch("/api/meta/disconnect", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ brandId }),
    });
    const body = (await response.json()) as { error?: { message?: string } };
    if (!response.ok) {
      setMessage(body.error?.message ?? "The Page was not disconnected.");
      setPending(false);
      return;
    }
    setLink(null);
    setLinkedInstagram({ status: "hidden", username: "", name: "" });
    setPageChoices([]);
    setOauthState(null);
    setMessage(null);
    setPending(false);
    router.refresh();
  }

  async function connectThreads() {
    if (!brandId) return;
    setPending(true);
    setThreadsMessage(null);
    const response = await fetch("/api/threads/connect", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ brandId }),
    });
    const body = (await response.json()) as { authorizeUrl?: string; error?: { message?: string } };
    if (!response.ok || !body.authorizeUrl) {
      setThreadsMessage(body.error?.message ?? "Threads connection did not start.");
      setPending(false);
      return;
    }
    window.location.assign(body.authorizeUrl);
  }

  async function disconnectThreadsAccount() {
    if (!brandId) return;
    setPending(true);
    const response = await fetch("/api/threads/disconnect", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ brandId }),
    });
    const body = (await response.json()) as { error?: { message?: string } };
    if (!response.ok) {
      setThreadsMessage(body.error?.message ?? "Threads was not disconnected.");
      setPending(false);
      return;
    }
    setThreads(null);
    setThreadsMessage(null);
    setPending(false);
    router.refresh();
  }

  async function setAutomaticPosting(next: boolean) {
    if (!savedBrand) return;
    setPending(true);
    setAutoNote("");
    const response = await fetch(`/api/brands/${savedBrand.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: savedBrand.name,
        niche: savedBrand.niche,
        audienceDescription: savedBrand.audienceDescription,
        tone: savedBrand.tone,
        timezone: savedBrand.timezone,
        hashtags: savedBrand.hashtags,
        rules: { ...savedBrand.rules, automaticPosting: next },
      }),
    });
    const body = (await response.json()) as { error?: { message?: string } };
    setPending(false);
    if (!response.ok) {
      setAutoNote(body.error?.message ?? "That choice was not saved.");
      return;
    }
    setAutomatic(next);
    setAutoNote(next ? "Automatic review and posting is on." : "A person approves each post before it is scheduled or published.");
    router.refresh();
  }

  const connected = link?.state === "connected";
  const facebookLabel = connected ? t("Reconnect Facebook") : t("Connect Facebook");
  const threadsLabel = threads ? t("Reconnect Threads") : t("Connect Threads");

  return (
    <div className="settings-grid">
      <Card className="settings-card settings-card-wide">
        <div className="settings-card-head">
          <h2>{t("Connections")}</h2>
          {brandName ? <p className="settings-meta">{t("Brand · {name}", { name: brandName })}</p> : null}
        </div>
        {!brandId ? (
          <BrandSetupForm
            from="/app/settings"
            hasOrganization={hasOrganization}
            next="/app/settings"
            notice={setupNotice}
          />
        ) : null}
        <div className="settings-accounts">
          <AccountRow
            actions={
              <>
                {brandId ? (
                  <IconButton
                    disabled={!ready || !storageReady || pending}
                    label={facebookLabel}
                    onClick={() => void connect()}
                  >
                    {connected ? <RefreshIcon /> : <PlusIcon />}
                  </IconButton>
                ) : null}
                {connected ? (
                  <IconButton disabled={pending} label="Disconnect Page" onClick={() => void disconnect()} quiet>
                    <UnlinkIcon />
                  </IconButton>
                ) : null}
              </>
            }
            detail={facebookDetail({
              brandReady: Boolean(brandId),
              storageReady,
              ready,
              connected,
              connection: link,
              testPublishing,
            })}
            mark={<FacebookMark />}
            status={connected ? "Connected" : "Not connected"}
            title={connected && link ? link.name : "Facebook"}
          />
          {link?.state === "reauth_required" ? (
            <p className="settings-note">Facebook needs a new login before this Page can be used.</p>
          ) : null}
          {message ? <p className="settings-note">{message}</p> : null}
          {oauthState && pageChoices.length === 0 && !connected ? (
            <p className="settings-note">Facebook signed you in, but it did not return a Page. No Page was saved.</p>
          ) : null}
          {pageChoices.length > 0 && oauthState ? (
            <fieldset className="auth-form">
              <legend className="pulse-prose">Choose the Page Mirevana may use.</legend>
              {pageChoices.map((page) => (
                <label key={page.id}>
                  <input
                    checked={pageId === page.id}
                    disabled={!page.canCreate || pending}
                    name="page"
                    onChange={() => setPageId(page.id)}
                    type="radio"
                    value={page.id}
                  />{" "}
                  {page.name}
                  {page.canCreate ? "" : " — this account cannot create content on that Page"}
                </label>
              ))}
              <button className="settings-btn" disabled={!pageId || pending} onClick={() => void choose()} type="button">
                Use this Page
              </button>
            </fieldset>
          ) : null}
          <AccountRow
            detail={instagramDetail(linkedInstagram, link?.name, loginUsesConfig)}
            mark={<InstagramMark />}
            markClass="settings-mark-instagram"
            status={linkedInstagram.status === "linked" ? "Connected" : "Not linked"}
            title={linkedInstagram.status === "linked" ? instagramTitle(linkedInstagram) : "Instagram"}
          />
          <AccountRow
            actions={
              <>
                {brandId && threadsReady && threadsStorageReady ? (
                  <IconButton disabled={pending} label={threadsLabel} onClick={() => void connectThreads()}>
                    {threads ? <RefreshIcon /> : <PlusIcon />}
                  </IconButton>
                ) : null}
                {threads ? (
                  <IconButton disabled={pending} label="Disconnect Threads" onClick={() => void disconnectThreadsAccount()} quiet>
                    <UnlinkIcon />
                  </IconButton>
                ) : null}
              </>
            }
            detail={threadsDetail(threadsReady, threadsStorageReady, threads)}
            mark={<ThreadsMark />}
            markClass="settings-mark-threads"
            status={threads ? "Connected" : "Not connected"}
            title={threads ? `@${threads.username}` : "Threads"}
          />
        </div>
        {threadsMessage ? <p className="settings-note">{threadsMessage}</p> : null}
        {threadsReady && !threads ? (
          <p className="settings-meta">Facebook, Instagram, and Threads use this callback: {threadsRedirect}</p>
        ) : null}
      </Card>
      <Card className="settings-card settings-card-wide">
        <div className="settings-split">
          <div>
            <h2>{t("Automatic review and posting")}</h2>
            <p>
              {t("This stays on so Mirevana can create, review, and post without a manual step. Turn it off when a person should approve each post before it is scheduled or published.")}
            </p>
          </div>
          {savedBrand ? (
            <button
              aria-pressed={automatic}
              className="auto-switch"
              disabled={pending}
              onClick={() => void setAutomaticPosting(!automatic)}
              type="button"
            >
              <span>{automatic ? t("On") : t("Off")}</span>
              <i />
            </button>
          ) : (
            <p>{t("Save a brand before this choice can be stored.")}</p>
          )}
        </div>
        {autoNote ? <p>{autoNote}</p> : null}
        <p className="settings-meta">{t("This switch saves the choice for the brand. It does not send a post.")}</p>
      </Card>
      <Card className="settings-card">
        <h2>{t("Credits")}</h2>
        <p>{t("The wallet starts at zero until credits are granted. Nothing on this page spends credits.")}</p>
      </Card>
      <Card className="settings-card">
        <h2>{t("Privacy")}</h2>
        <p>{t("Disconnect removes the stored Page or Threads secret. Account export and deletion are still a later stage.")}</p>
      </Card>
    </div>
  );
}

function AccountRow({
  mark,
  markClass,
  title,
  detail,
  status,
  actions,
}: {
  mark: ReactNode;
  markClass?: string;
  title: string;
  detail: string;
  status: string;
  actions?: ReactNode;
}) {
  const linked = status === "Connected";
  return (
    <div className="settings-account">
      <span aria-hidden="true" className={markClass ? `settings-mark ${markClass}` : "settings-mark"}>
        {mark}
      </span>
      <div className="settings-account-copy">
        <strong>{title}</strong>
        <p>{detail}</p>
      </div>
      <span className={linked ? "settings-status" : "settings-status is-quiet"}>{status}</span>
      <div className="settings-icon-actions">{actions}</div>
    </div>
  );
}

function IconButton({
  label,
  quiet,
  disabled,
  onClick,
  children,
}: {
  label: string;
  quiet?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      aria-label={label}
      className={quiet ? "settings-icon-btn settings-icon-btn-quiet" : "settings-icon-btn"}
      disabled={disabled}
      onClick={onClick}
      title={label}
      type="button"
    >
      {children}
    </button>
  );
}

function facebookDetail({
  brandReady,
  storageReady,
  ready,
  connected,
  connection,
  testPublishing,
}: {
  brandReady: boolean;
  storageReady: boolean;
  ready: boolean;
  connected: boolean;
  connection: Connection;
  testPublishing: boolean;
}) {
  if (!brandReady) return "Save a brand before a Page can be connected.";
  if (!storageReady) return "Connection storage is not available yet. No Page is connected.";
  if (!ready) return "Facebook connection is not set up on the server.";
  if (connection?.state === "reauth_required") return "Facebook needs a new login before this Page can be used.";
  if (connected && connection) {
    const publish = testPublishing ? "Test publishing is on for this Page only." : "Publishing stays off.";
    return `${publish} ${taskSummary(connection.tasks)}`;
  }
  return "Not connected. Publishing stays off.";
}

function instagramDetail(instagram: InstagramLink, pageName: string | undefined, loginUsesConfig: boolean) {
  if (instagram.status === "hidden") return "Connect a Facebook Page first. A linked professional account shows up here.";
  if (instagram.status === "linked") return `Linked to ${pageName ?? "the Facebook Page"}. It uses that connection.`;
  if (instagram.status === "unavailable") {
    return loginUsesConfig
      ? "Add Instagram to the Facebook login, then use the Facebook reconnect icon. The Page stays connected."
      : "Use the Facebook reconnect icon to check for a linked account. The Page stays connected.";
  }
  return "No Instagram account is linked to this Page.";
}

function threadsDetail(ready: boolean, storageReady: boolean, account: ThreadsAccount) {
  if (!ready) return "Threads connection is not set up on the server.";
  if (!storageReady) return "Threads storage is not available yet.";
  if (account) return account.name || "Separate login. It does not change the Facebook Page.";
  return "Separate login. Connecting it leaves the Facebook Page in place.";
}

function taskSummary(tasks: string[]) {
  if (tasks.length === 0) return "No Page tasks are listed.";
  return tasks.map(taskLabel).join(" · ");
}

function taskLabel(task: string) {
  if (task === "CREATE_CONTENT") return "Can create posts";
  return task.replaceAll("_", " ").toLowerCase();
}

function instagramTitle(instagram: InstagramLink) {
  if (instagram.username) return `@${instagram.username}`;
  if (instagram.name) return instagram.name;
  return "Instagram account";
}

function PlusIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="15" viewBox="0 0 16 16" width="15">
      <path d="M8 3.25v9.5M3.25 8h9.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="15" viewBox="0 0 16 16" width="15">
      <path d="M12.6 8a4.6 4.6 0 1 1-1.2-3.1" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
      <path d="M12.7 2.6v2.8H9.9" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}

function UnlinkIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="15" viewBox="0 0 16 16" width="15">
      <path d="M6.1 9.9 4.4 11.6a2.1 2.1 0 0 1-3-3L3.1 6.9" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
      <path d="M9.9 6.1 11.6 4.4a2.1 2.1 0 0 1 3 3L13 9.1" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
      <path d="M3.2 12.8 12.8 3.2" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
    </svg>
  );
}

function FacebookMark() {
  return (
    <svg aria-hidden="true" fill="currentColor" height="15" viewBox="0 0 16 16" width="15">
      <path d="M9.1 13.5V8.8h1.6l.2-1.8H9.1V5.8c0-.5.1-.9.9-.9h1V3.2c-.2 0-1-.1-1.8-.1-1.8 0-3 1.1-3 3.1v1.1H4.7v1.8h1.5v4.7h2.9Z" />
    </svg>
  );
}

function InstagramMark() {
  return (
    <svg aria-hidden="true" fill="none" height="15" viewBox="0 0 16 16" width="15">
      <rect height="10" rx="3" stroke="currentColor" strokeWidth="1.6" width="10" x="3" y="3" />
      <circle cx="8" cy="8" r="2.2" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="11.1" cy="4.9" fill="currentColor" r=".7" />
    </svg>
  );
}

function ThreadsMark() {
  return (
    <svg aria-hidden="true" fill="none" height="15" viewBox="0 0 16 16" width="15">
      <path
        d="M6.2 5.2c.5-.7 1.3-1.1 2.2-1.1 1.7 0 2.8 1.1 2.8 2.7 0 2.4-1.8 3.7-4.2 3.7-1.1 0-2-.4-2.4-1.1"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.6"
      />
      <path d="M8.2 6.4v2.2a1.5 1.5 0 0 0 1.6 1.4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
      <circle cx="8" cy="8" r="5.2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
