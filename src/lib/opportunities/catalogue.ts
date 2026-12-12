import type { careerInterestAreas } from "@/lib/experience/sections";

/**
 * SAMPLE DATA. These listings are made up for the MVP so the matching can be tried end to end.
 * Every organisation name is fictional and every listing is shown with a "Sample" label.
 * Replace with real, checked listings (or a partner feed) before launch.
 */

export const opportunityTypes = ["internship", "job", "mentor", "training", "volunteer", "project", "church", "organisation", "community"] as const;
export type OpportunityType = (typeof opportunityTypes)[number];
export const typeInfo: Record<OpportunityType, { label: string; plural: string }> = {
  internship: { label: "Internship", plural: "Internships" },
  job: { label: "Entry-level job", plural: "Entry-level jobs" },
  mentor: { label: "Mentorship", plural: "Mentorship" },
  training: { label: "Training", plural: "Training" },
  volunteer: { label: "Volunteering", plural: "Volunteering" },
  project: { label: "Community project", plural: "Community projects" },
  church: { label: "Church-based", plural: "Church-based" },
  organisation: { label: "Organisational", plural: "Organisational" },
  community: { label: "Community network", plural: "Community networks" },
};

/** Youngest age group a listing is open to. */
export type MinAge = "any" | "16+" | "18+";
type Area = (typeof careerInterestAreas)[number];

export type Opportunity = {
  id: string;
  type: OpportunityType;
  title: string;
  org: string;
  location: string;
  format: "Remote" | "In person" | "Hybrid";
  areas: Area[];
  /** Words for the skills this uses or builds, matched against the person's skills and gaps. */
  skills: string[];
  minAge: MinAge;
  commitment: string;
  summary: string;
  /** ISO date, when the listing has one. */
  deadline?: string | null;
  /** Where to apply. Always null for sample listings: we never invent application links. A real feed fills this. */
  applyUrl?: string | null;
};

export const SAMPLE_NOTICE = "Sample listing for the demo. This organisation is made up and there's nothing to apply to yet.";

export const catalogue: Opportunity[] = [
  // Church, volunteering, community projects and organisations (sample)
  { id: "s-church-media", type: "church", title: "Media and publicity team volunteer", org: "Example Parish Youth Fellowship", location: "Lagos", format: "In person", areas: ["Marketing and communications", "Design and creative media", "Community and social impact"], skills: ["graphic design", "social media", "content creation", "communication", "photography"], minAge: "any", commitment: "Sundays and one evening a week", summary: "Design flyers, run the fellowship's social pages and help publicise events.", deadline: null },
  { id: "s-church-events", type: "church", title: "Events and welfare committee member", org: "Example Congregation Outreach", location: "Ibadan", format: "In person", areas: ["Community and social impact", "Customer support and operations"], skills: ["event planning", "organisation", "leadership", "community service", "coordination"], minAge: "16+", commitment: "About 4 hours a week", summary: "Help plan programmes, coordinate volunteers and keep records for the congregation's outreach events." },
  { id: "s-ngo-volunteer", type: "volunteer", title: "Programme volunteer: youth skills week", org: "Sample Community Development Initiative", location: "Abuja", format: "Hybrid", areas: ["Community and social impact", "Education and training"], skills: ["event planning", "teaching", "communication", "customer service", "community service"], minAge: "16+", commitment: "One week, full days", summary: "Register participants, support trainers and collect feedback during a youth skills week.", deadline: "2027-02-28" },
  { id: "s-market-project", type: "project", title: "Help market traders get online", org: "Example Estate Residents Association", location: "Lagos", format: "In person", areas: ["Marketing and communications", "Sales and business development", "Entrepreneurship"], skills: ["social media", "sales", "customer relationship", "graphic design", "digital skills"], minAge: "18+", commitment: "4 Saturdays", summary: "A volunteer project: set up WhatsApp Business catalogues and simple flyers for five local traders." },
  { id: "s-grad-programme", type: "organisation", title: "Graduate trainee programme: sales and marketing", org: "Example Consumer Goods Ltd", location: "Lagos", format: "In person", areas: ["Sales and business development", "Marketing and communications"], skills: ["sales", "communication", "customer relationship", "marketing", "problem solving"], minAge: "18+", commitment: "12 months, full-time", summary: "A rotation through field sales, trade marketing and customer service for new graduates of any discipline.", deadline: "2027-03-15" },
  { id: "s-digital-marketing-intern", type: "internship", title: "Digital marketing intern", org: "Example Growth Agency", location: "Lagos", format: "Hybrid", areas: ["Marketing and communications"], skills: ["social media", "content creation", "graphic design", "marketing", "digital skills"], minAge: "18+", commitment: "3 months, full-time", summary: "Plan campaigns, design posts and report on results for small business clients, with a mentor.", deadline: "2027-01-31" },
  { id: "s-bizdev-associate", type: "job", title: "Business development associate (entry level)", org: "Sample Devices and Accessories Co.", location: "Lagos", format: "In person", areas: ["Sales and business development"], skills: ["sales", "customer relationship", "communication", "customer service"], minAge: "18+", commitment: "Full-time", summary: "Find new retail partners for phone accessories, follow up leads and keep customer records." },
  // Technology and software
  { id: "s-junior-web-dev", type: "job", title: "Junior web developer", org: "Example Digital Studio", location: "Lagos", format: "Hybrid", areas: ["Technology and software"], skills: ["web development", "javascript", "typescript", "html", "problem solving"], minAge: "18+", commitment: "Full-time", summary: "Build and fix pages for small business websites, with a senior developer reviewing your work." },
  { id: "s-code-club", type: "community", title: "Weekend code club", org: "Sample Youth Tech Hub", location: "Ibadan", format: "In person", areas: ["Technology and software"], skills: ["coding", "programming", "web development", "digital skills"], minAge: "any", commitment: "Saturdays, 2 hours", summary: "A friendly club where beginners learn to code together and build small projects." },
  { id: "s-intro-programming", type: "training", title: "Free introduction to programming", org: "Example Open Learning", location: "Online", format: "Remote", areas: ["Technology and software", "Data and analysis"], skills: ["programming", "coding", "problem solving", "digital skills", "computer skills"], minAge: "any", commitment: "6 weeks, self-paced", summary: "Learn the basics of programming at your own pace, with short exercises after each lesson." },
  // Data and analysis
  { id: "s-data-intern", type: "internship", title: "Data assistant internship", org: "Example Research Group", location: "Abuja", format: "Hybrid", areas: ["Data and analysis"], skills: ["data analysis", "spreadsheets", "excel", "record keeping", "attention to detail"], minAge: "18+", commitment: "3 months", summary: "Clean and organise survey data, and help prepare simple charts for reports." },
  { id: "s-spreadsheets-course", type: "training", title: "Spreadsheets for beginners", org: "Sample Skills Academy", location: "Online", format: "Remote", areas: ["Data and analysis", "Finance and accounting", "Customer support and operations"], skills: ["spreadsheets", "excel", "digital skills", "record keeping", "budgeting", "data entry", "computer skills"], minAge: "any", commitment: "4 weeks, 2 hours a week", summary: "Learn to build tables, simple formulas and charts you can use for a shop, a club or a job." },
  // Design and creative media
  { id: "s-design-intern", type: "internship", title: "Graphic design internship", org: "Example Creative Agency", location: "Lagos", format: "In person", areas: ["Design and creative media", "Marketing and communications"], skills: ["graphic design", "visual design", "creativity", "content creation"], minAge: "18+", commitment: "3 months", summary: "Design social posts and flyers for clients, guided by a senior designer." },
  { id: "s-design-mentor", type: "mentor", title: "Mentor: designer who started self-taught", org: "Sample Mentor Network", location: "Online", format: "Remote", areas: ["Design and creative media"], skills: ["graphic design", "visual design", "photography", "video editing", "portfolio"], minAge: "16+", commitment: "One call a month", summary: "Monthly feedback on your portfolio and advice on finding first clients." },
  { id: "s-creators-circle", type: "community", title: "Young creators circle", org: "Example Arts Collective", location: "Port Harcourt", format: "Hybrid", areas: ["Design and creative media"], skills: ["content creation", "photography", "video editing", "creative content production", "creativity"], minAge: "any", commitment: "Monthly meet-ups", summary: "Share your work, get friendly feedback and team up on creative projects." },
  // Marketing and communications
  { id: "s-social-assistant", type: "job", title: "Social media assistant (part-time)", org: "Example Fashion Store", location: "Lagos", format: "Hybrid", areas: ["Marketing and communications", "Sales and business development"], skills: ["social media", "content creation", "written communication", "communication", "marketing"], minAge: "18+", commitment: "Part-time, 20 hours a week", summary: "Plan and post content for a small fashion brand and reply to customer messages." },
  { id: "s-writing-workshop", type: "training", title: "Clear writing workshop", org: "Sample Skills Academy", location: "Online", format: "Remote", areas: ["Marketing and communications", "Education and training", "Customer support and operations"], skills: ["written communication", "communication", "writing", "copywriting", "minute taking"], minAge: "any", commitment: "3 sessions", summary: "Practise writing short, clear messages, emails and posts, with feedback on each." },
  // Sales and business development
  { id: "s-sales-assistant", type: "job", title: "Sales assistant", org: "Example Supermarket", location: "Enugu", format: "In person", areas: ["Sales and business development", "Customer support and operations"], skills: ["sales", "customer service", "cash handling", "communication", "selling"], minAge: "18+", commitment: "Full-time, shifts", summary: "Help customers find products, handle sales at the till and keep shelves tidy." },
  { id: "s-weekend-shop", type: "job", title: "Weekend shop helper (supervised)", org: "Sample Family Pharmacy", location: "Kano", format: "In person", areas: ["Sales and business development", "Customer support and operations", "Health and care"], skills: ["customer service", "sales", "organisation", "record keeping"], minAge: "16+", commitment: "Saturdays, supervised", summary: "Greet customers, pack orders and keep the shop organised, always working with a supervisor." },
  { id: "s-sales-mentor", type: "mentor", title: "Mentor: shop owner and trader", org: "Sample Mentor Network", location: "Online", format: "Remote", areas: ["Sales and business development", "Entrepreneurship"], skills: ["sales", "negotiation", "customer service", "budgeting", "selling"], minAge: "16+", commitment: "One call a month", summary: "Learn how an experienced trader prices goods, keeps customers and grows a small shop." },
  // Customer support and operations
  { id: "s-support-rep", type: "job", title: "Customer support representative", org: "Example Telecom Services", location: "Remote, Nigeria", format: "Remote", areas: ["Customer support and operations"], skills: ["customer service", "communication", "problem solving", "written communication", "patience"], minAge: "18+", commitment: "Full-time, shifts", summary: "Answer customer questions by chat and phone, and log each issue clearly." },
  { id: "s-ops-intern", type: "internship", title: "Operations internship", org: "Example Logistics", location: "Lagos", format: "In person", areas: ["Customer support and operations"], skills: ["organisation", "record keeping", "route planning", "spreadsheets", "time management"], minAge: "18+", commitment: "6 months", summary: "Track deliveries, update records and help the team plan each day's routes." },
  // Finance and accounting
  { id: "s-bookkeeping", type: "training", title: "Bookkeeping basics", org: "Example Open Learning", location: "Online", format: "Remote", areas: ["Finance and accounting", "Entrepreneurship"], skills: ["bookkeeping", "record keeping", "budgeting", "financial literacy", "spreadsheets"], minAge: "any", commitment: "5 weeks, self-paced", summary: "Learn to record sales and costs, and read a simple profit and loss summary." },
  { id: "s-accounts-intern", type: "internship", title: "Accounts assistant internship", org: "Example Accounting Partners", location: "Abuja", format: "In person", areas: ["Finance and accounting"], skills: ["bookkeeping", "record keeping", "spreadsheets", "attention to detail", "data entry"], minAge: "18+", commitment: "3 months", summary: "Enter invoices, match receipts and help prepare monthly reports." },
  // Education and training
  { id: "s-tutor-volunteer", type: "community", title: "Volunteer reading buddy", org: "Sample Community Library", location: "Ibadan", format: "In person", areas: ["Education and training", "Community and social impact"], skills: ["teaching", "tutoring", "communication", "patience", "lesson planning"], minAge: "16+", commitment: "One afternoon a week", summary: "Read with younger children and help them practise, with a librarian on hand." },
  { id: "s-teaching-assistant", type: "job", title: "Teaching assistant", org: "Example Primary School", location: "Abeokuta", format: "In person", areas: ["Education and training"], skills: ["teaching", "lesson planning", "classroom support", "communication", "tutoring"], minAge: "18+", commitment: "Full-time, term time", summary: "Support a class teacher, help small groups with reading and maths, and prepare materials." },
  { id: "s-teaching-course", type: "training", title: "Introduction to teaching and tutoring", org: "Sample Skills Academy", location: "Online", format: "Remote", areas: ["Education and training"], skills: ["lesson planning", "teaching", "tutoring", "communication"], minAge: "any", commitment: "4 weeks", summary: "Learn how to plan a short lesson, explain ideas simply and check what learners understood." },
  { id: "s-education-mentor", type: "mentor", title: "Mentor: experienced teacher", org: "Sample Mentor Network", location: "Online", format: "Remote", areas: ["Education and training"], skills: ["teaching", "lesson planning", "tutoring", "classroom support"], minAge: "any", commitment: "One call a month", summary: "Talk through your lesson ideas and get tips on working with learners." },
  // Health and care
  { id: "s-first-aid", type: "training", title: "First aid basics", org: "Example Health Trust", location: "Lagos", format: "In person", areas: ["Health and care", "Community and social impact"], skills: ["first aid", "caregiving", "responsibility"], minAge: "any", commitment: "One day", summary: "Learn what to do in common emergencies, with hands-on practice." },
  { id: "s-care-assistant", type: "job", title: "Care assistant", org: "Example Care Home", location: "Abuja", format: "In person", areas: ["Health and care"], skills: ["caregiving", "patience", "communication", "empathy"], minAge: "18+", commitment: "Full-time, shifts", summary: "Help older residents with daily routines, meals and company, as part of a care team." },
  // Community and social impact
  { id: "s-youth-volunteers", type: "community", title: "Youth volunteer network", org: "Sample Community Foundation", location: "Nationwide", format: "Hybrid", areas: ["Community and social impact", "Education and training"], skills: ["event planning", "organisation", "teamwork", "leadership", "community organising", "communication"], minAge: "any", commitment: "Flexible", summary: "Join local clean-ups, events and drives, and take on more responsibility as you grow." },
  { id: "s-programme-intern", type: "internship", title: "Community programme internship", org: "Example Development NGO", location: "Jos", format: "In person", areas: ["Community and social impact"], skills: ["event planning", "community organising", "organisation", "record keeping", "communication"], minAge: "18+", commitment: "4 months", summary: "Help run youth programmes: register participants, plan sessions and collect feedback." },
  { id: "s-events-mentor", type: "mentor", title: "Mentor: event organiser", org: "Sample Mentor Network", location: "Online", format: "Remote", areas: ["Community and social impact", "Entrepreneurship"], skills: ["event planning", "organisation", "budgeting", "leadership"], minAge: "16+", commitment: "One call a month", summary: "Learn how events are planned, budgeted and run from someone who does it every week." },
  // Trades and hands-on technical work
  { id: "s-solar-apprentice", type: "internship", title: "Solar installation apprenticeship", org: "Example Solar Works", location: "Kaduna", format: "In person", areas: ["Trades and hands-on technical work"], skills: ["electrical installation", "solar installation", "health and safety", "problem solving"], minAge: "18+", commitment: "6 months", summary: "Learn to install and maintain home solar systems alongside a qualified technician." },
  { id: "s-repair-workshop", type: "training", title: "Phone and gadget repair workshop", org: "Sample Makers Space", location: "Lagos", format: "In person", areas: ["Trades and hands-on technical work", "Technology and software"], skills: ["phone repair", "electronics", "problem solving"], minAge: "16+", commitment: "4 Saturdays", summary: "Learn to diagnose and fix common phone problems safely." },
  // Entrepreneurship
  { id: "s-starter-business", type: "training", title: "Start a small business", org: "Example Enterprise Centre", location: "Online", format: "Remote", areas: ["Entrepreneurship", "Sales and business development"], skills: ["business planning", "budgeting", "sales", "marketing", "financial literacy"], minAge: "any", commitment: "6 weeks", summary: "Plan a small business idea: customers, costs, prices and how to get started." },
  { id: "s-founders-circle", type: "community", title: "Young founders circle", org: "Sample Enterprise Network", location: "Abuja", format: "Hybrid", areas: ["Entrepreneurship"], skills: ["business planning", "sales", "leadership", "negotiation"], minAge: "16+", commitment: "Monthly meet-ups", summary: "Meet other young business owners, share what's working and find people to team up with." },
];
