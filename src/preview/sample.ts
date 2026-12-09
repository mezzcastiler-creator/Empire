// Sample AI output used ONLY by the preview build (VITE_PREVIEW=1). Fictional beginner e-commerce VA candidate.
// The profile uses self-initiated practice work, not invented paid-client history.

const q = (category: string, question: string, answer: string, keyPoints: string[], needsPersonalDetail: string) => ({
  category,
  question,
  whyAsked: "The client wants to understand your judgement, work process, and ability to communicate honestly as a beginner.",
  answer,
  star: null,
  keyPoints,
  followUps: ["Can you walk me through the steps you would take?", "How would you check that the work is accurate?"],
  needsPersonalDetail,
});

export const SAMPLE: Record<string, unknown> = {
  extract: {
    candidate: {
      headline: "Beginner Virtual Assistant · E-commerce Support",
      summary: "A beginner VA learner who has completed self-initiated practice projects in product data organisation, listing quality checks, and customer-support workflows. No paid-client experience is claimed in this sample.",
      experience: [
        { role: "Self-initiated Practice Project", organization: "Northstar Home Goods (fictional sample store)", period: "2026", highlights: ["Organised fictional product details in a structured Google Sheets catalogue", "Drafted sample product listing copy using only supplied product facts", "Checked SKU names, variations, image requirements, and missing information", "Created a sample order-exception log and a clear handoff note"] },
      ],
      skills: ["Google Sheets", "Product data organisation", "Listing quality checks", "Canva basics", "Written communication", "Customer support fundamentals"],
      education: [],
      certifications: [],
      projects: ["Northstar Home Goods product catalogue practice project (fictional)"],
      achievements: [],
    },
    job: {
      company: "BrightCart Studio (fictional)",
      title: "Junior E-commerce Virtual Assistant",
      location: "Remote",
      responsibilities: ["Organise product information", "Prepare draft product listings", "Check SKU and variation details", "Record order issues and prepare customer-support handoffs"],
      qualifications: ["Careful with details", "Comfortable learning online tools", "Clear written communication", "Willingness to follow documented workflows"],
      requiredSkills: ["Google Sheets", "Product listing QA", "Written communication"],
      niceToHave: ["Shopify", "Canva", "Customer support tools"],
    },
    sourceNotes: ["This is a fictional practice profile. The listed project is not paid client work."],
  },
  analysis: {
    profileSummary: "A beginner candidate with a relevant self-initiated e-commerce practice project and a clear foundation in product data organisation and quality checks.",
    strengths: [
      { title: "Structured product information", evidence: "Organised fictional product details in a structured Google Sheets catalogue." },
      { title: "Careful quality checks", evidence: "Checked SKU names, variations, image requirements, and missing information." },
    ],
    transferableSkills: [{ skill: "Customer support handoffs", howItApplies: "The sample order-exception log shows a starting point for documenting issues clearly before escalation." }],
    alignment: { fitLevel: "developing", verdict: "A promising beginner fit for structured support tasks, with real Shopify workflow experience still to be developed.", matches: [{ requirement: "Google Sheets", evidence: "Organised fictional product details in a structured Google Sheets catalogue." }] },
    gaps: [{ gap: "No paid e-commerce client experience is claimed", severity: "medium", howToAddress: "Show the clearly labelled practice catalogue, explain the quality checks, and be transparent about what you still need to learn." }, { gap: "Shopify is listed as a nice-to-have, not a demonstrated skill", severity: "low", howToAddress: "Practise in a sandbox or free learning environment before claiming hands-on confidence." }],
    recruiterView: { firstImpression: "A beginner who has prepared a relevant work sample and understands the importance of accurate product information.", concerns: ["No live store experience is demonstrated yet"], whatWouldImpress: ["A clear screen-share walkthrough of the sample catalogue and its quality checks"] },
    preparationPlan: [{ action: "Practise creating a draft product listing in a safe sandbox", why: "It helps bridge the gap between spreadsheet preparation and the client's actual store workflow." }, { action: "Prepare one example of a missing or conflicting product detail", why: "It shows how you prevent inaccurate information from being published." }],
  },
  behavioral: { questions: [
    q("Accuracy", "What would you do if a product detail was missing?", "I would not guess or copy an unverified detail. I would mark the field as missing, record exactly what needs confirmation, and ask the product owner before the listing is published.", ["Does not invent product facts", "Documents the missing information", "Escalates to the right person"], "Prepare a specific example from a practice task where you found missing or conflicting information."),
    q("Learning", "How do you learn a new tool?", "I start with the task I need to complete, follow the official beginner guide, practise with sample data, and check my output against a checklist. I would ask for the client's process before making changes in a live account.", ["Task-first learning", "Practice with sample data", "Checks before changing live records"], "Name one tool you have genuinely practised and one task you completed with it."),
  ] },
  role: { questions: [
    q("Introduction", "Tell me about yourself.", "I'm a beginner virtual assistant focusing on e-commerce support. I enjoy organising information and checking details. I have built a fictional product catalogue in Google Sheets to practise listing preparation and quality checks. I am looking for a role where I can apply that foundation, follow your workflow, and keep learning.", ["Focused service direction", "Honest beginner status", "Relevant practice sample"], "Replace the sample with your own real strengths, practice work, and reason for applying."),
    q("Motivation", "Why do you want to work as an e-commerce VA?", "I like structured tasks where accuracy matters. Product data, listing checks, and clear issue handoffs are skills I have started practising, and I want to build confidence using a real team's process.", ["Connects interest to tasks", "Mentions a relevant sample", "Shows a realistic learning goal"], "Add your genuine reason for choosing this niche."),
    q("First task", "How would you prepare a new product listing?", "I would review the approved source information, organise the title, SKU, price, variations, description, and images, then check for missing or conflicting details. I would prepare a draft for review and publish only after approval.", ["Uses approved source data", "Checks key fields", "Waits for publishing approval"], "Practise this workflow with dummy product data and be ready to show the file."),
  ] },
};
