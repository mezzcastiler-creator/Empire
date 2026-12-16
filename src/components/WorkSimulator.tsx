import { useState } from "react";
import { TRACKS } from "../academy/catalog";
import type { ToolId } from "../careers/catalog";
import type { CaseStudy } from "../careers/logic";
import { SIM_KEY, SIM_TASKS, checkSubmission, type SimSaved, type SimTask } from "../careers/simulator";
import { KEYS, readStored, uid, useStored, writeStored } from "../careers/storage";
import { CopyButton, Icon } from "./ui";
import "../careers/practice.css";

const trackTitle = (id: string) => TRACKS.find((track) => track.id === id)?.title ?? id;
const MAX_CHARS = 6000;

/** The title a simulator task gets in the portfolio, so adding it twice is noticed. */
export const simPortfolioTitle = (task: SimTask) => `Practice: ${task.title}`;

export function WorkSimulator({ onOpenTrack, onOpenTool }: { onOpenTrack: (trackId: string) => void; onOpenTool: (id: ToolId) => void }) {
  const [saved, setSaved] = useStored<Record<string, SimSaved>>(SIM_KEY, {});
  const [open, setOpen] = useState<string | null>(null);
  const done = SIM_TASKS.filter((task) => saved[task.id]).length;

  return <section className="tools-panel">
    <p className="tools-fictional">FICTIONAL CLIENTS · Every business, person and order here is made up for practice.</p>
    <p className="tools-muted">Pick a task, read the client's brief, do the work in the box and check it. The check uses simple rules on this device, not AI: a full score means the parts a client expects are there, not that the work is perfect. Your answers stay on this device.</p>
    <div className="tools-row tools-planner-head"><div className="tools-meter" aria-label={`${done} of ${SIM_TASKS.length} tasks tried`}><span style={{ width: `${(done / SIM_TASKS.length) * 100}%` }} /></div><b>{done}/{SIM_TASKS.length}</b></div>
    <div className="tools-mock-list">{SIM_TASKS.map((task) => {
      const isOpen = open === task.id;
      const record = saved[task.id];
      return <article key={task.id} className={`tools-mock${isOpen ? " is-open" : ""}`}>
        <button className="tools-mock-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : task.id)}>
          <span><small>{task.niche} · {task.level} · about {task.minutes} min</small><b>{task.title}</b></span>
          <span className="tools-mock-count">{record ? `${record.score}%` : "New"}</span>
        </button>
        {isOpen && <SimTaskBody
          task={task}
          record={record}
          onSave={(next) => setSaved((current) => ({ ...current, [task.id]: next }))}
          onClear={() => setSaved((current) => { const copy = { ...current }; delete copy[task.id]; return copy; })}
          onOpenTrack={onOpenTrack}
          onOpenTool={onOpenTool}
        />}
      </article>;
    })}</div>
  </section>;
}

function SimTaskBody({ task, record, onSave, onClear, onOpenTrack, onOpenTool }: {
  task: SimTask;
  record?: SimSaved;
  onSave: (record: SimSaved) => void;
  onClear: () => void;
  onOpenTrack: (trackId: string) => void;
  onOpenTool: (id: ToolId) => void;
}) {
  const [text, setText] = useState(record?.text ?? "");
  const [checked, setChecked] = useState(Boolean(record));
  const [added, setAdded] = useState(() => readStored<CaseStudy[]>(KEYS.portfolio, []).some((item) => item.title === simPortfolioTitle(task)));
  const result = checked ? checkSubmission(task, text) : null;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  function check() {
    const next = checkSubmission(task, text);
    setChecked(true);
    onSave({ text, at: new Date().toISOString(), score: next.score, passed: next.passed });
  }

  function clear() {
    if (!window.confirm("Clear your answer for this task? This can't be undone.")) return;
    setText("");
    setChecked(false);
    onClear();
  }

  function addToPortfolio() {
    const list = readStored<CaseStudy[]>(KEYS.portfolio, []);
    if (list.some((item) => item.title === simPortfolioTitle(task))) { setAdded(true); return; }
    const entry: CaseStudy = {
      id: uid(),
      title: simPortfolioTitle(task),
      practice: true,
      niche: task.niche,
      brief: `A fictional client asked: ${task.brief.replace(/\s*—.*$/, "")}`,
      process: task.instructions.join(" "),
      tools: "",
      deliverable: task.output,
      link: "",
    };
    writeStored(KEYS.portfolio, [...list, entry]);
    setAdded(true);
  }

  return <div className="tools-mock-body sim-body">
    <div className="sim-brief">
      <h4>The client's message</h4>
      <blockquote>{task.brief}</blockquote>
      {task.material && <><h4>What they sent you</h4><pre className="sim-material">{task.material}</pre></>}
    </div>
    <div className="sim-grid">
      <div><h4>Instructions</h4><ol>{task.instructions.map((step) => <li key={step}>{step}</li>)}</ol></div>
      <div>
        <h4>What to hand in</h4><p>{task.output}</p>
        <h4>Time</h4><p>About {task.minutes} minutes.</p>
        <h4>Resources</h4>
        <div className="tools-row">{task.resources.map((resource) => <button key={resource.label} className="btn btn-ghost btn-sm" onClick={() => resource.track ? onOpenTrack(resource.track) : resource.tool ? onOpenTool(resource.tool) : undefined}>{resource.label} <Icon name="arrow" size={14} /></button>)}</div>
      </div>
    </div>
    <label className="sim-answer">
      <span>Your work</span>
      <textarea rows={10} value={text} maxLength={MAX_CHARS} onChange={(event) => { setText(event.target.value); setChecked(false); }} placeholder="Write your answer here, as you would send it to the client." />
      <small className="tools-muted">{words} words · {text.length.toLocaleString()}/{MAX_CHARS.toLocaleString()} characters</small>
    </label>
    <div className="tools-row">
      <button className="btn btn-primary" onClick={check} disabled={!text.trim()}>Check my work</button>
      {record && <button className="btn btn-text btn-sm" onClick={clear}><Icon name="trash" size={14} /> Clear my answer</button>}
    </div>

    {result && <div className="tools-result sim-result" role="status">
      <div className="sim-score"><b>{result.score}%</b><span>{result.passed.length} of {result.total} checks met</span></div>
      <div className="tools-meter" aria-hidden="true"><span style={{ width: `${result.score}%` }} /></div>
      {result.lengthNote && <p className="tools-warn">{result.lengthNote}</p>}
      <ul className="sim-rubric">{task.rubric.map((item) => {
        const ok = result.passed.includes(item.id);
        return <li key={item.id} className={ok ? "is-ok" : "is-miss"}>
          <Icon name={ok ? "check" : "alert"} size={16} />
          <span><b>{item.label}</b>{!ok && <small>{item.tip}</small>}</span>
        </li>;
      })}</ul>
      <p className="tools-muted">Simple rules on your device check that each part is there. They can't judge tone or facts the way a client would, so read the sample and compare.</p>
      <details className="sim-sample">
        <summary>Show a sample answer</summary>
        <pre>{task.sample}</pre>
        <CopyButton text={task.sample} label="Copy the sample" />
      </details>
      <div className="sim-next">
        <h4>Recommended next</h4>
        <div className="tools-row">
          <button className="btn btn-ghost btn-sm" onClick={() => onOpenTrack(task.track)}>{trackTitle(task.track)} <Icon name="arrow" size={14} /></button>
          {result.score >= 80
            ? (added
              ? <span className="tools-muted" role="status"><Icon name="check" size={14} /> In your portfolio as a practice project</span>
              : <button className="btn btn-ghost btn-sm" onClick={addToPortfolio}><Icon name="plus" size={14} /> Add to my portfolio (labelled as practice)</button>)
            : <span className="tools-muted">Reach 80% to add this to your portfolio as a practice project.</span>}
        </div>
      </div>
    </div>}
  </div>;
}
