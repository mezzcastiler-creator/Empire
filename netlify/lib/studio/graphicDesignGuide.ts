// SERVER ONLY. Parts 4–15 of the Graphic Design VA guide. Sent by /api/academy-content to
// active Pro members; never imported from src/.

import { GUIDE_FORMAT, type GuidePart, type NicheGuide } from "../../../src/academy/studio-types";
import { GRAPHIC_DESIGN_GUIDE_PREVIEW } from "../../../src/academy/studio-samples";

const LOCKED_PARTS: GuidePart[] = [
  {
    n: 4,
    title: GUIDE_FORMAT[3],
    body: "You need a good eye for neatness more than artistic talent. Clients notice crooked text, wrong colours and typos long before they notice creativity.",
    bullets: [
      "Need: alignment, spacing and contrast (text that is easy to read on its background).",
      "Need: following a brand kit exactly, even when you would choose differently.",
      "Need: careful proofreading of names, dates, prices and phone numbers.",
      "Need: naming and organising files so anyone can find the final version.",
      "Need: asking questions when a request is unclear, instead of guessing.",
      "Not needed at the start: Photoshop or Illustrator, drawing skills, or logo design. Many beginner clients only want Canva work.",
      "Not needed: a design degree. Your portfolio of practice work is what clients look at.",
    ],
  },
  {
    n: 5,
    title: GUIDE_FORMAT[4],
    body: "You can do this job with free tools on a laptop. A phone works for small edits but is slow for real client work. Free plans change over time, so check each tool's site before you rely on a feature.",
    bullets: [
      "Canva Free: your main design tool. Learn the free features first: templates, text styles, resizing by duplicating pages, and downloading PNG, JPG and PDF.",
      "Google Drive: shared folders for briefs, brand files and final exports.",
      "Google Docs or Sheets: a simple request log and your proofreading checklist.",
      "A colour contrast checker (free online tools exist) to make sure text is readable.",
      "Remove.bg-style background removers or Canva's own tools, if your plan includes them. Never use a client's photo without permission.",
      "Free, licence-clear image and font sources. Only use assets the client owns or that are free for commercial use, and write down where each one came from.",
    ],
    block: {
      label: "Folder setup to copy",
      text: "CLIENT NAME (fictional for practice)\n  01 Brand kit  → logo files, colour codes, fonts, examples\n  02 Requests   → one doc per request, with the brief\n  03 Working    → drafts (v1, v2…)\n  04 Final      → approved files only, named clearly\n  05 Sources    → where each photo or icon came from",
    },
  },
  {
    n: 6,
    title: GUIDE_FORMAT[5],
    body: "Use the same steps for every request. A repeatable workflow is what lets a beginner deliver like a professional.",
    bullets: [
      "1. Read the request and write the brief in one line: what it is, where it will be posted, the size, the deadline.",
      "2. Ask for anything missing: exact text, prices, dates, the call to action, and any must-use photo.",
      "3. Open the brand kit. Use only the brand's colours and fonts.",
      "4. Make one strong draft rather than five weak ones. Put the most important message biggest.",
      "5. Check it against the quality checklist (part 8) before showing anyone.",
      "6. Send the draft with a short note: what you made, what you assumed, and what you need the client to confirm.",
      "7. Make the revisions the client asks for. If a change is unclear, ask with a specific question.",
      "8. Export in every size requested, name the files clearly, and put them in the Final folder.",
      "9. Log the request as done, with the date and file links.",
    ],
  },
  {
    n: 7,
    title: GUIDE_FORMAT[6],
    body: "This example uses a made-up business so you can see the whole job end to end. It is practice material, not a real client.",
    block: {
      label: "Fictional client: Kape at Kwento (a made-up café)",
      text: "REQUEST (from the fictional owner)\n\"Can you make posts for our new ube latte? Launch is Friday.\"\n\nWHAT THE VA ASKED\n• Which platforms and sizes? → Instagram feed and story, Facebook post\n• Exact price and launch date? → ₱160, this Friday\n• Any photo? → Owner sends two phone photos\n• Any words we must or must not use? → Must say \"limited batch\"; no \"best in town\"\n\nWHAT THE VA DELIVERED (Thursday 3 PM)\n• Feed post 1080×1080, story 1080×1920, Facebook 1200×630\n• Brand colours and fonts only; photo brightened, not altered\n• Text checked twice: name, price, date\n• Note to owner: \"Drafts attached. I used the second photo because it is sharper. Please confirm the ₱160 price and that the launch is this Friday.\"\n\nRESULT IN THIS STORY\nThe owner asked for one change (bigger price). The VA changed it, exported final files into the Final folder named kape-ube-launch-feed.png, kape-ube-launch-story.png and kape-ube-launch-fb.png, and logged the request as done.",
    },
  },
  {
    n: 8,
    title: GUIDE_FORMAT[7],
    body: "Run this list on every design before the client sees it.",
    bullets: [
      "Text is spelled correctly, including names, prices, dates, phone numbers and links.",
      "Only brand colours and fonts are used.",
      "Text is readable on its background, including on a small phone screen.",
      "Nothing important is too close to the edge, where apps may crop it.",
      "The size matches where it will be posted.",
      "Every photo, icon and font is allowed to be used, and the source is noted.",
      "No claims, prices or promotions were added that the client did not give you.",
      "Files are named clearly and saved in the Final folder.",
    ],
  },
  {
    n: 9,
    title: GUIDE_FORMAT[8],
    body: "Almost every beginner makes these. Knowing them in advance puts you ahead.",
    bullets: [
      "Using too many fonts and colours. Stick to the brand kit.",
      "Filling every space. Empty space makes designs look more professional.",
      "Guessing missing details instead of asking.",
      "Sending a draft without checking it first, which makes the client your proofreader.",
      "Downloading random images from search results. That can break copyright law.",
      "Calling practice work \"client work\" in a portfolio. Always label it as practice or concept work.",
      "Saying yes to logo or full branding projects before you are ready. Start with everyday design.",
    ],
  },
  {
    n: 10,
    title: GUIDE_FORMAT[9],
    body: "Do this exercise using the fictional café from part 7, or make up your own small business.",
    bullets: [
      "Create a one-page brand kit: logo text, three colours with their codes, and two fonts.",
      "Design one feed post, one story and one Facebook post for a product launch.",
      "Write the note you would send with the drafts, including what you need confirmed.",
      "Make one revision as if the client asked for it, and save v1 and v2 so you can compare.",
      "Export and name the final files using the folder setup from part 5.",
    ],
  },
  {
    n: 11,
    title: GUIDE_FORMAT[10],
    body: "A small, honest portfolio beats a big, vague one. Aim for three to five practice projects, each clearly labelled.",
    bullets: [
      "A brand kit page for a fictional business.",
      "A set of three matching social posts in different sizes.",
      "A before and after resize: one design adapted to four placements.",
      "A simple flyer or menu with a clear hierarchy.",
      "For each project write: the brief, what you made, how you checked it, and the label \"Practice project: fictional business\".",
    ],
  },
  {
    n: 12,
    title: GUIDE_FORMAT[11],
    body: "Rates vary a lot by client, country and experience, so this guide does not give you a number to copy. Instead, use this method to price and scope your work so you never overpromise.",
    bullets: [
      "Time yourself on practice projects: how long does one post take you, including checks?",
      "Decide whether you will charge per hour, per design or per monthly package, and write down exactly what is included.",
      "Always state the number of revision rounds included (for example, two).",
      "Write what is not included: logo design, printing, paid stock images, posting, and ad management.",
      "Research a few real job posts for this kind of work to see what clients expect, and price within your actual skill level.",
      "Raise your rate as your portfolio and testimonials grow. Never invent testimonials to justify a higher price.",
    ],
  },
  {
    n: 13,
    title: GUIDE_FORMAT[12],
    body: "Copy these and adjust them to your voice.",
    block: {
      label: "Message scripts",
      text: "CLARIFYING A REQUEST\nHi [Name], happy to make these. Before I start, could you confirm: (1) the exact text and price, (2) where they will be posted, and (3) the deadline? Then I'll send drafts by [day/time].\n\nSENDING DRAFTS\nHi [Name], drafts for [project] are in this folder: [link]. I assumed [assumption]. Please confirm [detail] and let me know any changes. This includes up to two revision rounds.\n\nASKING FOR MISSING FILES\nHi [Name], to match your brand exactly, could you share your logo file (PNG with a transparent background, if you have one) and your brand colours? If you don't have them yet, I can suggest a simple starter kit for your approval.\n\nDELIVERING FINAL FILES\nHi [Name], final files are in the Final folder: [link]. Each file is named by placement. Let me know if you need any other sizes.\n\nSAYING NO POLITELY\nThanks for thinking of me for the logo. Logo design isn't a service I offer yet, but I'm happy to keep handling your posts and flyers.",
    },
  },
  {
    n: 14,
    title: GUIDE_FORMAT[13],
    body: "Practise answering out loud. Use your real practice projects as examples, and say honestly that they are practice work.",
    bullets: [
      "\"Can you show me examples of your work?\" Share your labelled portfolio and walk through one project's brief and checks.",
      "\"How do you make sure designs match our brand?\" Explain your brand kit and checklist.",
      "\"What do you do if you're unsure what I want?\" Explain that you ask specific questions before designing.",
      "\"How fast can you turn around a post?\" Give your timed practice numbers and add time for revisions.",
      "\"Do you use paid stock images?\" Explain how you check licences and that you'll ask before buying anything.",
      "\"What would you do if I don't like the draft?\" Ask for an example of what they like, then revise.",
    ],
  },
  {
    n: 15,
    title: GUIDE_FORMAT[14],
    body: "An original 3-minute lesson you can record yourself (screen recording plus voice) or read with your device's narration. Captions are included so it works with the sound off.",
    block: {
      label: "Script and storyboard: \"From brief to final files in 9 steps\"",
      text: "SCENE 1 · 0:00–0:15 · Title card on brand colours\nVOICE: Today you'll turn a one-line request into finished, on-brand files.\nCAPTION: From brief to final files in 9 steps\n\nSCENE 2 · 0:15–0:40 · Screen: the request message\nVOICE: The request is short. Our first job is to write the brief: what, where, what size, and when.\nCAPTION: Write the brief in one line\n\nSCENE 3 · 0:40–1:00 · Screen: clarifying message being typed\nVOICE: Anything missing? Ask now: exact text, price, date and photo.\nCAPTION: Ask before you design\n\nSCENE 4 · 1:00–1:30 · Screen: brand kit page in Canva\nVOICE: Open the brand kit. Only these colours and these fonts.\nCAPTION: Brand kit first\n\nSCENE 5 · 1:30–2:00 · Screen: building one draft\nVOICE: Make the main message biggest. Leave space around it.\nCAPTION: One strong draft\n\nSCENE 6 · 2:00–2:20 · Screen: checklist ticked item by item\nVOICE: Check spelling, readability, size and permissions before anyone sees it.\nCAPTION: Check before you send\n\nSCENE 7 · 2:20–2:40 · Screen: sending the draft note\nVOICE: Send the draft with what you assumed and what needs confirming.\nCAPTION: Draft + note\n\nSCENE 8 · 2:40–2:55 · Screen: exporting three sizes, files renamed\nVOICE: Export every size and name files by placement.\nCAPTION: Export and name clearly\n\nSCENE 9 · 2:55–3:00 · Closing card\nVOICE: Log it as done. That's the whole job, done properly.\nCAPTION: Practice it with the exercise in part 10",
    },
  },
];

export const GRAPHIC_DESIGN_GUIDE_FULL: NicheGuide = {
  ...GRAPHIC_DESIGN_GUIDE_PREVIEW,
  parts: [...GRAPHIC_DESIGN_GUIDE_PREVIEW.parts, ...LOCKED_PARTS],
};
