"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

import { CatalogNav } from "@/components/catalog-nav";
import { ProfileMenu } from "@/components/profile-menu";
import { StartCluster } from "@/components/start-cluster";
import { useSelectedModel } from "@/components/model-theme";
import { LiquidGlass } from "@/components/ui/liquid-glass";
import { shortAccountLabel, type HeaderConnection, type HeaderNetwork } from "@/lib/account-label";
import { useLocale } from "@/lib/locale";

const glass = {
  aberration: 14,
  bevelDepth: 37,
  frost: 0.4,
  scale: 48,
  tint: 0.12,
} as const;

const menuLinks = [
  { href: "/", label: "Home", icon: HomeIcon },
  { href: "/app/studio", label: "AI Studio", icon: StudioIcon },
  { href: "/app/library", label: "Content Library", icon: LibraryIcon },
  { href: "/app/calendar", label: "Schedule", icon: CalendarIcon },
  { href: "/app/analytics", label: "Analytics", icon: ChartIcon },
  { href: "/explore", label: "Explore", icon: ExploreIcon },
  { href: "/app/settings", label: "Settings", icon: GearIcon },
  { href: "/login", label: "Log in", icon: UserIcon },
  { href: "/join", label: "Join beta", icon: SparkIcon },
] as const;

const workspaceLinks = [
  { href: "/", label: "Home", icon: HomeIcon },
  { href: "/app/overview", label: "Overview", icon: OverviewIcon },
  { href: "/app/studio", label: "AI Studio", icon: StudioIcon },
  { href: "/app/library", label: "Content Library", icon: LibraryIcon },
  { href: "/app/calendar", label: "Schedule", icon: CalendarIcon },
  { href: "/app/queue", label: "Publishing Queue", icon: QueueIcon },
  { href: "/app/analytics", label: "Analytics", icon: ChartIcon },
  { href: "/explore", label: "Explore", icon: ExploreIcon },
  { href: "/app/brand", label: "Brand DNA", icon: BrandIcon },
  { href: "/app/settings", label: "Settings", icon: GearIcon },
  { href: "/app/operations", label: "Operations", icon: OperationsIcon },
  { href: "/app/account", label: "Account", icon: UserIcon },
] as const;

export type HeaderSession =
  | { kind: "demo"; onLeave: () => void }
  | {
      kind: "account";
      name: string;
      email: string;
      avatarUrl: string | null;
      connections: HeaderConnection[];
      credits: number;
      onLeave: () => void;
    };

export function PublicHeader({ session }: { session?: HeaderSession }) {
  const pathname = usePathname();
  const [pinned, setPinned] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [suppressHover, setSuppressHover] = useState(false);
  const hoverTargets = useRef(new Set<"cue" | "menu">());
  const hoverTimer = useRef<number | null>(null);
  const menuOpen = pinned || (hovering && !suppressHover);

  function enterMenu(target: "cue" | "menu") {
    if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current);
    hoverTargets.current.add(target);
    setHovering(true);
  }

  function leaveMenu(target: "cue" | "menu") {
    hoverTargets.current.delete(target);
    if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => {
      if (hoverTargets.current.size === 0) {
        setHovering(false);
        setSuppressHover(false);
      }
    }, 140);
  }

  useEffect(() => () => {
    if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current);
  }, []);
  const [demoName, setDemoName] = useState("Demo");
  const [demoAvatar, setDemoAvatar] = useState<string | null>(null);
  const { t } = useLocale();
  const links = session ? workspaceLinks : menuLinks;
  const shownName = session?.kind === "account" ? session.name || session.email || "Account" : demoName;
  const shownAvatar = session?.kind === "account" ? session.avatarUrl : demoAvatar;
  const selectedModel = useSelectedModel();

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPinned(false);
        setSuppressHover(true);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  useEffect(() => {
    function close() {
      setPinned(false);
      setSuppressHover(true);
    }
    window.addEventListener("pulse-menu-close", close);
    return () => window.removeEventListener("pulse-menu-close", close);
  }, []);

  useEffect(() => {
    if (session?.kind !== "demo") return;
    const storedName = window.sessionStorage.getItem("pulse-demo-name");
    const storedAvatar = window.sessionStorage.getItem("pulse-demo-avatar");
    if (storedName) setDemoName(storedName);
    if (storedAvatar && storedAvatar.startsWith("data:image/jpeg;base64,") && storedAvatar.length <= 12000) {
      setDemoAvatar(storedAvatar);
    }
  }, [session?.kind]);

  useEffect(() => {
    if (session?.kind !== "demo") return;
    function read() {
      const storedName = window.sessionStorage.getItem("pulse-demo-name");
      const storedAvatar = window.sessionStorage.getItem("pulse-demo-avatar");
      setDemoName(storedName || "Demo");
      setDemoAvatar(storedAvatar && storedAvatar.startsWith("data:image/jpeg;base64,") && storedAvatar.length <= 12000 ? storedAvatar : null);
    }
    window.addEventListener("pulse-account", read);
    return () => window.removeEventListener("pulse-account", read);
  }, [session?.kind]);

  return (
    <>
    <header className="pub-header">
      <div className="pub-brand">
        <div className="pub-logo-menu">
          <a aria-label="Mirevana" href="/">
            <img alt="" src="/mirevana-logo.png" />
          </a>
          <button
            aria-controls="pub-sidebar"
            aria-expanded={menuOpen}
            aria-label={pinned ? t("Close menu") : t("Open menu")}
            className="pub-logo-cue"
            onClick={() => {
              setPinned((open) => {
                if (open) setSuppressHover(true);
                else setSuppressHover(false);
                return !open;
              });
            }}
            onPointerEnter={() => enterMenu("cue")}
            onPointerLeave={() => leaveMenu("cue")}
            type="button"
          >
            <MenuIcon />
          </button>
        </div>
      </div>
      <CatalogNav modelId={selectedModel?.id} modelWorkflows={selectedModel?.workflows} pathname={pathname} />
      <div className="pub-actions">
        {session?.kind === "account" ? (
          <div className="pub-account-bar">
            {session.connections.map((connection) => (
              <a
                className="pub-chip"
                href="/app/settings"
                key={`${connection.network}-${connection.name}`}
                title={connection.name}
              >
                <span className={`pub-mark pub-mark-${connection.network}`}>
                  <NetworkIcon network={connection.network} />
                </span>
                <span>{shortAccountLabel(connection.name)}</span>
              </a>
            ))}
            <a className="pub-chip pub-credits" href="/app/plans" aria-label={`${session.credits.toLocaleString("en-US")} credits`}>
              <span className="pub-mark">
                <CreditIcon />
              </span>
              <span>{session.credits.toLocaleString("en-US")}</span>
            </a>
            <ProfileMenu
              avatarUrl={shownAvatar}
              credits={session.credits}
              email={session.email}
              name={session.name}
              onLeave={session.onLeave}
            />
          </div>
        ) : session ? (
          <>
            <span className="pub-login">No Page</span>
            <span className="pub-login">Credits not issued</span>
            <a className="pub-login" href="/app/account">
              {shownAvatar ? <img alt="" src={shownAvatar} /> : <UserIcon />}
              {shownName}
            </a>
          </>
        ) : (
          <>
            <StartCluster />
          </>
        )}
      </div>
    </header>
    <nav
      aria-hidden={menuOpen ? undefined : true}
      aria-label={t("Menu")}
      className="pub-sidebar"
      data-open={menuOpen ? "true" : "false"}
      id="pub-sidebar"
      inert={menuOpen ? undefined : true}
      onPointerEnter={() => enterMenu("menu")}
      onPointerLeave={() => leaveMenu("menu")}
    >
      <LiquidGlass
        {...glass}
        className="pub-glass"
        radius={30}
        style={{ borderBottomLeftRadius: 0, borderTopLeftRadius: 0 }}
      />
      <div className="pub-menu-links">
        {links.map((link) => (
          <a
            aria-current={currentLink(pathname, link.href) ? "page" : undefined}
            href={link.href}
            key={link.href}
            onClick={() => {
              setPinned(false);
              setSuppressHover(true);
            }}
          >
            <link.icon />
            {t(link.label)}
          </a>
        ))}
        <div id="studio-menu" />
      </div>
    </nav>
    </>
  );
}

function currentLink(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/app/studio") return pathname === "/app/studio";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function MenuIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 18 18" width="18">
      <path d="M3 5h12M3 9h12M3 13h12" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function ExploreIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <circle cx="8" cy="8" r="6.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 2.2 9.4 8 8 13.8 6.6 8 8 2.2Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.4" />
    </svg>
  );
}

function OverviewIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <rect height="4.2" rx="1" stroke="currentColor" strokeWidth="1.6" width="4.2" x="2.4" y="2.4" />
      <rect height="4.2" rx="1" stroke="currentColor" strokeWidth="1.6" width="4.2" x="9.4" y="2.4" />
      <rect height="4.2" rx="1" stroke="currentColor" strokeWidth="1.6" width="4.2" x="2.4" y="9.4" />
      <rect height="4.2" rx="1" stroke="currentColor" strokeWidth="1.6" width="4.2" x="9.4" y="9.4" />
    </svg>
  );
}

function QueueIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M3 4.5h10M3 8h10M3 11.5h6" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
    </svg>
  );
}

function BrandIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M8 2.4c1.4 2.1 3.4 3.4 3.4 6.1a3.4 3.4 0 0 1-6.8 0C4.6 5.8 6.6 4.5 8 2.4Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}

function OperationsIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M2.4 8h3.2l1.2-3.4L9.2 12l1.1-4h3.3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}

function HomeIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M2.5 7.2 8 2.8l5.5 4.4V13H2.5V7.2Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}

function StudioIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path
        d="M8 1.8 9.2 5.6 13 6.8 9.2 8 8 11.8 6.8 8 3 6.8 6.8 5.6 8 1.8ZM12 10.2l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6.6-1.6Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.4"
      />
    </svg>
  );
}

function LibraryIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <rect height="9" rx="1.4" stroke="currentColor" strokeWidth="1.6" width="11" x="2.5" y="3.5" />
      <circle cx="6" cy="6.6" r=".8" fill="currentColor" />
      <path d="M3.4 11.2 6.4 8.4 8.3 10.2 9.8 8.8l2.8 2.4" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M3 4.5h10v8.5H3V4.5ZM5 3v3M11 3v3M3 7h10" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M3 13V8.5M8 13V3.5M13 13V6.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
    </svg>
  );
}

function GearIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
      <circle cx="6" cy="4.5" fill="var(--pulse-surface)" r="1.5" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="10.5" cy="8" fill="var(--pulse-surface)" r="1.5" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="7" cy="11.5" fill="var(--pulse-surface)" r="1.5" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M3 8h9.5M8.5 4.2 12.3 8 8.5 11.8" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}

function NetworkIcon({ network }: { network: HeaderNetwork }) {
  if (network === "instagram") {
    return (
      <svg aria-hidden="true" fill="none" height="14" viewBox="0 0 16 16" width="14">
        <rect height="10" rx="3" stroke="currentColor" strokeWidth="1.6" width="10" x="3" y="3" />
        <circle cx="8" cy="8" r="2.2" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="11.1" cy="4.9" fill="currentColor" r=".7" />
      </svg>
    );
  }
  if (network === "threads") {
    return (
      <svg aria-hidden="true" fill="none" height="14" viewBox="0 0 16 16" width="14">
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
  return (
    <svg aria-hidden="true" fill="currentColor" height="14" viewBox="0 0 16 16" width="14">
      <path d="M9.1 13.5V8.8h1.6l.2-1.8H9.1V5.8c0-.5.1-.9.9-.9h1V3.2c-.2 0-1-.1-1.8-.1-1.8 0-3 1.1-3 3.1v1.1H4.7v1.8h1.5v4.7h2.9Z" />
    </svg>
  );
}

function CreditIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="14" viewBox="0 0 16 16" width="14">
      <circle cx="8" cy="8" r="5.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 5.1v5.8M6.2 6.5h2.5a1.35 1.35 0 0 1 0 2.7H6.2" stroke="currentColor" strokeLinecap="round" strokeWidth="1.4" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <circle cx="8" cy="5.5" r="2.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.5 13c.7-2 2-3 4.5-3s3.8 1 4.5 3" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
    </svg>
  );
}
