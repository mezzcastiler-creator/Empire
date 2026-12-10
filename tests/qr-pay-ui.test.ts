// @vitest-environment happy-dom
// The member's pay-by-QR panel and the owner's review page, rendered for real with React.
import { createElement } from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QrPay } from "../src/components/QrPay";
import { AdminPayments } from "../src/components/AdminPayments";
import type { QrMethod } from "../shared/manual-pay";
import type { AuthSession } from "../src/lib/auth";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const METHODS: QrMethod[] = [
  { id: "gcash", label: "GCash", image: "/pay/gcash.png", referenceHint: "GCash hint" },
  { id: "maya", label: "Maya", image: "/pay/maya.png", referenceHint: "Maya hint" },
];
const SESSION = { access_token: "member-token", user: { id: "u1", email: "member@example.com" } } as unknown as AuthSession;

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
  vi.unstubAllGlobals();
});

async function render(element: ReturnType<typeof createElement>) {
  await act(async () => { root.render(element); });
}

async function flush() {
  for (let i = 0; i < 5; i += 1) await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
}

function type(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), "value")!.set!;
  act(() => {
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

function button(text: string | RegExp): HTMLButtonElement {
  const found = [...host.querySelectorAll("button")].find((item) => typeof text === "string" ? item.textContent?.includes(text) : text.test(item.textContent ?? ""));
  if (!found) throw new Error(`No button with ${String(text)}. Buttons: ${[...host.querySelectorAll("button")].map((item) => item.textContent).join(" | ")}`);
  return found as HTMLButtonElement;
}

async function submit(form: HTMLFormElement) {
  await act(async () => { form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
  await flush();
}

const reply = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));

describe("QrPay (member)", () => {
  it("shows the owner's QR, the exact amount, and switches between methods", async () => {
    await render(createElement(QrPay, { session: SESSION, planId: "pro-monthly", amountPhp: 399, methods: METHODS, onClose: () => {}, onSubmitted: () => {} }));
    const image = host.querySelector("img")!;
    expect(image.getAttribute("src")).toBe("/pay/gcash.png");
    expect(host.textContent).toContain("pay exactly ₱399");
    expect(host.textContent).toContain("GCash hint");
    await act(async () => { button("Maya").click(); });
    expect(host.querySelector("img")!.getAttribute("src")).toBe("/pay/maya.png");
    expect(host.textContent).toContain("Maya hint");
  });

  it("never sends a reference that cannot be valid", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await render(createElement(QrPay, { session: SESSION, planId: "pro-monthly", amountPhp: 399, methods: METHODS, onClose: () => {}, onSubmitted: () => {} }));
    type(host.querySelector("input")!, "12-34");
    await submit(host.querySelector("form")!);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(host.querySelector("[role=alert]")?.textContent).toMatch(/exactly as your receipt/);
  });

  it("sends the cleaned reference with the member's token, then says it is waiting for review", async () => {
    const fetchMock = vi.fn(() => reply(201, { status: "pending", reference: "1012345678901" }));
    vi.stubGlobal("fetch", fetchMock);
    const onSubmitted = vi.fn();
    await render(createElement(QrPay, { session: SESSION, planId: "pro-annual", amountPhp: 3990, methods: METHODS, onClose: () => {}, onSubmitted }));
    type(host.querySelector("input")!, "1012 345-678901");
    await submit(host.querySelector("form")!);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/manual-payment");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer member-token");
    expect(JSON.parse(String(init.body))).toEqual({ planId: "pro-annual", method: "gcash", reference: "1012345678901" });
    expect(onSubmitted).toHaveBeenCalledTimes(1);
    expect(host.textContent).toContain("Reference sent");
    expect(host.textContent).toContain("1012345678901");
    // Nothing on this screen claims Pro is already on.
    expect(host.textContent).not.toMatch(/Pro is (now )?(on|active)/i);
  });

  it("shows the server's reason when a reference is refused", async () => {
    vi.stubGlobal("fetch", vi.fn(() => reply(409, { error: "This reference number was already sent." })));
    const onSubmitted = vi.fn();
    await render(createElement(QrPay, { session: SESSION, planId: "pro-monthly", amountPhp: 399, methods: METHODS, onClose: () => {}, onSubmitted }));
    type(host.querySelector("input")!, "ABC123456");
    await submit(host.querySelector("form")!);
    expect(host.querySelector("[role=alert]")?.textContent).toContain("already sent");
    expect(onSubmitted).not.toHaveBeenCalled();
    expect(host.textContent).not.toContain("Reference sent");
  });
});

const ROW = {
  id: "7d0b7b2e-6a63-4f3a-9a53-1b2c3d4e5f60",
  created_at: "2026-12-10T03:00:00Z",
  plan_id: "pro-monthly",
  amount_php: 399,
  method: "gcash",
  reference_code: "1012345678901",
  status: "pending",
  review_note: null,
  reviewed_at: null,
  member_email: "member@example.com",
};

describe("AdminPayments (owner)", () => {
  it("asks for sign-in when nobody is signed in", async () => {
    const onSignIn = vi.fn();
    await render(createElement(AdminPayments, { session: null, onSignIn }));
    await act(async () => { button("Sign in").click(); });
    expect(onSignIn).toHaveBeenCalledTimes(1);
  });

  it("tells a signed-in member who is not the owner that the page is not for them", async () => {
    vi.stubGlobal("fetch", vi.fn(() => reply(403, { error: "This page is for the site owner." })));
    await render(createElement(AdminPayments, { session: SESSION, onSignIn: () => {} }));
    await flush();
    expect(host.textContent).toContain("This page is for the site owner");
    expect(host.textContent).not.toContain("1012345678901");
  });

  it("needs two taps to approve, and sends only the payment id and action", async () => {
    const posts: unknown[] = [];
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (init?.method === "POST") { posts.push(JSON.parse(String(init.body))); return reply(200, { result: "approved", message: "Approved. Pro is on for this member." }); }
      expect(url).toBe("/api/admin-payments?status=pending");
      return reply(200, { payments: posts.length ? [] : [ROW] });
    });
    vi.stubGlobal("fetch", fetchMock);
    await render(createElement(AdminPayments, { session: SESSION, onSignIn: () => {} }));
    await flush();
    expect(host.textContent).toContain("1012345678901");
    expect(host.textContent).toContain("member@example.com");

    await act(async () => { button(/^Approve$/).click(); });
    expect(posts).toHaveLength(0);
    expect(button("Tap again to approve").textContent).toContain("₱399");

    await act(async () => { button("Tap again to approve").click(); });
    await flush();
    expect(posts).toEqual([{ id: ROW.id, action: "approve" }]);
    expect(host.textContent).toContain("Approved. Pro is on for this member.");
    expect(host.textContent).toContain("Nothing waiting");
  });

  it("rejects with the note the member will see", async () => {
    const posts: unknown[] = [];
    vi.stubGlobal("fetch", vi.fn((_url: string, init?: RequestInit) => {
      if (init?.method === "POST") { posts.push(JSON.parse(String(init.body))); return reply(200, { result: "rejected", message: "Marked as not approved." }); }
      return reply(200, { payments: [ROW] });
    }));
    await render(createElement(AdminPayments, { session: SESSION, onSignIn: () => {} }));
    await flush();
    await act(async () => { button(/^Reject$/).click(); });
    const note = document.getElementById(`note-${ROW.id}`) as HTMLInputElement;
    type(note, "No payment with this reference in our GCash.");
    await act(async () => { button("Reject this payment").click(); });
    await flush();
    expect(posts).toEqual([{ id: ROW.id, action: "reject", note: "No payment with this reference in our GCash." }]);
  });
});
