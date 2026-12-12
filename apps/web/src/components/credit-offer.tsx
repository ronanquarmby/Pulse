"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";

import { money, monthlyPlans, ultraTiers, yearlyDiscount, yearlyPriceCents } from "@/content/plans";

const storageKey = "pulse-credit-offer";
const yearlyLabel = `${Math.round(yearlyDiscount * 100)}% off`;

export function CreditOffer() {
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const dismiss = useCallback(() => {
    try {
      sessionStorage.setItem(storageKey, "dismissed");
    } catch {
      // The offer can still close when storage is blocked.
    }
    setOpen(false);
  }, []);

  useEffect(() => {
    setMounted(true);
    try {
      if (sessionStorage.getItem(storageKey) === "dismissed") return;
    } catch {
      return;
    }
    setOpen(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        dismiss();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [dismiss, open]);

  if (!mounted || !open) return null;

  return createPortal(
    <div className="plan-offer-backdrop" onMouseDown={dismiss}>
      <div
        aria-labelledby={titleId}
        aria-modal="true"
        className="plan-offer"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="plan-offer-head">
          <h2 id={titleId}>No credits left</h2>
          <button type="button" onClick={dismiss}>
            Close
          </button>
        </div>
        <p>Yearly is {yearlyLabel} the monthly price for the same credits. Monthly has no discount.</p>
        <ul className="plan-offer-grid">
          {monthlyPlans
            .filter((plan) => plan.id === "creator")
            .map((plan) => (
              <li key={plan.id}>
                <strong>{plan.name}</strong>
                <span>
                  <s>{money(plan.priceCents)}</s>
                  {money(yearlyPriceCents(plan.credits))}
                  <small>/ month</small>
                </span>
                <em>{plan.credits.toLocaleString("en-US")} credits</em>
              </li>
            ))}
          {ultraTiers.map((tier) => (
            <li key={tier.id}>
              <strong>Ultra {tier.label}</strong>
              <span>
                <s>{money(tier.credits)}</s>
                {money(yearlyPriceCents(tier.credits))}
                <small>/ month</small>
              </span>
              <em>{tier.credits.toLocaleString("en-US")} credits</em>
            </li>
          ))}
        </ul>
        <p className="plan-offer-note">Billing is off. This cannot start a subscription, add credits, or collect a card.</p>
        <a href="/app/plans#plan-packages" onClick={dismiss}>
          See the plans
        </a>
      </div>
    </div>,
    document.body,
  );
}
