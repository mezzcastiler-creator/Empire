// Keeps a score summary of each practice answer in the member's own account (Supabase table
// interview_sessions, protected by row-level security). The answer text is NOT sent here.

import { supabaseDataApi, type AuthSession } from "../lib/auth";
import type { Difficulty, QuestionType, ScoreKey } from "../../shared/coach";
import type { HistoryEntry } from "./history";

interface Row {
  client_id: string;
  role: string;
  question_type: QuestionType;
  difficulty: Difficulty;
  question: string;
  overall_score: number;
  scores: Record<ScoreKey, number>;
  top_tip: string | null;
  source: "ai" | "quick-check";
  created_at: string;
}

export function toRow(entry: HistoryEntry): Omit<Row, "created_at"> {
  return {
    client_id: entry.id,
    role: entry.role.slice(0, 60),
    question_type: entry.type,
    difficulty: entry.difficulty,
    question: entry.question.slice(0, 400),
    overall_score: Math.max(0, Math.min(100, Math.round(entry.overall))),
    scores: entry.scores,
    top_tip: entry.topTip ? entry.topTip.slice(0, 400) : null,
    source: entry.source,
  };
}

export function fromRow(row: Row): HistoryEntry {
  return {
    id: row.client_id,
    at: row.created_at,
    role: row.role,
    type: row.question_type,
    difficulty: row.difficulty,
    question: row.question,
    answer: "",
    overall: row.overall_score,
    scores: row.scores,
    topTip: row.top_tip ?? "",
    source: row.source,
    synced: true,
  };
}

/** Saves one summary. Duplicates (same device id) are ignored, so retrying is safe. */
export async function saveToAccount(session: AuthSession | null, entry: HistoryEntry): Promise<boolean> {
  const api = supabaseDataApi(session);
  if (!api) return false;
  try {
    const response = await fetch(`${api.url}/interview_sessions?on_conflict=user_id,client_id`, {
      method: "POST",
      headers: { ...api.headers, Prefer: "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify(toRow(entry)),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/** The member's last 100 summaries, newest first. Null when not signed in or not reachable. */
export async function loadFromAccount(session: AuthSession | null): Promise<HistoryEntry[] | null> {
  const api = supabaseDataApi(session);
  if (!api) return null;
  try {
    const query = "select=client_id,role,question_type,difficulty,question,overall_score,scores,top_tip,source,created_at&order=created_at.desc&limit=100";
    const response = await fetch(`${api.url}/interview_sessions?${query}`, { headers: api.headers });
    if (!response.ok) return null;
    const rows = (await response.json()) as Row[];
    return Array.isArray(rows) ? rows.map(fromRow) : null;
  } catch {
    return null;
  }
}

/** Deletes every summary in the member's account (their own rows only, by row-level security). */
export async function clearAccountHistory(session: AuthSession | null): Promise<boolean> {
  const api = supabaseDataApi(session);
  if (!api || !session) return false;
  try {
    const response = await fetch(`${api.url}/interview_sessions?user_id=eq.${encodeURIComponent(session.user.id)}`, { method: "DELETE", headers: api.headers });
    return response.ok;
  } catch {
    return false;
  }
}

/** Deletes one summary from the member's account (their own row only, by row-level security). */
export async function deleteAccountEntry(session: AuthSession | null, id: string): Promise<boolean> {
  const api = supabaseDataApi(session);
  if (!api || !session || !/^[A-Za-z0-9_-]{8,64}$/.test(id)) return false;
  try {
    const response = await fetch(`${api.url}/interview_sessions?user_id=eq.${encodeURIComponent(session.user.id)}&client_id=eq.${encodeURIComponent(id)}`, { method: "DELETE", headers: api.headers });
    return response.ok;
  } catch {
    return false;
  }
}
