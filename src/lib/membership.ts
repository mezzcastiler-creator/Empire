// One description of Free vs Pro for every screen (account dialog, landing page, comparison page).
// Prices here are only the defaults: every screen shows the server's price from /api/billing-plans
// (src/lib/siteInfo.ts). What a plan can open is decided on the server, never by this file.

export interface PlanCard {
  id: "free" | "pro-monthly" | "pro-annual";
  name: string;
  defaultPhp: number;
  cadence: string;
  description: string;
  features: string[];
  action: string;
}

export const PLAN_CARDS: PlanCard[] = [
  {
    id: "free",
    name: "Free Studio",
    defaultPhp: 0,
    cadence: "forever",
    description: "Learn how the studio teaches and find the VA path that fits you.",
    features: [
      "First Client Roadmap (10 plain steps) and the 30-day learning plan",
      "First 3 Start Here lessons + 1 sample lesson in every niche",
      "All 16 career tools on your own device",
      "2 Practice Lab scenarios, 3 Interview Gym questions, 2 mock client projects",
      "Microphone test and the interview simulator with Tagalog help",
    ],
    action: "Continue free",
  },
  {
    id: "pro-monthly",
    name: "Pro · 30 days",
    defaultPhp: 399,
    cadence: "/ 30 days",
    description: "Everything you need to go from beginner to your first client interview.",
    features: [
      "All 34 paths, 88 lessons and the full Graphic Design VA guide",
      "Every template in the vault, ready to download",
      "Full Practice Lab, Interview Gym and every mock client project",
      "Client Launchpad offer and outreach builder",
      "Live Interview Copilot based on your reviewed profile",
    ],
    action: "Get 30 days",
  },
  {
    id: "pro-annual",
    name: "Pro · 365 days",
    defaultPhp: 3990,
    cadence: "/ 365 days",
    description: "The same Pro access, paid once for the whole year.",
    features: ["Everything in Pro · 30 days", "365 days of access, counted from the day we approve your payment", "One payment, no automatic renewal"],
    action: "Get 365 days",
  },
];

export type Access = "yes" | "sample" | "no";

export interface ComparisonRow {
  feature: string;
  free: Access;
  pro: Access;
  note?: string;
}

export const COMPARISON: ComparisonRow[] = [
  { feature: "First Client Roadmap (10 plain steps, with scripts)", free: "yes", pro: "yes" },
  { feature: "Interview simulator with Tagalog help and rescue phrases", free: "yes", pro: "yes" },
  { feature: "30-day beginner roadmap", free: "yes", pro: "yes" },
  { feature: "Start Here: Zero to Your First VA Client (18 lessons)", free: "sample", pro: "yes", note: "Free: first 3 lessons and the full outline" },
  { feature: "Niche learning paths (34 paths, 88 lessons)", free: "sample", pro: "yes", note: "Free: 1 sample lesson per niche" },
  { feature: "Full 15-part niche guide: Graphic Design VA", free: "sample", pro: "yes", note: "Free: outline and first parts. The other niches have lessons, not a full guide yet" },
  { feature: "Template vault (31 templates)", free: "sample", pro: "yes", note: "Free: 3 starter templates" },
  { feature: "Career tools (all 16)", free: "yes", pro: "yes", note: "Saved on your device" },
  { feature: "Mock client projects", free: "sample", pro: "yes", note: "Free: 2 projects" },
  { feature: "Practice Lab scenarios", free: "sample", pro: "yes", note: "Free: 2 scenarios" },
  { feature: "Interview Gym question bank", free: "sample", pro: "yes", note: "Free: 3 questions" },
  { feature: "Client Launchpad builder", free: "no", pro: "yes" },
  { feature: "Original Classroom (narrated lessons)", free: "sample", pro: "yes" },
  { feature: "Microphone and speech test", free: "yes", pro: "yes" },
  { feature: "Scripted interview demo", free: "yes", pro: "yes" },
  { feature: "Live Interview Copilot with your own profile", free: "no", pro: "yes" },
  { feature: "Lesson progress saved to your account (other devices)", free: "yes", pro: "yes", note: "Needs a free account" },
];

export const RENEWAL_NOTE =
  "Pro is prepaid for 30 or 365 days and paid once by GCash. Nothing is charged automatically and there is no subscription to cancel. When your days end you go back to Free and keep your free features and saved progress. To renew, pay again any time: paying early adds the new days after your current end date.";

/** "Saves ₱798 compared with twelve 30-day passes", or nothing when the yearly price saves nothing. */
export function annualSavingsLine(prices: { monthly: number; annual: number }): string | null {
  const saved = prices.monthly * 12 - prices.annual;
  return saved > 0 ? `Saves ${pesos(saved)} compared with twelve 30-day passes` : null;
}

export function pesos(amount: number): string {
  return `₱${amount.toLocaleString("en-PH")}`;
}
