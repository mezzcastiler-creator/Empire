import { COMPARISON, PLAN_CARDS, RENEWAL_NOTE, annualSavingsLine, pesos, type Access } from "../lib/membership";
import { useSiteInfo } from "../lib/siteInfo";
import { REFERENCE_DIGITS } from "../../shared/manual-pay";
import { Icon } from "./ui";

const MARK: Record<Access, { label: string; className: string }> = {
  yes: { label: "Included", className: "is-yes" },
  sample: { label: "Sample", className: "is-sample" },
  no: { label: "Not included", className: "is-no" },
};

function Cell({ value }: { value: Access }) {
  const mark = MARK[value];
  return <span className={`plans-mark ${mark.className}`}>
    {value === "yes" ? <Icon name="check" size={15} /> : value === "sample" ? <span aria-hidden="true">Sample</span> : <span aria-hidden="true">–</span>}
    <span className="sr-only">{mark.label}</span>
  </span>;
}

export function PlansPage({ onBack, onChoose }: { onBack: () => void; onChoose: (planId: string) => void }) {
  // The same prices the server charges (/api/billing-plans), not numbers typed into this page.
  const site = useSiteInfo();
  const priceFor = (id: string) => id === "pro-monthly" ? site.prices.monthly : id === "pro-annual" ? site.prices.annual : 0;
  const savings = annualSavingsLine(site.prices);
  return <main className="plans-page light-surface">
    <button className="btn btn-text plans-back" onClick={onBack}><Icon name="back" size={16} /> Back</button>
    <header className="plans-head">
      <p className="eyebrow">Membership</p>
      <h1>Start free. <em>Go Pro</em> when you're ready to land a client.</h1>
      <p className="lede">Free lets you learn the basics and use every career tool. Pro opens the full library, every practice set and the live interview copilot.</p>
    </header>

    <div className="plans-cards">
      {/* The 30-day card keeps the dark highlight as the Pro starting point. No "most chosen" claim:
          there is no sales data behind one. */}
      {PLAN_CARDS.map((plan) => <article key={plan.id} className={`plans-card${plan.id === "pro-monthly" ? " is-featured" : ""}`}>
        <h2>{plan.name}</h2>
        <div className="plans-price">{pesos(priceFor(plan.id))}<small>{plan.cadence}</small></div>
        {plan.id === "pro-annual" && savings && <p className="plans-save">{savings}</p>}
        <p>{plan.description}</p>
        <ul>{plan.features.map((feature) => <li key={feature}><Icon name="check" size={14} />{feature}</li>)}</ul>
        <button className={`btn ${plan.id === "free" ? "btn-ghost" : "btn-primary"}`} onClick={() => onChoose(plan.id)}>{plan.action}<Icon name="arrow" size={15} /></button>
      </article>)}
    </div>
    <p className="plans-paynote">{site.loaded && !site.failed && !site.payReady ? "GCash payments are not open yet. Please don't send money until this page says they are. Free works now." : "Pro is paid once with our GCash QR. We check each payment by hand, then switch Pro on."}</p>

    <section className="plans-table-wrap" aria-labelledby="compare-title">
      <h2 id="compare-title">What each plan opens</h2>
      <div className="plans-table" role="table" aria-label="Free and Pro compared">
        <div className="plans-row plans-row-head" role="row"><span role="columnheader">Feature</span><span role="columnheader">Free</span><span role="columnheader">Pro</span></div>
        {COMPARISON.map((row) => <div className="plans-row" role="row" key={row.feature}>
          <span role="cell">{row.feature}{row.note && <small>{row.note}</small>}</span>
          <span role="cell"><Cell value={row.free} /></span>
          <span role="cell"><Cell value={row.pro} /></span>
        </div>)}
      </div>
    </section>

    <section className="plans-faq" aria-label="Common questions about Pro">
      <article><h3>What Free gives you</h3><p>Free costs ₱0 and doesn't expire: the First Client Roadmap, the 30-day plan, the first Start Here lessons, one sample lesson in every niche, all 18 career tools, sample practice and the interview simulator.</p></article>
      <article><h3>What Pro opens</h3><p>Everything marked "Sample" or "Not included" above for Free: every lesson, the full Graphic Design VA guide, every template, every practice set and mock project, the Client Launchpad and the live interview copilot. The other niches have lessons but not yet a full 15-part guide.</p></article>
      <article><h3>How long Pro lasts, and renewal</h3><p>{RENEWAL_NOTE}</p></article>
      <article><h3>How to pay</h3><p>GCash only. Open the GCash app, scan or upload our QR, check the name GCash shows, pay the exact amount, then send us the {REFERENCE_DIGITS}-digit Ref. No. from your GCash receipt. No card details, no screenshots.</p></article>
      <article><h3>When Pro switches on</h3><p>We look for your payment in our GCash by hand and switch Pro on when we find it, usually within the day. Until then your payment shows "Waiting for our check" in My account. Sending a Ref. No. alone never unlocks Pro.</p></article>
      <article><h3>When your days end</h3><p>You go back to Free on the end date shown in My account. You keep your free features and your saved progress. Pro lessons lock again until you pay for more days.</p></article>
      <article><h3>Is the Pro content really locked?</h3><p>Yes. Full lessons, templates, practice sets and mock projects are sent by the server only after it checks your active membership. They are not hidden somewhere inside the free page.</p></article>
      <article><h3>Refunds</h3><p>{site.supportEmail ? <>Email <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a> with your GCash Ref. No. and what went wrong.</> : "Contact us with your GCash Ref. No. and what went wrong."} A full refund ends the Pro days that payment paid for; days from your other payments stay. A partial refund leaves your access as it is. See the Refunds page.</p></article>
    </section>
  </main>;
}
