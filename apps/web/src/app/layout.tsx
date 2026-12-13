import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Manrope } from "next/font/google";

import { ModelTheme } from "@/components/model-theme";
import { LocaleProvider } from "@/lib/locale";

import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-manrope",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

function metadataBaseUrl(): URL {
  const candidate = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  try {
    return new URL(candidate);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: metadataBaseUrl(),
  applicationName: "Mirevana",
  title: {
    default: "Mirevana",
    template: "%s — Mirevana",
  },
  description:
    "Create original images and captions for one Facebook Page. You approve a post before it is scheduled or published.",
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    title: "Mirevana",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html className={manrope.variable} lang="en">
      <body className={manrope.className}>
        <ModelTheme />
        <LocaleProvider>{children}</LocaleProvider>
      </body>
    </html>
  );
}
