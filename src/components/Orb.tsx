// InterviewMate's signature AI orb: a pearl-and-champagne core inside a glass shell with three
// metallic rings. Pure CSS 3D (no WebGL, no library), so it costs almost nothing on phones.
// <html data-motion="lite|reduced"> turns it into a static, still-beautiful fallback.

export type OrbState = "idle" | "listening" | "processing" | "answering";

const LABELS: Record<OrbState, string> = {
  idle: "ready",
  listening: "listening",
  processing: "thinking",
  answering: "answer ready",
};

export function Orb({ state = "idle", size = "lg", calm = false }: { state?: OrbState; size?: "lg" | "md" | "sm"; calm?: boolean }) {
  return (
    <div className={`orb orb-${size}${calm ? " orb-calm" : ""}`} data-state={state} role="img" aria-label={`InterviewMate AI orb: ${LABELS[state]}`}>
      <div className="orb-halo" />
      <div className="orb-float">
        <div className="orb-stage">
          <i className="orb-ring r1" />
          <i className="orb-ring r2" />
          <i className="orb-ring r3" />
          <div className="orb-glass" />
          <div className="orb-core">
            <i className="orb-sweep" />
            <i className="orb-spark" />
            <i className="orb-shine" />
          </div>
          <i className="orb-ripple" />
        </div>
      </div>
      <div className="orb-shadow" />
    </div>
  );
}
