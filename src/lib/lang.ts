// "Tagalog help": short Tagalog explanations shown under the English text, for beginners who read
// English slowly. English is the original and comes first; Tagalog help is off until the person
// turns it on with the switch at the top of every page. The choice is kept on this device and
// every component that uses the hook updates together.

import { useEffect, useState } from "react";

const KEY = "im-taglish";
const listeners = new Set<(on: boolean) => void>();

export function readTaglish(): boolean {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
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
