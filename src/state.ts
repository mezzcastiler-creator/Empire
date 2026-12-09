// In-memory session state. Nothing here is written to storage: closing the tab clears it.

import type { Language } from "../shared/types";

export type LinkStatus = "idle" | "loading" | "ok" | "failed";

export interface ResumeDraft {
  text: string;
  fileName?: string;
  source: "file" | "paste";
  truncated?: boolean;
}

export interface JobDraft {
  mode: "link" | "paste";
  url: string;
  text: string;
  title?: string;
  status: LinkStatus;
  message?: string;
  structured?: boolean;
}

export type ExtraKind = "Portfolio" | "Website" | "LinkedIn";

export interface ExtraDraft {
  id: string;
  kind: ExtraKind;
  url: string;
  text: string;
  status: LinkStatus;
  message?: string;
}

export interface Draft {
  resume: ResumeDraft | null;
  job: JobDraft;
  extras: ExtraDraft[];
  note: string;
  name: string;
  language: Language;
  consent: boolean;
}

export const initialDraft = (): Draft => ({
  resume: null,
  job: { mode: "link", url: "", text: "", status: "idle" },
  extras: [],
  note: "",
  name: "",
  language: "english",
  consent: false,
});

export type View = "landing" | "resume" | "role" | "review" | "extracting" | "profile" | "results";
