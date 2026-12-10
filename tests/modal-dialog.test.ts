// @vitest-environment happy-dom
// Keyboard and focus rules for modal windows, and the tab title updates between screens.
import { createElement, useRef, useState } from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useModalDialog } from "../src/lib/useModalDialog";
import { applyPageMeta, pageMetaForView } from "../src/lib/page-head";
import { NOT_FOUND_META, pageMetaForPath } from "../shared/page-meta";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  document.body.style.overflow = "";
});

function Dialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLElement>(null);
  useModalDialog(ref, onClose);
  return createElement("section", { ref, role: "dialog", "aria-modal": "true", tabIndex: -1, id: "dlg" }, createElement("button", { id: "inside" }, "Inside"));
}

function Page({ onClose }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return createElement("div", null,
    createElement("button", { id: "opener", onClick: () => setOpen(true) }, "Open"),
    open && createElement(Dialog, { onClose: () => { onClose?.(); setOpen(false); } }));
}

const press = (key: string) => document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));

describe("modal window", () => {
  it("takes focus, locks the page scroll, closes with Escape and gives focus back to its button", async () => {
    const onClose = vi.fn();
    await act(async () => { root.render(createElement(Page, { onClose })); });
    const opener = document.getElementById("opener") as HTMLButtonElement;
    opener.focus();
    await act(async () => { opener.click(); });
    expect(document.activeElement?.id).toBe("dlg");
    expect(document.body.style.overflow).toBe("hidden");
    await act(async () => { press("Escape"); });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.getElementById("dlg")).toBeNull();
    expect(document.activeElement).toBe(opener);
    expect(document.body.style.overflow).toBe("");
  });

  it("ignores other keys", async () => {
    const onClose = vi.fn();
    await act(async () => { root.render(createElement(Page, { onClose })); });
    await act(async () => { (document.getElementById("opener") as HTMLButtonElement).click(); });
    await act(async () => { press("Enter"); });
    expect(onClose).not.toHaveBeenCalled();
    expect(document.getElementById("dlg")).not.toBeNull();
  });
});

describe("tab title and search details between screens", () => {
  beforeEach(() => {
    document.head.innerHTML = '<title>Home</title><meta name="description" content="Home text" /><link rel="canonical" href="https://site.example/" /><meta property="og:url" content="https://site.example/" /><meta property="og:title" content="Home" />';
  });

  it("updates the title, description and canonical link for the screen", () => {
    applyPageMeta(pageMetaForView("plans", "privacy", "/"));
    const plans = pageMetaForPath("/plans").meta;
    expect(document.title).toBe(plans.title);
    expect(document.head.querySelector('meta[name="description"]')?.getAttribute("content")).toBe(plans.description);
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("https://site.example/plans");
    expect(document.head.querySelector('meta[property="og:title"]')?.getAttribute("content")).toBe(plans.title);
    expect(pageMetaForView("legal", "refunds", "/").id).toBe("refunds");
    expect(pageMetaForView("hub", "privacy", "/").id).toBe("interview");
  });

  it("adds noindex for a page that is not found, and removes it on a normal page", () => {
    applyPageMeta(pageMetaForView("notfound", "privacy", "/no-such-page"));
    expect(document.title).toBe(NOT_FOUND_META.title);
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("noindex");
    applyPageMeta(pageMetaForView("academy", "privacy", "/no-such-page"));
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
  });
});
