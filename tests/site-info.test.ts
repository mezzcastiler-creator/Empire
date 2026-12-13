// One price source for every screen, honest plan wording, and lesson progress that is never lost.
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SITE_INFO, loadSiteInfo, parseSiteInfo, resetSiteInfo } from "../src/lib/siteInfo";
import { COMPARISON, PLAN_CARDS, RENEWAL_NOTE, annualSavingsLine } from "../src/lib/membership";
import { faqFor } from "../src/components/landing/faq";
import { mergeProgress } from "../src/components/Academy";
import { PLANS } from "../netlify/lib/plans";

afterEach(() => {
  vi.unstubAllGlobals();
  resetSiteInfo();
});

describe("site info from /api/billing-plans", () => {
  it("reads prices, payment state and the support email", () => {
    const info = parseSiteInfo({ plans: { "pro-monthly": { amountPhp: 450 }, "pro-annual": { amountPhp: 4500 } }, payment: { method: "gcash", ready: true }, support: { email: "help@example.test" } });
    expect(info).toMatchObject({ loaded: true, failed: false, prices: { monthly: 450, annual: 4500 }, payReady: true, supportEmail: "help@example.test" });
  });

  it("falls back to the defaults for anything odd, and never opens payments on a guess", () => {
    const info = parseSiteInfo({ plans: { "pro-monthly": { amountPhp: -5 }, "pro-annual": { amountPhp: "free" } }, payment: { ready: "yes" }, support: { email: "nope" } });
    expect(info.prices).toEqual(DEFAULT_SITE_INFO.prices);
    expect(info.payReady).toBe(false);
    expect(parseSiteInfo(null).payReady).toBe(false);
  });

  it("uses the same default prices as the server", () => {
    expect(DEFAULT_SITE_INFO.prices).toEqual({ monthly: PLANS["pro-monthly"].defaultPhp, annual: PLANS["pro-annual"].defaultPhp });
    expect(PLAN_CARDS.find((plan) => plan.id === "pro-monthly")?.defaultPhp).toBe(PLANS["pro-monthly"].defaultPhp);
    expect(PLAN_CARDS.find((plan) => plan.id === "pro-annual")?.defaultPhp).toBe(PLANS["pro-annual"].defaultPhp);
  });

  it("asks the server once per page, and marks a failed answer so screens can say so", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    const failed = await loadSiteInfo();
    expect(failed).toMatchObject({ loaded: true, failed: true, payReady: false });
    fetchMock.mockImplementation(async () => Response.json({ plans: { "pro-monthly": { amountPhp: 500 } }, payment: { ready: true } }));
    const [a, b] = await Promise.all([loadSiteInfo(), loadSiteInfo()]);
    expect(a.prices.monthly).toBe(500);
    expect(b).toBe(a);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("plan wording", () => {
  it("makes no popularity claim and no auto-renewal claim", () => {
    expect(JSON.stringify(PLAN_CARDS)).not.toMatch(/most (chosen|popular)|featured/i);
    expect(RENEWAL_NOTE).toMatch(/Nothing is charged automatically/);
    expect(RENEWAL_NOTE).toMatch(/GCash/);
  });

  it("says only the Graphic Design VA niche has a full 15-part guide", () => {
    const guide = COMPARISON.find((row) => /15-part/.test(row.feature));
    expect(guide?.feature).toMatch(/Graphic Design VA/);
    expect(guide?.note).toMatch(/other niches have lessons, not a full guide/);
  });

  it("does not sell progress sync as Pro-only: it works with a free account", () => {
    const sync = COMPARISON.find((row) => /progress/i.test(row.feature));
    expect(sync).toMatchObject({ free: "yes", pro: "yes" });
  });

  it("works out the yearly saving from the real prices, or says nothing", () => {
    expect(annualSavingsLine({ monthly: 399, annual: 3990 })).toBe("Saves ₱798 compared with twelve 30-day passes");
    expect(annualSavingsLine({ monthly: 300, annual: 3600 })).toBeNull();
  });

  it("puts the server's prices in the FAQ, and names GCash as the only way to pay", () => {
    const faq = faqFor({ monthly: 450, annual: 4500 });
    const text = JSON.stringify(faq);
    expect(text).toContain("₱450 for 30 days or ₱4,500 for 365 days");
    expect(text).toMatch(/GCash only/);
    expect(text).not.toMatch(/Maya|bank QR|PayMongo/);
  });
});

describe("lesson progress", () => {
  it("keeps lessons done on this device and in the account when you sign in", () => {
    expect(mergeProgress({ a: true, b: true }, { b: true, c: true })).toEqual({ a: true, b: true, c: true });
    expect(mergeProgress({}, { c: true, junk: "yes" })).toEqual({ c: true });
    expect(mergeProgress({ a: true }, {})).toEqual({ a: true });
  });
});
