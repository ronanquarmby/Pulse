"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";

import { locales, useLocale, type LocaleId } from "@/lib/locale";

const links = [
  { href: "/app/account", label: "Profile" },
  { href: "/app/settings", label: "Manage Account" },
  { href: "/app/plans", label: "Plans" },
  { href: "/app/plans#plan-faq", label: "Help" },
] as const;

export function ProfileMenu({
  name,
  email,
  avatarUrl,
  credits,
  onLeave,
}: {
  name: string;
  email: string;
  avatarUrl: string | null;
  credits: number;
  onLeave: () => void;
}) {
  const pathname = usePathname();
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);
  const { locale: localeId, setLocale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [box, setBox] = useState({ top: 0, right: 12 });
  const title = name.trim() || email || "Account";
  const locale = locales.find((item) => item.id === localeId) ?? { id: "en" as const, label: "English", lang: "en" };

  useEffect(() => {
    setMounted(true);
    return () => {
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    };
  }, []);

  function show() {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    setOpen(true);
  }

  function hideSoon() {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      setOpen(false);
      setLangOpen(false);
    }, 160);
  }

  function chooseLocale(next: LocaleId) {
    setLocale(next);
    setLangOpen(false);
  }

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function place() {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      setBox({ top: rect.bottom + 10, right: Math.max(12, window.innerWidth - rect.right) });
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        setLangOpen(false);
        buttonRef.current?.focus();
      }
    }
    function onPointer(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
      setLangOpen(false);
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <>
      <button
        aria-controls={menuId}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account"
        className="pub-profile"
        onClick={show}
        onPointerEnter={show}
        onPointerLeave={hideSoon}
        ref={buttonRef}
        type="button"
      >
        {avatarUrl ? <img alt="" src={avatarUrl} /> : <UserMark />}
      </button>
      {mounted && open
        ? createPortal(
            <div
              className="pub-profile-menu"
              id={menuId}
              onPointerEnter={show}
              onPointerLeave={hideSoon}
              ref={menuRef}
              role="menu"
              style={{ top: box.top, right: box.right }}
            >
              <div className="pub-profile-head">
                {avatarUrl ? <img alt="" src={avatarUrl} /> : <span className="pub-profile-fallback"><UserMark /></span>}
                <span>
                  <strong>{title}</strong>
                  {email ? <small>{email}</small> : null}
                  <em className="pub-profile-plan">{t("No plan")}</em>
                </span>
              </div>
              <div className="pub-profile-credits">
                <div className="pub-profile-credit-row">
                  <span>{t("Credits")}</span>
                  <strong>{credits.toLocaleString("en-US")}</strong>
                </div>
                <div aria-hidden="true" className="pub-profile-dots">
                  {Array.from({ length: 22 }, (_, index) => <i key={index} />)}
                </div>
                <div className="pub-profile-credit-row">
                  <span>{t("Top-up credits")}</span>
                  <a href="/app/plans#plan-topups">{t("Get")}</a>
                </div>
              </div>
              <div className="pub-profile-links">
                {links.map((link) => (
                  <a
                    aria-current={pathname === link.href ? "page" : undefined}
                    href={link.href}
                    key={link.label}
                    role="menuitem"
                  >
                    {t(link.label)}
                  </a>
                ))}
                <button aria-expanded={langOpen} onClick={() => setLangOpen((value) => !value)} role="menuitem" type="button">
                  <span>{t("Language")}</span>
                  <em>{locale.label}</em>
                </button>
                {langOpen ? (
                  <div className="pub-profile-langs">
                    {locales.map((item) => (
                      <button aria-checked={item.id === locale.id} key={item.id} onClick={() => chooseLocale(item.id)} role="menuitemradio" type="button">
                        {item.label}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              <button className="pub-profile-leave" onClick={onLeave} role="menuitem" type="button">
                {t("Sign out")}
              </button>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function UserMark() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <circle cx="8" cy="5.5" r="2.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.5 13c.7-2 2-3 4.5-3s3.8 1 4.5 3" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
    </svg>
  );
}
