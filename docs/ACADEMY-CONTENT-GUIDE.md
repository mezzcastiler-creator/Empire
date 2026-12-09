# Adding lessons to the VA Academy

The Academy content is data-driven. Core tracks and templates live in `src/academy/catalog.ts`; the extended specialist catalogue lives in `src/academy/advancedCatalog.ts`. Both are combined and rendered by the same course cards, lesson pages, quizzes, search, progress indicators, and Template Vault.

## Add a new learning path

Add an object to the relevant `CORE_TRACKS` or `EXTRA_TRACKS` array with:
- A unique `id` (lowercase kebab-case).
- A clear role-focused `title` and `category`.
- A `level` of `Beginner` or `Intermediate`.
- An estimated `minutes` value.
- A concise `summary`, a practical `outcome`, and four or fewer `skills`.
- At least two lessons.

## Every lesson should include
- A unique `id` that is not used by another track, lesson, or template.
- A specific title, estimated reading time, and learning goal.
- At least two sections with practical explanations and optional bullet points.
- An exercise that can be completed without needing a paid tool.
- A knowledge check with at least two options, a correct answer index, and an explanation.
- A copyable template when a reusable workflow would help.

## Beginner teaching standard
Every beginner path should answer these questions in plain language:
1. What is this VA role and what work does it actually do?
2. What does the learner need before starting?
3. Which tools are used, what does each tool do, and what can be practised for free?
4. What exact steps should a beginner follow?
5. What does a good finished output look like?
6. How should the learner check quality, privacy, permissions, and client approval?
7. How can the learner turn the practice output into an honest portfolio sample?
8. How can the learner describe the skill in an application or first client interview?

Use fictional sample data and explicitly label practice projects. Do not invent client results, testimonials, paid-work history, or guaranteed income. Never imply that a course grants professional certification.

## Quality standards
- Teach a repeatable workflow, not just a list of tools.
- Explain when the learner must ask the client, manager, licensed professional, or specialist for approval.
- For healthcare, finance, real estate, and personal data, teach role boundaries and escalation rather than regulated advice.
- Review tool names and platform instructions before publishing; interfaces and policies change.
- Keep lessons mobile-friendly and break long content into short sections.

Run `npm test` and `npm run build` after adding content. `tests/academy.test.ts` checks catalogue size, identifier uniqueness, quiz answer ranges, and required lesson content.
