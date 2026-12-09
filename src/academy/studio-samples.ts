// Free samples that every visitor may see. Full sets live in netlify/lib/studio/ and are only
// sent by /api/academy-content after the server confirms an active Pro membership.

import practice from "./studio-samples.json";
import { GUIDE_FORMAT, type MockProject, type NicheGuide, type StudioContent } from "./studio-types";

export const FREE_MOCK_PROJECTS: MockProject[] = [
  {
    id: "mock-bakery-inbox",
    niche: "General VA",
    title: "Tidy a small bakery's order inbox",
    client: "Fictional client: Sunrise Pan de Sal (a made-up neighbourhood bakery)",
    level: "Beginner",
    hours: "2–3 hours",
    brief: "The owner gets custom cake orders by email and misses some. Build a simple system so every order is captured, confirmed and scheduled.",
    materials: ["Write 10 sample order emails yourself (mix of complete and incomplete orders)", "A free Google Sheet", "A free Gmail account used only for practice"],
    deliverables: ["An order tracker sheet with columns for date needed, item, customer, deposit status and follow-up", "Three email labels and one filter rule, with a screenshot", "Two reply templates: order received, and missing details", "A one-page how-to for the owner"],
    rubric: ["Every sample order appears in the tracker", "Incomplete orders are flagged, not guessed", "Templates are polite, short and have clear next steps", "The how-to can be followed by someone new"],
    stretch: "Add a colour rule that highlights orders due in the next 48 hours.",
  },
  {
    id: "mock-clinic-social",
    niche: "Social Media",
    title: "Plan two weeks of posts for a dental clinic",
    client: "Fictional client: BrightSmile Dental Studio (a made-up clinic)",
    level: "Beginner",
    hours: "3–4 hours",
    brief: "The clinic wants to post three times a week with helpful tips, without making medical promises. Prepare a two-week plan the dentist can approve in one sitting.",
    materials: ["Canva Free", "A free Google Doc or Sheet for the calendar", "Public, general tooth-care tips you rewrite in your own words"],
    deliverables: ["A 2-week content calendar (6 posts) with date, topic, caption and image idea", "3 finished post designs in Canva", "A short approval note listing what needs the dentist's check"],
    rubric: ["No medical claims or before/after promises", "Captions are clear for patients, not dentists", "Designs use one consistent style", "Approval note makes the dentist's job quick"],
    stretch: "Write alt text for each image so the posts work with screen readers.",
  },
];

/** Graphic Design VA: the first three parts and the outline are free; parts 4–15 are Pro. */
export const GRAPHIC_DESIGN_GUIDE_PREVIEW: NicheGuide = {
  id: "guide-graphic-design-va",
  trackId: "canva-design-va",
  title: "Graphic Design VA: the complete beginner guide",
  summary: "How to support business owners with everyday design work in Canva, from the first brief to files delivered, even if you have never been paid for design before.",
  outline: [...GUIDE_FORMAT],
  parts: [
    {
      n: 1,
      title: GUIDE_FORMAT[0],
      body: "A Graphic Design VA helps a business keep its everyday visuals coming out on time and on brand. You are not expected to be an award-winning designer. You are expected to take a clear request, make clean designs that follow the client's brand, check your work, and deliver the right files in the right sizes. Most of the job is organisation and care, with design skills on top.",
      bullets: [
        "You turn requests like \"we need three posts for our sale\" into finished, approved images.",
        "You keep a brand kit (logo, colours, fonts) so every design looks like it belongs to the same business.",
        "You resize and export files for each place they will be used.",
        "You do not invent prices, claims or promotions. The client gives you the facts; you make them look good.",
      ],
    },
    {
      n: 2,
      title: GUIDE_FORMAT[1],
      body: "Small business owners, coaches, online shops, real estate agents, clinics and course creators often need a steady flow of simple designs but cannot justify a full-time designer. They hire a VA because the work is frequent, repeatable and easy to hand over once there is a system.",
      bullets: [
        "Owners who post on social media every week and are tired of doing it at night.",
        "Shops that need product graphics, banners and promo images for every sale.",
        "Coaches and course creators who need slides, worksheets and lead-magnet PDFs.",
        "Agencies that need an extra pair of hands for resizing and formatting.",
      ],
    },
    {
      n: 3,
      title: GUIDE_FORMAT[2],
      body: "A typical week is a mix of new designs and small changes. Being fast and accurate with the small changes is what makes clients keep you.",
      bullets: [
        "Social media posts, carousels and story graphics from a content calendar.",
        "Resizing one design for Facebook, Instagram, a website banner and an email header.",
        "Simple flyers, menus, price lists and event posters.",
        "Slide decks and PDF worksheets using the client's template.",
        "Updating text, dates or prices on existing designs.",
        "Organising a shared folder so final files are easy to find.",
      ],
    },
  ],
};

export const FREE_STUDIO: StudioContent = {
  scenarios: practice.scenarios,
  interviewGroups: practice.interviewGroups,
  mockProjects: FREE_MOCK_PROJECTS,
  guides: [GRAPHIC_DESIGN_GUIDE_PREVIEW],
};
