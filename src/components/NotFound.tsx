// Shown for an address that is not a page (the server answers it with HTTP 404).

export function NotFound({ onHome, onAcademy, onPlans }: { onHome: () => void; onAcademy: () => void; onPlans: () => void }) {
  return (
    <main className="not-found" aria-labelledby="not-found-title">
      <p className="eyebrow">Error 404</p>
      <h1 id="not-found-title">We can't find that page.</h1>
      <p className="lede">The link may be old or mistyped. Try one of these instead.</p>
      <div className="not-found-actions">
        <button className="btn btn-primary" type="button" onClick={onHome}>Go to the home page</button>
        <button className="btn btn-ghost" type="button" onClick={onAcademy}>Open the VA Academy</button>
        <button className="btn btn-text" type="button" onClick={onPlans}>See the plans</button>
      </div>
    </main>
  );
}
