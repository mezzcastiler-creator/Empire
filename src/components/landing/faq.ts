import { pesos } from "../../lib/membership";
import { DEFAULT_SITE_INFO } from "../../lib/siteInfo";

// Honest answers to what beginners ask before they start. The same text feeds the visible FAQ
// and its structured data, so search engines and visitors read the same thing. Prices come from
// the server (useSiteInfo), so the answer always matches what checkout charges.

export interface FaqItem { q: string; a: string; tl?: string }

export function faqFor(prices: { monthly: number; annual: number }): FaqItem[] {
  return [
  {
    q: "Is it really free?",
    a: `Yes. Free Studio costs ₱0 and doesn't expire: the First Client Roadmap, the first lessons, all 18 career tools, sample practice and the interview simulator. Pro is optional and prepaid: ${pesos(prices.monthly)} for 30 days or ${pesos(prices.annual)} for 365 days.`,
    tl: "Oo, libre ang Free Studio. Optional lang ang Pro.",
  },
  {
    q: "I have zero experience. Is this for me?",
    a: "Yes. Lessons start at zero: which app to open, which button to press and how to check your own work. You learn one skill, make sample work and practise talking to a client.",
    tl: "Oo. Nagsisimula ang lessons sa pinakaumpisa.",
  },
  {
    q: "Can InterviewMate get me a client or a job?",
    a: "No website can promise that. InterviewMate gives you the skill, honest proof you can show, and practice with the words to explain it, so you have a real chance.",
    tl: "Walang website na makakapangako niyan, pero tutulungan ka naming maging handa.",
  },
  {
    q: "Do I need a laptop?",
    a: "You can start on a phone: lessons, tools and interview practice all work there. Most paid VA work is easier on a laptop, so plan for one when you start taking clients.",
    tl: "Puwedeng magsimula sa phone. Mas madali ang trabaho sa laptop.",
  },
  {
    q: "Can it hear my Zoom or Google Meet call?",
    a: "A browser microphone hears the room, not another app's audio directly. On a laptop, Chrome or Edge can also share the call's tab audio so the helper can tell who is speaking. On a phone, play the call on another device or on speaker near the phone.",
    tl: "Ang mic ay nakakarinig ng paligid, hindi direkta ng Zoom o Meet.",
  },
  {
    q: "Is my resume saved?",
    a: "No. It is read on your device, your name, email and phone are masked, and it is cleared when you close or reload the page. Real resumes are only sent to AI for Pro members who agree to it, through a paid service that doesn't train on your data.",
    tl: "Hindi. Nababasa lang ito sa device mo at nawawala pag sinara mo ang page.",
  },
  {
    q: "How do I pay, and does it renew?",
    a: "GCash only. Scan or upload our GCash QR in the GCash app, check the name, pay the exact amount, then send us the 13-digit Ref. No. from your GCash receipt. We find the payment in our GCash by hand and switch Pro on, usually within the day. It is a one-time payment, so nothing renews or charges you automatically. When your days end you go back to Free.",
    tl: "GCash lang. I-scan ang QR sa GCash, bayaran ang eksaktong halaga, tapos i-send ang 13-digit Ref. No. Isang bayad lang, walang auto-renew.",
  },
  ];
}

/** The FAQ at the default prices (the server's defaults too). */
export const FAQ: FaqItem[] = faqFor(DEFAULT_SITE_INFO.prices);
