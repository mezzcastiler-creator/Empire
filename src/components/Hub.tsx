import type { ExtractResult } from "../../shared/types";
import { Orb } from "./Orb";
import { Icon } from "./ui";

interface Props {
  profile: ExtractResult;
  onLive: () => void;
  onPractice: () => void;
  onPrep: () => void;
  onEdit: () => void;
  onMicTest: () => void;
  onAcademy: () => void;
}

export function Hub({ profile, onLive, onPractice, onPrep, onEdit, onMicTest, onAcademy }: Props) {
  const j = profile.job;
  return (
    <main>
      <header className="hub-hero">
        <Orb state="answering" size="md" />
        <div>
          <p className="eyebrow" style={{ marginBottom: 6 }}>Step 4 of 4 · Your interview</p>
          <h2>
            Your companion is <em>ready.</em>
          </h2>
          <p className="muted" style={{ margin: "8px 0 0" }}>
            {j.title !== "Not stated" ? (
              <>
                Prepared for <b>{j.title}</b>
                {j.company !== "Not stated" ? <> at <b>{j.company}</b></> : null}.
              </>
            ) : (
              "Prepared from your reviewed profile."
            )}
          </p>
        </div>
      </header>
      <div className="profile-chip" aria-label="Profile summary">
        {profile.candidate.headline && <span>{profile.candidate.headline}</span>}
        <span>
          {profile.candidate.experience.length} {profile.candidate.experience.length === 1 ? "role" : "roles"}
        </span>
        {profile.candidate.skills.slice(0, 3).map((k) => (
          <span key={k}>{k}</span>
        ))}
      </div>

      <div className="hub-actions">
        <button className="action-card primary" onClick={onLive}>
          <span className="ic"><Icon name="mic" size={22} /></span>
          <span>
            <strong>Start Live Interview Copilot</strong>
            <span className="sub">Listen for questions and get short answers in real time</span>
          </span>
          <Icon name="arrow" />
        </button>
        <button className="action-card" onClick={onMicTest}>
          <span className="ic"><Icon name="volume" size={20} /></span>
          <span>
            <strong>Test my microphone</strong>
            <span className="sub">Check recognition, question detection and AI response time before the interview</span>
          </span>
          <Icon name="arrow" />
        </button>
        <button className="action-card" onClick={onPractice}>
          <span className="ic"><Icon name="play" size={20} /></span>
          <span>
            <strong>Practise with a simulated interviewer</strong>
            <span className="sub">Hear likely questions read aloud and see your suggested answers</span>
          </span>
          <Icon name="arrow" />
        </button>
        <button className="action-card" onClick={onPrep}>
          <span className="ic"><Icon name="book" size={20} /></span>
          <span>
            <strong>Interview Preparation</strong>
            <span className="sub">Role fit, gaps, recruiter view, likely questions with STAR answers</span>
          </span>
          <Icon name="arrow" />
        </button>
        <button className="action-card academy-action" onClick={onAcademy}>
          <span className="ic"><Icon name="spark" size={20} /></span>
          <span>
            <strong>VA Academy & Skills Library</strong>
            <span className="sub">Explore 18 VA specialisations, 36 lessons, real-world practice labs, interview drills, video classes, and client-ready templates</span>
          </span>
          <Icon name="arrow" />
        </button>
      </div>

      <div style={{ marginTop: 22 }}>
        <button className="btn btn-text" onClick={onEdit}>
          Edit profile details
        </button>
      </div>
    </main>
  );
}
