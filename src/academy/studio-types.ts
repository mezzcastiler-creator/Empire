// Shapes shared by the public samples (src/academy/studio-samples.*) and the full Pro
// content that only /api/academy-content returns after a server-side membership check.

export interface PracticeScenario {
  title: string;
  category: string;
  brief: string;
  question: string;
  options: string[];
  answer: number;
  feedback: string;
}

export interface InterviewQuestion {
  q: string;
  why: string;
  structure: string;
  signals: string[];
  avoid: string;
}

export interface InterviewGroup {
  id: string;
  label: string;
  questions: InterviewQuestion[];
}

/** A practice brief from a made-up business. Always shown with the FICTIONAL label. */
export interface MockProject {
  id: string;
  niche: string;
  title: string;
  client: string;
  level: "Beginner" | "Intermediate";
  hours: string;
  brief: string;
  materials: string[];
  deliverables: string[];
  rubric: string[];
  stretch: string;
}

export interface GuidePart {
  n: number;
  title: string;
  body: string;
  bullets?: string[];
  /** Optional block for scripts, templates or storyboards. */
  block?: { label: string; text: string };
}

export interface NicheGuide {
  id: string;
  trackId: string;
  title: string;
  summary: string;
  outline: string[];
  parts: GuidePart[];
}

export interface StudioContent {
  scenarios: PracticeScenario[];
  interviewGroups: InterviewGroup[];
  mockProjects: MockProject[];
  guides: NicheGuide[];
}

/** The 15 parts every full niche guide follows, in order. */
export const GUIDE_FORMAT = [
  "What this job is, in plain English",
  "Who hires for it and why",
  "Everyday tasks",
  "Skills you need (and what you don't)",
  "Free tools and setup",
  "Step-by-step beginner workflow",
  "Worked example with a fictional client",
  "Quality checklist",
  "Common beginner mistakes",
  "Practice exercise",
  "Portfolio proof to create",
  "Pricing and scope for beginners",
  "Client message scripts",
  "Interview questions you may hear",
  "Video lesson script and storyboard",
] as const;
