// Prints every fixed voice line with its key, as JSON, for generate.py.
// Run: npx vite build --ssr scripts/voice/dump-lines.ts --outDir .voice-build && node .voice-build/dump-lines.js > lines.json
import { voiceLines } from "../../src/live/voiceLines";
import { lineKey } from "../../src/live/voiceKey";

const { interviewer, coach } = voiceLines();
const rows = (lines: string[]) => lines.map((text) => ({ key: lineKey(text), text }));
console.log(JSON.stringify({ interviewer: rows(interviewer), coach: rows(coach) }, null, 2));
