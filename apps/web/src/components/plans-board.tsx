"use client";

import { useState } from "react";

import { useLocale } from "@/lib/locale";

import {
  countsForCredits,
  imageReference,
  money,
  monthlyPlans,
  planIncluded,
  maxPackDiscount,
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
const packOffCeiling = `${Math.round(maxPackDiscount * 100)}% off`;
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
  `Credit top-ups, up to ${packOffCeiling}`,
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
    a: `The top-up packs on this page are one-time. A larger pack costs less per credit, down to ${packOffCeiling}. Billing is off, so a pack cannot be bought here.`,
  },
  {
    q: "How does the yearly price work?",
    a: `Yearly is ${yearlyLabel} the monthly price for the same credits. Monthly has no discount. That yearly price still stays above the model cost.`,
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
  const { t } = useLocale();
  const [cadence, setCadence] = useState<"month" | "year">("year");
  const [sliderIndex, setSliderIndex] = useState(0);
  const [selectedTopUpId, setSelectedTopUpId] = useState<string>(topUpSliderPacks[0]?.id ?? "top-50");
  const [ultraId, setUltraId] = useState<(typeof ultraTiers)[number]["id"]>("ultra-5k");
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
        <p className="plan-eyebrow">{t("Plans")}</p>
        <h1>{t("Credits, with the work they cover.")}</h1>
        <p className="plan-lede">{t("Billing is off. This page cannot start a subscription, add credits, or collect a card.")}</p>
        <ul className="plan-hero-tags">
          <li>{t("Content creation")}</li>
          <li>{t("Scheduling")}</li>
          <li>{t("Automatic posting")}</li>
          <li>{t("Page learning")}</li>
          <li>{t("Billing off")}</li>
        </ul>
      </header>

      <section className="plan-section" id="plan-packages" aria-labelledby="plan-monthly">
        <div className="plan-section-head plan-all">
          <div>
            <h2 id="plan-monthly">{t("All plans")}</h2>
            <p>{t("For individual creators")}</p>
          </div>
          <div className="plan-all-controls">
            <div className="plan-cadence" role="group" aria-label={t("Monthly or annual price")}>
              <button type="button" aria-pressed={cadence === "month"} onClick={() => setCadence("month")}>
                {t("Monthly")}
              </button>
              <button type="button" aria-pressed={cadence === "year"} onClick={() => setCadence("year")}>
                {t("Annual")}
                <span>{t("Save {percent}%", { percent: Math.round(yearlyDiscount * 100) })}</span>
              </button>
            </div>
          </div>
          <p className="plan-all-note">{t("Each plan lists its account limit. The invite pilot is 10 generations for 14 days. It is not a credit balance.")}</p>
        </div>
        {popular && ultra ? (
          <div className="plan-pack-grid">
            <article className="plan-pack">
              <div className="plan-pack-hero is-popular">
                <div className="plan-pack-name">
                  <h3>{popular.name}</h3>
                  <span className="plan-pack-badge">{t("Most popular")}</span>
                </div>
                <p>{t("For everyday posting")}</p>
                <PackPrice credits={popular.credits} cadence={cadence} />
                <PackAction cadence={cadence} />
              </div>
              <PackFacts credits={popular.credits} accounts={popular.accounts ?? []} />
            </article>
            <article className="plan-pack">
              <div className="plan-pack-hero is-ultra">
                <div className="plan-pack-name">
                  <h3>Ultra</h3>
                  <div className="plan-tier" role="group" aria-label={t("Ultra credit balance")}>
                    {ultraTiers.map((tier) => (
                      <button key={tier.id} type="button" aria-pressed={ultra.id === tier.id} onClick={() => setUltraId(tier.id)}>
                        {tier.label}
                        {ultra.id === tier.id && cadence === "year" ? <span>-{Math.round(yearlyDiscount * 100)}%</span> : null}
                      </button>
                    ))}
                  </div>
                </div>
                <p>{t("For a larger monthly balance")}</p>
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
            <h2 id="plan-topups-title">{t("Credit top-ups")}</h2>
            <p>{t("One-time packs, added to your balance when billing is on.")}</p>
          </div>
          <p className="plan-top-note">{t("Extra credits stay in the wallet until they are spent.")}</p>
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
          <h2 id="plan-compare-title">{t("Compare features")}</h2>
          <p>{t("See which plan fits the work. Image and video counts are examples, not both included.")}</p>
        </div>
        <div className="plan-compare-wrap">
          <table className="plan-compare">
            <caption className="pulse-visually-hidden">{t("Creator and Ultra credit steps")}</caption>
            <thead>
              <tr>
                <th scope="col">
                  <div className="plan-cadence" role="group" aria-label={t("Monthly or yearly price")}>
                    <button type="button" aria-pressed={cadence === "month"} onClick={() => setCadence("month")}>
                      {t("Monthly")}
                    </button>
                    <button type="button" aria-pressed={cadence === "year"} onClick={() => setCadence("year")}>
                      {t("Annual")}
                      <span>{t("Save {percent}%", { percent: Math.round(yearlyDiscount * 100) })}</span>
                    </button>
                  </div>
                </th>
                {compared.map((plan) => (
                  <th key={plan.id} scope="col">
                    <span className="plan-compare-plan">{plan.name}</span>
                    <span className="plan-compare-cost">{money(cadence === "year" ? yearlyPriceCents(plan.credits) : priceCents(plan.credits, 0))}</span>
                    <span className="plan-compare-note">{cadence === "year" ? t("Per month, {discount}", { discount: t("{percent}% off", { percent: Math.round(yearlyDiscount * 100) }) }) : t("Per month")}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <CompareGroup label={t("Generation")} />
              <CompareRow label={t("Credits")} values={compared.map((plan) => t("{count} a month", { count: plan.credits.toLocaleString("en-US") }))} />
              <CompareRow
                label={t("Images")}
                detail={imageReference.name}
                values={compared.map((plan) => countsForCredits(plan.credits).images.toLocaleString("en-US"))}
              />
              <CompareRow
                label={t("Videos")}
                detail={t(videoReference.detail)}
                values={compared.map((plan) => countsForCredits(plan.credits).videos.toLocaleString("en-US"))}
              />
              <CompareGroup label={t("Accounts")} />
              <CompareRow label={t("Facebook Pages")} values={compared.map((plan) => t(plan.accounts[0] ?? ""))} />
              <CompareRow label={t("Instagram")} values={compared.map((plan) => t(plan.accounts[1] ?? ""))} />
              <CompareRow label={t("Threads")} values={compared.map((plan) => t(plan.accounts[2] ?? ""))} />
              <CompareGroup label={t("Included")} />
              <CompareRow label={t("Caption")} values={compared.map(() => t("With each image or video"))} />
              <CompareRow label={t("Scheduling")} values={compared.map(() => t("Included"))} />
              <CompareRow label={t("Approval")} values={compared.map(() => t("When automatic posting is off"))} />
              <CompareRow label={t("Page learning")} values={compared.map(() => t("From the connected Page"))} />
              <CompareRow label={t("Posting")} values={compared.map(() => t("Costs nothing"))} />
              <CompareRow label={t("Top-ups")} values={compared.map(() => t("Same packs, up to {off}", { off: t("{percent}% off", { percent: Math.round(maxPackDiscount * 100) }) }))} />
            </tbody>
          </table>
        </div>
      </section>

      <section className="plan-section" id="plan-faq" aria-labelledby="plan-faq-title">
        <div className="plan-section-head">
          <h2 id="plan-faq-title">{t("Frequently asked questions")}</h2>
        </div>
        <div className="plan-faq">
          {questions.map((item) => (
            <details key={item.q}>
              <summary>{t(item.q)}</summary>
              <p>{t(item.a)}</p>
            </details>
          ))}
        </div>
        <p className="plan-faq-ready">
          {t("Ready to look at the prices?")} <a href="#plan-packages">{t("See the plans")}</a>
        </p>
      </section>

      <p className="plan-footnote">
        {t("{included} When that switch is off, a person approves a post before it is scheduled or published. Image counts use {image}. Video counts use one {detail} with {video}. Every image or video includes a caption. Posting costs nothing. The balance pays for one mix of the two, so the full image count and the full video count are not both included. This workspace still connects one Facebook Page. The larger account limits are listed for when billing is on.", {
          included: t(planIncluded),
          image: imageReference.name,
          detail: t(videoReference.detail),
          video: videoReference.name,
        })}
      </p>
    </div>
  );
}

function PackPrice({ credits, cadence }: { credits: number; cadence: "month" | "year" }) {
  const { t } = useLocale();
  const full = priceCents(credits, 0);
  const yearly = yearlyPriceCents(credits);
  return (
    <p className="plan-pack-price">
      {cadence === "year" ? <s>{money(full)}</s> : null}
      {money(cadence === "year" ? yearly : full)}
      <small>{t("/mo")}</small>
    </p>
  );
}

function PackAction({ cadence }: { cadence: "month" | "year" }) {
  const { t } = useLocale();
  return (
    <button type="button" className="plan-pack-action" disabled>
      {t("Billing is off")}
      {cadence === "year" ? <span>{t("{percent}% off", { percent: Math.round(yearlyDiscount * 100) })}</span> : null}
    </button>
  );
}

function PackFacts({ credits, accounts }: { credits: number; accounts: readonly string[] }) {
  const { t } = useLocale();
  const counts = countsForCredits(credits);
  return (
    <div className="plan-pack-body">
      <p className="plan-pack-credits">{t("{count} credits / month", { count: credits.toLocaleString("en-US") })}</p>
      <p className="plan-pack-line">
        {t("{count} images", { count: counts.images.toLocaleString("en-US") })} · {imageReference.name}
      </p>
      <p className="plan-pack-line">
        {t("{count} videos", { count: counts.videos.toLocaleString("en-US") })} · {t(videoReference.detail)}
      </p>
      <ul className="plan-pack-accounts">
        {accounts.map((line) => (
          <li key={line}>{t(line)}</li>
        ))}
      </ul>
      <p className="plan-pack-included">{t("Included")}</p>
      <ul className="plan-pack-list">
        {packIncludes.map((item) => (
          <li key={item}>{t(item)}</li>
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

function topUpBadges(pack: CreditPack, t: ReturnType<typeof useLocale>["t"]) {
  const percent = pack.discount > 0 ? `-${Math.round(pack.discount * 100)}%` : null;
  const deepest = pack.tags.includes("Deepest discount");
  return (
    <>
      {deepest ? <span className="plan-off">{t("Deepest discount")}</span> : null}
      {percent ? <span className="plan-off">{percent}</span> : <span className="plan-off is-none">{t("Face value")}</span>}
    </>
  );
}

function topUpMix(pack: CreditPack, t: ReturnType<typeof useLocale>["t"]) {
  const counts = countsForCredits(pack.credits);
  return t("{videos} videos or {images} images approx.", {
    videos: counts.videos.toLocaleString("en-US"),
    images: counts.images.toLocaleString("en-US"),
  });
}

function topUpPrice(pack: CreditPack, t: ReturnType<typeof useLocale>["t"]) {
  const face = priceCents(pack.credits, 0);
  const perHundred = Math.round((pack.priceCents * 100) / pack.credits);
  return (
    <p className="plan-top-price">
      {pack.discount > 0 ? <s>{money(face)}</s> : null}
      {money(pack.priceCents)}
      <small>{t("{money} / 100 credits", { money: money(perHundred) })}</small>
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
  const { t } = useLocale();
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
            <h3>{t("{count} credits", { count: pack.credits.toLocaleString("en-US") })}</h3>
            {topUpBadges(pack, t)}
          </div>
          <p className="plan-top-mix">{topUpMix(pack, t)}</p>
        </div>
        {topUpPrice(pack, t)}
      </div>
      <div className="plan-top-feature-foot">
        <label className="plan-top-slider">
          <span className="pulse-visually-hidden">{t("Top-up amount")}</span>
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
        <span className="plan-top-buy">{t("Billing is off")}</span>
      </div>
    </article>
  );
}

function TopUpCard({ pack, selected, onSelect }: { pack: CreditPack; selected: boolean; onSelect: () => void }) {
  const { t } = useLocale();
  return (
    <button
      type="button"
      className={selected ? "plan-top-card is-selected" : "plan-top-card"}
      data-plan={pack.id}
      aria-pressed={selected}
      onClick={onSelect}
    >
      <div className="plan-top-head">
        <h3>{t("{count} credits", { count: pack.credits.toLocaleString("en-US") })}</h3>
        {topUpBadges(pack, t)}
      </div>
      <p className="plan-top-mix">{topUpMix(pack, t)}</p>
      <div className="plan-top-foot">
        {topUpPrice(pack, t)}
        <span className="plan-top-buy">{t("Billing is off")}</span>
      </div>
    </button>
  );
}
