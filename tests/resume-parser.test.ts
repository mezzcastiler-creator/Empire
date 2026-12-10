import { describe, expect, it } from "vitest";
import { DATE_RANGE, headingOf, parseResume, roleAndOrg, splitPeriod } from "../src/lib/resumeParser";
import { docxLines, joinPdfItems } from "../src/lib/extract";

// Realistic resumes after redaction (contact details already replaced by placeholders).
const CSR_TO_VA = `[NAME]
Virtual Assistant | Customer Support
[ADDRESS] | [PHONE] | [EMAIL]

PROFESSIONAL SUMMARY
Customer service professional with three years in a BPO, now offering virtual assistant support to e-commerce stores.

WORK EXPERIENCE
Customer Service Representative | Teleperformance
June 2019 – March 2022
• Handled 60+ inbound calls and emails daily for a US telecom account
• Resolved billing concerns and escalated technical issues to tier 2
• Maintained a 92% customer satisfaction score

Freelance Virtual Assistant
Self-employed | April 2022 – Present
- Manage inbox and calendar for two small business owners
- Update Shopify product listings and track orders in Google Sheets
- Draft customer replies using saved templates

EDUCATION
Bachelor of Science in Business Administration
University of San Carlos
2015 – 2019

SKILLS
Google Workspace, Shopify, Canva, Zendesk; Email Management | Calendar Management
Typing: 60 WPM

CERTIFICATIONS
• Google Workspace Essentials (Coursera, 2022)
• Virtual Assistant Bootcamp – Freelancer Academy

ACHIEVEMENTS
• Top Performer, Q3 2021 (Teleperformance)

CHARACTER REFERENCES
Available upon request
`;

const FRESH_GRAD = `[NAME]
[EMAIL] · [PHONE]

OBJECTIVE
To start my career as a virtual assistant where I can use my organisation and research skills.

EDUCATION
BS Information Technology – Cebu Technological University (2020-2024)
Senior High School, STEM Strand – Cebu City National Science HS (2018-2020)

PROJECTS
Inventory tracker in Google Sheets for our school canteen (capstone)
Sample social media calendar for a fictional bakery (practice project)

Skills: Google Sheets, Canva, Research, Data Entry

TRAININGS AND SEMINARS
Data Privacy Awareness Seminar, 2023
`;

const AT_FORMAT = `Social Media Manager at Bloom Digital Agency (2021 - 2023)
- Planned weekly content calendars for 5 brands
- Grew one client's Instagram following by 40%`;

describe("resume parser: building blocks", () => {
  it("finds date ranges in the common formats", () => {
    expect("June 2019 – March 2022").toMatch(DATE_RANGE);
    expect("2015 - 2019").toMatch(DATE_RANGE);
    expect("06/2018 to 05/2020").toMatch(DATE_RANGE);
    expect("April 2022 – Present").toMatch(DATE_RANGE);
    expect(splitPeriod("Self-employed | April 2022 – Present")).toEqual({ text: "Self-employed", period: "April 2022 – Present" });
  });

  it("recognises headings, including inline ones, and ignores ordinary lines", () => {
    expect(headingOf("WORK EXPERIENCE")?.key).toBe("experience");
    expect(headingOf("Professional Summary:")?.key).toBe("summary");
    expect(headingOf("TRAININGS AND SEMINARS")?.key).toBe("certifications");
    expect(headingOf("Skills: Google Sheets, Canva")).toEqual({ key: "skills", rest: "Google Sheets, Canva" });
    expect(headingOf("CHARACTER REFERENCES")?.key).toBe("ignore");
    expect(headingOf("Handled 60+ inbound calls daily")).toBeNull();
    expect(headingOf("Customer Service Representative | Teleperformance")).toBeNull();
  });

  it("tells the role from the organisation in either order", () => {
    expect(roleAndOrg(["Customer Service Representative | Teleperformance"])).toEqual({ role: "Customer Service Representative", organization: "Teleperformance" });
    expect(roleAndOrg(["Bloom Digital Agency — Social Media Manager"])).toEqual({ role: "Social Media Manager", organization: "Bloom Digital Agency" });
    expect(roleAndOrg(["Freelance Virtual Assistant", "Self-employed"])).toEqual({ role: "Freelance Virtual Assistant", organization: "Self-employed" });
    expect(roleAndOrg(["Social Media Manager at Bloom Digital Agency"])).toEqual({ role: "Social Media Manager", organization: "Bloom Digital Agency" });
  });
});

describe("resume parser: whole resumes", () => {
  it("splits work history into roles with employer, dates and bullet points", () => {
    const { profile, found } = parseResume(CSR_TO_VA);
    expect(found).toEqual(expect.arrayContaining(["summary", "experience", "education", "skills", "certifications", "achievements"]));
    expect(profile.experience).toHaveLength(2);
    const [csr, va] = profile.experience;
    expect(csr).toMatchObject({ role: "Customer Service Representative", organization: "Teleperformance", period: "June 2019 – March 2022" });
    expect(csr.highlights).toEqual([
      "Handled 60+ inbound calls and emails daily for a US telecom account",
      "Resolved billing concerns and escalated technical issues to tier 2",
      "Maintained a 92% customer satisfaction score",
    ]);
    expect(va).toMatchObject({ role: "Freelance Virtual Assistant", organization: "Self-employed", period: "April 2022 – Present" });
    expect(va.highlights).toHaveLength(3);
  });

  it("keeps the headline, summary, education, skills, certifications and achievements", () => {
    const { profile } = parseResume(CSR_TO_VA);
    expect(profile.headline).toBe("Virtual Assistant | Customer Support");
    expect(profile.summary).toMatch(/^Customer service professional with three years/);
    expect(profile.education).toEqual(["Bachelor of Science in Business Administration, University of San Carlos (2015 – 2019)"]);
    expect(profile.skills).toEqual(expect.arrayContaining(["Google Workspace", "Shopify", "Canva", "Zendesk", "Email Management", "Calendar Management", "60 WPM"]));
    expect(profile.certifications).toEqual(["Google Workspace Essentials (Coursera, 2022)", "Virtual Assistant Bootcamp – Freelancer Academy"]);
    expect(profile.achievements).toEqual(["Top Performer, Q3 2021 (Teleperformance)"]);
  });

  it("never puts the name, contact lines or references into the profile", () => {
    const { profile } = parseResume(CSR_TO_VA);
    const all = JSON.stringify(profile);
    expect(all).not.toMatch(/\[(NAME|EMAIL|PHONE|ADDRESS)\]/);
    expect(all).not.toMatch(/upon request/i);
  });

  it("reads a fresh graduate's resume: two schools, projects marked as practice, inline skills", () => {
    const { profile } = parseResume(FRESH_GRAD);
    expect(profile.experience).toEqual([]);
    expect(profile.summary).toMatch(/^To start my career as a virtual assistant/);
    expect(profile.education).toHaveLength(2);
    expect(profile.education[0]).toMatch(/^BS Information Technology – Cebu Technological University/);
    expect(profile.projects).toEqual([
      "Inventory tracker in Google Sheets for our school canteen (capstone)",
      "Sample social media calendar for a fictional bakery (practice project)",
    ]);
    expect(profile.skills).toEqual(["Google Sheets", "Canva", "Research", "Data Entry"]);
    expect(profile.certifications).toEqual(["Data Privacy Awareness Seminar, 2023"]);
  });

  it("reads 'Role at Organisation (dates)' on one line", () => {
    const { profile } = parseResume(`EXPERIENCE\n${AT_FORMAT}`);
    expect(profile.experience[0]).toMatchObject({ role: "Social Media Manager", organization: "Bloom Digital Agency", period: "2021 – 2023" });
    expect(profile.experience[0].highlights).toHaveLength(2);
  });

  it("does not invent anything for a resume without headings", () => {
    const { profile } = parseResume("I am a hardworking person who wants to learn virtual assistance. I can use Canva and Google Docs.");
    expect(profile.experience).toEqual([]);
    expect(profile.skills).toEqual([]);
    expect(profile.summary).toMatch(/hardworking person/);
  });
});

describe("resume parser: messier layouts", () => {
  it("reads employer first, then role, then dates on separate lines, and a date-first line", () => {
    const text = `PROFESSIONAL EXPERIENCE
ABC Trading Corporation, Mandaue City
Administrative Assistant
2020 – Present
• Encoded purchase orders and delivery receipts
• Prepared weekly inventory reports in Excel

2018 - 2020  Sales Clerk, SM Department Store
• Assisted customers and handled the cash register
`;
    const { profile } = parseResume(text);
    expect(profile.experience).toHaveLength(2);
    expect(profile.experience[0]).toMatchObject({ role: "Administrative Assistant", organization: "ABC Trading Corporation, Mandaue City", period: "2020 – Present" });
    expect(profile.experience[0].highlights).toEqual(["Encoded purchase orders and delivery receipts", "Prepared weekly inventory reports in Excel"]);
    expect(profile.experience[1]).toMatchObject({ role: "Sales Clerk", organization: "SM Department Store", period: "2018 – 2020" });
  });

  it("joins a bullet that wraps onto the next line", () => {
    const text = `EXPERIENCE
Virtual Assistant | Bright Home Shop
• Answered customer questions on Facebook Messenger and
  Instagram within one business day
`;
    const { profile } = parseResume(text);
    expect(profile.experience[0].highlights).toEqual(["Answered customer questions on Facebook Messenger and Instagram within one business day"]);
  });
});

// What PDF.js returns for a resume whose bullet dots were drawn as shapes: the dots are gone and bullets are only indented.
const PDF_ITEMS = [
  { s: "Maria Clara Santos", x: 6, y: 814 }, { s: "", eol: true, x: 6, y: 790 },
  { s: "WORK EXPERIENCE", x: 6, y: 715 }, { s: "", eol: true, x: 6, y: 692 },
  { s: "Customer Service Representative", x: 6, y: 692 }, { s: "", eol: true, x: 6, y: 682 },
  { s: "Teleperformance Philippines | June 2022 – Present", eol: true, x: 6, y: 682 },
  { s: "Answered 60+ chat and email tickets a day in Zendesk with a 92% customer satisfaction score and", eol: true, x: 36, y: 662 },
  { s: "Refunds were processed the same day", eol: true, x: 36, y: 655 },
  { s: "Processed refunds and order changes for a US online retailer", eol: true, x: 36, y: 652 },
  { s: "Trained 4 new hires on the ticket workflow", x: 36, y: 641 }, { s: "", eol: true, x: 6, y: 622 },
  { s: "Sales Assistant", x: 6, y: 622 }, { s: "", eol: true, x: 6, y: 611 },
  { s: "SM Department Store | 2020 – 2022", eol: true, x: 6, y: 611 },
  { s: "Helped customers find products and handled the cashier during peak hours", eol: true, x: 36, y: 592 },
  { s: "Kept daily inventory counts for the shoe section", x: 36, y: 581 }, { s: "", eol: true, x: 6, y: 556 },
  { s: "SKILLS", x: 300, y: 556 }, { s: "", eol: true, x: 300, y: 540 },
].map((i) => ({ str: i.s, hasEOL: !!i.eol, transform: [1, 0, 0, 1, i.x, i.y] }));

describe("resume parser: PDFs without bullet dots", () => {
  it("marks indented lines as bullets and keeps wrapped lines together", () => {
    const text = joinPdfItems(PDF_ITEMS);
    expect(text).toContain("• Processed refunds and order changes");
    expect(text).toContain("• Trained 4 new hires");
    // The first bullet ends with "and", so the next indented line continues it instead of starting a bullet.
    expect(text).toMatch(/92% customer satisfaction score and\nRefunds were processed/);
    // A far-right column is not treated as an indent.
    expect(text).not.toContain("• SKILLS");
  });

  it("reads roles and duties from the joined PDF text", () => {
    const { profile } = parseResume(joinPdfItems(PDF_ITEMS));
    expect(profile.experience.map((e) => [e.role, e.organization])).toEqual([
      ["Customer Service Representative", "Teleperformance Philippines"],
      ["Sales Assistant", "SM Department Store"],
    ]);
    expect(profile.experience[0].highlights).toHaveLength(3);
    expect(profile.experience[1].highlights[1]).toBe("Kept daily inventory counts for the shoe section");
  });

  it("treats verb-led lines after an entry's dates as bullets even with no marker or indent", () => {
    const { profile } = parseResume([
      "EXPERIENCE",
      "Customer Service Representative",
      "Teleperformance Philippines | June 2022 – Present",
      "Answered 60+ chat and email tickets a day in Zendesk",
      "Processed refunds and order changes for a US online retailer",
      "Sales Assistant",
      "SM Department Store | 2020 – 2022",
      "Kept daily inventory counts for the shoe section",
      "Certified Virtual Assistant",
      "VA Bootcamp PH | 2024",
    ].join("\n"));
    expect(profile.experience.map((e) => e.role)).toEqual(["Customer Service Representative", "Sales Assistant", "Certified Virtual Assistant"]);
    expect(profile.experience[0].highlights).toEqual(["Answered 60+ chat and email tickets a day in Zendesk", "Processed refunds and order changes for a US online retailer"]);
  });
});

describe("resume parser: Word files and spaced-out text", () => {
  // What mammoth returns for a Word resume: every paragraph ends with a blank line, and bullet points have no dot.
  const MAMMOTH = [
    "Ana Reyes", "", "EXPERIENCE", "", "Admin Assistant", "", "Bright Dental Clinic | March 2021 – Present", "",
    "Managed patient bookings for 3 dentists in Google Calendar", "", "Answered 40+ calls and emails a day", "",
    "Kept the supply inventory in Google Sheets", "", "", "", "Receptionist", "", "Cebu Doctors Hospital | 2019 – 2021", "",
    "Greeted patients and kept the waiting list", "", "EDUCATION", "", "BS Office Administration, PUP, 2019", "",
  ].join("\n");

  it("turns Word paragraphs into lines and keeps real gaps", () => {
    const text = docxLines(MAMMOTH);
    expect(text).toContain("Admin Assistant\nBright Dental Clinic | March 2021 – Present\nManaged patient bookings");
    expect(text).toContain("Kept the supply inventory in Google Sheets\n\nReceptionist");
  });

  it("reads each role with its duties, from Word text or from text with a blank line after every line", () => {
    for (const text of [docxLines(MAMMOTH), MAMMOTH]) {
      const { profile } = parseResume(text);
      expect(profile.experience.map((e) => [e.role, e.organization])).toEqual([
        ["Admin Assistant", "Bright Dental Clinic"],
        ["Receptionist", "Cebu Doctors Hospital"],
      ]);
      expect(profile.experience[0].highlights).toHaveLength(3);
      expect(profile.experience[1].highlights).toEqual(["Greeted patients and kept the waiting list"]);
    }
  });
});
