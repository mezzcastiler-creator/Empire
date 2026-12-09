import previewData from "./free-preview-data.json";

export interface LessonSection {
  heading: string;
  body: string;
  bullets?: string[];
}
export interface AcademyTool { name: string; purpose: string; access: string; }
export interface NicheStarterKit {
  tools: AcademyTool[];
  firstProject: string;
  portfolioProof: string;
  clientReadyChecklist: string[];
}
export interface AcademyLesson {
  id: string;
  title: string;
  minutes: number;
  goal: string;
  sections: LessonSection[];
  exercise: string;
  quiz: { question: string; options: string[]; answer: number; explanation: string };
  tools?: string[];
  setupSteps?: string[];
  deliverable?: string;
  qualityChecks?: string[];
  template?: { title: string; content: string };
}
export interface AcademyLessonPreview { id: string; title: string; minutes: number; }
export interface AcademyTrack {
  id: string;
  title: string;
  category: string;
  level: "Beginner" | "Intermediate";
  minutes: number;
  summary: string;
  outcome: string;
  skills: string[];
  lessons: AcademyLesson[];
  starterKit?: NicheStarterKit;
  totalLessons?: number;
  lessonOutline?: AcademyLessonPreview[];
}
export interface ToolkitItem {
  id: string;
  category: string;
  title: string;
  description: string;
  content: string;
}
export interface ToolkitPreview {
  id: string;
  category: string;
  title: string;
  description: string;
}
const data = previewData as {
  tracks: AcademyTrack[];
  tools: ToolkitItem[];
  toolOutline: ToolkitPreview[];
};

/** Public sample content only. Full paid lesson bodies are served by /api/academy-content after server-side membership verification. */
export const TRACKS: AcademyTrack[] = data.tracks;
export const TOOLKIT: ToolkitItem[] = data.tools;
export const TOOLKIT_OUTLINE: ToolkitPreview[] = data.toolOutline;
