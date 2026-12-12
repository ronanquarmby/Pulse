import { countsForCredits, imageReference, money, monthlyPlans, planIncluded, topUps, videoReference, type CreditPack } from "@/content/plans";

export function PlansBoard() {
  return (
    <div className="plan-board">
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

      <section className="plan-section" aria-labelledby="plan-monthly">
        <div className="plan-section-head">
          <h2 id="plan-monthly">Monthly</h2>
          <p>Each plan lists its account limit. The invite pilot is 10 generations for 14 days. It is not a credit balance.</p>
        </div>
        <div className="plan-grid plan-grid-month plan-grid-compact">
          {monthlyPlans.map((plan, index) => (
            <PlanCard key={plan.id} index={index} plan={plan} />
          ))}
        </div>
      </section>

      <section className="plan-section" aria-labelledby="plan-topups">
        <div className="plan-section-head">
          <h2 id="plan-topups">Top up</h2>
          <p>Larger packs cost less per credit. Each price still stays above the model cost.</p>
        </div>
        <div className="plan-grid plan-grid-top plan-grid-compact">
          {topUps.map((plan, index) => (
            <PlanCard key={plan.id} index={index} plan={plan} />
          ))}
        </div>
      </section>

      <p className="plan-footnote">
        {planIncluded} When that switch is off, a person approves a post before it is scheduled or published. Image counts use {imageReference.name}. Video counts use one{" "}
        {videoReference.detail} with {videoReference.name}. Every image or video includes a caption. Posting costs nothing. The balance pays for one mix of the
        two, so the full image count and the full video count are not both included.
      </p>
    </div>
  );
}

function PlanCard({ plan, index }: { plan: CreditPack; index: number }) {
  const counts = countsForCredits(plan.credits);
  return (
    <article className="plan-card" data-plan={plan.id} style={{ animationDelay: `${index * 90}ms` }}>
      <div className="plan-art" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="plan-card-body">
        <ul className="plan-tags">
          {plan.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
        <h3>{plan.name}</h3>
        {plan.accounts ? (
          <ul className="plan-accounts">
            {plan.accounts.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : null}
        <p className="plan-price">
          {money(plan.priceCents)}
          <small>{plan.cadence === "month" ? "per month" : "one time"}</small>
        </p>
        <p className="plan-credits">{plan.credits.toLocaleString("en-US")} credits</p>
        <div className="plan-yield">
          <div>
            <strong>{counts.images.toLocaleString("en-US")}</strong>
            <span>images</span>
            <small>{imageReference.name}</small>
          </div>
          <div>
            <strong>{counts.videos.toLocaleString("en-US")}</strong>
            <span>videos</span>
            <small>{videoReference.name}</small>
          </div>
        </div>
        <p className="plan-with">
          <span>Every post includes a caption.</span>
          <span>Posting costs nothing.</span>
        </p>
      </div>
    </article>
  );
}
