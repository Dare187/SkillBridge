import { findSkillPath } from "./catalogue";
import type { SkillPath } from "./schema";

/**
 * Skill sets: what a roadmap is built from. Each is a list of skill paths in the order to learn them, so the
 * standard number of days comes from the lessons themselves, not from a fixed 90. Only skills that can be
 * learned and done online for now. Finished steps belong to the skill, so two skill sets that share one share its progress.
 */
export type Track = {
  id: string;
  name: string;
  summary: string;
  outcome: string;
  /** What people can learn it on. */
  devices: string;
  skills: string[];
  /** Career titles this skill set leads to. */
  careers: RegExp;
};

export const tracks: Track[] = [
  {
    id: "web-development",
    name: "Web development",
    summary: "Build websites and small web apps.",
    outcome: "A styled website and a small web app on your own GitHub profile.",
    devices: "Best on a computer. You can read the lessons on a phone or tablet.",
    skills: ["web-pages", "css", "github", "javascript"],
    careers: /\b(web|front[- ]?end|full[- ]?stack|software) ?(site )?(developer|engineer|development)/i,
  },
  {
    id: "mobile-app-development",
    name: "Mobile app development",
    summary: "Build apps that run on Android and iPhone.",
    outcome: "Your own app running on a phone, with its code on GitHub.",
    devices: "You need a computer to build, and a phone to test on.",
    skills: ["web-pages", "javascript", "github", "react", "mobile-apps"],
    careers: /\b(mobile|android|ios|app) ?(app(lication)? )?(developer|engineer|development)/i,
  },
  {
    id: "backend-development",
    name: "Backend development",
    summary: "Build the servers and databases behind apps.",
    outcome: "A working site with a database and forms, and its code on GitHub.",
    devices: "You need a computer.",
    skills: ["web-pages", "javascript", "sql", "github", "node-backend"],
    careers: /\b(back[- ]?end|api developer|server|database (developer|admin))/i,
  },
  {
    id: "ui-ux-design",
    name: "UI/UX design",
    summary: "Design apps and websites that are easy to use.",
    outcome: "A clickable design, tested with real people, for your portfolio.",
    devices: "You need a computer for Figma. The first part works on a phone.",
    skills: ["graphic-design", "ui-design"],
    careers: /\b(ui|ux|user experience|interface design|product design|web design)/i,
  },
  {
    id: "social-media-management",
    name: "Social media management",
    summary: "Plan, design and run social media for a business.",
    outcome: "A set of designed posts, a one-month plan and a sheet to track results.",
    devices: "Phone, tablet or computer.",
    skills: ["social-media-design", "social-media-strategy", "google-sheets"],
    careers: /\b(social media|community manager|content creator)/i,
  },
  {
    id: "graphic-design",
    name: "Graphic design",
    summary: "Design logos, flyers and posts that look professional.",
    outcome: "A small portfolio: a logo with its guidelines, a flyer and a set of matching posts.",
    devices: "Phone, tablet or computer.",
    skills: ["graphic-design", "logo-design", "social-media-design"],
    careers: /\b(graphic|visual design|brand design|logo|design assistant|illustrat)/i,
  },
  {
    id: "video-editing",
    name: "Video editing",
    summary: "Film on a phone and edit videos people finish watching.",
    outcome: "Three finished videos and a plan for posting them.",
    devices: "Phone, tablet or computer.",
    skills: ["video-editing", "social-media-strategy"],
    careers: /\b(video|film|multimedia|vlog)/i,
  },
  {
    id: "digital-marketing",
    name: "Digital marketing",
    summary: "Help a business get found and win customers online.",
    outcome: "A marketing plan, a set of emails and a search check for a real business.",
    devices: "Phone, tablet or computer.",
    skills: ["digital-marketing", "seo", "social-media-strategy"],
    careers: /\b(marketing|marketer|seo|advertis|growth)/i,
  },
  {
    id: "content-writing",
    name: "Content writing",
    summary: "Write clear articles that people and search engines understand.",
    outcome: "Three edited articles you can show to a client.",
    devices: "Phone, tablet or computer. Typing is easier with a keyboard.",
    skills: ["clear-writing", "seo", "content-writing"],
    careers: /\b(writer|writing|copywrit|content|blog|journalis|editor|editorial)/i,
  },
  {
    id: "cybersecurity-basics",
    name: "Cybersecurity basics",
    summary: "Protect people and small businesses online.",
    outcome: "A security check and a safety guide for a real small business.",
    devices: "Best on a computer. You can read the lessons on a phone or tablet.",
    skills: ["networking", "cybersecurity"],
    careers: /\b(cyber|(information|network|it|data) security|security analyst)/i,
  },
  {
    id: "it-support",
    name: "IT support",
    summary: "Keep computers and networks working, and help the people who use them.",
    outcome: "Support notes, fix guides and a network checklist you can show to an employer.",
    devices: "You need a computer to practise on.",
    skills: ["it-support", "networking", "online-admin"],
    careers: /\b(it support|it technician|help ?desk|technical support|computer (technician|repair|support)|network (technician|admin|support|engineer))/i,
  },
  {
    id: "virtual-assistance",
    name: "Virtual assistance",
    summary: "Run email, calendars and records for a busy person, from anywhere.",
    outcome: "A sample workspace with a calendar, form, documents and tracker you can show to a client.",
    devices: "Phone, tablet or computer. Most clients expect a computer in the end.",
    skills: ["online-admin", "clear-writing", "google-sheets"],
    careers: /\b(virtual assist|admin|office|executive assistant|personal assistant|secretar|receptionist)/i,
  },
  {
    id: "python-programming",
    name: "Programming with Python",
    summary: "Learn to program and store data.",
    outcome: "Working Python programs, database queries and a GitHub profile to show them.",
    devices: "Best on a computer. You can read the lessons on a phone or tablet.",
    skills: ["python", "sql", "github"],
    careers: /\b(python|programmer|automation|software test)/i,
  },
  {
    id: "data-analysis",
    name: "Data analysis",
    summary: "Turn numbers into answers a business can use.",
    outcome: "A working tracker, a set of SQL queries and a Python program that reads real data.",
    devices: "Best on a computer. You can start the spreadsheet lessons on a phone or tablet.",
    skills: ["google-sheets", "sql", "python"],
    careers: /\b(data|analyst|analytics|bookkeep|account|finance|research assistant)/i,
  },
];

export const findTrack = (id: string | null | undefined) => tracks.find((t) => t.id === id) ?? null;
export const trackSkills = (t: Track): SkillPath[] => t.skills.map((id) => findSkillPath(id)!);
/** The skill set that leads to a career, or null when there isn't one yet. */
export const trackForCareer = (title: string) => tracks.find((t) => t.careers.test(title)) ?? null;
