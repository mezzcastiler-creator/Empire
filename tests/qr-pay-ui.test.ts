// @vitest-environment happy-dom
// The member's Pay with GCash panel, the account window's membership box and the owner's review
// page, rendered for real with React and a fake network.
import { createElement } from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QrPay, QrSubmissions } from "../src/components/QrPay";
import { AdminPayments } from "../src/components/AdminPayments";
import { AccountCenter } from "../src/components/AccountCenter";
import { resetSiteInfo } from "../src/lib/siteInfo";
import type { AuthSession } from "../src/lib/auth";

vi.mock("../src/lib/auth", async (original) => ({ ...(await original<typeof import("../src/lib/auth")>()), authConfigured: () => true }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SESSION = { access_token: "member-token", user: { id: "u1", email: "member@example.com" } } as unknown as AuthSession;
const PAY = { session: SESSION, planId: "pro-monthly", amountPhp: 399, supportEmail: "help@example.test", onClose: () => {}, onSubmitted: () => {} };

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
  resetSiteInfo();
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
  it("shows only the GCash QR, the recipient name to check, the exact amount and the steps", async () => {
    await render(createElement(QrPay, PAY));
    const images = host.querySelectorAll("img");
    expect(images).toHaveLength(1);
    expect(images[0].getAttribute("src")).toBe("/pay/gcash.png");
    expect(host.textContent).toContain("pay exactly ₱399");
    expect(host.textContent).toContain("ER**D F.");
    expect(host.textContent).toMatch(/other name, stop and don't pay/);
    expect(host.textContent).toMatch(/Upload QR/);
    expect(host.querySelectorAll(".qr-pay-steps li")).toHaveLength(5);
    // GCash only: no other method, no tabs, and no phone number to send money to.
    expect(host.textContent).not.toMatch(/Maya|bank|PayMongo|card/i);
    expect(host.querySelector("[role=tablist]")).toBeNull();
    expect(host.textContent).not.toMatch(/09\d{2}\s?\d{3}\s?\d{4}/);
    const input = host.querySelector("input")!;
    expect(input.getAttribute("inputmode")).toBe("numeric");
    expect(host.textContent).toContain("help@example.test");
  });

  it("counts the digits as you type", async () => {
    await render(createElement(QrPay, PAY));
    type(host.querySelector("input")!, "1234 567");
    expect(host.querySelector("#qr-ref-hint")?.textContent).toBe("7 of 13 numbers");
    type(host.querySelector("input")!, "1234 567 890123");
    expect(host.querySelector("#qr-ref-hint")?.textContent).toMatch(/13 numbers\. Looks right/);
  });

  it("never sends a Ref. No. that cannot be valid, and says why", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await render(createElement(QrPay, PAY));
    type(host.querySelector("input")!, "12-34");
    await submit(host.querySelector("form")!);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(host.querySelector("[role=alert]")?.textContent).toMatch(/13 numbers\. You typed 4/);
    type(host.querySelector("input")!, "ABC1234567890");
    await submit(host.querySelector("form")!);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(host.querySelector("[role=alert]")?.textContent).toMatch(/numbers only/);
  });

  it("sends the cleaned Ref. No. with the member's token, then says it is waiting for our check", async () => {
    const fetchMock = vi.fn(() => reply(201, { status: "pending", reference: "1012345678901" }));
    vi.stubGlobal("fetch", fetchMock);
    const onSubmitted = vi.fn();
    await render(createElement(QrPay, { ...PAY, planId: "pro-annual", amountPhp: 3990, onSubmitted }));
    type(host.querySelector("input")!, "1012 345-678901");
    await submit(host.querySelector("form")!);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/manual-payment");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer member-token");
    expect(JSON.parse(String(init.body))).toEqual({ planId: "pro-annual", method: "gcash", reference: "1012345678901" });
    expect(onSubmitted).toHaveBeenCalledTimes(1);
    expect(host.textContent).toContain("Ref. No. sent");
    expect(host.textContent).toContain("1012 345 678901");
    expect(host.textContent).toContain("Waiting for our check");
    // Nothing on this screen claims Pro is already on.
    expect(host.textContent).not.toMatch(/Pro is (now )?(on|active)/i);
  });

  it("shows the server's reason when a Ref. No. is refused", async () => {
    vi.stubGlobal("fetch", vi.fn(() => reply(409, { error: "This GCash Ref. No. was already sent." })));
    const onSubmitted = vi.fn();
    await render(createElement(QrPay, { ...PAY, onSubmitted }));
    type(host.querySelector("input")!, "1234567890123");
    await submit(host.querySelector("form")!);
    expect(host.querySelector("[role=alert]")?.textContent).toContain("already sent");
    expect(onSubmitted).not.toHaveBeenCalled();
    expect(host.textContent).not.toContain("Ref. No. sent");
  });

  it("lists the member's payments with words for every state, older methods included", async () => {
    const base = { plan_id: "pro-monthly", amount_php: 399, method: "gcash", review_note: null, created_at: "2026-12-10T03:00:00Z", reviewed_at: null };
    await render(createElement(QrSubmissions, { rows: [
      { ...base, id: "a", reference_code: "1000000000001", status: "pending" },
      { ...base, id: "b", reference_code: "1000000000002", status: "approved", refunded_php: 100 },
      { ...base, id: "c", reference_code: "1000000000003", status: "rejected", review_note: "Not found in our GCash" },
      { ...base, id: "d", reference_code: "1000000000004", status: "refunded", refunded_php: 399 },
      { ...base, id: "e", reference_code: "ABC123456", status: "approved", method: "maya" },
    ] }));
    const text = host.textContent ?? "";
    expect(text).toContain("Waiting for our check");
    expect(text).toContain("Approved, Pro is on");
    expect(text).toContain("Not found in our GCash");
    expect(text).toContain("Refunded");
    expect(text).toContain("₱100 refunded");
    expect(text).toContain("1000 000 000001");
    expect(text).toContain("Maya");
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
  own_payment: false,
};
const APPROVED = { ...ROW, id: "8e1c8c3f-7b74-4a4b-8b64-2c3d4e5f6071", status: "approved", reviewed_at: "2026-12-10T05:00:00Z", refunded_php: 0, days_bought: 30, days_removed: 0, access_starts_at: "2026-12-10T05:00:00Z", access_ends_at: "2027-01-09T05:00:00Z" };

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

  it("approves only after the owner ticks both checks, and sends only the payment id and action", async () => {
    const posts: unknown[] = [];
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (init?.method === "POST") { posts.push(JSON.parse(String(init.body))); return reply(200, { result: "approved", message: "Approved. Pro is on for this member." }); }
      expect(url).toBe("/api/admin-payments?status=pending");
      return reply(200, { payments: posts.length ? [] : [ROW] });
    });
    vi.stubGlobal("fetch", fetchMock);
    await render(createElement(AdminPayments, { session: SESSION, onSignIn: () => {} }));
    await flush();
    expect(host.textContent).toContain("1012 345 678901");
    expect(host.textContent).toContain("member@example.com");

    await act(async () => { button(/^Approve…$/).click(); });
    expect(posts).toHaveLength(0);
    const go = button("Approve and add 30 days");
    expect(go.disabled).toBe(true);
    const [refCheck, amountCheck] = [...host.querySelectorAll<HTMLInputElement>("input[type=checkbox]")];
    expect(amountCheck.closest("label")?.textContent).toContain("₱399");
    await act(async () => { refCheck.click(); });
    expect(button("Approve and add 30 days").disabled).toBe(true);
    await act(async () => { amountCheck.click(); });
    expect(button("Approve and add 30 days").disabled).toBe(false);

    await act(async () => { button("Approve and add 30 days").click(); });
    await flush();
    expect(posts).toEqual([{ id: ROW.id, action: "approve" }]);
    expect(host.textContent).toContain("Approved. Pro is on for this member.");
    expect(host.textContent).toContain("Nothing waiting");
  });

  it("won't offer approval of the owner's own payment", async () => {
    vi.stubGlobal("fetch", vi.fn(() => reply(200, { payments: [{ ...ROW, own_payment: true }] })));
    await render(createElement(AdminPayments, { session: SESSION, onSignIn: () => {} }));
    await flush();
    expect(button(/^Approve…$/).disabled).toBe(true);
    expect(host.textContent).toMatch(/your own account/);
  });

  it("rejects with the note the member will see", async () => {
    const posts: unknown[] = [];
    vi.stubGlobal("fetch", vi.fn((_url: string, init?: RequestInit) => {
      if (init?.method === "POST") { posts.push(JSON.parse(String(init.body))); return reply(200, { result: "rejected", message: "Marked as not approved." }); }
      return reply(200, { payments: [ROW] });
    }));
    await render(createElement(AdminPayments, { session: SESSION, onSignIn: () => {} }));
    await flush();
    await act(async () => { button(/^Reject…$/).click(); });
    const note = document.getElementById(`note-${ROW.id}`) as HTMLInputElement;
    type(note, "No payment with this Ref. No. in our GCash.");
    await act(async () => { button("Reject this payment").click(); });
    await flush();
    expect(posts).toEqual([{ id: ROW.id, action: "reject", note: "No payment with this Ref. No. in our GCash." }]);
  });

  it("searches by Ref. No. or email", async () => {
    const urls: string[] = [];
    vi.stubGlobal("fetch", vi.fn((url: string) => { urls.push(url); return reply(200, { payments: [] }); }));
    await render(createElement(AdminPayments, { session: SESSION, onSignIn: () => {} }));
    await flush();
    type(host.querySelector<HTMLInputElement>("#admin-search")!, "1012 345");
    await submit(host.querySelector<HTMLFormElement>(".admin-pay-search")!);
    expect(urls.at(-1)).toBe("/api/admin-payments?status=pending&q=1012+345");
    expect(host.textContent).toMatch(/No payment matches/);
  });

  it("records a full refund once, with one request id even if pressed twice", async () => {
    const posts: Array<Record<string, unknown>> = [];
    let answer: () => void = () => {};
    vi.stubGlobal("fetch", vi.fn((_url: string, init?: RequestInit) => {
      if (init?.method === "POST") {
        posts.push(JSON.parse(String(init.body)));
        return new Promise<Response>((resolve) => { answer = () => resolve(new Response(JSON.stringify({ result: "refunded", message: "Refund recorded." }), { status: 200 })); });
      }
      return reply(200, { payments: [APPROVED] });
    }));
    await render(createElement(AdminPayments, { session: SESSION, onSignIn: () => {} }));
    await flush();
    expect(host.textContent).toMatch(/30 days, /);
    await act(async () => { button("Record a refund").click(); });
    expect(host.textContent).toMatch(/Full refund: all 30 days/);
    const form = host.querySelector<HTMLFormElement>("form.admin-pay-box")!;
    await act(async () => { form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
    await act(async () => { form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
    await act(async () => { answer(); });
    await flush();
    expect(posts.length).toBeGreaterThanOrEqual(1);
    expect(new Set(posts.map((post) => post.requestId)).size).toBe(1);
    expect(posts[0]).toMatchObject({ id: APPROVED.id, action: "refund", refundPhp: 399, removeDays: 0 });
    expect(String(posts[0].requestId)).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("asks for days to remove only on a partial refund, starting at 0", async () => {
    const posts: Array<Record<string, unknown>> = [];
    vi.stubGlobal("fetch", vi.fn((_url: string, init?: RequestInit) => {
      if (init?.method === "POST") { posts.push(JSON.parse(String(init.body))); return reply(200, { result: "partially_refunded", message: "Partial refund recorded." }); }
      return reply(200, { payments: [APPROVED] });
    }));
    await render(createElement(AdminPayments, { session: SESSION, onSignIn: () => {} }));
    await flush();
    await act(async () => { button("Record a refund").click(); });
    type(document.getElementById(`refund-${APPROVED.id}`) as HTMLInputElement, "100");
    const days = document.getElementById(`days-${APPROVED.id}`) as HTMLInputElement;
    expect(days.value).toBe("0");
    type(days, "40");
    expect(button(/Record ₱100 refund/).disabled).toBe(true);
    type(days, "5");
    await act(async () => { button(/Record ₱100 refund/).click(); });
    await flush();
    expect(posts[0]).toMatchObject({ action: "refund", refundPhp: 100, removeDays: 5 });
  });

  it("doesn't offer a refund for a payment approved before v3.14", async () => {
    vi.stubGlobal("fetch", vi.fn(() => reply(200, { payments: [{ ...APPROVED, days_bought: null, access_starts_at: null, access_ends_at: null }] })));
    await render(createElement(AdminPayments, { session: SESSION, onSignIn: () => {} }));
    await flush();
    expect([...host.querySelectorAll("button")].some((item) => item.textContent?.includes("Record a refund"))).toBe(false);
    expect(host.textContent).toMatch(/before v3\.14/);
  });
});

describe("AccountCenter membership box", () => {
  type Routes = Record<string, () => Promise<Response>>;
  function network(routes: Routes) {
    const calls: string[] = [];
    vi.stubGlobal("fetch", vi.fn((url: string) => {
      calls.push(url);
      const route = Object.keys(routes).find((path) => url.startsWith(path));
      return route ? routes[route]() : reply(404, {});
    }));
    return calls;
  }
  const plans = (ready = true) => reply(200, { plans: { "pro-monthly": { amountPhp: 450 }, "pro-annual": { amountPhp: 4500 } }, payment: { method: "gcash", ready }, support: { email: "help@example.test" } });
  const open = (tab: "plans" | "profile" = "plans") => render(createElement(AccountCenter, { session: SESSION, onSessionChange: () => {}, onClose: () => {}, initialTab: tab }));

  it("says the check failed instead of showing Free when membership can't be loaded", async () => {
    network({ "/api/billing-plans": () => plans(), "/api/billing-status": () => reply(502, { error: "Membership status is temporarily unavailable." }), "/api/manual-payment": () => reply(200, { payments: [], isAdmin: false }) });
    await open();
    await flush();
    const box = host.querySelector(".account-membership-status")!.textContent ?? "";
    expect(box).toMatch(/couldn't check your membership/);
    expect(box).not.toContain("Free Studio");
    expect(button("Check again")).toBeTruthy();
  });

  it("shows the server's prices, GCash only, no popularity claim, and opens the GCash panel instead of a checkout", async () => {
    const calls = network({ "/api/billing-plans": () => plans(), "/api/billing-status": () => reply(200, { status: "inactive" }), "/api/manual-payment": () => reply(200, { payments: [], isAdmin: false }) });
    await open();
    await flush();
    expect(host.textContent).toContain("₱450");
    expect(host.textContent).toContain("₱4,500");
    expect(host.textContent).not.toMatch(/Most chosen|PayMongo|Maya|card/i);
    expect(host.textContent).toContain("GCash QR only");
    await act(async () => { button("Get 30 days").click(); });
    expect(host.querySelector(".qr-pay")?.textContent).toContain("pay exactly ₱450");
    expect(calls.some((url) => url.includes("checkout"))).toBe(false);
  });

  it("tells members not to pay while payments are closed", async () => {
    network({ "/api/billing-plans": () => plans(false), "/api/billing-status": () => reply(200, { status: "inactive" }), "/api/manual-payment": () => reply(200, { payments: [], isAdmin: false }) });
    await open();
    await flush();
    const buttons = [...host.querySelectorAll<HTMLButtonElement>(".account-plan-button:not(.free-plan)")];
    expect(buttons).toHaveLength(2);
    expect(buttons.every((item) => item.disabled && item.textContent?.includes("Payments open soon"))).toBe(true);
    expect(host.textContent).toMatch(/don't send money yet/);
  });

  it("notices an approval without a page reload and tells the rest of the site", async () => {
    const pending = { id: "p1", plan_id: "pro-monthly", amount_php: 450, method: "gcash", reference_code: "1012345678901", status: "pending", review_note: null, created_at: "2026-12-10T03:00:00Z", reviewed_at: null };
    let approved = false;
    network({
      "/api/billing-plans": () => plans(),
      "/api/billing-status": () => reply(200, approved ? { status: "active", plan_id: "pro-monthly", current_period_end: "2027-01-09T05:00:00Z" } : { status: "inactive" }),
      "/api/manual-payment": () => reply(200, { payments: [{ ...pending, status: approved ? "approved" : "pending" }], isAdmin: false }),
    });
    const changed = vi.fn();
    window.addEventListener("interviewmate:membership-changed", changed);
    await open();
    await flush();
    expect(host.textContent).toMatch(/waiting for our check/);
    approved = true;
    await act(async () => { window.dispatchEvent(new Event("focus")); });
    await flush();
    expect(host.textContent).toMatch(/1012 345 678901\) was approved\. Pro is on/);
    expect(host.querySelector(".account-membership-status")?.textContent).toContain("Pro for 30 days");
    expect(changed).toHaveBeenCalled();
    window.removeEventListener("interviewmate:membership-changed", changed);
  });
});
