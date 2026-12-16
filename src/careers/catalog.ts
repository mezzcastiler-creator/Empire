// The career tools, described once. Kept apart from CareerTools.tsx so the home page can
// list them without loading the tools themselves (that screen is lazy-loaded).
import type { Icon } from "../components/ui";

export type ToolId =
  | "niche" | "skills" | "directory" | "portfolio" | "tracker" | "safety" | "messages" | "onboarding"
  | "dictionary" | "planner" | "notes" | "progress" | "downloads" | "mock" | "sprint" | "roadmap"
  | "simulator" | "taskhelp";

type IconName = Parameters<typeof Icon>[0]["name"];

export const TOOL_CATALOG: { id: ToolId; name: string; line: string; icon: IconName; group: string }[] = [
  { id: "roadmap", name: "First Client Roadmap", line: "Ten plain steps from zero to your first client talk.", icon: "compass", group: "Start" },
  { id: "niche", name: "Niche Finder", line: "Six questions to find the VA work that fits you.", icon: "compass", group: "Start" },
  { id: "skills", name: "Skills Assessment", line: "Rate 12 skills and see what to learn next.", icon: "chart", group: "Start" },
  { id: "planner", name: "Learning Planner", line: "A 30-day roadmap, one hour a day.", icon: "calendar", group: "Start" },
  { id: "directory", name: "Free Tools Directory", line: "The free apps clients expect you to know.", icon: "grid", group: "Learn" },
  { id: "dictionary", name: "VA Dictionary", line: "Plain-English meanings of words clients use.", icon: "book", group: "Learn" },
  { id: "taskhelp", name: "VA Task Help", line: "Paste a client task and get plain steps, in English and Tagalog.", icon: "info", group: "Learn" },
  { id: "simulator", name: "VA Work Simulator", line: "Real-looking client tasks, checked against a rubric.", icon: "briefcase", group: "Practise" },
  { id: "mock", name: "Mock Client Projects", line: "Fictional briefs with deliverables and a rubric.", icon: "briefcase", group: "Practise" },
  { id: "onboarding", name: "Onboarding Simulator", line: "Your first day with a fictional client.", icon: "play", group: "Practise" },
  { id: "messages", name: "Client Communication Studio", line: "Ready messages for updates, delays and more.", icon: "mail", group: "Practise" },
  { id: "portfolio", name: "Portfolio Builder", line: "Honest case studies you can export.", icon: "star", group: "Get hired" },
  { id: "tracker", name: "Application Tracker", line: "Every application, status and follow-up.", icon: "file", group: "Get hired" },
  { id: "safety", name: "Job Safety Center", line: "Check a job post for scam warning signs.", icon: "shield", group: "Get hired" },
  { id: "sprint", name: "First Client Sprint", line: "14 days of focused steps to land a client.", icon: "spark", group: "Get hired" },
  { id: "notes", name: "Bookmarks & Notes", line: "Saved lessons and your own notes.", icon: "bookmark", group: "Organise" },
  { id: "progress", name: "Progress Dashboard", line: "Everything you've done, in one view.", icon: "chart", group: "Organise" },
  { id: "downloads", name: "Download Center", line: "Templates and checklists as files.", icon: "download", group: "Organise" },
];
