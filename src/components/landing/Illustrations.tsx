// Original inline illustrations for the home page. Generic people and objects, drawn here, so the
// page needs no stock photos and no outside image host. Decorative: every one is aria-hidden.

import type { CSSProperties } from "react";

type P = { className?: string; style?: CSSProperties };

/** The interviewer on the call, in a soft lilac room: Jordan (glasses) or Maya (long hair, earrings). */
export function InterviewerArt({ className, style, who = "jordan" }: P & { who?: "maya" | "jordan" }) {
  const maya = who === "maya";
  const id = maya ? "im" : "ia";
  return (
    <svg className={className} style={style} viewBox="0 0 240 180" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3a3478" /><stop offset="1" stopColor="#1e1c44" /></linearGradient>
        <radialGradient id={`${id}-light`} cx="0.78" cy="0.12" r="0.7"><stop offset="0" stopColor="#bba5ff" stopOpacity=".55" /><stop offset="1" stopColor="#bba5ff" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
          {maya ? <><stop offset="0" stopColor="#e9a8d7" /><stop offset="1" stopColor="#b26fb0" /></> : <><stop offset="0" stopColor="#8be3e5" /><stop offset="1" stopColor="#4fa9b8" /></>}
        </linearGradient>
      </defs>
      <rect width="240" height="180" fill={`url(#${id}-bg)`} />
      <rect width="240" height="180" fill={`url(#${id}-light)`} />
      {/* shelf and plant */}
      <rect x="22" y="44" width="62" height="4" rx="2" fill="#bba5ff" opacity=".35" />
      <rect x="28" y="26" width="10" height="18" rx="2" fill="#e9a8d7" opacity=".7" />
      <rect x="41" y="30" width="8" height="14" rx="2" fill="#e5c77b" opacity=".7" />
      <path d="M196 60c-8-14-2-26 6-30-1 10 4 16 2 30z" fill="#8be3e5" opacity=".55" />
      <path d="M200 62c4-16 16-20 22-18-6 8-8 14-18 20z" fill="#8be3e5" opacity=".4" />
      <rect x="192" y="60" width="18" height="16" rx="4" fill="#fbfaff" opacity=".25" />
      {/* hair behind the shoulders (Maya) */}
      {maya && <path d="M88 84c-4-30 12-46 32-46s36 16 32 46c4 18 2 34-4 46H92c-6-12-8-28-4-46z" fill="#2a2140" />}
      {/* body */}
      <path d="M62 180c4-36 28-54 58-54s54 18 58 54z" fill={`url(#${id}-top)`} />
      <path d={maya ? "M106 128c4 10 24 10 28 0" : "M104 128l16 22 16-22"} fill={maya ? "none" : "#fbfaff"} stroke={maya ? "#fbfaff" : "none"} strokeWidth="3" opacity=".9" />
      {/* neck and head */}
      <rect x="110" y="104" width="20" height="26" rx="9" fill={maya ? "#b87d5c" : "#c98f6b"} />
      <ellipse cx="120" cy="84" rx="27" ry="31" fill={maya ? "#c98f6b" : "#d9a07a"} />
      {/* hair */}
      {maya
        ? <path d="M92 86c-2-28 12-42 28-42 18 0 32 12 30 40-8-14-20-22-34-22-10 4-18 12-24 24z" fill="#2a2140" />
        : <path d="M92 82c-2-26 14-40 30-40 18 0 32 12 30 38-6-12-16-20-30-20-14 0-24 8-30 22z" fill="#2a2140" />}
      {maya ? (
        <>
          {/* eyes and earrings */}
          <circle cx="109" cy="86" r="2.6" fill="#24234b" />
          <circle cx="131" cy="86" r="2.6" fill="#24234b" />
          <circle cx="93" cy="96" r="3" fill="#e5c77b" />
          <circle cx="147" cy="96" r="3" fill="#e5c77b" />
        </>
      ) : (
        <g fill="none" stroke="#24234b" strokeWidth="2.4">
          <rect x="100" y="80" width="16" height="12" rx="5" />
          <rect x="124" y="80" width="16" height="12" rx="5" />
          <path d="M116 85h8" />
        </g>
      )}
      {/* smile */}
      <path className="ia-mouth" d="M112 101c4 4 12 4 16 0" fill="none" stroke="#7a3f3a" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="103" cy="98" r="4" fill="#e9a8d7" opacity=".45" />
      <circle cx="137" cy="98" r="4" fill="#e9a8d7" opacity=".45" />
    </svg>
  );
}

/** "You" on the call: a VA with a headset at a tidy home desk. */
export function YouArt({ className, style }: P) {
  return (
    <svg className={className} style={style} viewBox="0 0 240 180" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="ya-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f3e9ff" /><stop offset="1" stopColor="#dcd2ff" /></linearGradient>
        <radialGradient id="ya-light" cx="0.15" cy="0.1" r="0.7"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <linearGradient id="ya-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7654e8" /><stop offset="1" stopColor="#5030b5" /></linearGradient>
      </defs>
      <rect width="240" height="180" fill="url(#ya-bg)" />
      <rect width="240" height="180" fill="url(#ya-light)" />
      {/* window and lamp */}
      <rect x="160" y="22" width="54" height="44" rx="6" fill="#fff" opacity=".7" />
      <path d="M187 22v44M160 44h54" stroke="#cfc4ff" strokeWidth="2" />
      <path d="M30 70l14-26h12l14 26z" fill="#e5c77b" opacity=".8" />
      <rect x="47" y="70" width="6" height="22" fill="#a8812f" opacity=".5" />
      {/* body */}
      <path d="M58 180c4-38 30-56 62-56s58 18 62 56z" fill="url(#ya-top)" />
      <path d="M106 126c4 8 24 8 28 0" fill="none" stroke="#bba5ff" strokeWidth="3" />
      {/* neck and head */}
      <rect x="110" y="102" width="20" height="26" rx="9" fill="#a8704f" />
      <ellipse cx="120" cy="82" rx="26" ry="30" fill="#b97d5a" />
      {/* hair, long and tied back */}
      <path d="M93 84c-4-30 12-44 28-44 20 0 32 16 28 42-4-14-12-22-28-24-12 2-22 10-28 26z" fill="#1d1630" />
      <path d="M146 70c10 6 12 26 4 40-2-14-4-26-4-40z" fill="#1d1630" />
      {/* headset */}
      <path d="M92 84c0-22 12-36 28-36s28 14 28 36" fill="none" stroke="#24234b" strokeWidth="4" strokeLinecap="round" />
      <rect x="86" y="78" width="10" height="18" rx="5" fill="#24234b" />
      <rect x="144" y="78" width="10" height="18" rx="5" fill="#24234b" />
      <path d="M92 94c2 12 10 16 20 16" fill="none" stroke="#24234b" strokeWidth="3" strokeLinecap="round" />
      <circle cx="114" cy="110" r="3.5" fill="#24234b" />
      {/* face */}
      <circle cx="110" cy="84" r="2.6" fill="#24234b" />
      <circle cx="132" cy="84" r="2.6" fill="#24234b" />
      <path className="ya-mouth" d="M114 97c3 3 9 3 12 0" fill="none" stroke="#6b2f2b" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/** Four small scenes for "what a VA does". Each is one object, drawn in the page's jewel tones. */
export function JobArt({ kind }: { kind: "email" | "social" | "calendar" | "store" }) {
  if (kind === "email") {
    return (
      <svg viewBox="0 0 160 110" aria-hidden="true" focusable="false">
        <rect x="18" y="20" width="124" height="78" rx="12" fill="#fff" stroke="#cfc4ff" strokeWidth="2" />
        <path d="M22 26l58 40 58-40" fill="none" stroke="#7654e8" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="132" cy="22" r="14" fill="#2b8f99" />
        <path d="M125 22l5 5 9-10" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="34" y="78" width="40" height="5" rx="2.5" fill="#e9a8d7" />
        <rect x="34" y="87" width="26" height="5" rx="2.5" fill="#cfc4ff" />
      </svg>
    );
  }
  if (kind === "social") {
    return (
      <svg viewBox="0 0 160 110" aria-hidden="true" focusable="false">
        <rect x="46" y="8" width="68" height="96" rx="12" fill="#24234b" />
        <rect x="52" y="18" width="56" height="56" rx="8" fill="url(#ja-soc)" />
        <defs><linearGradient id="ja-soc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e9a8d7" /><stop offset="1" stopColor="#7654e8" /></linearGradient></defs>
        <circle cx="80" cy="42" r="12" fill="#fff" opacity=".9" />
        <path d="M80 50c-6-5-10-8-10-12a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 4-4 7-10 12z" fill="#b4529f" />
        <rect x="52" y="80" width="34" height="5" rx="2.5" fill="#bba5ff" />
        <rect x="52" y="89" width="22" height="5" rx="2.5" fill="#8be3e5" />
        <rect x="16" y="30" width="24" height="24" rx="6" fill="#e5c77b" />
        <rect x="120" y="54" width="26" height="26" rx="6" fill="#8be3e5" />
      </svg>
    );
  }
  if (kind === "calendar") {
    return (
      <svg viewBox="0 0 160 110" aria-hidden="true" focusable="false">
        <rect x="24" y="16" width="112" height="86" rx="12" fill="#fff" stroke="#cfc4ff" strokeWidth="2" />
        <rect x="24" y="16" width="112" height="22" rx="12" fill="#7654e8" />
        <rect x="24" y="30" width="112" height="8" fill="#7654e8" />
        <rect x="46" y="8" width="6" height="16" rx="3" fill="#24234b" />
        <rect x="108" y="8" width="6" height="16" rx="3" fill="#24234b" />
        {[0, 1, 2, 3].map((c) => [0, 1, 2].map((r) => (
          <rect key={`${c}-${r}`} x={36 + c * 24} y={46 + r * 18} width="16" height="12" rx="3" fill={c === 2 && r === 1 ? "#2b8f99" : "#ece6ff"} />
        )))}
        <circle cx="124" cy="90" r="13" fill="#e5c77b" />
        <path d="M124 83v8l5 3" fill="none" stroke="#24234b" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 160 110" aria-hidden="true" focusable="false">
      <path d="M34 34h92l-8 60H42z" fill="#fff" stroke="#cfc4ff" strokeWidth="2" strokeLinejoin="round" />
      <path d="M58 34c0-16 10-24 22-24s22 8 22 24" fill="none" stroke="#7654e8" strokeWidth="4" strokeLinecap="round" />
      <rect x="52" y="48" width="56" height="30" rx="6" fill="#ece6ff" />
      <circle cx="66" cy="63" r="7" fill="#e9a8d7" />
      <rect x="78" y="56" width="24" height="5" rx="2.5" fill="#7654e8" />
      <rect x="78" y="65" width="16" height="5" rx="2.5" fill="#cfc4ff" />
      <rect x="112" y="70" width="34" height="20" rx="10" fill="#2b8f99" />
      <text x="129" y="84" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff" fontFamily="inherit">₱</text>
    </svg>
  );
}
