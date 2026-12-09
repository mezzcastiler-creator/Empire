// Rescue phrases: polite English lines to say when you are stuck, each with its Tagalog meaning.
// Short enough to read aloud from the screen during a live call.

export interface Rescue {
  id: string;
  when: string;
  en: string;
  tl: string;
}

export const RESCUES: Rescue[] = [
  { id: "repeat", when: "Didn't hear or understand", en: "Sorry, could you say that again, please?", tl: "Pasensya na, puwede po bang pakiulit?" },
  { id: "slower", when: "They talk too fast", en: "Could you speak a little more slowly, please?", tl: "Puwede po bang medyo bagalan ang pagsasalita?" },
  { id: "think", when: "You need time to think", en: "That's a great question. Let me think for a moment.", tl: "Magandang tanong po. Sandali lang, mag-iisip ako." },
  { id: "check", when: "Make sure you understood", en: "Just to be sure I understand: are you asking about [the topic]?", tl: "Para sigurado po ako: ang tanong ba ay tungkol sa [paksa]?" },
  { id: "new", when: "You haven't done it yet", en: "I haven't done that for a client yet, but I practised it, and I learn quickly.", tl: "Hindi ko pa ito nagawa para sa client, pero napraktis ko na at mabilis akong matuto." },
  { id: "unsure", when: "You don't know the answer", en: "I'm not sure, but I would find out by [checking the guide / asking the team].", tl: "Hindi ako sigurado, pero aalamin ko sa pamamagitan ng [pagbasa ng guide / pagtanong sa team]." },
  { id: "net", when: "Internet or audio problem", en: "Sorry, my connection is unstable. May I turn off my camera for a moment?", tl: "Pasensya na po, mahina ang internet ko. Puwede ko po bang i-off sandali ang camera?" },
  { id: "lost", when: "You lost your train of thought", en: "Sorry, let me start that answer again.", tl: "Pasensya na po, uulitin ko ang sagot ko." },
  { id: "example", when: "They ask for more detail", en: "Sure. Let me give you an example from my practice project.", tl: "Sige po. Magbibigay ako ng halimbawa mula sa practice project ko." },
  { id: "close", when: "End of the interview", en: "Thank you for your time. I'd love to work with you. What are the next steps?", tl: "Salamat po sa oras ninyo. Gusto ko pong makatrabaho kayo. Ano po ang susunod na hakbang?" },
];
