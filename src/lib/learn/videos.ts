import type { Video } from "./schema";

/**
 * YouTube videos for each skill, in English. Courses cover the whole skill and show on every step; `parts` point
 * at the place in a video that teaches one step. Run `npm run check-links` after changing anything here.
 */
const watch = (id: string, title: string, channel: string, start?: number): Video => ({ title, channel, url: `https://www.youtube.com/watch?v=${id}`, ...(start ? { start } : {}) });

const courses: Record<string, Video[]> = {
  "web-pages": [watch("kUMe1FH4CHE", "Learn HTML – Full Tutorial for Beginners", "freeCodeCamp.org"), watch("HD13eq_Pmp8", "Learn HTML in 1 hour 🌎", "Bro Code")],
  css: [watch("OXGznpKZ_sA", "CSS Tutorial – Full Course for Beginners", "freeCodeCamp.org"), watch("wsTv9y931o8", "Learn CSS Flexbox in 20 Minutes (Course)", "Coding2GO")],
  javascript: [watch("PkZNo7MFNFg", "Learn JavaScript - Full Course for Beginners", "freeCodeCamp.org")],
  github: [watch("RGOj5yH7evk", "Git and GitHub for Beginners - Crash Course", "freeCodeCamp.org"), watch("mAFoROnOfHs", "Git & GitHub Crash Course for Beginners [2026]", "freeCodeCamp.org")],
  python: [watch("8DvywoWv6fI", "Python for Everybody - Full University Python Course", "freeCodeCamp.org"), watch("K5KVEU3aaeQ", "Python Full Course for Beginners", "Programming with Mosh")],
  sql: [watch("HXV3zeQKqGY", "SQL Tutorial - Full Database Course for Beginners", "freeCodeCamp.org"), watch("7S_tz1z_5bA", "SQL Course for Beginners [Full Course]", "Programming with Mosh")],
  "google-sheets": [watch("FIkZ1sPmKNw", "Google Sheets Tutorial for Beginners 🔥", "Coupler․io Academy"), watch("N2opj8XzYBY", "Google Sheets - Full Course", "freeCodeCamp.org")],
  "social-media-design": [watch("iizK1buYKag", "Canva 101: The Beginner's Guide to Social Media Design", "Maggie Stara"), watch("y5QAZP4RAuA", "Your Canva Posts Are Losing Views Because of This", "Easy Canva Tutorials")],
  "social-media-strategy": [watch("ZYWv5max694", "Social Media Marketing for Beginners: Step-by-Step Plan", "Maggie Stara")],
  "graphic-design": [watch("GQS7wPujL2k", "Graphic Design Basics | FREE COURSE", "Envato")],
  "logo-design": [watch("l9_BM1opTj8", "FULL 1 Hour Logo Design Course (Everything You Need To Know)", "Satori Graphics"), watch("v7KxOAYIusQ", "Free Logo Design Course (Full Process)", "Jeremy Mura")],
  "video-editing": [watch("VUMVsGm0xOE", "CapCut App Video Editing Tutorial - COMPLETE Guide (2025)", "Justin Brown - Primal Video"), watch("abFHFXJnUDU", "CapCut Mobile Editing Tutorial - COMPLETE Guide [2024]", "Trevor Jones")],
  "clear-writing": [watch("moIucWGgvMc", "Write Professional Emails in English | Step-by-Step", "Speak Confident English"), watch("rfZ6aTp5XuA", "Business English: Writing a Business Email", "POC English")],
  seo: [watch("xsVTqzratPs", "Complete SEO Course for Beginners: Learn to Rank #1 in Google", "Ahrefs")],
  "content-writing": [watch("vCP0LQR11mg", "FREE 1-hour Freelance Content Writing Course for Beginners : Everything You Need to Know", "Elna Cain –Actionable Freelance Writing Advice"), watch("mcnhDvavxzw", "Content Writing for Beginners: 7 Steps", "Hannah Lee Kidder - Writer")],
  "digital-marketing": [watch("PvpRYIl5oo0", "Digital Marketing Full Course for Beginners | Learn Digital Marketing from Basic to Advanced", "Accounting Guy"), watch("nU-IIXBWlS4", "Digital Marketing Course Part - 1 🔥| Digital Marketing Tutorial For Beginners | Simplilearn", "Simplilearn")],
  "online-admin": [watch("HYo7J8plEiY", "Calendar Management Course for Virtual Assistants!", "Sadiq Umar"), watch("B9jQH95pf0g", "Google Calendar Tutorial for Virtual Assistants | Master Scheduling & Event Management", "Dr. Wambui Gichigi")],
  "ui-design": [watch("c9Wg6Cb_YlU", "UI / UX Design Tutorial – Wireframe, Mockup & Design in Figma", "freeCodeCamp.org"), watch("deJDQ1SZt4A", "UI/UX Design Full Course for Beginners | Figma Website UI Tutorial", "Dsingr")],
  "node-backend": [watch("Oe421EPjeBE", "Node.js and Express.js - Full Course", "freeCodeCamp.org"), watch("ekRpc5YgVZU", "Node.js and Express.js - Complete Course for Beginners", "?")],
  react: [watch("SqcY0GlETPk", "?", "?"), watch("bMknfKXIFA8", "?", "?")],
  "mobile-apps": [watch("f8Z9JyB2EIE", "React Native Course for Beginners in 2026 | Build a Full Stack React Native App", "?")],
  networking: [watch("qiQR5rTSshw", "?", "?")],
  cybersecurity: [watch("U_P23SqJaDc", "Cyber Security Full Course for Beginner", "?"), watch("inWWhr5tnEA", "?", "?")],
  "it-support": [watch("yV5Ge0926CA", "IT Support Full Course: The Ultimate Helpdesk & Networking Primer", "?")],
};

/** "skill/step" → the part of a video that teaches it. */
const parts: Record<string, Video> = {};

export const videosFor = (skillId: string, stepId: string): Video[] => {
  const part = parts[`${skillId}/${stepId}`];
  return [...(part ? [part] : []), ...(courses[skillId] ?? []).filter((v) => v.url !== part?.url)];
};
