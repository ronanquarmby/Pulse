import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";

import { isDesignCatalogueEnabled } from "@/lib/design-catalogue";

import { DesignCatalogue } from "./catalogue";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mirevana design system",
  robots: { index: false, follow: false },
};

export default async function DesignSystemPage() {
  await connection();
  if (!isDesignCatalogueEnabled(process.env)) {
    notFound();
  }
  return <DesignCatalogue />;
}
