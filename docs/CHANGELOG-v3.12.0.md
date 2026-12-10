# Changelog v3.12.0 (10 December 2026)

A resume-based interview, a visible voice pipeline, safer AI requests, and smoother scrolling on phones. Deployed to https://app.interviewmate-ai.workers.dev (Cloudflare version `d638d8c9`). The audit behind these changes is in `docs/V3.12-AUDIT.md`. The test results are in `docs/V3.12-TESTING-REPORT.md`.

## New: practise with your own resume (free, on this device)
- On the demo screen, **Practise with your own resume**: upload a PDF, DOCX or TXT file, or paste the text.
- The resume is read in the browser. Your name, email and phone number are masked, and nothing is uploaded or saved.
- **Your interview profile** card shows what was found: roles with employer and dates, studies, training, projects and skills. It also shows what was masked. You can add the position you're applying for.
- The interviewer asks **8 questions built from your own resume**, in interview order:
  - your background ("from Sales Assistant to your work as a Customer Service Representative");
  - your current job's duties;
  - a result from your resume ("I see you answered 60+ tickets a day… walk me through how you did that");
  - your training, your skills, the move between jobs, your studies, and the role you want.
- **New questions** gives a different set. **See the questions** lists them all.
- The **Say this in simple English** lines and the **full answer** use the exact resume line each question is about. Behavioural questions follow the STAR shape (situation, task, action, result), with [brackets] where only you know the facts. Nothing is invented: no employer, tool or number that isn't on the resume.
- Free members get the first 3 questions. After those, a card explains what Pro adds. Pro members get all of them. The practice gym and the live copilot with your own profile stay Pro, as before.
- Feedback after each answer now suggests an example from your real job ("For example, at Teleperformance Philippines, I…") instead of always "my practice project". It also counts your employer's name as an example.

## Resume reading
- New resume parser (`src/lib/resumeParser.ts`). It reads:
  - each job's role, employer, dates and bullet points;
  - studies, certifications and training, projects, achievements, skills, a headline and a summary.
- It handles the messy layouts real resumes use:
  - employer and role on separate lines, or with dates first;
  - wrapped bullet lines;
  - "Skills: …" on one line;
  - PDFs whose bullet dots are drawn as shapes, where the dots are lost;
  - Word files, which put a blank line after every paragraph.
- Free profiles used to have no work history at all (`experience: []`). They now include every job found.
- A file named `.pdf` or `.docx` is checked by content first. A renamed photo or text file gets a clear message instead of a vague failure.

## Live interview
- A **status bar** shows where the coach is: Listening → Speech heard → Question found → Answering → Answer ready. It also says whether the answer shown was made on this device or by AI.
- **One AI request at a time.** A newer question takes over. The older card keeps its quick answer, with a note saying why the AI stopped. A regenerate of the same card no longer leaves an older request running.
- AI requests now carry the last 3 questions and the example each answer used. The AI is told to pick a different example. The free tier never accepts this history, so it stays limited to the fixed fictional demo.
- After you tap **Start listening**, the screen returns to the question and answer area. Before, it stayed down on the transcript.

## Sound
- Fixed on the live site: the security policy blocked **your own recorded voice** and the silent clip that lets phones play sound after a tap. Sound from the site and from your recordings is now allowed (`media-src 'self' blob:`), and nothing else.

## Phones: smoother scrolling
Measured on a Pixel 7 profile with the CPU slowed 4×, during 30 finger swipes down the home page:

| | Before | After (live site) |
|---|---|---|
| Average frame rate | 28–32 fps | 40–43 fps |
| Frames over 50 ms | 59–83 | 10–32 (17–18 in the last two runs) |
| Frames over 100 ms | 4 | 0 |
| Long tasks | 14–15 (794–908 ms) | 0–4 (0–217 ms) |

What changed, on phones and tablets only (desktop keeps every effect):
- **Glass:** no live background blur behind buttons, chips and cards. Their fills were already nearly solid.
- **Reveals:** sections fade and rise without a blur filter.
- **Decoration:** the moving film grain, headline shimmer, rotating border, drifting and spinning blurred shapes, and bobbing chips hold still.
- **Scroll effects:** the scroll script used to restyle whole sections on every frame, even when nothing had changed. It now writes only values that changed.
- **Answers:** a new answer still fades in word by word, without blurring every word.
- **Keyboard:** the Android keyboard resizes the page (`interactive-widget=resizes-content`), so it doesn't cover inputs near the bottom.

## Tests
- 477 tests in 32 files, all passing (423 in 28 files before).
- New test files:
  - `resume-parser` (16 tests);
  - `resume-questions` (21);
  - `pipeline` (6);
  - `ai-request-safety` (9).
- New tests in `cloudflare-worker` and `interview-help`.

## No database or setting changes
No migration and no new environment variable. Pro checks, payment verification and the free-tier AI rules are unchanged.
