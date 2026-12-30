import type { Video } from "./schema";

/**
 * YouTube videos for each skill, in English. Courses cover the whole skill and show on every step; `parts` point
 * at the place in a video that teaches one step. Run `npm run check-links` after changing anything here.
 */
const watch = (id: string, title: string, channel: string, start?: number): Video => ({ title, channel, url: `https://www.youtube.com/watch?v=${id}`, ...(start ? { start } : {}) });

const courses: Record<string, Video[]> = {
  "web-pages": [watch("kUMe1FH4CHE", "Learn HTML – Full Tutorial for Beginners", "?"), watch("HD13eq_Pmp8", "Learn HTML in 1 hour", "?")],
  css: [watch("OXGznpKZ_sA", "CSS Tutorial – Full Course for Beginners", "?"), watch("wsTv9y931o8", "Learn CSS Flexbox in 20 Minutes (Course)", "?")],
  javascript: [watch("PkZNo7MFNFg", "Learn JavaScript - Full Course for Beginners", "?")],
  github: [watch("RGOj5yH7evk", "Git and GitHub for Beginners - Crash Course", "?"), watch("mAFoROnOfHs", "Git & GitHub Crash Course for Beginners [2026]", "?")],
  python: [watch("8DvywoWv6fI", "Python for Everybody - Full University Python Course", "?"), watch("K5KVEU3aaeQ", "?", "?")],
  sql: [watch("HXV3zeQKqGY", "SQL Tutorial - Full Database Course for Beginners", "?"), watch("7S_tz1z_5bA", "SQL Course for Beginners [Full Course]", "?")],
  "google-sheets": [watch("FIkZ1sPmKNw", "?", "?"), watch("N2opj8XzYBY", "?", "?")],
  "social-media-design": [watch("iizK1buYKag", "Canva 101: The Beginner's Guide to Social Media Design", "?"), watch("y5QAZP4RAuA", "Social Media Design Crash Course in Canva (Beginner Friendly)", "?")],
  "social-media-strategy": [watch("ZYWv5max694", "Social Media Marketing for Beginners: Step-by-Step Plan", "?")],
  "graphic-design": [watch("GQS7wPujL2k", "Graphic Design Basics | FREE COURSE", "?")],
  "logo-design": [watch("l9_BM1opTj8", "FULL 1 Hour Logo Design Course (Everything You Need To Know)", "?"), watch("v7KxOAYIusQ", "Free Logo Design Course (Full Process)", "?")],
  "video-editing": [watch("VUMVsGm0xOE", "?", "?"), watch("abFHFXJnUDU", "CapCut Mobile Editing Tutorial - COMPLETE Guide [2024]", "?")],
  "clear-writing": [watch("moIucWGgvMc", "?", "?"), watch("rfZ6aTp5XuA", "Business English: Writing a Business Email", "?")],
  seo: [watch("xsVTqzratPs", "Complete SEO Course for Beginners: Learn to Rank #1 in Google", "?")],
  "content-writing": [watch("vCP0LQR11mg", "FREE 1-hour Freelance Content Writing Course for Beginners : Everything You Need to Know", "?"), watch("mcnhDvavxzw", "Content Writing for Beginners: 7 Steps", "?")],
  "digital-marketing": [watch("PvpRYIl5oo0", "?", "?"), watch("nU-IIXBWlS4", "?", "?")],
  "online-admin": [watch("HYo7J8plEiY", "Calendar Management Course for Virtual Assistants!", "?"), watch("B9jQH95pf0g", "Google Calendar Tutorial for Virtual Assistants", "?")],
  "ui-design": [watch("c9Wg6Cb_YlU", "?", "?"), watch("deJDQ1SZt4A", "UI/UX Design Full Course for Beginners", "?")],
  "node-backend": [watch("Oe421EPjeBE", "?", "?"), watch("ekRpc5YgVZU", "Node.js and Express.js - Complete Course for Beginners", "?")],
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
