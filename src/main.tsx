import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
// Fonts are served from this site (no third-party font requests): Inter Tight for text, Instrument Serif italic for one accent.
import "./fonts.css";
import "./styles.css";
import "./premium.css";
import "./studio.css";
import "./bright.css";
import "./live-studio.css";
import { initMotion } from "./lib/motion";

initMotion();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
