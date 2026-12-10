# Gemini API: free tier, privacy, and cost

## Is there a free tier?
Yes. Gemini API currently offers an unpaid quota for some models. Availability and request limits depend on the model and may change.

## Why InterviewMate does not send real resumes through the unpaid tier
Google's Gemini API Additional Terms (effective March 23, 2026) say that for unpaid services, Google may use submitted prompts and responses to provide, improve, and develop Google products and machine-learning technologies. Human reviewers may read, annotate, and process inputs and outputs. Google explicitly says not to submit sensitive, confidential, or personal information to unpaid services.

A resume and a live interview profile contain personal information. InterviewMate therefore restricts unpaid Gemini use to fictional demo content.

## What changes with paid Gemini API
For paid services, Google says it does not use prompts or responses to improve its products and processes them under its Data Processing Addendum. Google may still retain prompts and responses for a limited period for safety/security and legal reasons.

Paid Gemini API usage is pay-as-you-go, not a flat Gemini subscription. Costs depend on the selected model and the number of input/output tokens. Add rate limits and budget alerts before opening Pro access.

## InterviewMate policy
- Free plan: fictional demo, the quick check, and the interview coach (from v3.11.0, see below).
- Interview coach on the free Gemini tier (changed in v3.11.0, on purpose): practice answers to general interview questions may be sent to Gemini only after the person accepts a short notice that explains Google may use free-tier prompts. The browser removes emails, phone numbers and links first, and the server refuses a coach request that did not accept the notice. No resume or profile is sent. The person can always choose "quick check only", which never leaves the device.
- Pro: private-profile AI resume analysis and live-interview answer generation only when the site owner has configured a paid Gemini API project and the learner has active Pro membership.
- Never expose `GEMINI_API_KEY` in browser code.
- Do not use a learner's resume in the unpaid Gemini tier.
- Do not promise unlimited AI. Set a daily and monthly usage budget.

## Official references
- Gemini API Additional Terms: https://ai.google.dev/gemini-api/terms
- Gemini API pricing: https://ai.google.dev/gemini-api/docs/pricing
