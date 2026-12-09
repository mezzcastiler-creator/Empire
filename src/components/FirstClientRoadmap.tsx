import { useState } from "react";
import { ROADMAP, ROADMAP_TASKS, type RoadmapLink } from "../careers/roadmap";
import { KEYS, useStored } from "../careers/storage";
import type { ToolId } from "../careers/catalog";
import { useTaglish } from "../lib/lang";
import { CopyButton, Icon } from "./ui";

// Ten plain steps, one open at a time, with a progress bar saved on this device. Written so that a
// complete beginner can follow it without knowing any VA words first.

export function FirstClientRoadmap({ onOpenTool, onMicTest, onAcademy, onDemo }: {
  onOpenTool: (id: ToolId) => void;
  onMicTest: () => void;
  onAcademy: () => void;
  onDemo: () => void;
}) {
  const [done, setDone] = useStored<Record<string, boolean>>(KEYS.roadmap, {});
  const [taglish, setTaglish] = useTaglish();
  const count = Object.values(done).filter(Boolean).length;
  const firstOpen = ROADMAP.findIndex((step) => step.todo.some((_, i) => !done[`${step.id}-${i}`]));
  const [open, setOpen] = useState(firstOpen === -1 ? 0 : firstOpen);

  const go = (to: RoadmapLink) => {
    if (to === "mic") onMicTest();
    else if (to === "academy") onAcademy();
    else if (to === "demo") onDemo();
    else onOpenTool(to);
  };

  return (
    <section className="tools-panel roadmap">
      <div className="roadmap-intro">
        <p>Follow these ten steps in order. Each one is small. Tick the boxes as you go; your progress stays on this device.</p>
        {taglish && <p className="roadmap-tl" lang="tl">Sundan mo lang ang sampung hakbang na ito, isa-isa. Hindi kailangan ng experience.</p>}
        <div className="roadmap-meta">
          <div className="tools-meter" role="progressbar" aria-label="Roadmap progress" aria-valuemin={0} aria-valuemax={ROADMAP_TASKS} aria-valuenow={count}><span style={{ width: `${(count / ROADMAP_TASKS) * 100}%` }} /></div>
          <b>{count}/{ROADMAP_TASKS}</b>
          <button className="roadmap-lang" aria-pressed={taglish} onClick={() => setTaglish(!taglish)}><Icon name="globe" size={14} /> Taglish {taglish ? "on" : "off"}</button>
        </div>
      </div>

      <ol className="roadmap-list">
        {ROADMAP.map((step, index) => {
          const ticks = step.todo.map((_, i) => Boolean(done[`${step.id}-${i}`]));
          const complete = ticks.every(Boolean);
          const isOpen = open === index;
          return (
            <li key={step.id} className={`roadmap-step${complete ? " is-done" : ""}${isOpen ? " is-open" : ""}`}>
              <button className="roadmap-head" aria-expanded={isOpen} aria-controls={`rm-${step.id}`} onClick={() => setOpen(isOpen ? -1 : index)}>
                <span className="roadmap-n" aria-hidden="true">{complete ? <Icon name="check" size={15} /> : index + 1}</span>
                <span className="roadmap-title"><small>Step {index + 1} of {ROADMAP.length}{complete ? " · done" : ""}</small><b>{step.title}</b></span>
                <Icon name="chev" size={18} className="roadmap-chev" />
              </button>
              {isOpen && (
                <div className="roadmap-body" id={`rm-${step.id}`}>
                  <p className="roadmap-why">{step.why}</p>
                  {taglish && <p className="roadmap-tl" lang="tl">{step.tl}</p>}
                  <ul className="roadmap-todo">
                    {step.todo.map((item, i) => (
                      <li key={item}>
                        <label>
                          <input type="checkbox" checked={ticks[i]} onChange={(event) => setDone((current) => ({ ...current, [`${step.id}-${i}`]: event.target.checked }))} />
                          <span>{item}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                  {step.script && (
                    <div className="roadmap-script">
                      <div className="roadmap-script-head"><b>{step.script.label}</b><CopyButton text={step.script.text} label="Copy" /></div>
                      <p>{step.script.text}</p>
                      <small>Replace the words in [brackets] with your own details.</small>
                    </div>
                  )}
                  {step.tip && <p className="roadmap-tip"><Icon name="info" size={14} /> {step.tip}</p>}
                  <div className="roadmap-actions">
                    {step.links.map((link) => <button key={link.to} className="btn btn-ghost btn-sm" onClick={() => go(link.to)}>{link.label} <Icon name="arrow" size={14} /></button>)}
                    {index < ROADMAP.length - 1 && <button className="btn btn-primary btn-sm" onClick={() => setOpen(index + 1)}>Next step <Icon name="arrow" size={14} /></button>}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <p className="tools-muted">This roadmap gives you a clear plan, not a guarantee. Every client decides for themselves; keep improving your samples and keep applying.</p>
    </section>
  );
}
