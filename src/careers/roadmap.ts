// The First Client Roadmap: ten plain-language steps from "I know nothing" to a first client
// conversation, each with a Taglish line, a short checklist, an optional copy-ready script and the
// tool on this site that helps. Free for everyone. No step promises a result.

export type RoadmapLink = "niche" | "dictionary" | "mock" | "portfolio" | "safety" | "tracker" | "messages" | "onboarding" | "mic" | "academy" | "demo";

export type RoadmapStep = {
  id: string;
  title: string;
  why: string;
  tl: string;
  todo: string[];
  script?: { label: string; text: string };
  tip?: string;
  links: { to: RoadmapLink; label: string }[];
};

export const ROADMAP: RoadmapStep[] = [
  {
    id: "service",
    title: "Pick one service to offer",
    why: "Clients look for one clear skill. Offering \"everything\" makes it harder to get hired.",
    tl: "Isang serbisyo lang muna. Mas madaling makahanap ng client kapag malinaw ang alok mo.",
    todo: [
      "Answer the six questions in the Niche Finder",
      "Choose your top result (you can change it later)",
      "Write it down: \"I help [type of business] with [task].\"",
    ],
    links: [{ to: "niche", label: "Open the Niche Finder" }],
  },
  {
    id: "basics",
    title: "Set up your basics",
    why: "Before you apply, make sure clients can email you and hear you clearly on a call.",
    tl: "Ihanda ang professional na email, Zoom, at siguraduhing malinaw ang mic mo.",
    todo: [
      "Make a simple email address, for example firstname.lastname@gmail.com",
      "Install Zoom (Google Meet already works in your browser)",
      "Test your microphone and internet in a quiet room",
    ],
    tip: "A phone is enough to start learning. For client work, a laptop is much easier.",
    links: [{ to: "mic", label: "Test my microphone" }],
  },
  {
    id: "learn",
    title: "Learn the skill with the free lessons",
    why: "Short lessons show you which app to open, which buttons to press and how to check your work.",
    tl: "Sundan ang libreng lessons. Maikli lang, at ituturo kung ano ang pipindutin.",
    todo: [
      "Open the free \"Start Here\" course in the VA Academy",
      "Finish the free lessons for your service",
      "Look up any word you don't know in the VA Dictionary",
    ],
    links: [{ to: "academy", label: "Open the VA Academy" }, { to: "dictionary", label: "VA Dictionary" }],
  },
  {
    id: "practice",
    title: "Make two practice projects",
    why: "Clients hire people who can show the work. Two small, finished samples are enough to start.",
    tl: "Gumawa ng dalawang sample na trabaho. Ito ang ipapakita mo sa client.",
    todo: [
      "Pick two fictional client briefs from Mock Client Projects",
      "Finish each one and check it with the rubric",
      "Label each one clearly as a \"Practice project\"",
    ],
    tip: "Never say a practice project was for a real client. Honest proof is still proof.",
    links: [{ to: "mock", label: "Open Mock Client Projects" }],
  },
  {
    id: "portfolio",
    title: "Put your samples in one link",
    why: "When a client asks \"Can I see your work?\", you send one link, right away.",
    tl: "Ilagay ang mga sample mo sa iisang link na madaling i-send.",
    todo: [
      "Add both projects in the Portfolio Builder",
      "Export it and upload it to Google Drive",
      "Set sharing to \"Anyone with the link can view\" and test the link in a private window",
    ],
    links: [{ to: "portfolio", label: "Open the Portfolio Builder" }],
  },
  {
    id: "offer",
    title: "Write your one-line offer and profile",
    why: "One clear sentence tells a client who you help, with what, and why it matters to them.",
    tl: "Isulat kung sino ang tinutulungan mo, sa anong gawain, at ano ang benepisyo nila.",
    todo: [
      "Fill in the offer sentence below",
      "Make a profile on a well-known job site with your real name and real skills",
      "Use the same offer sentence at the top of your profile",
    ],
    script: {
      label: "Your offer",
      text: "Hi, I'm [Your name]. I help [small online shops] with [product listings and customer emails], so they can [save time and reply to customers faster].",
    },
    links: [],
  },
  {
    id: "find",
    title: "Find safe job posts",
    why: "Look on well-known job sites and trusted communities. A real client never asks you to pay to get hired.",
    tl: "Mag-ingat sa scam. Hindi ka dapat magbayad para lang makakuha ng trabaho.",
    todo: [
      "Search for your service on well-known VA job boards (OnlineJobs.ph, Upwork, LinkedIn Jobs)",
      "Paste any job post you're unsure about into the Job Safety Center",
      "Skip posts that ask for money, your bank details or ID before an interview",
    ],
    tip: "Red flags: very high pay for easy work, pressure to move to a chat app at once, or a \"starter kit\" fee.",
    links: [{ to: "safety", label: "Check a job post for scams" }],
  },
  {
    id: "apply",
    title: "Apply to five jobs a day, with a short message",
    why: "Short, specific messages get more replies than long ones. Keep going: most applications get no answer, and that is normal.",
    tl: "Mag-apply sa limang trabaho bawat araw. Normal lang na hindi lahat sasagot.",
    todo: [
      "Send five tailored applications today",
      "Save each one in the Application Tracker",
      "Follow up politely after three or four days",
    ],
    script: {
      label: "Application message",
      text: "Hi [Client name], I read your post about [the task]. I can help with this. I recently finished a practice project where I [what you did]. Here is my sample: [link]. I'm available [your hours and time zone]. Thank you, [Your name]",
    },
    links: [{ to: "tracker", label: "Open the Application Tracker" }, { to: "messages", label: "More ready messages" }],
  },
  {
    id: "interview",
    title: "Practise the interview out loud",
    why: "Most first interviews ask the same ten questions. Practise them out loud until they feel easy.",
    tl: "Mag-practice magsalita nang malakas. Pareho-pareho lang ang karaniwang tanong.",
    todo: [
      "Do one practice interview with the live helper",
      "Prepare your \"Tell me about yourself\" answer (below)",
      "On the day: test your mic, charge your laptop and join five minutes early",
    ],
    script: {
      label: "Tell me about yourself",
      text: "I'm [Your name], from the Philippines. I'm a [service] virtual assistant. I've trained in [tools] and finished practice projects like [project]. I'm organised, I reply quickly, and I'm ready to help your business.",
    },
    tip: "If you don't understand a question, it's okay to say: \"Sorry, could you say that again, please?\"",
    links: [{ to: "demo", label: "Practise a live interview" }],
  },
  {
    id: "start",
    title: "Say yes safely and start well",
    why: "Before you start, agree in writing on the tasks, your hours, the rate and how you'll be paid.",
    tl: "Bago magsimula, linawin muna sa sulat ang trabaho, oras, bayad at paraan ng pagbayad.",
    todo: [
      "Confirm the tasks, hours, rate and payment method in a message",
      "Never share your own passwords; ask how the client wants to give you access",
      "Practise your first day in the Onboarding Simulator",
    ],
    script: {
      label: "Before you start",
      text: "Thank you so much! Before I start, can we confirm a few things: the tasks you need, my working hours, the rate, and how and when I'll be paid?",
    },
    links: [{ to: "onboarding", label: "Open the Onboarding Simulator" }],
  },
];

export const ROADMAP_TASKS = ROADMAP.reduce((sum, step) => sum + step.todo.length, 0);
