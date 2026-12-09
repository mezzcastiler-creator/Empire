# Adding lessons to the VA Academy

The Academy content is data-driven. The full catalogue and templates live in `netlify/lib/academy/` and are served to active Pro members by `/api/academy-content`. The public `src/academy/catalog.ts` contains only the Free Preview data from `src/academy/free-preview-data.json`.

**Important:** Never import the server-only full catalogue from a `src/` file. That would bundle paid lesson bodies into the public website. When adding a course, update the full server catalogue, then regenerate the limited public preview (3 Start Here lessons, 1 sample lesson per other path, 3 starter templates, and title-only Pro outlines).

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

Run `npm test` and `npm run build` after adding content. `tests/academy.test.ts` checks the full server catalogue, public preview boundaries, identifier uniqueness, quiz answer ranges, and required lesson content.
