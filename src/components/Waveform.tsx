// Speech-activity visualisation. The Web Speech API doesn't expose audio levels, and opening a
// second microphone stream can conflict with recognition on Android, so the bars react to
// recognised-speech activity rather than raw volume. They are flat when the mic is off.

const BARS = 28;
const SHAPE = Array.from({ length: BARS }, (_, i) => 0.35 + 0.65 * Math.sin((i / (BARS - 1)) * Math.PI));

export function Waveform({ active, speaking }: { active: boolean; speaking: boolean }) {
  return (
    <div className={`wave ${active ? "on" : ""} ${speaking ? "speaking" : ""}`} aria-hidden="true">
      {SHAPE.map((h, i) => (
        <i key={i} style={{ ["--h" as string]: h.toFixed(2), ["--d" as string]: `${((i * 73) % 11) * -0.09}s` }} />
      ))}
    </div>
  );
}
