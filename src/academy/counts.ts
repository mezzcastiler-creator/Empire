// Headline numbers for the home page. Kept separate from the full catalogue so the
// landing page stays light on phones (the catalogue loads only when the Academy opens).
// tests/academy.test.ts checks these against the catalogue, so they can't drift.
export const ACADEMY_COUNTS = {
  paths: 34,
  lessons: 88,
  templates: 31,
} as const;
