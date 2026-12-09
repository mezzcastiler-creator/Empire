// "Taglish help": short Tagalog/Taglish explanations shown under the key English text, for
// beginners who read English slowly. On by default; the choice is kept on this device and every
// component that uses the hook updates together.

import { useEffect, useState } from "react";

const KEY = "im-taglish";
const listeners = new Set<(on: boolean) => void>();

export function readTaglish(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setTaglish(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* storage unavailable: applies for this visit only */
  }
  listeners.forEach((listener) => listener(on));
}

export function useTaglish(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(readTaglish);
  useEffect(() => {
    listeners.add(setOn);
    return () => { listeners.delete(setOn); };
  }, []);
  return [on, setTaglish];
}
