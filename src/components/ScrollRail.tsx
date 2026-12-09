import { useEffect, useState, type CSSProperties } from "react";
import { Icon } from "./ui";

// A slim progress rail on the right edge with a small round thumb that rides down it as you read:
// a "scroll down" arrow while there is more page below, "back to top" at the end. It tells phone
// visitors the page continues without covering buttons at the bottom of the screen. Tapping the
// thumb jumps to the next element marked [data-section], or one screen down if there is none.

export function ScrollRail({ watch }: { watch: string }) {
  const [progress, setProgress] = useState(0);
  const [scrollable, setScrollable] = useState(false);

  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrollable(max > window.innerHeight * 0.5);
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure); };
    measure();
    const late = window.setTimeout(measure, 900);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.clearTimeout(late);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [watch]);

  if (!scrollable) return null;
  const atEnd = progress > 0.985;

  const go = () => {
    if (atEnd) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    const offset = 72;
    const next = Array.from(document.querySelectorAll<HTMLElement>("[data-section]"))
      .map((el) => el.getBoundingClientRect().top)
      .find((top) => top > offset + 8);
    const target = next !== undefined ? window.scrollY + next - offset : window.scrollY + window.innerHeight * 0.85;
    window.scrollTo({ top: target, behavior: "smooth" });
  };

  return (
    <div className="scroll-rail" style={{ "--rail-p": progress } as CSSProperties}>
      <div className="scroll-rail-track" aria-hidden="true"><i /></div>
      <button
        className={`scroll-rail-btn${atEnd ? " is-top" : ""}${progress < 0.02 ? " is-hint" : ""}`}
        onClick={go}
        aria-label={atEnd ? "Back to top" : "Scroll to the next section"}
      >
        <Icon name="chev" size={15} />
      </button>
    </div>
  );
}
