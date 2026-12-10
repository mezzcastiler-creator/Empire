import { COMPARISON, PLAN_CARDS, RENEWAL_NOTE, pesos, type Access } from "../lib/membership";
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
  return <main className="plans-page light-surface">
    <button className="btn btn-text plans-back" onClick={onBack}><Icon name="back" size={16} /> Back</button>
    <header className="plans-head">
      <p className="eyebrow">Membership</p>
      <h1>Start free. <em>Go Pro</em> when you're ready to land a client.</h1>
      <p className="lede">Free lets you learn the basics and use every career tool. Pro opens the full library, every practice set and the live interview copilot.</p>
    </header>

    <div className="plans-cards">
      {PLAN_CARDS.map((plan) => <article key={plan.id} className={`plans-card${plan.featured ? " is-featured" : ""}`}>
        {plan.featured && <span className="plans-ribbon">Most chosen</span>}
        <h2>{plan.name}</h2>
        <div className="plans-price">{pesos(plan.defaultPhp)}<small>{plan.cadence}</small></div>
        <p>{plan.description}</p>
        <ul>{plan.features.map((feature) => <li key={feature}><Icon name="check" size={14} />{feature}</li>)}</ul>
        <button className={`btn ${plan.featured ? "btn-primary" : "btn-ghost"}`} onClick={() => onChoose(plan.id)}>{plan.action}<Icon name="arrow" size={15} /></button>
      </article>)}
    </div>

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

    <section className="plans-faq">
      <article><h3>How renewal works</h3><p>{RENEWAL_NOTE}</p></article>
      <article><h3>When Pro switches on</h3><p>After you pay our QR and send the reference number from your receipt, we check that the payment really arrived in our GCash, Maya or bank account, then switch Pro on, usually within the day. Sending a reference number alone never unlocks Pro.</p></article>
      <article><h3>Is the Pro content really locked?</h3><p>Yes. Full lessons, templates, practice sets and mock projects are sent by the server only after it checks your active membership. They are not hidden somewhere inside the free page.</p></article>
      <article><h3>Refunds</h3><p>Ask with the reference number shown in your account. See the Refunds page for how it works. A full refund ends the Pro period it paid for; a partial refund leaves your access as it is.</p></article>
    </section>
  </main>;
}
