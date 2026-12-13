"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { messages } from "@/content/ui-copy";

export const localeKey = "pulse-locale";
export const localeEvent = "pulse-locale";

export const locales = [
  { id: "en", label: "English", lang: "en" },
  { id: "es", label: "Español", lang: "es" },
  { id: "ja", label: "日本語", lang: "ja" },
  { id: "ko", label: "한국어", lang: "ko" },
  { id: "de", label: "Deutsch", lang: "de" },
  { id: "zh", label: "简体中文", lang: "zh-CN" },
] as const;

export type LocaleId = (typeof locales)[number]["id"];

type Vars = Record<string, string | number>;

type LocaleValue = {
  locale: LocaleId;
  t: (english: string, vars?: Vars) => string;
  setLocale: (next: LocaleId) => void;
};

const LocaleContext = createContext<LocaleValue | null>(null);

export function readLocale(): LocaleId {
  try {
    const stored = window.localStorage.getItem(localeKey);
    if (locales.some((item) => item.id === stored)) return stored as LocaleId;
  } catch {
    // Storage can be blocked. English stays on.
  }
  return "en";
}

export function localeLang(id: LocaleId) {
  return locales.find((item) => item.id === id)?.lang ?? "en";
}

export function translate(locale: LocaleId, english: string, vars?: Vars) {
  const template = locale === "en" ? english : messages[locale][english] ?? english;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (vars[key] === undefined ? match : String(vars[key])));
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleId>("en");

  useEffect(() => {
    function apply(next: LocaleId) {
      setLocaleState(next);
      document.documentElement.lang = localeLang(next);
    }
    apply(readLocale());
    function onChange() {
      apply(readLocale());
    }
    window.addEventListener(localeEvent, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(localeEvent, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  const value = useMemo<LocaleValue>(() => {
    return {
      locale,
      t: (english, vars) => translate(locale, english, vars),
      setLocale(next) {
        try {
          window.localStorage.setItem(localeKey, next);
        } catch {
          // The choice still applies for this view.
        }
        document.documentElement.lang = localeLang(next);
        setLocaleState(next);
        window.dispatchEvent(new Event(localeEvent));
      },
    };
  }, [locale]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const value = useContext(LocaleContext);
  if (!value) {
    return {
      locale: "en" as const,
      t: (english: string, vars?: Vars) => translate("en", english, vars),
      setLocale() {},
    };
  }
  return value;
}

export function Tr({ text, values }: { text: string; values?: Vars }) {
  const { t } = useLocale();
  return t(text, values);
}

export function AriaSection({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  const { t } = useLocale();
  return (
    <section aria-label={t(label)} className={className}>
      {children}
    </section>
  );
}

export function AriaAside({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  const { t } = useLocale();
  return (
    <aside aria-label={t(label)} className={className}>
      {children}
    </aside>
  );
}
