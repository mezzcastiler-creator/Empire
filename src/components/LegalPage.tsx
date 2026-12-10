import { PLAN_CARDS, pesos } from "../lib/membership";
import type { LegalDoc } from "../lib/routes";
import { Icon } from "./ui";

// Privacy, terms and refunds in plain words. Every line describes what the code actually does
// (what is saved, where, and who receives it). Review with a lawyer before taking real payments.

const UPDATED = "10 December 2026";
const SUPPORT_EMAIL = (import.meta.env.VITE_SUPPORT_EMAIL as string | undefined)?.trim() || "";
const [, MONTH, YEAR] = PLAN_CARDS;

const TABS: { id: LegalDoc; label: string }[] = [
  { id: "privacy", label: "Privacy" },
  { id: "terms", label: "Terms" },
  { id: "refunds", label: "Refunds" },
];

function Contact() {
  if (!SUPPORT_EMAIL) return <p>To ask a question or use your rights, sign in and use <b>My account</b>. You can delete your account there at any time.</p>;
  return <p>Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>. You can also delete your account yourself in <b>My account</b>.</p>;
}

function Privacy() {
  return <>
    <section>
      <h2>The short version</h2>
      <ul>
        <li>Your resume is read on your own device. It is not saved on our servers, and it is gone when you close or reload the page.</li>
        <li>Most of what you do (lessons, tools, drafts, voice recordings) is saved only in your own browser.</li>
        <li>We don't use advertising or tracking cookies, and we don't sell your information.</li>
      </ul>
    </section>
    <section>
      <h2>What is saved in your browser</h2>
      <p>Lesson progress, career tool entries, practice drafts, your settings (Tagalog help, motion, interviewer voice) and, if you sign in, your sign-in session. Recordings of your own voice for answer lines are kept in your browser's storage. Clearing your browser data removes all of these.</p>
    </section>
    <section>
      <h2>What is saved in your account</h2>
      <p>Only if you create an account:</p>
      <ul>
        <li>Your email address and password (the password is stored hashed by our sign-in provider, Supabase).</li>
        <li>Your referral code, and who invited you if you joined with one.</li>
        <li>Your lesson progress, so it follows you to another device.</li>
        <li>A score summary of each practice interview answer: the question, the scores and one tip. Your answer text is not saved.</li>
        <li>Your membership: plan, dates and payment references.</li>
      </ul>
    </section>
    <section>
      <h2>Your resume and profile</h2>
      <p>When you upload or paste a resume, the text is read on your device and your name, email and phone number are masked before anything else happens. The profile and practice questions are built on your device. Nothing is saved on our servers, and the data is cleared when you close or reload the page.</p>
      <p>AI analysis of a real resume is used only for Pro members, only after you agree to it, and only through a paid Google Gemini service that does not use your data to train its models. On the free tier, real resumes are never sent to AI.</p>
    </section>
    <section>
      <h2>Practice answers and AI feedback</h2>
      <p>The interview coach can check an answer on your device. If you ask for AI feedback on the free plan, we first show you a notice: the answer, with contact details removed, goes to Google's free Gemini service, and Google may use it to improve its products. If you don't accept, nothing is sent.</p>
    </section>
    <section>
      <h2>Microphone and voice</h2>
      <p>The microphone is used only after you allow it and press start. Speech-to-text is done by your browser's speech service (in Chrome, that is a Google service), which receives the audio to turn it into text. InterviewMate does not record or store call audio on its servers.</p>
    </section>
    <section>
      <h2>Payments</h2>
      <p>You pay by scanning our GCash, Maya or bank QR in your own app. We never see your card, PIN or login. Our GCash, Maya or bank app shows us what it shows any receiver of a payment, which can include the sender's name or part of the account number. After paying, you send us the reference number, and we keep it with the amount, the payment method, the plan and its review status, linked to your account, so we can check the payment and switch on Pro. Payment records are kept for accounting even if you delete your account, without the link to your account.</p>
    </section>
    <section>
      <h2>Who else receives data</h2>
      <ul>
        <li><b>Supabase</b>: sign-in and account database.</li>
        <li><b>Cloudflare</b>: hosting. To limit abuse, your IP address is used briefly, and only a one-way scrambled form of it is kept for the daily AI limit.</li>
        <li><b>GCash, Maya or your bank</b>: the payment itself, under their own privacy policies.</li>
        <li><b>Google</b>: AI feedback and analysis (as described above), and your browser's speech-to-text.</li>
      </ul>
    </section>
    <section>
      <h2>Your rights</h2>
      <p>Under the Philippine Data Privacy Act of 2012 you can ask to see, correct or delete your personal data, and you can object to how it is used. You can delete your account and its saved data yourself in <b>My account</b>. If you think your data was mishandled, you can also complain to the National Privacy Commission.</p>
      <Contact />
    </section>
  </>;
}

function Terms() {
  return <>
    <section>
      <h2>What InterviewMate AI is</h2>
      <p>A place to learn virtual assistant skills, make practice work and rehearse interviews. Practice projects, sample people and sample companies are fictional and labelled as such.</p>
    </section>
    <section>
      <h2>No promise of a job or client</h2>
      <p>We give you lessons, practice and words to use. We can't promise that you will get a client, a job or a certain income.</p>
    </section>
    <section>
      <h2>Answers you use must be true</h2>
      <p>Suggested answers come from what you tell us and, for AI answers, from an AI model that can make mistakes. Check every answer. Only say things that are true about you. Never claim experience, clients or results you don't have.</p>
    </section>
    <section>
      <h2>Using the live interview helper</h2>
      <p>Use it only where it is allowed. Some interviews and tests don't allow outside help. Following the rules of each interview is your responsibility.</p>
    </section>
    <section>
      <h2>Your account</h2>
      <p>Give a real email address and keep your password private. Don't share a Pro account, copy paid lessons to share them, or try to get around limits or payments. We may close accounts that do.</p>
    </section>
    <section>
      <h2>Pro membership</h2>
      <p>Pro is prepaid: {pesos(MONTH.defaultPhp)} for 30 days or {pesos(YEAR.defaultPhp)} for 365 days. Your days start when we confirm your payment arrived and approve it. Nothing renews automatically: when your days end you go back to Free and keep your free features. Paying again early adds the new days to the end of your current access.</p>
    </section>
    <section>
      <h2>Lessons and templates</h2>
      <p>Lessons, templates and practice projects are original content of InterviewMate AI. You may use templates in your own work and portfolio. You may not resell or republish the lessons.</p>
    </section>
    <section>
      <h2>Changes</h2>
      <p>If these terms change, the new version will be posted here with a new date.</p>
      <Contact />
    </section>
  </>;
}

function Refunds() {
  return <>
    <section>
      <h2>How refunds work</h2>
      <p>Pro is a one-time prepaid payment, so you are never charged again without paying yourself. To ask for a refund, send your request with the payment reference shown in <b>My account</b> and say what went wrong. Approved refunds are sent back to the GCash, Maya or bank account you paid from.</p>
    </section>
    <section>
      <h2>What a refund does to your access</h2>
      <p>If a payment is fully refunded, the Pro days it paid for end. A partial refund leaves your access as it is.</p>
    </section>
    <section>
      <h2>Contact</h2>
      <Contact />
    </section>
  </>;
}

export function LegalPage({ doc, onDoc, onBack }: { doc: LegalDoc; onDoc: (doc: LegalDoc) => void; onBack: () => void }) {
  const title = doc === "privacy" ? "Privacy policy" : doc === "terms" ? "Terms of use" : "Refund policy";
  return <main className="plans-page light-surface legal-page">
    <button className="btn btn-text plans-back" onClick={onBack}><Icon name="back" size={16} /> Back</button>
    <header className="plans-head">
      <p className="eyebrow">InterviewMate AI</p>
      <h1>{title}</h1>
      <p className="lede">Last updated {UPDATED}. Written in plain words.</p>
    </header>
    <nav className="legal-tabs" aria-label="Policies">
      {TABS.map((tab) => (
        <a key={tab.id} href={`/${tab.id}`} aria-current={tab.id === doc ? "page" : undefined}
          onClick={(event) => { event.preventDefault(); onDoc(tab.id); }}>{tab.label}</a>
      ))}
    </nav>
    <article className="legal-body">
      {doc === "privacy" ? <Privacy /> : doc === "terms" ? <Terms /> : <Refunds />}
    </article>
  </main>;
}
