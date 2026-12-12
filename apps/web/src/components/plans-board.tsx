"use client";

import { useState } from "react";

import {
  countsForCredits,
  imageReference,
  money,
  monthlyPlans,
  planIncluded,
  priceCents,
  topUpCards,
  topUpSliderPacks,
  ultraTiers,
  videoReference,
  yearlyDiscount,
  yearlyPriceCents,
  type CreditPack,
} from "@/content/plans";

const yearlyLabel = `${Math.round(yearlyDiscount * 100)}% off`;
const shootingStars = [
  { top: "8%", left: "4%", delay: "-0.4s", duration: "4.2s", length: 110 },
  { top: "18%", left: "22%", delay: "-2.1s", duration: "5.4s", length: 86 },
  { top: "4%", left: "46%", delay: "-3.3s", duration: "3.6s", length: 70 },
  { top: "28%", left: "62%", delay: "-1.6s", duration: "4.8s", length: 128 },
  { top: "12%", left: "78%", delay: "-4.2s", duration: "5.1s", length: 96 },
  { top: "36%", left: "8%", delay: "-2.8s", duration: "6.2s", length: 74 },
  { top: "22%", left: "34%", delay: "-5.1s", duration: "3.9s", length: 140 },
  { top: "42%", left: "52%", delay: "-0.9s", duration: "5.8s", length: 88 },
  { top: "6%", left: "88%", delay: "-3.7s", duration: "4.4s", length: 64 },
  { top: "48%", left: "16%", delay: "-4.8s", duration: "6.6s", length: 102 },
  { top: "14%", left: "58%", delay: "-1.1s", duration: "3.4s", length: 76 },
  { top: "32%", left: "84%", delay: "-2.4s", duration: "5.2s", length: 118 },
] as const;
const packIncludes = [
  "Caption with every image or video",
  "Scheduling",
  "Approval when automatic posting is off",
  "Posting costs nothing",
  "Page learning from the connected Page",
  "Credit top-ups, up to 15% off",
] as const;

const questions = [
  {
    q: "How do credits work?",
    a: "One credit is one cent of the model price before a discount. The markup is already inside that cent. A generation spends the credits that model lists. The image and video counts on this page each include a caption.",
  },
  {
    q: "Does a plan renew by itself?",
    a: "No. Billing is off. This page cannot start a subscription, renew one, add credits, or collect a card.",
  },
  {
    q: "How many images or videos can these credits cover?",
    a: `Image counts use ${imageReference.name}. Video counts use one ${videoReference.detail} with ${videoReference.name}. The balance pays for one mix of the two, so both full counts are not included together.`,
  },
  {
    q: "How can extra credits be added?",
    a: "The top-up packs on this page are one-time. A larger pack costs less per credit, down to 15% off. Billing is off, so a pack cannot be bought here.",
  },
  {
    q: "How does the yearly price work?",
    a: "Yearly is 15% less than monthly for the same credits. Monthly has no discount. That yearly price still stays above the model cost.",
  },
  {
    q: "Can a plan be changed later?",
    a: "Not from this page. Billing is off, so nothing can be upgraded or downgraded yet.",
  },
  {
    q: "What happens when the wallet is empty?",
    a: "A generation stops when the wallet cannot cover its hold. An empty wallet can open the yearly prices. That offer does not charge a card.",
  },
  {
    q: "Does posting spend credits?",
    a: "No. Posting costs nothing. When automatic posting is off, a person approves a post before it can be scheduled or published.",
  },
] as const;

export function PlansBoard() {
  const [cadence, setCadence] = useState<"month" | "year">("year");
  const [sliderIndex, setSliderIndex] = useState(0);
  const [selectedTopUpId, setSelectedTopUpId] = useState<string>(topUpSliderPacks[0]?.id ?? "top-50");
  const [ultraId, setUltraId] = useState<(typeof ultraTiers)[number]["id"]>("ultra-3k");
  const popular = monthlyPlans.find((plan) => plan.id === "creator");
  const ultra = ultraTiers.find((tier) => tier.id === ultraId) ?? ultraTiers[0];
  const compared = [
    ...(popular ? [{ id: popular.id, name: popular.name, credits: popular.credits, accounts: popular.accounts ?? [] }] : []),
    ...ultraTiers.map((tier) => ({ id: tier.id, name: `Ultra ${tier.label}`, credits: tier.credits, accounts: tier.accounts })),
  ];

  return (
    <div className="plan-board">
      <div className="plan-sky" aria-hidden="true">
        {shootingStars.map((star) => (
          <span
            key={`${star.top}-${star.left}`}
            className="plan-star"
            style={{
              top: star.top,
              left: star.left,
              width: `${star.length}px`,
              animationDelay: star.delay,
              animationDuration: star.duration,
            }}
          />
        ))}
      </div>
      <header className="plan-hero">
        <p className="plan-eyebrow">Plans</p>
        <h1>Credits, with the work they cover.</h1>
        <p className="plan-lede">Billing is off. This page cannot start a subscription, add credits, or collect a card.</p>
        <ul className="plan-hero-tags">
          <li>Content creation</li>
          <li>Scheduling</li>
          <li>Automatic posting</li>
          <li>Page learning</li>
          <li>Billing off</li>
        </ul>
      </header>

      <section className="plan-section" id="plan-packages" aria-labelledby="plan-monthly">
        <div className="plan-section-head plan-all">
          <div>
            <h2 id="plan-monthly">All plans</h2>
            <p>For individual creators</p>
          </div>
          <div className="plan-all-controls">
            <div className="plan-cadence" role="group" aria-label="Monthly or annual price">
              <button type="button" aria-pressed={cadence === "month"} onClick={() => setCadence("month")}>
                Monthly
              </button>
              <button type="button" aria-pressed={cadence === "year"} onClick={() => setCadence("year")}>
                Annual
                <span>Save 15%</span>
              </button>
            </div>
          </div>
          <p className="plan-all-note">Each plan lists its account limit. The invite pilot is 10 generations for 14 days. It is not a credit balance.</p>
        </div>
        {popular && ultra ? (
          <div className="plan-pack-grid">
            <article className="plan-pack">
              <div className="plan-pack-hero is-popular">
                <div className="plan-pack-name">
                  <h3>{popular.name}</h3>
                  <span className="plan-pack-badge">Most popular</span>
                </div>
                <p>For everyday posting</p>
                <PackPrice credits={popular.credits} cadence={cadence} />
                <PackAction cadence={cadence} />
              </div>
              <PackFacts credits={popular.credits} accounts={popular.accounts ?? []} />
            </article>
            <article className="plan-pack">
              <div className="plan-pack-hero is-ultra">
                <div className="plan-pack-name">
                  <h3>Ultra</h3>
                  <div className="plan-tier" role="group" aria-label="Ultra credit balance">
                    {ultraTiers.map((tier) => (
                      <button key={tier.id} type="button" aria-pressed={ultra.id === tier.id} onClick={() => setUltraId(tier.id)}>
                        {tier.label}
                        {ultra.id === tier.id && cadence === "year" ? <span>-15%</span> : null}
                      </button>
                    ))}
                  </div>
                </div>
                <p>For a larger monthly balance</p>
                <PackPrice credits={ultra.credits} cadence={cadence} />
                <PackAction cadence={cadence} />
              </div>
              <PackFacts credits={ultra.credits} accounts={ultra.accounts} />
            </article>
          </div>
        ) : null}
      </section>

      <section className="plan-section" id="plan-topups" aria-labelledby="plan-topups-title">
        <div className="plan-section-head plan-top-intro">
          <div>
            <h2 id="plan-topups-title">Credit top-ups</h2>
            <p>One-time packs, added to your balance when billing is on.</p>
          </div>
          <p className="plan-top-note">Extra credits stay in the wallet until they are spent.</p>
        </div>
        <div className="plan-grid plan-grid-top">
          <TopUpSlider
            index={sliderIndex}
            selected={selectedTopUpId === (topUpSliderPacks[sliderIndex]?.id ?? "")}
            onChange={(index) => {
              setSliderIndex(index);
              const pack = topUpSliderPacks[index];
              if (pack) setSelectedTopUpId(pack.id);
            }}
          />
          {topUpCards.map((pack) => (
            <TopUpCard
              key={pack.id}
              pack={pack}
              selected={selectedTopUpId === pack.id}
              onSelect={() => setSelectedTopUpId(pack.id)}
            />
          ))}
        </div>
      </section>

      <section className="plan-section" id="plan-compare" aria-labelledby="plan-compare-title">
        <div className="plan-section-head plan-compare-intro">
          <h2 id="plan-compare-title">Compare features</h2>
          <p>See which plan fits the work. Image and video counts are examples, not both included.</p>
        </div>
        <div className="plan-compare-wrap">
          <table className="plan-compare">
            <caption className="pulse-visually-hidden">Creator and Ultra credit steps</caption>
            <thead>
              <tr>
                <th scope="col">
                  <div className="plan-cadence" role="group" aria-label="Monthly or yearly price">
                    <button type="button" aria-pressed={cadence === "month"} onClick={() => setCadence("month")}>
                      Monthly
                    </button>
                    <button type="button" aria-pressed={cadence === "year"} onClick={() => setCadence("year")}>
                      Annual
                      <span>Save 15%</span>
                    </button>
                  </div>
                </th>
                {compared.map((plan) => (
                  <th key={plan.id} scope="col">
                    <span className="plan-compare-plan">{plan.name}</span>
                    <span className="plan-compare-cost">{money(cadence === "year" ? yearlyPriceCents(plan.credits) : priceCents(plan.credits, 0))}</span>
                    <span className="plan-compare-note">{cadence === "year" ? "Per month, 15% off" : "Per month"}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <CompareGroup label="Generation" />
              <CompareRow label="Credits" values={compared.map((plan) => `${plan.credits.toLocaleString("en-US")} a month`)} />
              <CompareRow
                label="Images"
                detail={imageReference.name}
                values={compared.map((plan) => countsForCredits(plan.credits).images.toLocaleString("en-US"))}
              />
              <CompareRow
                label="Videos"
                detail={videoReference.detail}
                values={compared.map((plan) => countsForCredits(plan.credits).videos.toLocaleString("en-US"))}
              />
              <CompareGroup label="Accounts" />
              <CompareRow label="Facebook Pages" values={compared.map((plan) => plan.accounts[0] ?? "")} />
              <CompareRow label="Instagram" values={compared.map((plan) => plan.accounts[1] ?? "")} />
              <CompareRow label="Threads" values={compared.map((plan) => plan.accounts[2] ?? "")} />
              <CompareGroup label="Included" />
              <CompareRow label="Caption" values={compared.map(() => "With each image or video")} />
              <CompareRow label="Scheduling" values={compared.map(() => "Included")} />
              <CompareRow label="Approval" values={compared.map(() => "When automatic posting is off")} />
              <CompareRow label="Page learning" values={compared.map(() => "From the connected Page")} />
              <CompareRow label="Posting" values={compared.map(() => "Costs nothing")} />
              <CompareRow label="Top-ups" values={compared.map(() => "Same packs, up to 15% off")} />
            </tbody>
          </table>
        </div>
      </section>

      <section className="plan-section" id="plan-faq" aria-labelledby="plan-faq-title">
        <div className="plan-section-head">
          <h2 id="plan-faq-title">Frequently asked questions</h2>
        </div>
        <div className="plan-faq">
          {questions.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
        <p className="plan-faq-ready">
          Ready to look at the prices? <a href="#plan-packages">See the plans</a>
        </p>
      </section>

      <p className="plan-footnote">
        {planIncluded} When that switch is off, a person approves a post before it is scheduled or published. Image counts use {imageReference.name}. Video counts use one{" "}
        {videoReference.detail} with {videoReference.name}. Every image or video includes a caption. Posting costs nothing. The balance pays for one mix of the
        two, so the full image count and the full video count are not both included. This workspace still connects one Facebook Page. The larger account limits
        are listed for when billing is on.
      </p>
    </div>
  );
}

function PackPrice({ credits, cadence }: { credits: number; cadence: "month" | "year" }) {
  const full = priceCents(credits, 0);
  const yearly = yearlyPriceCents(credits);
  return (
    <p className="plan-pack-price">
      {cadence === "year" ? <s>{money(full)}</s> : null}
      {money(cadence === "year" ? yearly : full)}
      <small>/mo</small>
    </p>
  );
}

function PackAction({ cadence }: { cadence: "month" | "year" }) {
  return (
    <button type="button" className="plan-pack-action" disabled>
      Billing is off
      {cadence === "year" ? <span>{yearlyLabel}</span> : null}
    </button>
  );
}

function PackFacts({ credits, accounts }: { credits: number; accounts: readonly string[] }) {
  const counts = countsForCredits(credits);
  return (
    <div className="plan-pack-body">
      <p className="plan-pack-credits">{credits.toLocaleString("en-US")} credits / month</p>
      <p className="plan-pack-line">
        {counts.images.toLocaleString("en-US")} images · {imageReference.name}
      </p>
      <p className="plan-pack-line">
        {counts.videos.toLocaleString("en-US")} videos · {videoReference.detail}
      </p>
      <ul className="plan-pack-accounts">
        {accounts.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="plan-pack-included">Included</p>
      <ul className="plan-pack-list">
        {packIncludes.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function CompareGroup({ label }: { label: string }) {
  return (
    <tr className="plan-compare-group">
      <th scope="colgroup" colSpan={5}>
        {label}
      </th>
    </tr>
  );
}

function CompareRow({ label, detail, values }: { label: string; detail?: string; values: string[] }) {
  return (
    <tr>
      <th scope="row">
        {label}
        {detail ? <small>{detail}</small> : null}
      </th>
      {values.map((value, index) => (
        <td key={`${label}-${index}`}>{value}</td>
      ))}
    </tr>
  );
}

function topUpStop(credits: number) {
  return credits >= 1000 ? `${credits / 1000}k` : String(credits);
}

function topUpBadges(pack: CreditPack) {
  const percent = pack.discount > 0 ? `-${Math.round(pack.discount * 100)}%` : null;
  const deepest = pack.tags.includes("Deepest discount");
  return (
    <>
      {deepest ? <span className="plan-off">Deepest discount</span> : null}
      {percent ? <span className="plan-off">{percent}</span> : <span className="plan-off is-none">Face value</span>}
    </>
  );
}

function topUpMix(pack: CreditPack) {
  const counts = countsForCredits(pack.credits);
  return `${counts.videos.toLocaleString("en-US")} videos or ${counts.images.toLocaleString("en-US")} images approx.`;
}

function topUpPrice(pack: CreditPack) {
  const face = priceCents(pack.credits, 0);
  const perHundred = Math.round((pack.priceCents * 100) / pack.credits);
  return (
    <p className="plan-top-price">
      {pack.discount > 0 ? <s>{money(face)}</s> : null}
      {money(pack.priceCents)}
      <small>{money(perHundred)} / 100 credits</small>
    </p>
  );
}

function TopUpSlider({
  index,
  selected,
  onChange,
}: {
  index: number;
  selected: boolean;
  onChange: (index: number) => void;
}) {
  const pack = topUpSliderPacks[index];
  if (!pack) return null;
  const last = topUpSliderPacks.length - 1;
  return (
    <article
      className={selected ? "plan-top-card plan-top-feature is-selected" : "plan-top-card plan-top-feature"}
      data-plan={pack.id}
    >
      <div className="plan-top-feature-main">
        <div>
          <div className="plan-top-head">
            <h3>{pack.credits.toLocaleString("en-US")} credits</h3>
            {topUpBadges(pack)}
          </div>
          <p className="plan-top-mix">{topUpMix(pack)}</p>
        </div>
        {topUpPrice(pack)}
      </div>
      <div className="plan-top-feature-foot">
        <label className="plan-top-slider">
          <span className="pulse-visually-hidden">Top-up amount</span>
          <input
            type="range"
            min={0}
            max={last}
            step={1}
            value={index}
            onChange={(event) => onChange(Number(event.target.value))}
          />
          <span className="plan-top-stops" aria-hidden="true">
            {topUpSliderPacks.map((item, stop) => (
              <span key={item.id} className={stop === index ? "is-current" : undefined}>
                {topUpStop(item.credits)}
              </span>
            ))}
          </span>
        </label>
        <span className="plan-top-buy">Billing is off</span>
      </div>
    </article>
  );
}

function TopUpCard({ pack, selected, onSelect }: { pack: CreditPack; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      className={selected ? "plan-top-card is-selected" : "plan-top-card"}
      data-plan={pack.id}
      aria-pressed={selected}
      onClick={onSelect}
    >
      <div className="plan-top-head">
        <h3>{pack.credits.toLocaleString("en-US")} credits</h3>
        {topUpBadges(pack)}
      </div>
      <p className="plan-top-mix">{topUpMix(pack)}</p>
      <div className="plan-top-foot">
        {topUpPrice(pack)}
        <span className="plan-top-buy">Billing is off</span>
      </div>
    </button>
  );
}
