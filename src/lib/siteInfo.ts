// Prices, whether GCash payments are open, and the support email, exactly as the server states them
// (/api/billing-plans). Fetched once per page load and shared by every screen that shows a price,
// so the landing page, the plans page, the terms and the pay panel always agree with the amount the
// server records. Until the server answers, screens show the default prices (the server's defaults
// too) and mark them as loading.
import { useEffect, useState } from "react";

export interface SiteInfo {
  /** The server answered. */
  loaded: boolean;
  /** The server could not be reached or answered with an error. */
  failed: boolean;
  prices: { monthly: number; annual: number };
  /** Members can pay by GCash right now. */
  payReady: boolean;
  /** The business's public contact email, or null when none is set. */
  supportEmail: string | null;
}

const BUILD_SUPPORT_EMAIL = ((import.meta.env.VITE_SUPPORT_EMAIL as string | undefined) ?? "").trim() || null;

export const DEFAULT_SITE_INFO: SiteInfo = {
  loaded: false,
  failed: false,
  prices: { monthly: 399, annual: 3990 },
  payReady: false,
  supportEmail: BUILD_SUPPORT_EMAIL,
};

const wholePesos = (value: unknown, fallback: number) => {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : fallback;
};

/** Reads a /api/billing-plans answer. Pure, for tests. */
export function parseSiteInfo(data: unknown): SiteInfo {
  const body = (data && typeof data === "object" ? data : {}) as {
    plans?: Record<string, { amountPhp?: unknown }>;
    payment?: { ready?: unknown };
    support?: { email?: unknown };
  };
  const email = typeof body.support?.email === "string" && body.support.email.includes("@") ? body.support.email : null;
  return {
    loaded: true,
    failed: false,
    prices: {
      monthly: wholePesos(body.plans?.["pro-monthly"]?.amountPhp, DEFAULT_SITE_INFO.prices.monthly),
      annual: wholePesos(body.plans?.["pro-annual"]?.amountPhp, DEFAULT_SITE_INFO.prices.annual),
    },
    payReady: body.payment?.ready === true,
    supportEmail: email ?? BUILD_SUPPORT_EMAIL,
  };
}

let pending: Promise<SiteInfo> | null = null;
let latest: SiteInfo = DEFAULT_SITE_INFO;
const listeners = new Set<(info: SiteInfo) => void>();

/** Fetches once per page load; `fresh` asks again (for example after the owner changes a setting). */
export function loadSiteInfo(fresh = false): Promise<SiteInfo> {
  if (pending && !fresh) return pending;
  pending = fetch("/api/billing-plans", { headers: { accept: "application/json" } })
    .then(async (response) => {
      if (!response.ok) throw new Error("plans unavailable");
      return parseSiteInfo(await response.json());
    })
    .catch(() => {
      pending = null; // try again next time a screen asks
      return { ...DEFAULT_SITE_INFO, loaded: true, failed: true };
    })
    .then((info) => {
      latest = info;
      listeners.forEach((listener) => listener(info));
      return info;
    });
  return pending;
}

/** The server's prices and payment state, for any screen. */
export function useSiteInfo(): SiteInfo {
  const [info, setInfo] = useState<SiteInfo>(latest);
  useEffect(() => {
    listeners.add(setInfo);
    if (!latest.loaded || latest.failed) void loadSiteInfo();
    else setInfo(latest);
    return () => { listeners.delete(setInfo); };
  }, []);
  return info;
}

/** For tests: forget the cached answer. */
export function resetSiteInfo(): void {
  pending = null;
  latest = DEFAULT_SITE_INFO;
}
