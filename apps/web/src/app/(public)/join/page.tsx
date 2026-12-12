import type { Metadata } from "next";

import { Button } from "@pulse/ui";

import { PublicPage } from "@/components/public-page";
import { offerFacts } from "@/content/offer";

export const metadata: Metadata = {
  title: "Join beta",
  description: "The invite pilot is not open for public signup. No card is collected on this site.",
};

export default function JoinPage() {
  return (
    <PublicPage
      eyebrow="Beta"
      lede="Public signup is not open. This page states the invite terms. It does not create an account."
      title="Join the invite pilot"
    >
      <ul className="pub-points">
        {offerFacts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>
      <Button href="/" variant="secondary">
        Back to home
      </Button>
    </PublicPage>
  );
}
