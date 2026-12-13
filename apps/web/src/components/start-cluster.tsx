"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { signIn, signUp } from "@/lib/auth-actions";
import { locales, useLocale, type LocaleId } from "@/lib/locale";
import { isAuthConfigured } from "@/lib/supabase/config";

const copy: Record<
  LocaleId,
  {
    start: string;
    lead: string;
    with: string;
    email: string;
    password: string;
    create: string;
    login: string;
    have: string;
    need: string;
    note: string;
    unavailable: string;
    terms: string;
    language: string;
    close: string;
  }
> = {
  en: {
    start: "Get started",
    lead: "Get started",
    with: "with",
    email: "Email",
    password: "Password",
    create: "Create account",
    login: "Log in",
    have: "Already have an account?",
    need: "New here?",
    note: "Creating an account does not connect Facebook, issue credits, or start billing.",
    unavailable: "Account creation is not enabled yet.",
    terms: "Read the beta terms",
    language: "Language",
    close: "Close",
  },
  es: {
    start: "Empezar",
    lead: "Empieza",
    with: "con",
    email: "Correo",
    password: "Contraseña",
    create: "Crear cuenta",
    login: "Entrar",
    have: "¿Ya tienes una cuenta?",
    need: "¿Eres nuevo?",
    note: "Crear una cuenta no conecta Facebook, no da créditos y no inicia un pago.",
    unavailable: "Crear una cuenta todavía no está disponible.",
    terms: "Leer las condiciones de la beta",
    language: "Idioma",
    close: "Cerrar",
  },
  ja: {
    start: "はじめる",
    lead: "はじめる",
    with: "",
    email: "メール",
    password: "パスワード",
    create: "アカウントを作成",
    login: "ログイン",
    have: "アカウントをお持ちですか？",
    need: "はじめてですか？",
    note: "アカウントを作成しても Facebook の接続、クレジットの付与、請求は始まりません。",
    unavailable: "アカウント作成はまだ有効ではありません。",
    terms: "ベータの条件を読む",
    language: "言語",
    close: "閉じる",
  },
  ko: {
    start: "시작하기",
    lead: "시작하기",
    with: "",
    email: "이메일",
    password: "비밀번호",
    create: "계정 만들기",
    login: "로그인",
    have: "이미 계정이 있나요?",
    need: "처음이신가요?",
    note: "계정을 만들어도 Facebook 연결, 크레딧 지급, 결제는 시작되지 않습니다.",
    unavailable: "계정 만들기는 아직 사용할 수 없습니다.",
    terms: "베타 조건 보기",
    language: "언어",
    close: "닫기",
  },
  de: {
    start: "Loslegen",
    lead: "Loslegen",
    with: "mit",
    email: "E-Mail",
    password: "Passwort",
    create: "Konto erstellen",
    login: "Anmelden",
    have: "Schon ein Konto?",
    need: "Neu hier?",
    note: "Ein Konto verbindet Facebook nicht, vergibt keine Credits und startet keine Zahlung.",
    unavailable: "Konten können hier noch nicht erstellt werden.",
    terms: "Beta-Bedingungen lesen",
    language: "Sprache",
    close: "Schließen",
  },
  zh: {
    start: "开始使用",
    lead: "开始使用",
    with: "",
    email: "邮箱",
    password: "密码",
    create: "创建账户",
    login: "登录",
    have: "已有账户？",
    need: "第一次来？",
    note: "创建账户不会连接 Facebook，不会发放积分，也不会开始付款。",
    unavailable: "目前还不能创建账户。",
    terms: "查看测试条款",
    language: "语言",
    close: "关闭",
  },
};

export function StartCluster() {
  const titleId = useId();
  const menuId = useId();
  const flagPrefix = useId().replace(/:/g, "");
  const langRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  const { locale: localeId, setLocale } = useLocale();
  const [mounted, setMounted] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "login">("create");
  const [menuBox, setMenuBox] = useState({ top: 0, right: 8 });
  const authConfigured = isAuthConfigured({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
  const locale = locales.find((item) => item.id === localeId) ?? {
    id: "en" as const,
    label: "English",
    lang: "en",
  };
  const text = copy[locale.id];

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!langOpen) return;
    function place() {
      const node = langRef.current?.parentElement ?? langRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      setMenuBox({ top: rect.bottom + 8, right: Math.max(8, window.innerWidth - rect.right) });
    }
    function onPointer(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (langRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setLangOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setLangOpen(false);
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [langOpen]);

  useEffect(() => {
    if (!dialogOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setDialogOpen(false);
        startRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [dialogOpen]);

  function choose(next: LocaleId) {
    setLocale(next);
    setLangOpen(false);
  }

  function openDialog() {
    setLangOpen(false);
    setMode("create");
    setDialogOpen(true);
  }

  return (
    <div className="pub-start-cluster">
      <button
        aria-controls={menuId}
        aria-expanded={langOpen}
        aria-haspopup="menu"
        aria-label={`${text.language}, ${locale.label}`}
        className="pub-lang"
        onClick={() => setLangOpen((open) => !open)}
        ref={langRef}
        type="button"
      >
        <Flag id={locale.id} prefix={flagPrefix} />
      </button>
      <button className="pub-start" onClick={openDialog} ref={startRef} type="button">
        {text.start}
      </button>
      {mounted && langOpen
        ? createPortal(
            <div
              className="pub-lang-menu"
              id={menuId}
              ref={menuRef}
              role="menu"
              style={{ top: menuBox.top, right: menuBox.right }}
            >
              {locales.map((item) => (
                <button
                  aria-checked={item.id === locale.id}
                  className="pub-lang-option"
                  key={item.id}
                  onClick={() => choose(item.id)}
                  role="menuitemradio"
                  type="button"
                >
                  <Flag id={item.id} prefix={`${flagPrefix}-menu`} />
                  <span>{item.label}</span>
                  {item.id === locale.id ? <CheckIcon /> : <span className="pub-lang-gap" />}
                </button>
              ))}
            </div>,
            document.body,
          )
        : null}
      {mounted && dialogOpen
        ? createPortal(
            <div
              className="pub-start-backdrop"
              onMouseDown={() => {
                setDialogOpen(false);
                startRef.current?.focus();
              }}
            >
              <div
                aria-labelledby={titleId}
                aria-modal="true"
                className="pub-start-dialog"
                onMouseDown={(event) => event.stopPropagation()}
                role="dialog"
              >
                <button
                  aria-label={text.close}
                  className="pub-start-close"
                  onClick={() => {
                    setDialogOpen(false);
                    startRef.current?.focus();
                  }}
                  type="button"
                >
                  <CloseIcon />
                </button>
                <h2 id={titleId}>
                  <span>{text.lead}</span>
                  <span className="pub-start-brand">
                    {text.with ? <span>{text.with}</span> : null}
                    <img alt="" src="/mirevana-logo.png" />
                    <em>Mirevana</em>
                  </span>
                </h2>
                {authConfigured ? (
                  <form action={mode === "login" ? signIn : signUp} className="pub-start-form">
                    <label>
                      <span className="pulse-visually-hidden">{text.email}</span>
                      <MailIcon />
                      <input autoComplete="email" name="email" placeholder={text.email} required type="email" />
                    </label>
                    <label>
                      <span className="pulse-visually-hidden">{text.password}</span>
                      <LockIcon />
                      <input
                        autoComplete={mode === "login" ? "current-password" : "new-password"}
                        minLength={8}
                        name="password"
                        placeholder={text.password}
                        required
                        type="password"
                      />
                    </label>
                    <button className="pub-start-submit" type="submit">
                      {mode === "login" ? text.login : text.create}
                    </button>
                    <p className="pub-start-switch">
                      {mode === "login" ? text.need : text.have}{" "}
                      <button onClick={() => setMode((current) => (current === "login" ? "create" : "login"))} type="button">
                        {mode === "login" ? text.create : text.login}
                      </button>
                    </p>
                    <p className="pub-start-note">{text.note}</p>
                  </form>
                ) : (
                  <div className="pub-start-form">
                    <p className="pub-start-note">{text.unavailable}</p>
                    <a className="pub-start-submit" href="/join">
                      {text.terms}
                    </a>
                  </div>
                )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function Flag({ id, prefix }: { id: LocaleId; prefix: string }) {
  const clip = `${prefix}-${id}`;
  return (
    <svg aria-hidden="true" height="22" viewBox="0 0 24 24" width="22">
      <defs>
        <clipPath id={clip}>
          <circle cx="12" cy="12" r="12" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        {id === "en" ? (
          <>
            <rect fill="#fff" height="24" width="24" />
            {[0, 3.7, 7.4, 11.1, 14.8, 18.5].map((y) => (
              <rect fill="#b22234" height="1.85" key={y} width="24" y={y} />
            ))}
            <rect fill="#3c3b6e" height="12.8" width="11" />
          </>
        ) : null}
        {id === "es" ? (
          <>
            <rect fill="#c60b1e" height="24" width="24" />
            <rect fill="#ffc400" height="12" width="24" y="6" />
          </>
        ) : null}
        {id === "ja" ? (
          <>
            <rect fill="#fff" height="24" width="24" />
            <circle cx="12" cy="12" fill="#bc002d" r="5.2" />
          </>
        ) : null}
        {id === "ko" ? (
          <>
            <rect fill="#fff" height="24" width="24" />
            <path d="M12 6.2a5.8 5.8 0 0 1 0 11.6 2.9 2.9 0 0 1 0-5.8 2.9 2.9 0 0 0 0-5.8Z" fill="#0047a0" />
            <path d="M12 6.2a2.9 2.9 0 0 1 0 5.8 2.9 2.9 0 0 1 0 5.8 5.8 5.8 0 0 1 0-11.6Z" fill="#cd2e3a" />
          </>
        ) : null}
        {id === "de" ? (
          <>
            <rect fill="#000" height="8" width="24" />
            <rect fill="#dd0000" height="8" width="24" y="8" />
            <rect fill="#ffce00" height="8" width="24" y="16" />
          </>
        ) : null}
        {id === "zh" ? (
          <>
            <rect fill="#de2910" height="24" width="24" />
            <polygon fill="#ffde00" points="8,4.2 9.1,7.2 12.3,7.2 9.7,9.1 10.7,12.2 8,10.2 5.3,12.2 6.3,9.1 3.7,7.2 6.9,7.2" />
          </>
        ) : null}
      </g>
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M3.4 8.2 6.4 11.2 12.6 4.8" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <path d="M4 4l8 8M12 4 4 12" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 16 16" width="18">
      <rect height="9" rx="1.6" stroke="currentColor" strokeWidth="1.4" width="12" x="2" y="3.5" />
      <path d="M3.2 5 8 8.4 12.8 5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.4" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 16 16" width="18">
      <rect height="7" rx="1.4" stroke="currentColor" strokeWidth="1.4" width="9" x="3.5" y="7" />
      <path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" stroke="currentColor" strokeLinecap="round" strokeWidth="1.4" />
    </svg>
  );
}
