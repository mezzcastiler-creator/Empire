import type { ExtractResult } from "../../shared/types";

/**
 * Fictional experienced-candidate profile used only to exercise the claim verifier.
 * The live demo uses the beginner profile in shared/demo-profile.ts; these engine tests need
 * a profile with figures, dates and organisation names so invented ones can be detected.
 *
 * Source lines produced by profileSources():
 *  S1 headline · S2 summary · S3 role line · S4–S7 highlights · S8 skills
 *  S9 education · S10 certification · S11 achievement
 */
export const COMMUNITY_PROFILE: ExtractResult = {
  candidate: {
    headline: "Community Manager · Web3 and online communities",
    summary: "Community manager for online and Web3 projects, focused on moderation, member support and reporting.",
    experience: [
      {
        role: "Community Manager",
        organization: "Harborlight Labs (fictional)",
        period: "2021–2024",
        highlights: [
          "Managed Telegram and Discord communities of about 12,000 members",
          "Trained six volunteer moderators",
          "Wrote weekly community updates and announcements",
          "Prepared weekly engagement reports for the marketing lead",
        ],
      },
    ],
    skills: ["Discord moderation", "Telegram", "Community engagement", "Content scheduling", "Google Sheets"],
    education: ["BA Communication"],
    certifications: ["Community moderation training"],
    projects: [],
    achievements: ["Moderation experience across three community launches"],
  },
  job: {
    company: "Lumora Protocol (fictional)",
    title: "Community Lead",
    location: "Remote",
    responsibilities: ["Grow and moderate the Discord community", "Report weekly engagement metrics"],
    qualifications: ["Two years of community management"],
    requiredSkills: ["Discord", "SQL", "Community analytics"],
    niceToHave: ["Mixpanel"],
  },
  sourceNotes: [],
};
