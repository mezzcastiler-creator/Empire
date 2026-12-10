// Scroll and pointer choreography for the home page, in one place and one animation frame.
// Elements opt in with data attributes; the hook only writes CSS custom properties, CSS does the rest.
//   data-scene="hero"     --p 0→1 as the section scrolls off the top
//   data-scene="pin"      --p 0→1 across a tall section whose child is sticky
//   data-scene="through"  --p 0→1 from entering the bottom to leaving the top
//   data-stack            each child card gets --q 0→1 as the next card covers it
//   data-fill="<words>"   --fill counts words to light up while the paragraph passes
//   data-rv               .is-in once visible;  data-count  counts up once visible
//   data-tilt             --rx/--ry/--sx/--sy follow the pointer (hover devices only)
//   data-magnet           drifts a few pixels toward the pointer (hover devices only)

import { useEffect, type RefObject } from "react";
import "lenis/dist/lenis.css";
import type { MotionMode } from "../../lib/motion";

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function useLuxe(root: RefObject<HTMLElement | null>, motion: MotionMode, onHero: { current: ((p: number) => void) | null }) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduced = motion === "reduced";
    const hover = matchMedia("(hover: hover) and (pointer: fine)").matches;
    const cleanups: Array<() => void> = [];

    // ---- Reveals and counters ----
    const reveal = Array.from(el.querySelectorAll<HTMLElement>("[data-rv]"));
    const counters = Array.from(el.querySelectorAll<HTMLElement>("[data-count]"));
    const runCount = (c: HTMLElement) => {
      const target = Number(c.dataset.count);
      const pad = c.dataset.pad ? Number(c.dataset.pad) : 0;
      const fmt = (n: number) => String(Math.round(n)).padStart(pad, "0");
      if (reduced || !Number.isFinite(target)) {
        c.textContent = fmt(target);
        return;
      }
      const t0 = performance.now();
      const dur = 1500;
      const step = (now: number) => {
        const k = clamp((now - t0) / dur);
        c.textContent = fmt(target * (1 - Math.pow(1 - k, 4)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if (typeof IntersectionObserver === "undefined" || reduced) {
      reveal.forEach((r) => r.classList.add("is-in"));
      counters.forEach(runCount);
    } else {
      const io = new IntersectionObserver(
        (entries) =>
          entries.forEach((e) => {
            if (!e.isIntersecting) return;
            const t = e.target as HTMLElement;
            if (t.dataset.count !== undefined) runCount(t);
            else t.classList.add("is-in");
            io.unobserve(t);
          }),
        { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
      );
      reveal.forEach((r) => io.observe(r));
      counters.forEach((c) => io.observe(c));
      cleanups.push(() => io.disconnect());
    }

    // ---- Smooth wheel scrolling (desktop, full motion only) ----
    // Loaded only where it is used, so phones (native scrolling) never download it.
    let lenis: { destroy(): void } | null = null;
    let left = false;
    if (motion === "full" && hover) {
      void import("lenis")
        .then(({ default: Lenis }) => {
          if (!left) lenis = new Lenis({ autoRaf: true, lerp: 0.085, wheelMultiplier: 0.95 });
        })
        .catch(() => undefined);
      cleanups.push(() => {
        left = true;
        lenis?.destroy();
      });
    }

    // ---- Scroll scenes ----
    const scenes = Array.from(el.querySelectorAll<HTMLElement>("[data-scene]"));
    const stacks = Array.from(el.querySelectorAll<HTMLElement>("[data-stack]"));
    const fills = Array.from(el.querySelectorAll<HTMLElement>("[data-fill]"));
    const html = document.documentElement;
    let raf = 0;
    // Custom properties inherit, so each write restyles the whole section under it. Write only values that changed,
    // and on touch screens in slightly coarser steps (the difference isn't visible, the saved work is).
    const coarse = !hover;
    const written = new Map<HTMLElement, Map<string, string>>();
    const write = (node: HTMLElement, name: string, value: string) => {
      let props = written.get(node);
      if (!props) written.set(node, (props = new Map()));
      if (props.get(name) === value) return;
      props.set(name, value);
      node.style.setProperty(name, value);
    };
    const step = (v: number, fine: number, rough: number) => (coarse ? (Math.round(v / rough) * rough).toFixed(3) : v.toFixed(fine));

    // All layout reads first, then all writes: no forced re-layout between elements on each frame.
    const frame = () => {
      raf = 0;
      const vh = window.innerHeight;
      const near = (r: DOMRect) => r.bottom > -vh && r.top < vh * 2;
      const writes: Array<[HTMLElement, string, string]> = [];
      let heroP: number | null = null;
      for (const s of scenes) {
        const r = s.getBoundingClientRect();
        if (!near(r)) continue;
        let p = 0;
        const kind = s.dataset.scene;
        if (kind === "hero") p = clamp(-r.top / Math.max(1, r.height));
        else if (kind === "pin") p = clamp(-r.top / Math.max(1, r.height - vh));
        else p = clamp((vh - r.top) / (vh + r.height));
        writes.push([s, "--p", step(p, 4, 0.004)]);
        if (kind === "hero") heroP = p;
      }
      for (const st of stacks) {
        if (!near(st.getBoundingClientRect())) continue;
        const cards = Array.from(st.children) as HTMLElement[];
        const rects = cards.map((c) => c.getBoundingClientRect());
        rects.forEach((a, i) => {
          const b = rects[i + 1];
          if (!b) return;
          writes.push([cards[i], "--q", step(clamp(1 - (b.top - a.top - 24) / Math.max(1, a.height)), 4, 0.01)]);
        });
      }
      for (const f of fills) {
        const r = f.getBoundingClientRect();
        if (!near(r)) continue;
        const words = Number(f.dataset.fill) || 1;
        const p = clamp((vh * 0.88 - r.top) / (r.height + vh * 0.42));
        writes.push([f, "--fill", step(p * (words + 3), 2, 0.25)]);
      }
      const scrolled = window.scrollY > 24;
      html.classList.toggle("lx-scrolled", scrolled);
      for (const [node, name, value] of writes) write(node, name, value);
      if (heroP !== null) onHero.current?.(heroP);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    if (reduced) {
      scenes.forEach((s) => s.style.setProperty("--p", s.dataset.scene === "hero" ? "0" : "1"));
      fills.forEach((f) => f.style.setProperty("--fill", String((Number(f.dataset.fill) || 1) + 3)));
      const top = () => html.classList.toggle("lx-scrolled", window.scrollY > 24);
      top();
      window.addEventListener("scroll", top, { passive: true });
      cleanups.push(() => window.removeEventListener("scroll", top));
    } else {
      frame();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      cleanups.push(() => {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        cancelAnimationFrame(raf);
      });
    }

    // ---- Pointer depth (desktop) ----
    if (hover && !reduced) {
      const hero = el.querySelector<HTMLElement>("[data-scene='hero']");
      if (hero) {
        let hx = 0, hy = 0, tx = 0, ty = 0, hraf = 0;
        const tick = () => {
          hx += (tx - hx) * 0.08;
          hy += (ty - hy) * 0.08;
          hero.style.setProperty("--mx", hx.toFixed(3));
          hero.style.setProperty("--my", hy.toFixed(3));
          hraf = Math.abs(tx - hx) + Math.abs(ty - hy) > 0.001 ? requestAnimationFrame(tick) : 0;
        };
        const move = (e: PointerEvent) => {
          tx = (e.clientX / window.innerWidth) * 2 - 1;
          ty = (e.clientY / window.innerHeight) * 2 - 1;
          if (!hraf) hraf = requestAnimationFrame(tick);
        };
        hero.addEventListener("pointermove", move);
        cleanups.push(() => {
          hero.removeEventListener("pointermove", move);
          cancelAnimationFrame(hraf);
        });
      }

      el.querySelectorAll<HTMLElement>("[data-tilt]").forEach((card) => {
        const move = (e: PointerEvent) => {
          const r = card.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width;
          const y = (e.clientY - r.top) / r.height;
          card.style.setProperty("--ry", `${((x - 0.5) * 12).toFixed(2)}deg`);
          card.style.setProperty("--rx", `${((0.5 - y) * 10).toFixed(2)}deg`);
          card.style.setProperty("--sx", `${(x * 100).toFixed(1)}%`);
          card.style.setProperty("--sy", `${(y * 100).toFixed(1)}%`);
        };
        const leave = () => {
          card.style.setProperty("--ry", "0deg");
          card.style.setProperty("--rx", "0deg");
        };
        card.addEventListener("pointermove", move);
        card.addEventListener("pointerleave", leave);
        cleanups.push(() => {
          card.removeEventListener("pointermove", move);
          card.removeEventListener("pointerleave", leave);
        });
      });

      el.querySelectorAll<HTMLElement>("[data-magnet]").forEach((b) => {
        const move = (e: PointerEvent) => {
          const r = b.getBoundingClientRect();
          const x = e.clientX - (r.left + r.width / 2);
          const y = e.clientY - (r.top + r.height / 2);
          b.style.transform = `translate(${(x * 0.18).toFixed(1)}px, ${(y * 0.28).toFixed(1)}px)`;
        };
        const leave = () => {
          b.style.transform = "";
        };
        b.addEventListener("pointermove", move);
        b.addEventListener("pointerleave", leave);
        cleanups.push(() => {
          b.removeEventListener("pointermove", move);
          b.removeEventListener("pointerleave", leave);
        });
      });
    }

    return () => {
      cleanups.forEach((c) => c());
      html.classList.remove("lx-scrolled");
    };
  }, [root, motion, onHero]);
}
