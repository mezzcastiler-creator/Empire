// Owner-only setup check: asks the server whether sign-up and payments are wired correctly.
// The server answers with states and plain hints only; no key is ever sent to the browser.
import { useState } from "react";
import { useTaglish } from "../lib/lang";
import "./setup-check.css";

type CheckState = "ok" | "missing" | "fix" | "warn" | "info";
interface Check { id: string; area: "accounts" | "payments" | "safety" | "ai"; state: CheckState; title: string; detail: string }
interface Report { accountsReady: boolean; paymentsReady: boolean; paymentMode: "test" | "live" | "qr" | "none"; checks: Check[]; checkedAt: string; site: string }

const AREAS: { id: Check["area"]; title: string; tl: string }[] = [
  { id: "safety", title: "Safety", tl: "Kaligtasan ng mga susi" },
  { id: "accounts", title: "Sign-up and accounts (Supabase)", tl: "Pag-register at pag-login" },
  { id: "payments", title: "Payments (QR or PayMongo)", tl: "Bayad at Pro" },
  { id: "ai", title: "Optional AI", tl: "Hindi kailangan" },
];

const LABEL: Record<CheckState, string> = { ok: "Ready", missing: "Missing", fix: "Fix this", warn: "Check", info: "Note" };

export function SetupCheck({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState<"idle" | "loading" | "done" | "static" | "error">("idle");
  const [taglish] = useTaglish();
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");

  const run = async () => {
    setState("loading");
    setError("");
    try {
      const response = await fetch("/api/setup-check", { headers: { accept: "application/json" } });
      const type = response.headers.get("content-type") ?? "";
      if (!type.includes("json")) { setState("static"); return; }
      const data = await response.json();
      if (!response.ok) { setError(typeof data?.error === "string" ? data.error : `The check failed (status ${response.status}).`); setState("error"); return; }
      setReport(data as Report);
      setState("done");
    } catch {
      setState("static");
    }
  };

  // On its own page this is the main heading; inside another screen it is a section heading.
  const Title = compact ? "h2" : "h1";
  return (
    <section className={`setup-check${compact ? " is-compact" : ""}`} aria-labelledby="setup-check-title">
      <div className="setup-check-head">
        <div>
          <Title id="setup-check-title">Owner setup check</Title>
          <p>Checks that sign-up and payments are connected on this site. It shows only ready or not ready, never your keys.</p>
          {taglish && <p className="setup-check-tl" lang="tl">Pindutin para malaman kung tama ang settings mo (Cloudflare o Netlify) bago mag-test.</p>}
        </div>
        <button className="btn btn-primary" onClick={run} disabled={state === "loading"} aria-describedby="setup-check-status">
          {state === "loading" ? "Checking…" : state === "done" ? "Check again" : "Run the check"}
        </button>
      </div>

      <div id="setup-check-status" aria-live="polite">
        {state === "static" && (
          <p className="setup-check-note">
            This copy of the site has no server functions (for example a Netlify Drop or a static preview), so nothing can be checked here.
            Deploy from Git or with the Netlify CLI so the <code>netlify/functions</code> folder is included, then open this page again.
          </p>
        )}
        {state === "error" && <p className="setup-check-note is-error">{error}</p>}
      </div>

      {report && state !== "loading" && (
        <>
          <ul className="setup-check-summary">
            <li className={report.accountsReady ? "is-ok" : "is-bad"}><b>{report.accountsReady ? "Sign-up is ready to test" : "Sign-up is not ready yet"}</b></li>
            <li className={report.paymentsReady ? "is-ok" : "is-bad"}>
              <b>{report.paymentsReady ? report.paymentMode === "qr" ? "Payments are ready (pay by QR, approved by you at /admin)" : `Payments are ready (${report.paymentMode === "live" ? "LIVE money" : "test mode"})` : "Payments are not ready yet"}</b>
            </li>
          </ul>
          {AREAS.map((area) => {
            const items = report.checks.filter((check) => check.area === area.id);
            if (!items.length) return null;
            return (
              <div className="setup-check-group" key={area.id}>
                <h3>{area.title}{taglish && <small lang="tl"> {area.tl}</small>}</h3>
                <ul>
                  {items.map((check) => (
                    <li key={check.id} className={`is-${check.state}`}>
                      <span className="setup-check-state">{LABEL[check.state]}</span>
                      <span><b>{check.title}</b><small>{check.detail}</small></span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
          <p className="setup-check-foot">Checked {new Date(report.checkedAt).toLocaleString()} for {report.site}. Full steps: docs/NETLIFY-TEST-GUIDE.md.</p>
        </>
      )}
    </section>
  );
}
