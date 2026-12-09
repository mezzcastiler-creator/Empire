// Motion modes: "full" (all animations), "lite" (low-powered devices: static orb, short fades),
// "reduced" (prefers-reduced-motion or user choice: no decorative motion at all).
// The mode is written to <html data-motion="…"> so CSS decides what animates.

import { useEffect, useState } from "react";

export type MotionMode = "full" | "lite" | "reduced";
export type MotionPref = "auto" | "full" | "reduced";

const KEY = "im-motion";

function readPref(): MotionPref {
  try {
    const v = localStorage.getItem(KEY);
    return v === "full" || v === "reduced" ? v : "auto";
  } catch {
    return "auto";
  }
}

/** Heuristic for low-powered phones: little memory, few cores or Data Saver on. */
export function isLowPowerDevice(nav: Partial<Navigator> & { deviceMemory?: number; connection?: { saveData?: boolean } } = navigator): boolean {
  const mem = nav.deviceMemory;
  const cores = nav.hardwareConcurrency;
  return (typeof mem === "number" && mem <= 2) || (typeof cores === "number" && cores <= 2) || nav.connection?.saveData === true;
}

export function resolveMotion(pref: MotionPref, prefersReduced: boolean, lowPower: boolean): MotionMode {
  if (pref === "reduced") return "reduced";
  if (pref === "full") return prefersReduced ? "reduced" : "full";
  if (prefersReduced) return "reduced";
  return lowPower ? "lite" : "full";
}

const listeners = new Set<(m: MotionMode) => void>();
let current: MotionMode = "full";

function apply() {
  const mq = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  current = resolveMotion(readPref(), Boolean(mq?.matches), isLowPowerDevice());
  document.documentElement.dataset.motion = current;
  listeners.forEach((l) => l(current));
}

export function initMotion() {
  apply();
  const mq = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  mq?.addEventListener?.("change", apply);
}

export function setMotionPref(pref: MotionPref) {
  try {
    if (pref === "auto") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, pref);
  } catch {
    /* storage unavailable: still applies for this visit */
  }
  apply();
}

export function getMotionPref(): MotionPref {
  return readPref();
}

export function useMotion(): MotionMode {
  const [m, setM] = useState<MotionMode>(current);
  useEffect(() => {
    listeners.add(setM);
    setM(current);
    return () => {
      listeners.delete(setM);
    };
  }, []);
  return m;
}
