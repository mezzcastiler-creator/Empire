// VA Work Simulator: short practice client tasks with a brief, instructions, the expected output,
// a time estimate, resources, a rubric, a sample answer and what to learn next.
// The rubric is checked by simple rules on this device (not AI): it checks that the parts a client
// expects are there. It cannot judge quality the way a person can, and says so in the UI.
// Every business, person and order below is fictional.

export interface RubricItem { id: string; label: string; tip: string; test: (text: string) => boolean }

export interface SimTask {
  id: string;
  title: string;
  niche: string;
  level: "Beginner" | "Intermediate";
  minutes: number;
  /** The client's message, as they would send it. */
  brief: string;
  /** Material the client attached (fictional). */
  material?: string;
  instructions: string[];
  output: string;
  resources: { label: string; track?: string; tool?: "messages" | "dictionary" | "directory" | "portfolio" | "safety" }[];
  rubric: RubricItem[];
  sample: string;
  track: string;
  minWords: number;
  maxWords: number;
}

const words = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);
const has = (re: RegExp) => (text: string) => re.test(text);
const lines = (text: string) => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
const countMatches = (text: string, re: RegExp) => (text.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : `${re.flags}g`)) ?? []).length;
const greeting = has(/^\s*(hi|hello|dear|good (morning|afternoon|evening)|hey)\b/im);
const signOff = has(/\b(thank you|thanks|best regards|kind regards|regards|best|cheers|sincerely)\b[\s\S]{0,60}$/i);

export const SIM_TASKS: SimTask[] = [
  {
    id: "complaint-reply",
    title: "Reply to a customer complaint",
    niche: "Customer Support VA",
    level: "Beginner",
    minutes: 15,
    brief: "Hi! A customer emailed us angry that her order is late. Please draft a reply I can send today. We can either resend it by express (arrives in 2 days) or refund her. — Lea, owner of Sunny Bakes Co. (fictional)",
    material: "Customer email: \"I ordered a birthday cake box (order #SB-2041) on Monday and it still hasn't arrived. The party is on Saturday. This is really disappointing. — Ana\"",
    instructions: ["Greet the customer by name.", "Say sorry once, sincerely, without blaming anyone.", "Show you understood the problem: the order number and the Saturday party.", "Offer the two options the owner allows, with clear timing.", "Tell her the next step and close politely."],
    output: "One email reply, 80 to 180 words, ready to send.",
    resources: [{ label: "Customer Support Specialist path", track: "customer-support" }, { label: "Client Communication Studio", tool: "messages" }],
    rubric: [
      { id: "greet", label: "Greets the customer by name", tip: "Start with \"Hi Ana,\" so it feels personal.", test: has(/^\s*(hi|hello|dear)\s+ana\b/im) },
      { id: "sorry", label: "Apologises once, sincerely", tip: "One clear \"I'm sorry\" is enough; don't repeat it in every line.", test: (t) => /\b(sorry|apologi[sz]e)\b/i.test(t) && countMatches(t, /\b(sorry|apologi[sz]e)/i) <= 2 },
      { id: "issue", label: "Mentions the order and the deadline", tip: "Name order #SB-2041 and the Saturday party so she knows you read her email.", test: (t) => /SB-?2041/i.test(t) && /saturday|party|birthday/i.test(t) },
      { id: "options", label: "Offers the resend or the refund", tip: "Give both options the owner allowed, so she can choose.", test: (t) => /(resend|send (it|a new one) again|express)/i.test(t) && /refund/i.test(t) },
      { id: "timing", label: "Gives clear timing", tip: "Say when it will arrive or when the refund is made, e.g. \"within 2 days\".", test: has(/\b(\d+\s*(business\s*)?(day|days|hours)|today|tomorrow|by (friday|thursday|saturday))\b/i) },
      { id: "noblame", label: "Doesn't blame the customer or the courier by name", tip: "Avoid \"you should have\" or blaming a delivery company; own the fix.", test: (t) => !/\b(your fault|you should have|not our fault|blame)\b/i.test(t) },
      { id: "close", label: "Ends with a next step and a polite sign-off", tip: "Ask her to reply with her choice, then sign off with \"Kind regards\".", test: signOff },
      { id: "length", label: "80 to 180 words", tip: "Short enough to read on a phone.", test: (t) => words(t) >= 80 && words(t) <= 180 },
    ],
    sample: "Hi Ana,\n\nI'm sorry your birthday cake box (order #SB-2041) hasn't arrived yet, especially with the party on Saturday. I understand how stressful that is.\n\nHere are two ways we can make it right:\n1. We resend your order today by express delivery, so it arrives within 2 days, before Saturday, at no extra cost.\n2. We refund your payment in full within 3 business days.\n\nJust reply with \"resend\" or \"refund\" and I'll take care of it right away. If you choose the resend, I'll send you the tracking number as soon as it ships.\n\nThank you for your patience, and I hope the party is lovely.\n\nKind regards,\nLea\nSunny Bakes Co.",
    track: "customer-support",
    minWords: 60,
    maxWords: 220,
  },
  {
    id: "calendar-week",
    title: "Schedule a client's meetings across time zones",
    niche: "Executive Assistant",
    level: "Intermediate",
    minutes: 25,
    brief: "Can you plan my meetings for next week? I'm in Manila. Keep my mornings free before 10 AM and add a short break between calls. — Marco (fictional)",
    material: "Requests:\n1. Weekly team call, 45 min, any weekday afternoon.\n2. Call with a supplier in Sydney (AEST, 2 hours ahead), 30 min, before 5 PM their time.\n3. Call with a client in New York (EST, 13 hours behind Manila in December), 1 hour, during their 9 AM to 5 PM.\n4. Dentist on Wednesday 3:00 to 4:00 PM Manila time (fixed).",
    instructions: ["Convert every time to Manila time (PHT) and show the other party's time too.", "Keep mornings free before 10 AM PHT.", "Leave at least 15 minutes between calls.", "Notice the clash risk with the dentist and avoid it.", "List the week day by day."],
    output: "A day-by-day schedule with times in PHT and the other time zone, plus any notes.",
    resources: [{ label: "Executive Assistant Operations path", track: "executive-assistant" }, { label: "Free Tools Directory (time zone tools)", tool: "directory" }],
    rubric: [
      { id: "days", label: "Lists the meetings by day", tip: "Use day names (Monday, Tuesday…) so it's easy to scan.", test: (t) => countMatches(t, /\b(monday|tuesday|wednesday|thursday|friday)\b/i) >= 3 },
      { id: "all", label: "Includes all four items", tip: "Check: team call, Sydney supplier, New York client and the dentist.", test: (t) => /team/i.test(t) && /(sydney|supplier)/i.test(t) && /(new york|client)/i.test(t) && /dentist/i.test(t) },
      { id: "tz", label: "Shows time zones", tip: "Write PHT next to Manila times and AEST/EST for the other person.", test: (t) => /\b(pht|manila)\b/i.test(t) && /\b(aest|sydney time)\b/i.test(t) && /\b(est|et|new york time)\b/i.test(t) },
      { id: "ny", label: "Puts the New York call in their working hours", tip: "9 AM to 5 PM in New York is 10 PM to 6 AM in Manila. The client's evening in Manila (10 PM or later) works; flag that it's late for Marco.", test: has(/\b(10|11)\s*(:\d\d)?\s*pm\b[^\n]*(pht|manila)|\b(9|10)\s*(:\d\d)?\s*am\b[^\n]*(est|new york)/i) },
      { id: "buffer", label: "Mentions breaks between calls", tip: "Say how you kept 15 minutes between meetings.", test: has(/\b(break|buffer|gap|15[- ]?min)/i) },
      { id: "flag", label: "Flags anything the client must confirm", tip: "Point out the late-night New York call and ask Marco to confirm.", test: has(/\b(confirm|please check|let me know|okay with|flag|note)\b/i) },
    ],
    sample: "Proposed schedule for next week (all times Manila, PHT)\n\nMonday\n- 2:00–2:45 PM PHT: Weekly team call\n\nTuesday\n- 1:00–1:30 PM PHT (3:00–3:30 PM AEST): Supplier call, Sydney\n\nWednesday\n- 3:00–4:00 PM PHT: Dentist (fixed). No calls from 2:30 to 4:30 PM.\n\nThursday\n- 10:00–11:00 PM PHT (9:00–10:00 AM EST, New York): Client call\n\nNotes\n- Mornings before 10 AM are kept free.\n- At least a 15-minute break between calls.\n- The New York call is late evening for you. Please confirm you're okay with 10 PM, or I can ask the client for 8 AM their time (9 PM PHT).",
    track: "executive-assistant",
    minWords: 50,
    maxWords: 350,
  },
  {
    id: "content-calendar",
    title: "Plan a one-week content calendar",
    niche: "Social Media VA",
    level: "Beginner",
    minutes: 30,
    brief: "We're a small bakery launching ube cheese pandesal next week. Can you plan 5 Instagram and Facebook posts for Monday to Friday? Mix it up, and get people to order. — Sunny Bakes Co. (fictional)",
    instructions: ["Plan one post per weekday, Monday to Friday.", "Give each post a type (photo, carousel, reel or story).", "Write a one-line idea and a call to action for each.", "Add a posting time and the platforms.", "Add 3 to 5 relevant hashtags per post or one shared set."],
    output: "A table or list: day, time, platform, post type, idea, call to action, hashtags.",
    resources: [{ label: "Social Media Manager path", track: "social-media" }, { label: "Canva & Graphic Design VA path", track: "canva-design-va" }],
    rubric: [
      { id: "days", label: "Covers Monday to Friday", tip: "One post for each weekday.", test: (t) => ["monday", "tuesday", "wednesday", "thursday", "friday"].every((d) => new RegExp(`\\b${d}`, "i").test(t)) || ["mon", "tue", "wed", "thu", "fri"].every((d) => new RegExp(`\\b${d}`, "i").test(t)) },
      { id: "platform", label: "Names the platforms", tip: "Say Instagram, Facebook or both for each post.", test: has(/\b(instagram|facebook|ig|fb)\b/i) },
      { id: "types", label: "Mixes post types", tip: "Use at least three types: photo, carousel, reel, story.", test: (t) => [/\bphoto|image\b/i, /\bcarousel\b/i, /\breels?\b/i, /\bstor(y|ies)\b/i, /\bvideo\b/i].filter((re) => re.test(t)).length >= 3 },
      { id: "cta", label: "Has calls to action", tip: "Tell people what to do: order, DM, visit, tag a friend.", test: (t) => countMatches(t, /\b(order|dm|message us|visit|tag|link in bio|pre-?order|comment)\b/i) >= 3 },
      { id: "time", label: "Gives posting times", tip: "Add a time for each post (e.g. 11:00 AM).", test: (t) => countMatches(t, /\b\d{1,2}(:\d\d)?\s*(am|pm)\b/i) >= 3 },
      { id: "tags", label: "Includes hashtags", tip: "Add 3 to 5 relevant hashtags.", test: (t) => countMatches(t, /#\w+/) >= 3 },
    ],
    sample: "Mon · 11:00 AM · IG + FB · Reel: tearing open a warm ube cheese pandesal. CTA: \"Pre-order now, link in bio.\"\nTue · 7:00 PM · IG Story · Poll: \"Ube or classic?\" CTA: \"Vote and DM us to reserve a box.\"\nWed · 12:00 PM · IG + FB · Carousel: how we make it, 5 slides. CTA: \"Order for Friday pickup.\"\nThu · 6:00 PM · FB · Photo: a box of 12 on a merienda table. CTA: \"Tag a friend you'd share this with.\"\nFri · 10:00 AM · IG + FB · Photo: launch day, store front. CTA: \"Visit us today or order for delivery.\"\nHashtags: #UbeCheesePandesal #SunnyBakes #PinoyMerienda #FreshBread #BakeryPH",
    track: "social-media",
    minWords: 40,
    maxWords: 400,
  },
  {
    id: "sheet-cleanup",
    title: "Clean up a messy contact list",
    niche: "Data Entry VA",
    level: "Beginner",
    minutes: 20,
    brief: "Our contact list is a mess. Can you clean it so we can import it? Same columns please: Name, Email, Phone. — Rina (fictional)",
    material: "Name, Email, Phone\nmaria santos, Maria.Santos@Example.com, 0917 123 4567\nJOSE REYES, jose.reyes@example.com, +63 918 222 3333\nMaria Santos, maria.santos@example.com, 09171234567\n  liza cruz , LIZA.CRUZ@EXAMPLE.COM, 0919-555-0000\nben tan, ben.tan@example, 0920 777 8888",
    instructions: ["Remove the duplicate contact.", "Write names in Title Case with no extra spaces.", "Write every email in lower case.", "Use one phone format for everyone (e.g. +63 917 123 4567).", "Flag anything you can't fix (an email that looks incomplete) instead of guessing."],
    output: "The cleaned list (one contact per line) and a short note of what you changed.",
    resources: [{ label: "Data Entry & Web Research path", track: "data-research-va" }, { label: "Google Workspace path", track: "google-workspace" }],
    rubric: [
      { id: "dupe", label: "Removes the duplicate (Maria Santos once)", tip: "Maria Santos appears twice with the same email and phone. Keep one.", test: (t) => countMatches(t.split(/\n\s*(notes?|changes?)\b/i)[0], /maria\s+santos/i) === 1 },
      { id: "case", label: "Names in Title Case", tip: "\"Jose Reyes\", not \"JOSE REYES\" or \"jose reyes\".", test: (t) => /\bJose Reyes\b/.test(t) && /\bLiza Cruz\b/.test(t) && /\bBen Tan\b/.test(t) },
      { id: "email", label: "Emails in lower case", tip: "Email addresses should be all lower case.", test: (t) => /liza\.cruz@example\.com/.test(t) && !/[A-Z][\w.]*@|@[\w.]*[A-Z]/.test(t) },
      { id: "phone", label: "One phone format", tip: "Pick one format, such as +63 917 123 4567, and use it on every row.", test: (t) => { const phones = t.match(/(\+63|0)\s?9\d{2}[\s-]?\d{3}[\s-]?\d{4}/g) ?? []; return phones.length >= 3 && new Set(phones.map((p) => p.replace(/\d/g, "9"))).size === 1; } },
      { id: "flag", label: "Flags the incomplete email", tip: "ben.tan@example has no ending like .com. Flag it; don't invent one.", test: has(/ben\.tan@example(?!\.)[\s\S]*?(flag|check|incomplete|missing|confirm|invalid)|(flag|check|incomplete|missing|confirm|invalid)[\s\S]{0,80}ben/i) },
      { id: "notes", label: "Explains what changed", tip: "Add a short note: duplicates removed, formats fixed, items to confirm.", test: has(/\b(removed|fixed|changed|cleaned|standardi[sz]ed|duplicate)\b/i) },
    ],
    sample: "Name, Email, Phone\nMaria Santos, maria.santos@example.com, +63 917 123 4567\nJose Reyes, jose.reyes@example.com, +63 918 222 3333\nLiza Cruz, liza.cruz@example.com, +63 919 555 0000\nBen Tan, ben.tan@example, +63 920 777 8888\n\nNotes\n- Removed one duplicate (Maria Santos appeared twice).\n- Fixed names to Title Case and removed extra spaces.\n- Changed all emails to lower case and all phones to +63 format.\n- Please confirm Ben Tan's email: \"ben.tan@example\" looks incomplete (no .com). I didn't guess it.",
    track: "data-research-va",
    minWords: 20,
    maxWords: 300,
  },
  {
    id: "lead-research",
    title: "Research five leads",
    niche: "Lead Generation VA",
    level: "Intermediate",
    minutes: 40,
    brief: "Find 5 small dental clinics in Cebu City that might need help with online booking. For each, give me the clinic name, website or page, where you found it, and why they might need us. Business info only, please. — Gab (fictional agency)",
    instructions: ["Use only public business information (no personal phone numbers or personal emails).", "List five clinics in a table or numbered list.", "For each: name, website or page link, source, and a one-line reason they fit.", "Add the date you checked."],
    output: "A five-row list with name, link, source, reason and the date checked.",
    resources: [{ label: "Lead Generation & Appointment Setting path", track: "lead-generation" }, { label: "Data Entry & Web Research path", track: "data-research-va" }],
    rubric: [
      { id: "five", label: "Lists five leads", tip: "Number them 1 to 5, or use five table rows.", test: (t) => lines(t).filter((l) => /^(\d+[.)]|\||-|•)/.test(l)).length >= 5 },
      { id: "links", label: "Gives a link or page for each", tip: "Add the website or the business page for each clinic.", test: (t) => countMatches(t, /(https?:\/\/|www\.|\.com|\.ph|facebook\.com)/i) >= 4 },
      { id: "source", label: "Says where you found them", tip: "e.g. Google Maps, a directory, their Facebook page.", test: has(/\b(source|google maps|directory|found (on|via)|facebook page|yelp)\b/i) },
      { id: "why", label: "Explains why each one fits", tip: "One reason each: no booking button, only phone bookings, slow replies.", test: (t) => countMatches(t, /\b(no (online )?booking|only (by )?(phone|call)|because|fit|could use|needs?)\b/i) >= 3 },
      { id: "date", label: "Adds the date checked", tip: "Leads go out of date. Write when you checked.", test: has(/\b(checked|as of|date)\b[\s\S]{0,30}\d|\b\d{1,2}\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}/i) },
      { id: "privacy", label: "Business info only", tip: "Leave out personal mobile numbers and personal emails.", test: (t) => !/(\+63|0)9\d{2}[\s-]?\d{3}[\s-]?\d{4}/.test(t) && !/@(gmail|yahoo|outlook)\./i.test(t) },
    ],
    sample: "The format to follow. The names and links below are placeholders: put the real clinics you find.\nChecked on 16 Dec 2026\n\n| # | Clinic | Link | Source | Why they might need us |\n| 1 | Clinic A | https://www.example.com/clinic-a | Google Maps | Bookings only by phone; no booking button. |\n| 2 | Clinic B | https://www.example.com/clinic-b | Clinic directory | Website has a contact form but no calendar. |\n| 3 | Clinic C | https://www.facebook.com/example-clinic-c | Facebook search | Many comments asking about schedules. |\n| 4 | Clinic D | https://www.example.com/clinic-d | Google Maps | Opening hours are out of date. |\n| 5 | Clinic E | https://www.facebook.com/example-clinic-e | Facebook search | Replies to messages take several days. |\n\nOnly public business details were collected.",
    track: "lead-generation",
    minWords: 30,
    maxWords: 400,
  },
  {
    id: "captions",
    title: "Write three Instagram captions",
    niche: "Social Media VA",
    level: "Beginner",
    minutes: 20,
    brief: "We're opening a small coffee kiosk, Kape Kanto, in a weekend market. Write 3 Instagram captions for opening week. Friendly, short, and tell people where to find us. — Paolo (fictional)",
    instructions: ["Write three separate captions, numbered 1 to 3.", "Start each with a short hook.", "Say the brand name and where to find the kiosk.", "End each with a call to action.", "Add 3 to 5 hashtags."],
    output: "Three numbered captions, each under 80 words.",
    resources: [{ label: "Content & Email Marketing path", track: "content-email" }, { label: "Social Media Manager path", track: "social-media" }],
    rubric: [
      { id: "three", label: "Three numbered captions", tip: "Number them 1, 2, 3.", test: (t) => /(^|\n)\s*1[.)]/.test(t) && /\n\s*2[.)]/.test(t) && /\n\s*3[.)]/.test(t) },
      { id: "brand", label: "Mentions Kape Kanto", tip: "Say the brand name in each caption.", test: (t) => countMatches(t, /kape\s*kanto/i) >= 2 },
      { id: "where", label: "Says where to find the kiosk", tip: "Mention the weekend market.", test: has(/\b(market|find us|located|stall|kiosk)\b/i) },
      { id: "cta", label: "Has calls to action", tip: "Visit, tag a friend, follow, comment.", test: (t) => countMatches(t, /\b(visit|come|drop by|tag|follow|comment|see you|try)\b/i) >= 3 },
      { id: "tags", label: "Uses hashtags", tip: "3 to 5 relevant hashtags.", test: (t) => countMatches(t, /#\w+/) >= 3 },
      { id: "short", label: "Captions are short", tip: "Under about 80 words each.", test: (t) => t.split(/\n\s*\d[.)]/).every((c) => words(c) <= 95) },
    ],
    sample: "1. Your new weekend coffee stop is here. ☕ Kape Kanto opens this Saturday at the Weekend Market, Stall 12. Come say hi and try our barako latte! #KapeKanto #WeekendMarket #CoffeePH\n\n2. Iced or hot? Tell us in the comments. 👇 Kape Kanto is brewing all weekend at the Weekend Market. Tag the friend you'll bring! #KapeKanto #IcedCoffee #KapeTayo\n\n3. Thank you for an amazing first week! Kape Kanto will be back next Saturday and Sunday at the Weekend Market. Follow us for the new menu. See you there! #KapeKanto #SmallBusinessPH #CoffeeLovers",
    track: "content-email",
    minWords: 30,
    maxWords: 280,
  },
  {
    id: "product-listing",
    title: "Write a product listing",
    niche: "E-commerce VA",
    level: "Beginner",
    minutes: 25,
    brief: "Please write the listing for our new bamboo tumbler for our Shopify store. Facts: 500 ml, bamboo lid, stainless steel inside, keeps drinks hot 6 hours and cold 12 hours, hand wash only. Price ₱650. — Green Home PH (fictional)",
    instructions: ["Write a clear product title with the key facts.", "Add 3 to 5 bullet points of features.", "Write a short description (2 to 4 sentences).", "Include care instructions.", "Use only the facts given: no made-up claims."],
    output: "Title, bullet points, description and care line.",
    resources: [{ label: "E-commerce Operations VA path", track: "ecommerce" }, { label: "Marketplace & Amazon Operations path", track: "amazon-marketplace-va" }],
    rubric: [
      { id: "title", label: "Title has the key facts", tip: "Include bamboo, tumbler and 500 ml.", test: (t) => { const first = lines(t)[0] ?? ""; return /bamboo/i.test(first) && /tumbler/i.test(first) && /500\s*ml/i.test(first); } },
      { id: "bullets", label: "3 to 5 bullet points", tip: "Start each feature on its own line with a dash or bullet.", test: (t) => { const n = lines(t).filter((l) => /^[-•*✓]/.test(l)).length; return n >= 3 && n <= 6; } },
      { id: "facts", label: "Uses the hot and cold facts correctly", tip: "6 hours hot, 12 hours cold.", test: (t) => /6\s*(hours|hrs|h)\b[^\n]*hot|hot[^\n]*6\s*(hours|hrs|h)\b/i.test(t) && /12\s*(hours|hrs|h)\b[^\n]*cold|cold[^\n]*12\s*(hours|hrs|h)\b/i.test(t) },
      { id: "care", label: "Includes care instructions", tip: "Say \"Hand wash only\".", test: has(/hand[- ]?wash/i) },
      { id: "honest", label: "No made-up claims", tip: "Remove claims like \"best in the world\", \"100% guaranteed\" or \"dishwasher safe\".", test: (t) => !/(best in the world|#1|number one|100%\s*guaranteed|dishwasher safe|lifetime warranty|eco-?certified)/i.test(t) },
    ],
    sample: "Bamboo Tumbler 500 ml with Stainless Steel Inner, Hot 6 Hours, Cold 12 Hours\n\n- 500 ml size for your daily coffee or water\n- Natural bamboo lid and outer finish\n- Stainless steel inside\n- Keeps drinks hot for up to 6 hours and cold for up to 12 hours\n- Hand wash only\n\nCarry your favourite drink in style. This bamboo tumbler has a stainless steel inside that keeps coffee hot for up to 6 hours and iced drinks cold for up to 12. Its 500 ml size fits most bags and cup holders.\n\nCare: Hand wash only with warm soapy water. Dry the bamboo lid after washing.\n\n₱650",
    track: "ecommerce",
    minWords: 50,
    maxWords: 300,
  },
  {
    id: "client-update",
    title: "Send an end-of-day update",
    niche: "General VA",
    level: "Beginner",
    minutes: 10,
    brief: "Please send me a short end-of-day update so I know where things are. — Marco (fictional)",
    material: "What you did today (fictional): sorted 120 emails into folders; booked Thursday's supplier call; started the March invoice list (about half done); couldn't log in to the shipping account (password not working). Time worked: 4 hours.",
    instructions: ["Greet the client.", "List what you finished.", "Say what's in progress.", "Raise the blocker and what you need from them.", "Say what you'll do tomorrow and the hours you worked."],
    output: "A short EOD message, under 150 words.",
    resources: [{ label: "Remote Communication & Professional Writing path", track: "remote-communication" }, { label: "Client Communication Studio", tool: "messages" }],
    rubric: [
      { id: "greet", label: "Greets the client", tip: "Start with \"Hi Marco,\".", test: greeting },
      { id: "done", label: "Lists what's done", tip: "Use a \"Done\" or \"Completed\" heading.", test: has(/\b(done|completed|finished)\b/i) },
      { id: "progress", label: "Says what's in progress", tip: "The invoice list is about half done.", test: has(/\b(in progress|ongoing|working on|half|50%)\b/i) },
      { id: "blocker", label: "Raises the login problem and asks for help", tip: "Say you can't log in to the shipping account and ask for a reset or new access.", test: (t) => /(log ?in|password|access)/i.test(t) && /(shipping)/i.test(t) && /\b(could you|can you|please|need)\b/i.test(t) },
      { id: "next", label: "Says the plan for tomorrow", tip: "Add a \"Tomorrow\" line.", test: has(/\b(tomorrow|next|plan)\b/i) },
      { id: "hours", label: "States the hours worked", tip: "\"Time today: 4 hours.\"", test: has(/\b4\s*(hours|hrs|h)\b/i) },
      { id: "short", label: "Under 150 words", tip: "Busy clients read short updates.", test: (t) => words(t) <= 150 },
    ],
    sample: "Hi Marco,\n\nHere's my update for today.\n\nDone\n- Sorted 120 emails into folders\n- Booked Thursday's supplier call\n\nIn progress\n- March invoice list: about half done\n\nNeed your help\n- I can't log in to the shipping account (the password isn't working). Could you reset it or send me new access?\n\nTomorrow\n- Finish the invoice list and check the shipping orders once I have access.\n\nTime today: 4 hours.\n\nThanks,\n[Your name]",
    track: "remote-communication",
    minWords: 40,
    maxWords: 170,
  },
  {
    id: "portfolio-case",
    title: "Turn a practice task into a portfolio case study",
    niche: "Any VA niche",
    level: "Beginner",
    minutes: 20,
    brief: "Pick one practice task you finished (here or in the Academy) and write it up as a short case study a client can read.",
    instructions: ["Label it clearly as a practice project with a fictional business.", "Describe the brief: what the client needed.", "List the steps you took.", "Name the tools.", "Describe what you delivered, without invented results or numbers."],
    output: "A case study of 100 to 250 words.",
    resources: [{ label: "VA Portfolio & Proof-of-Skill path", track: "portfolio-proof" }, { label: "Portfolio Builder", tool: "portfolio" }],
    rubric: [
      { id: "label", label: "Labelled as practice", tip: "Say \"practice project\" and \"fictional business\".", test: has(/\b(practice|fictional|sample|mock)\b/i) },
      { id: "brief", label: "Explains the brief", tip: "One or two sentences on what the client needed.", test: has(/\b(brief|needed|asked|goal|problem|challenge)\b/i) },
      { id: "steps", label: "Lists the steps", tip: "Number the steps or use \"First, then, finally\".", test: (t) => lines(t).filter((l) => /^(\d+[.)]|[-•*])/.test(l)).length >= 3 || /\bfirst\b[\s\S]*\bthen\b/i.test(t) },
      { id: "tools", label: "Names the tools", tip: "e.g. Google Sheets, Canva, Gmail.", test: has(/\b(tools?|google|canva|sheets|excel|gmail|trello|notion|shopify|capcut)\b/i) },
      { id: "deliver", label: "Says what was delivered", tip: "Describe the file or result you handed over.", test: has(/\b(deliver|delivered|final|result|output|handed)\b/i) },
      { id: "honest", label: "No invented results", tip: "For a practice project, avoid claims like \"increased sales by 40%\".", test: (t) => !/\b(increased|boosted|grew|raised)\b[^.\n]*\d+\s*%/i.test(t) },
    ],
    sample: "Practice project: customer complaint reply for a fictional bakery\n\nThe brief: A fictional bakery owner needed a calm, clear reply to a customer whose birthday order was late.\n\nWhat I did:\n1. Read the complaint and noted the order number and deadline.\n2. Wrote a reply that apologised once and offered the two options the owner allowed.\n3. Checked the tone, the timing and the length (under 180 words).\n\nTools: Gmail (draft), Google Docs (checklist).\n\nWhat I delivered: A ready-to-send email reply and a short reusable template for late orders.\n\nThis is a practice project made for learning. The business and customer are fictional.",
    track: "portfolio-proof",
    minWords: 60,
    maxWords: 320,
  },
];

export interface SimResult { passed: string[]; total: number; score: number; words: number; lengthNote: string }

/** Checks a submission against the task's rubric, on this device. */
export function checkSubmission(task: SimTask, text: string): SimResult {
  const passed = task.rubric.filter((item) => { try { return item.test(text); } catch { return false; } }).map((item) => item.id);
  const n = words(text);
  const lengthNote = n < task.minWords ? `This is short (${n} words). The task usually needs at least ${task.minWords}.` : n > task.maxWords ? `This is long (${n} words). Try to keep it under ${task.maxWords}.` : "";
  return { passed, total: task.rubric.length, score: Math.round((passed.length / task.rubric.length) * 100), words: n, lengthNote };
}

export const SIM_KEY = "interviewmate.tools.simulator.v1";
export interface SimSaved { text: string; at: string; score: number; passed: string[] }
