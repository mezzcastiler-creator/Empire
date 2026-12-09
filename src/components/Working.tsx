export interface WorkItem {
  label: string;
  state: "waiting" | "active" | "done" | "failed";
}

export function Working({ title, subtitle, items }: { title: string; subtitle?: string; items: WorkItem[] }) {
  return (
    <main className="working fade-in" aria-live="polite">
      <div className="orbit" />
      <h2>{title}</h2>
      {subtitle && <p className="muted">{subtitle}</p>}
      <ul className="tasklist">
        {items.map((it) => (
          <li key={it.label} className={it.state}>
            <span className="dot" />
            {it.label}
          </li>
        ))}
      </ul>
    </main>
  );
}
