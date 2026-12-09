const STEPS = ["Resume", "Job", "Review", "Interview"];

export function Stepper({ current }: { current: number }) {
  return (
    <nav className="stepper" aria-label={`Step ${current + 1} of ${STEPS.length}`}>
      {STEPS.map((s, i) => (
        <div key={s} className={`seg ${i < current ? "done" : i === current ? "active" : ""}`} aria-current={i === current ? "step" : undefined}>
          <div className="bar">
            <i />
          </div>
          <div className="lbl">
            {s}
          </div>
        </div>
      ))}
    </nav>
  );
}
