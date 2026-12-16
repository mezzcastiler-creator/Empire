// My journey: one view of everything the person has done across the Academy, the career tools, the
// interview coach and their job goals, with a coaching estimate of their preparation and a short
// plan. It only reads what is already saved on this device; it adds no new copy of anyone's data.
//
// The readiness estimate counts preparation steps. It is not a test score and it does not predict
// whether anyone will be hired; the page says so next to the number.

import type { DebriefRecord } from "../coach/debrief";
import type { HistoryEntry } from "../coach/history";
import type { JobGoal } from "../goals/goals";
import type { ToolId } from "./catalog";
import { NICHE_QUESTIONS, SKILLS, SPRINT_14 } from "./data";
import { followUpsDue, scoreNiches, skillGaps, type Application, type CaseStudy } from "./logic";
import { SIM_TASKS, type SimSaved } from "./simulator";

export interface JourneyInput {
  niche: Record<number, number>;
  skills: Record<string, number>;
  lessons: number;
  plannerDays: number;
  sprintDone: number;
  portfolio: CaseStudy[];
  applications: Application[];
  mockStarted: number;
  simulator: Record<string, SimSaved>;
  history: HistoryEntry[];
  debriefs: DebriefRecord[];
  goals: JobGoal[];
  today: string;
}

export interface Pillar { id: "learn" | "build" | "practise" | "apply"; label: string; score: number; parts: { label: string; got: number; max: number; note: string }[] }

export interface JourneySnapshot { overall: number; band: string; pillars: Pillar[] }

const part = (label: string, got: number, max: number, note: string) => ({ label, got: Math.round(Math.max(0, Math.min(max, got))), max, note });
const ratio = (value: number, target: number) => Math.min(value, target) / target;
const SPRINT_TOTAL = SPRINT_14.reduce((sum, day) => sum + day.tasks.length, 0);

export const simPassed = (simulator: Record<string, SimSaved>) => SIM_TASKS.filter((task) => (simulator[task.id]?.score ?? 0) >= 80).length;
export const sentApplications = (apps: Application[]) => apps.filter((app) => app.status !== "Saved");

export function recentAverage(history: HistoryEntry[], count = 10): number | null {
  const recent = [...history].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, count);
  return recent.length ? Math.round(recent.reduce((sum, entry) => sum + entry.overall, 0) / recent.length) : null;
}

/** A coaching estimate of the preparation done so far, in four parts. Not a hiring prediction. */
export function journeySnapshot(input: JourneyInput): JourneySnapshot {
  const nicheDone = Object.keys(input.niche).length >= NICHE_QUESTIONS.length;
  const skillsRated = Object.keys(input.skills).length;
  const passed = simPassed(input.simulator);
  const average = recentAverage(input.history);
  const sent = sentApplications(input.applications).length;
  const goalsWithJob = input.goals.filter((goal) => goal.jobText.trim().length >= 80).length;
  const overdue = followUpsDue(input.applications, input.today).length;

  const pillars: Pillar[] = [
    { id: "learn", label: "Learn", score: 0, parts: [
      part("Niche Finder", nicheDone ? 20 : 0, 20, nicheDone ? "Done" : "Not finished"),
      part("Skills Assessment", ratio(skillsRated, SKILLS.length) * 20, 20, `${skillsRated} of ${SKILLS.length} skills rated`),
      part("Lessons completed", ratio(input.lessons, 10) * 40, 40, `${input.lessons} done`),
      part("30-day plan", ratio(input.plannerDays, 30) * 20, 20, `${input.plannerDays} of 30 days`),
    ] },
    { id: "build", label: "Build", score: 0, parts: [
      part("Portfolio case studies", ratio(input.portfolio.length, 3) * 40, 40, `${input.portfolio.length} saved`),
      part("Work Simulator tasks at 80% or more", ratio(passed, 3) * 40, 40, `${passed} of ${SIM_TASKS.length}`),
      part("Mock client projects started", ratio(input.mockStarted, 2) * 20, 20, `${input.mockStarted} started`),
    ] },
    { id: "practise", label: "Practise", score: 0, parts: [
      part("Interview answers", ratio(input.history.length, 10) * 40, 40, `${input.history.length} answered`),
      part("Recent answer quality", average === null ? 0 : (average / 100) * 40, 40, average === null ? "No scores yet" : `Average ${average}/100 (last 10)`),
      part("Interview reports", ratio(input.debriefs.length, 3) * 20, 20, `${input.debriefs.length} saved`),
    ] },
    { id: "apply", label: "Apply", score: 0, parts: [
      part("Job goal with a job post", goalsWithJob ? 25 : 0, 25, goalsWithJob ? `${goalsWithJob} goal${goalsWithJob === 1 ? "" : "s"}` : "None yet"),
      part("Applications sent", ratio(sent, 10) * 40, 40, `${sent} sent`),
      part("First Client Sprint", ratio(input.sprintDone, SPRINT_TOTAL) * 20, 20, `${input.sprintDone} of ${SPRINT_TOTAL} tasks`),
      part("Follow-ups on time", sent > 0 && overdue === 0 ? 15 : 0, 15, sent === 0 ? "No applications yet" : overdue ? `${overdue} overdue` : "Up to date"),
    ] },
  ];
  for (const pillar of pillars) pillar.score = Math.round((pillar.parts.reduce((sum, p) => sum + p.got, 0) / pillar.parts.reduce((sum, p) => sum + p.max, 0)) * 100);
  const overall = Math.round(pillars.reduce((sum, pillar) => sum + pillar.score, 0) / pillars.length);
  const band = overall >= 80 ? "Strong preparation" : overall >= 55 ? "Good progress" : overall >= 25 ? "Building up" : "Just started";
  return { overall, band, pillars };
}

export type JourneyGo =
  | { kind: "tool"; tool: ToolId }
  | { kind: "track"; track: string }
  | { kind: "coach"; tab: "practice" | "learn" | "progress" }
  | { kind: "goals"; goalId?: string };

export interface PlanStep { id: string; text: string; why: string; go: JourneyGo }

/** A short personal plan: the next few steps that matter most, from what is saved on this device. */
export function journeyPlan(input: JourneyInput, trackTitle: (id: string) => string = (id) => id): PlanStep[] {
  const steps: PlanStep[] = [];
  const nicheDone = Object.keys(input.niche).length >= NICHE_QUESTIONS.length;
  const skillsDone = Object.keys(input.skills).length >= SKILLS.length;
  const topTrack = nicheDone ? scoreNiches(input.niche)[0]?.trackId : undefined;

  if (!nicheDone) steps.push({ id: "niche", text: "Find the VA work that fits you.", why: "Six questions, about 3 minutes. Your plan uses the answer.", go: { kind: "tool", tool: "niche" } });
  if (!skillsDone) steps.push({ id: "skills", text: "Rate your 12 VA skills.", why: "So the plan can point you to the lessons you need first.", go: { kind: "tool", tool: "skills" } });
  if (input.lessons < 3) {
    const track = topTrack ?? "start-here-zero-to-va";
    steps.push({ id: "lessons", text: `Finish three lessons in ${trackTitle(track)}.`, why: topTrack ? "It's your best match from the Niche Finder." : "It's the free beginner path.", go: { kind: "track", track } });
  }
  if (skillsDone) {
    for (const gap of skillGaps(input.skills).slice(0, 2)) {
      steps.push({ id: `gap-${gap.id}`, text: `Learn ${gap.label.toLowerCase()}.`, why: `You rated it low. ${trackTitle(gap.track)} covers it.`, go: { kind: "track", track: gap.track } });
    }
  }
  if (simPassed(input.simulator) < 2) {
    const untried = SIM_TASKS.filter((task) => (input.simulator[task.id]?.score ?? 0) < 80);
    const task = untried.find((t) => t.track === topTrack) ?? untried[0];
    if (task) steps.push({ id: "simulator", text: `Do the practice task "${task.title}".`, why: `About ${task.minutes} minutes, checked against a client's rubric.`, go: { kind: "tool", tool: "simulator" } });
  }
  if (input.portfolio.length < 2) steps.push({ id: "portfolio", text: "Add two labelled practice projects to your portfolio.", why: "Clients hire people who can show the work.", go: { kind: "tool", tool: "portfolio" } });
  if (input.history.length < 5) steps.push({ id: "answers", text: "Answer five interview questions out loud.", why: "Practising aloud is what makes the real call feel easier.", go: { kind: "coach", tab: "practice" } });
  const latest = [...input.debriefs].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
  if (latest) steps.push({ id: "next-session", text: latest.nextSession.text, why: `From your last interview report (${latest.overall}/100).`, go: { kind: "coach", tab: "practice" } });
  if (!input.goals.length) steps.push({ id: "goal", text: "Add a job goal for a job you want.", why: "You'll get questions, skills and a checklist for that one job.", go: { kind: "goals" } });
  const overdue = followUpsDue(input.applications, input.today).length;
  if (overdue) steps.push({ id: "follow-up", text: `Follow up on ${overdue} application${overdue === 1 ? "" : "s"}.`, why: "A polite follow-up is often what gets a reply.", go: { kind: "tool", tool: "tracker" } });
  else if (input.goals.length && sentApplications(input.applications).length < 5) steps.push({ id: "apply", text: "Send and track five careful applications.", why: "Tailor each one to the job post, then log it in the tracker.", go: { kind: "tool", tool: "tracker" } });
  if (!steps.length) steps.push({ id: "keep", text: "Do one full mock interview for your top job goal.", why: "You've covered the basics; keep your answers sharp.", go: { kind: "goals" } });
  return steps.slice(0, 5);
}
