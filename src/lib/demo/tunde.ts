import { aboutSchema } from "@/lib/about/schema";
import { activityAnswersSchema } from "@/lib/activities/schema";
import { experienceSchema } from "@/lib/experience/schema";
import { preferenceAnswersSchema, scorePreferences } from "@/lib/preferences/scoring";

/**
 * Tunde: a FICTIONAL person used for the hackathon demo journey. Nothing here describes a real person.
 * Only his inputs are prepared. Skills, careers, roadmaps and projects are produced by the same engine
 * every user gets (live AI when it is configured, otherwise the labelled rule-based demo engine).
 */
export const TUNDE_NOTICE = "Tunde is a fictional person created to demonstrate SkillBridge. His answers are demonstration data.";

export function tundeProfile() {
  const about = aboutSchema.parse({
    ageBand: "25-34",
    name: "Tunde (demo)",
    location: "Lagos",
    situation: "graduate",
    educationLevel: "hnd-degree",
    fieldOfStudy: "Microbiology",
    qualification: "BSc Microbiology",
    demo: true,
  });

  const activities = activityAnswersSchema.parse({
    selected: ["selling", "design", "social", "events"],
    answers: {
      "selling.what": ["physical-products"],
      "selling.channels": ["whatsapp", "instagram", "word-of-mouth"],
      "selling.enquiries": ["yes"],
      "selling.orders": ["yes"],
      "selling.how": ["on-my-own"],
      "selling.often": ["many-times-in-different-situations"],
      "selling.result": ["yes-something-i-can-show-or-describe"],
      "design.tools": ["canva", "photoshop"],
      "design.outputs": ["flyers-and-posters", "logos-and-branding", "social-media-graphics"],
      "design.forOthers": ["yes"],
      "design.samples": ["yes-i-can-upload-or-link-them"],
      "design.how": ["on-my-own"],
      "design.often": ["a-few-times"],
      "design.result": ["yes-something-i-can-show-or-describe"],
      "social.platforms": ["instagram", "whatsapp-business"],
      "social.forWho": ["my-own-business"],
      "social.tasks": ["post-content", "reply-to-messages", "track-growth-and-insights"],
      "social.how": ["on-my-own"],
      "social.often": ["many-times-in-different-situations"],
      "social.result": ["yes-something-i-can-show-or-describe"],
      "events.types": ["community-events", "church-events"],
      "events.responsibilities": ["coordination", "publicity", "registration"],
      "events.size": ["50-to-200-people"],
      "events.how": ["with-help-or-guidance"],
      "events.often": ["a-few-times"],
      "events.result": ["not-yet"],
    },
    notes: {
      selling: "I sold mobile phones and accessories to customers in my area, mostly through WhatsApp and Instagram.",
      design: "I designed flyers, logos and Instagram graphics for three small businesses near me.",
      social: "I ran the Instagram page for my phone business, posting and answering customer enquiries every day.",
      events: "I helped organise a community youth programme: publicity, registration and coordinating volunteers.",
    },
  });

  const experience = experienceSchema.parse({
    education: [
      { id: "tunde-edu", title: "BSc Microbiology", organisation: "University (example)", period: "Graduated", description: "Studied microbiology. Lab work taught me to follow procedures carefully and record results accurately." },
    ],
    informalWork: [
      {
        id: "tunde-phones",
        title: "Selling mobile phones",
        organisation: "My own small business",
        period: "2 years",
        description:
          "I sold mobile phones and accessories. I answered customer enquiries on WhatsApp and Instagram, kept a list of regular customers and followed up when new stock arrived. I handled payments and arranged deliveries.",
      },
      {
        id: "tunde-design",
        title: "Graphic design for small businesses",
        organisation: "Freelance",
        period: "1 year",
        description: "I designed flyers, logos and social media graphics in Canva and Photoshop for three small businesses, and changed designs based on their feedback.",
      },
    ],
    community: [
      {
        id: "tunde-events",
        title: "Community events volunteer",
        organisation: "Local youth group",
        period: "2023 to now",
        description: "I helped organise community events: I made the publicity flyers, managed registration on the day and coordinated volunteers.",
      },
    ],
    careerInterests: { areas: ["Marketing and communications", "Sales and business development", "Design and creative media"], notes: "I enjoy working with customers and making things look good online." },
  });

  const preferenceAnswers = preferenceAnswersSchema.parse({
    scale: { q_collab_1: 5, q_indep_1: 4, q_analytic_1: 3, q_creative_1: 5, q_struct_1: 3, q_flex_1: 4, q_collab_2: 4, q_flex_2: 4 },
    setting: "mixed",
  });

  return { about, activities, experience, preferenceAnswers, preferenceResult: scorePreferences(preferenceAnswers) };
}
