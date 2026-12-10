import { useEffect, useRef, useState } from "react";
import { getMotionPref, useMotion } from "../../lib/motion";
import type { PearlHandle } from "./pearlScene";

function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * The hero pearl. A CSS pearl paints instantly and stays for phones, reduced motion, low-power
 * devices, Data Saver and browsers without WebGL; elsewhere the real-time three.js pearl fades in over it.
 */
export function Pearl({ scrollRef }: { scrollRef: { current: ((p: number) => void) | null } }) {
  const motion = useMotion();
  const host = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = host.current;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    // Phones keep the CSS pearl: no 136 KB three.js download and no WebGL work while scrolling.
    // Someone who turns on "full motion" in settings still gets the 3D pearl.
    const phone = matchMedia("(max-width: 760px) and (pointer: coarse)").matches;
    if (!el || motion !== "full" || saveData || (phone && getMotionPref() !== "full") || !webglAvailable()) return;
    let handle: PearlHandle | null = null;
    let cancelled = false;
    const small = matchMedia("(max-width: 760px)").matches;
    // Let the page paint first, then bring in the 3D scene.
    const start = () =>
      import("./pearlScene").then(({ createPearl }) => {
        if (cancelled) return;
        handle = createPearl(el, { small, onReady: () => setLive(true) });
        scrollRef.current = (p) => handle?.setScroll(p);
      }).catch(() => undefined);
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const id = idle ? idle(start, { timeout: 900 }) : window.setTimeout(start, 120);
    return () => {
      cancelled = true;
      if (!idle) window.clearTimeout(id);
      scrollRef.current = null;
      handle?.dispose();
      setLive(false);
    };
  }, [motion, scrollRef]);

  return (
    <div className={`lx-pearl${live ? " is-live" : ""}`} aria-hidden="true">
      <div className="lx-pearl-css"><i /><b /></div>
      <div className="lx-pearl-gl" ref={host} />
    </div>
  );
}
