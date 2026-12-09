// SERVER ONLY. The full Pro studio set: free samples plus the locked items.

import type { InterviewGroup, PracticeScenario, StudioContent } from "../../../src/academy/studio-types";
import { FREE_STUDIO } from "../../../src/academy/studio-samples";
import locked from "./locked-practice.json";
import { GRAPHIC_DESIGN_GUIDE_FULL } from "./graphicDesignGuide";
import { LOCKED_MOCK_PROJECTS } from "./mockProjects";

const lockedPractice = locked as { scenarios: PracticeScenario[]; interviewGroups: InterviewGroup[] };

export const FULL_STUDIO: StudioContent = {
  scenarios: [...FREE_STUDIO.scenarios, ...lockedPractice.scenarios],
  interviewGroups: [...FREE_STUDIO.interviewGroups, ...lockedPractice.interviewGroups],
  mockProjects: [...FREE_STUDIO.mockProjects, ...LOCKED_MOCK_PROJECTS],
  guides: [GRAPHIC_DESIGN_GUIDE_FULL],
};
