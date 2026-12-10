// Interview Learning Center: 12 short lessons for complete beginners. Each lesson explains one
// idea in plain words, shows a weak and a strong answer, and ends with a practice exercise that
// opens the coach with the right question.

import type { QuestionType } from "../../shared/coach";

export interface Tutorial {
  id: string;
  title: string;
  minutes: number;
  summary: string;
  steps: { title: string; body: string }[];
  example?: { question: string; weak: string; strong: string; why: string };
  exercise: { instruction: string; question: string; type: QuestionType };
  takeaways: string[];
}

export const TUTORIALS: Tutorial[] = [
  {
    id: "prepare",
    title: "How to prepare for an interview",
    minutes: 5,
    summary: "A simple checklist for the day before and the hour before your interview.",
    steps: [
      { title: "Read the job post twice", body: "Underline the tasks and tools they mention. These are the things they will ask about. Write down one example for each task: something you did at a job, in school, or in a practice project." },
      { title: "Learn about the client", body: "Spend 10 minutes on their website or social pages. Find what they sell, who their customers are, and one thing you like. You'll use this when they ask \"Why do you want to work with us?\"" },
      { title: "Prepare five stories", body: "Most questions can be answered with one of five short stories: learning something fast, fixing a mistake, handling a busy week, helping someone, and a project you're proud of." },
      { title: "Test your setup", body: "Check your internet, microphone and camera. Charge your laptop. Have a backup (mobile data). Sit somewhere quiet with light on your face." },
      { title: "Prepare two questions to ask", body: "For example: \"What would a great first month look like?\" and \"Which tools does the team use?\" Asking questions shows you are serious." },
    ],
    example: {
      question: "Why do you want this job?",
      weak: "Because I need a job and I can work from home.",
      strong: "I saw that you help small online shops with customer service. I enjoy solving customer problems, and in my practice project I answered 30 sample tickets with a friendly template. I'd like to do that for real shops.",
      why: "The strong answer shows you read about the client, connects your skill to their need, and gives proof.",
    },
    exercise: { instruction: "Answer this using what you know about a business you'd like to work for.", question: "Why do you want this job?", type: "hr" },
    takeaways: ["Every task in the job post is a likely question.", "Five prepared stories cover most interviews.", "A tested setup removes half the stress."],
  },
  {
    id: "coach-howto",
    title: "How to use the AI interview coach",
    minutes: 3,
    summary: "Pick a job, answer a question, and read your feedback. Here's how to get the most from it.",
    steps: [
      { title: "Choose your job and level", body: "Pick the job you're applying for and a difficulty. Start with Beginner. Move up when you score 70 or more a few times in a row." },
      { title: "Answer like it's real", body: "Type your answer, or tap the microphone and speak. Speaking is better practice because real interviews are spoken. Aim for about one minute." },
      { title: "Get feedback", body: "Tap \"Get feedback\". The AI coach reads your exact answer and shows what you did well, what to improve, why, and how. It quotes your own words so you can see exactly what it means." },
      { title: "Try again right away", body: "Read the better answer, close it, and answer the same question again in your own words. The second try is where most learning happens." },
      { title: "Keep your details private", body: "Don't type your full name, phone number, address, or a client's private information. The coach removes emails and phone numbers automatically, but it's best not to include them." },
    ],
    exercise: { instruction: "Try the coach with the most common interview question.", question: "Tell me about yourself.", type: "intro" },
    takeaways: ["Speak your answer when you can.", "Always do a second try after feedback.", "Never include private details."],
  },
  {
    id: "star",
    title: "How to answer using STAR",
    minutes: 6,
    summary: "STAR is a simple way to tell a short story about your experience: Situation, Task, Action, Result.",
    steps: [
      { title: "S: Situation (1 sentence)", body: "Where and when? \"Last month, at my part-time job at a print shop…\"" },
      { title: "T: Task (1 sentence)", body: "What were YOU responsible for? \"My job was to answer customer messages.\"" },
      { title: "A: Action (2 to 3 sentences)", body: "What did YOU do, step by step? Use \"I\", not only \"we\". \"I made a list of common questions and wrote short replies for each.\" This is the most important part." },
      { title: "R: Result (1 sentence)", body: "What happened because of your action? Use a number if it's true. \"Replies went from one day to two hours.\" Then add what you learned." },
      { title: "Keep it under two minutes", body: "About 60 to 120 words. If you don't have work experience, use school, family business, volunteering, or a practice project. These all count." },
    ],
    example: {
      question: "Tell me about a time you had too much work.",
      weak: "I'm good under pressure. I just work harder and finish everything.",
      strong: "During my last school term, I had three projects due in one week. My task was to finish all three without rushing. I listed every step, did the hardest one first, and asked my group to split the slides. As a result, we submitted everything a day early, and I still use that list method.",
      why: "The weak answer is a claim with no proof. The strong one has every STAR part and a clear result.",
    },
    exercise: { instruction: "Use all four STAR parts. Say \"My task was…\" and \"As a result…\" out loud.", question: "Tell me about a time you had too many tasks and not enough time.", type: "behavioral" },
    takeaways: ["Situation and Task are short; Action is the longest part.", "Say \"I\", so they hear your part.", "Always finish with a result."],
  },
  {
    id: "tell-me",
    title: "How to answer \"Tell me about yourself\"",
    minutes: 5,
    summary: "The most common first question. Use Present, Past, Future and keep it to about one minute.",
    steps: [
      { title: "Present: what you do now", body: "\"I'm a virtual assistant in training, and I've been practising email and calendar management.\"" },
      { title: "Past: what prepared you", body: "One or two things from your background that connect to the job. \"Before this, I worked at a call centre for a year, where I handled 50 calls a day.\"" },
      { title: "Future: why this job", body: "\"Now I want to support a business owner directly, and this role fits because…\"" },
      { title: "Skip your life story", body: "Don't start with where you were born or your hobbies, unless they connect to the job. Keep it professional and relevant." },
      { title: "Practise until it sounds natural", body: "Don't memorise word for word. Remember the three parts and one example, then say it in your own words." },
    ],
    example: {
      question: "Tell me about yourself.",
      weak: "I'm 24, I live in Cebu, I like watching movies and I'm looking for a job.",
      strong: "I'm a virtual assistant focused on inbox and calendar support. Before this, I worked a year in customer service, handling about 50 calls a day, so I'm calm with busy clients. I recently finished a practice project organising a sample business inbox. I'm excited about this role because you need someone reliable for scheduling, and that's exactly what I enjoy.",
      why: "The strong answer follows Present, Past, Future, gives a number, and ends by connecting to the job.",
    },
    exercise: { instruction: "Use Present, Past, Future. About 60 to 90 seconds out loud.", question: "Tell me about yourself.", type: "intro" },
    takeaways: ["Present, Past, Future.", "One proof or number makes it memorable.", "End with why this job."],
  },
  {
    id: "strengths-weaknesses",
    title: "How to answer strengths and weaknesses",
    minutes: 5,
    summary: "Show real strengths with proof, and a real weakness you are already fixing.",
    steps: [
      { title: "Pick strengths the job needs", body: "Read the job post. If they need organisation, your strength is organisation. Choose one or two, not five." },
      { title: "Prove each strength", body: "Follow each with an example: \"I'm organised. For example, I keep a daily checklist and I haven't missed a deadline in my practice projects.\"" },
      { title: "Choose an honest weakness", body: "Pick something real that doesn't break the job. Avoid fake weaknesses like \"I'm a perfectionist\" or \"I work too hard\". Interviewers have heard them too many times." },
      { title: "Show what you're doing about it", body: "\"I used to say yes to every request. Now I check my task list first and give a realistic deadline.\" The fix matters more than the weakness." },
    ],
    example: {
      question: "What is your biggest weakness?",
      weak: "I'm a perfectionist and I work too hard.",
      strong: "I used to be nervous speaking in calls, so I would only reply by chat. To fix it, I joined a weekly English speaking group and I practise mock interviews every week. I'm much more comfortable now, and I offer short calls when a message would be confusing.",
      why: "The strong answer is honest, not job-breaking, and shows clear steps to improve.",
    },
    exercise: { instruction: "Name one real weakness and two things you're doing to improve it.", question: "What is your biggest weakness?", type: "hr" },
    takeaways: ["One or two strengths, each with proof.", "A real weakness, not a disguised strength.", "Spend most of the time on how you're improving."],
  },
  {
    id: "technical",
    title: "How to prepare for skills and tools questions",
    minutes: 5,
    summary: "Clients ask how you'd actually do the work. Show your method, not just tool names.",
    steps: [
      { title: "List the tools in the job post", body: "For each tool, write one thing you did with it. If you haven't used it, watch the official tutorial and try the free version for an hour." },
      { title: "Explain your steps", body: "\"How would you organise an inbox?\" Answer in steps: first, then, finally. A clear method shows you can work without hand-holding." },
      { title: "Be honest about what you don't know", body: "\"I haven't used Xero yet, but I've used QuickBooks for invoices, and I'm already doing Xero's free course.\" Honesty plus a plan beats pretending." },
      { title: "Mention how you check quality", body: "Clients worry about mistakes. Say how you double-check: a checklist, a preview, a second read." },
    ],
    example: {
      question: "How would you schedule a meeting across three time zones?",
      weak: "I would just send a Google Calendar invite.",
      strong: "First I check everyone's time zone with a tool like World Time Buddy. Then I offer two or three times that fall in working hours for all of them. Once they pick, I send a calendar invite with the time shown in each person's zone and the meeting link, and I send a reminder the day before.",
      why: "The strong answer shows clear steps, a tool, and a quality check (showing each time zone and a reminder).",
    },
    exercise: { instruction: "Answer in steps: first, then, finally. Name one tool.", question: "How would you organise a busy client's inbox?", type: "technical" },
    takeaways: ["Steps beat tool names.", "Honest gaps plus a learning plan are fine.", "Always mention how you check your work."],
  },
  {
    id: "hr",
    title: "How to prepare for HR questions",
    minutes: 5,
    summary: "Salary, availability, time zones and \"why us\". Calm, honest, prepared answers.",
    steps: [
      { title: "Know your rate before the call", body: "Look up typical rates for this job and level on job boards. Choose a range. Say it calmly: \"For this role I'm looking at around $5 to $6 per hour, depending on the tasks.\" Never invent numbers you don't believe." },
      { title: "Be clear about your hours", body: "Say exactly when you can work, including night shifts for US clients if you can. Honest limits build trust." },
      { title: "Prepare \"why us\"", body: "Use what you learned about the client. Connect it to what you enjoy or are good at." },
      { title: "Stay positive about the past", body: "If asked why you're leaving or why you had a gap, keep it short, honest and forward-looking. Never complain about old bosses." },
    ],
    example: {
      question: "What are your salary expectations?",
      weak: "Anything is okay, whatever you can give.",
      strong: "Based on similar VA roles I've researched, I'm looking for around $5 to $6 per hour for this scope. I'm open to discussing it once I understand the hours and tasks better.",
      why: "The strong answer gives a researched range, sounds confident, and stays open. \"Anything is okay\" can lead to unfair pay.",
    },
    exercise: { instruction: "Give a range you've researched, and stay open to discussion.", question: "What are your salary expectations?", type: "hr" },
    takeaways: ["Research your rate before the call.", "Clear availability builds trust.", "Positive about the past, focused on the future."],
  },
  {
    id: "communication",
    title: "How to improve your communication",
    minutes: 5,
    summary: "Clients hire people who are easy to understand. Short sentences and clear structure win.",
    steps: [
      { title: "Answer first, then explain", body: "Start with the direct answer in one sentence. Then give the reason and an example. This is called \"bottom line first\"." },
      { title: "One idea per sentence", body: "Long sentences with many \"and\"s are hard to follow. Break them up. Short is clear." },
      { title: "Replace fillers with pauses", body: "\"Um\", \"like\", \"parang\" and \"you know\" are normal, but too many distract. A one-second silent pause sounds calm and smart." },
      { title: "Use simple words", body: "You don't need deep English. \"I fixed it\" is better than a complicated sentence you're unsure about." },
      { title: "Record yourself", body: "Answer one question and play it back. You'll hear your fillers and long sentences right away. It feels awkward at first; it works." },
    ],
    example: {
      question: "How do you keep track of your tasks?",
      weak: "Um, so basically, like, I have a lot of ways and I kind of write things down and also sometimes use apps and it depends on the task, you know.",
      strong: "I use a daily checklist in Google Sheets. Every morning I list my tasks by deadline. When I finish one, I tick it off, and at the end of the day I send my client a short update.",
      why: "The strong answer starts with the direct answer, uses short sentences and has no fillers.",
    },
    exercise: { instruction: "Start with a one-sentence direct answer. Keep every sentence short.", question: "How do you keep track of your tasks and deadlines?", type: "technical" },
    takeaways: ["Bottom line first.", "Short sentences, one idea each.", "Pause instead of \"um\"."],
  },
  {
    id: "confidence",
    title: "How to sound more confident",
    minutes: 4,
    summary: "Confidence is mostly words and preparation, not personality.",
    steps: [
      { title: "Drop unsure words", body: "\"Maybe\", \"I think I can\", \"just\", \"sort of\" and \"sorry\" make you sound unsure of your own work. Say \"I can\" and \"I did\"." },
      { title: "Own your work", body: "Say \"I\" for what you did. \"We\" is fine for team results, but the interviewer is hiring you." },
      { title: "Prepare, then breathe", body: "Most nerves come from not knowing what to say. Prepared stories plus a slow breath before answering make a big difference." },
      { title: "It's okay to pause or ask", body: "\"That's a good question, let me think for a second\" is confident. So is \"Do you mean X or Y?\" Rushing is not." },
    ],
    example: {
      question: "Can you handle social media for our brand?",
      weak: "I think maybe I can, I'm sorry I'm still new, I just know a little bit of Canva.",
      strong: "Yes. I've made 20 posts in Canva for my practice brand and scheduled them in Meta Business Suite. I'm still learning ads, and I'm taking Meta's free course on it.",
      why: "The strong answer starts with yes, gives proof, and is honest about what's still being learned, without apologising.",
    },
    exercise: { instruction: "Answer without \"maybe\", \"just\" or \"sorry\". Start with a clear yes or a clear plan.", question: "What would you do if you didn't understand a task your client gave you?", type: "situational" },
    takeaways: ["\"I can\", not \"I think maybe I can\".", "Honest about gaps, without apologising.", "A pause is confident; rushing isn't."],
  },
  {
    id: "feedback",
    title: "How to understand your AI feedback",
    minutes: 4,
    summary: "What each score means and how to use the feedback to improve fast.",
    steps: [
      { title: "The overall score (0 to 100)", body: "Below 50: needs work. 50 to 69: getting there. 70 to 84: good. 85+: excellent. It's worked out from five skill scores, so look at those to know what to fix." },
      { title: "The five skills", body: "Answers the question (relevance), Structure (clear start, middle, end; STAR for stories), Clear and simple, Sounds confident, Grammar and wording. Each is out of 10." },
      { title: "Quotes are your own words", body: "Feedback quotes exactly what you said, so you can see which part was strong or weak. If a quote looks wrong, the coach drops it automatically." },
      { title: "Fix one thing at a time", body: "Read \"What to improve\". Pick only the first point. Answer again and focus on that. Small fixes add up quickly." },
      { title: "AI or quick check?", body: "\"AI coach\" feedback comes from Google Gemini reading your answer. \"Quick check\" means the AI wasn't available and simple rules checked things like length and STAR words. Quick check is useful, but less detailed." },
    ],
    exercise: { instruction: "Answer, read the first improvement point only, then answer again.", question: "Tell me about a time you made a mistake. What did you do?", type: "behavioral" },
    takeaways: ["Look at the five skills, not just the total.", "Fix the first improvement point only.", "The second try is where you improve."],
  },
  {
    id: "resume-practice",
    title: "How to use resume-based practice",
    minutes: 4,
    summary: "Practise with questions built from your own background and a real job post.",
    steps: [
      { title: "What it is", body: "In \"Interview setup\" you paste your resume and a job post. The app builds a profile, then prepares likely questions and answer ideas based on your real experience." },
      { title: "Your privacy", body: "Contact details are removed in your browser first. Personal resumes are only sent to AI when the site uses paid Gemini and you have Pro, because free AI may be used by Google to improve its products. Without that, a private on-device organiser helps you instead." },
      { title: "Check the profile", body: "Review what the app understood. Fix anything wrong. Better input means better questions." },
      { title: "Practise the gaps", body: "Pay special attention to questions about requirements you don't fully meet. Prepare an honest answer that shows how you're closing the gap." },
    ],
    exercise: { instruction: "Before using your resume, practise a gap question with the coach.", question: "We have other applicants with more experience. Why choose you?", type: "hr" },
    takeaways: ["Better input, better practice.", "Personal data only goes to paid, private AI.", "Prepare honest answers for your gaps."],
  },
  {
    id: "after-mock",
    title: "How to improve after every mock interview",
    minutes: 4,
    summary: "A five-minute routine after each practice session that makes you better every week.",
    steps: [
      { title: "Check your Progress page", body: "Look at your lowest skill. That's your focus for the week." },
      { title: "Redo your lowest-scoring answer", body: "Open it from your history, read the feedback and the better answer, then answer it again without looking." },
      { title: "Write your best version", body: "Keep a note with your best answers to the top ten questions. Before a real interview, read them once." },
      { title: "Raise the level slowly", body: "When you score 70+ three times in a row, try Intermediate. Then Advanced. Struggle a little; that's learning." },
      { title: "Practise out loud weekly", body: "Real interviews are spoken. Once a week, answer five questions out loud with the timer on." },
    ],
    exercise: { instruction: "Do a full mixed session: one question of each type.", question: "Tell me about a project you're proud of. What exactly was your part?", type: "behavioral" },
    takeaways: ["One focus skill per week.", "Redo, don't just read.", "Level up after three scores of 70+."],
  },
];

export function tutorialById(id: string): Tutorial | undefined {
  return TUTORIALS.find((t) => t.id === id);
}
