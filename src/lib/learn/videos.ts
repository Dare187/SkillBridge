import type { Video } from "./schema";

/**
 * YouTube videos for each skill, in English. Courses cover the whole skill and show on every step; `parts` point
 * at the place in a video that teaches one step, from the chapter times in its description. Run `npm run check-links` after changing anything here.
 */
const watch = (id: string, title: string, channel: string): Video => ({ title, channel, url: `https://www.youtube.com/watch?v=${id}` });

const courses: Record<string, Video[]> = {
  "web-pages": [watch("kUMe1FH4CHE", "Learn HTML – Full Tutorial for Beginners", "freeCodeCamp.org"), watch("HD13eq_Pmp8", "Learn HTML in 1 hour 🌎", "Bro Code")],
  css: [watch("OXGznpKZ_sA", "CSS Tutorial – Full Course for Beginners", "freeCodeCamp.org"), watch("wsTv9y931o8", "Learn CSS Flexbox in 20 Minutes (Course)", "Coding2GO")],
  javascript: [watch("PkZNo7MFNFg", "Learn JavaScript - Full Course for Beginners", "freeCodeCamp.org")],
  github: [watch("RGOj5yH7evk", "Git and GitHub for Beginners - Crash Course", "freeCodeCamp.org"), watch("mAFoROnOfHs", "Git & GitHub Crash Course for Beginners [2026]", "freeCodeCamp.org")],
  python: [watch("8DvywoWv6fI", "Python for Everybody - Full University Python Course", "freeCodeCamp.org"), watch("K5KVEU3aaeQ", "Python Full Course for Beginners", "Programming with Mosh")],
  sql: [watch("HXV3zeQKqGY", "SQL Tutorial - Full Database Course for Beginners", "freeCodeCamp.org"), watch("7S_tz1z_5bA", "SQL Course for Beginners [Full Course]", "Programming with Mosh")],
  "google-sheets": [watch("FIkZ1sPmKNw", "Google Sheets Tutorial for Beginners 🔥", "Coupler․io Academy"), watch("N2opj8XzYBY", "Google Sheets - Full Course", "freeCodeCamp.org")],
  "social-media-design": [watch("iizK1buYKag", "Canva 101: The Beginner's Guide to Social Media Design", "Maggie Stara")],
  "social-media-strategy": [watch("ZYWv5max694", "Social Media Marketing for Beginners: Step-by-Step Plan", "Maggie Stara")],
  "graphic-design": [watch("GQS7wPujL2k", "Graphic Design Basics | FREE COURSE", "Envato")],
  "logo-design": [watch("l9_BM1opTj8", "FULL 1 Hour Logo Design Course (Everything You Need To Know)", "Satori Graphics"), watch("v7KxOAYIusQ", "Free Logo Design Course (Full Process)", "Jeremy Mura")],
  "video-editing": [watch("VUMVsGm0xOE", "CapCut App Video Editing Tutorial - COMPLETE Guide (2025)", "Justin Brown - Primal Video"), watch("abFHFXJnUDU", "CapCut Mobile Editing Tutorial - COMPLETE Guide [2024]", "Trevor Jones")],
  "clear-writing": [watch("moIucWGgvMc", "Write Professional Emails in English | Step-by-Step", "Speak Confident English"), watch("rfZ6aTp5XuA", "Business English: Writing a Business Email", "POC English")],
  seo: [watch("xsVTqzratPs", "Complete SEO Course for Beginners: Learn to Rank #1 in Google", "Ahrefs")],
  "content-writing": [watch("vCP0LQR11mg", "FREE 1-hour Freelance Content Writing Course for Beginners : Everything You Need to Know", "Elna Cain –Actionable Freelance Writing Advice"), watch("mcnhDvavxzw", "Content Writing for Beginners: 7 Steps", "Hannah Lee Kidder - Writer")],
  "digital-marketing": [watch("nU-IIXBWlS4", "Digital Marketing Course Part - 1 🔥| Digital Marketing Tutorial For Beginners | Simplilearn", "Simplilearn")],
  "online-admin": [watch("B9jQH95pf0g", "Google Calendar Tutorial for Virtual Assistants | Master Scheduling & Event Management", "Dr. Wambui Gichigi")],
  "ui-design": [watch("c9Wg6Cb_YlU", "UI / UX Design Tutorial – Wireframe, Mockup & Design in Figma", "freeCodeCamp.org"), watch("deJDQ1SZt4A", "UI/UX Design Full Course for Beginners | Figma Website UI Tutorial", "Dsingr")],
  "node-backend": [watch("Oe421EPjeBE", "Node.js and Express.js - Full Course", "freeCodeCamp.org"), watch("ekRpc5YgVZU", "Node.js and Express.js - Complete Course for Beginners | Learn Node.js in 6 Hours", "Dipesh Malvia")],
  react: [watch("SqcY0GlETPk", "React Tutorial for Beginners", "Programming with Mosh"), watch("bMknfKXIFA8", "React Course - Beginner's Tutorial for React JavaScript Library [2022]", "freeCodeCamp.org")],
  "mobile-apps": [watch("f8Z9JyB2EIE", "React Native Course for Beginners in 2026 | Build a Full Stack React Native App", "JS Mastery")],
  networking: [watch("qiQR5rTSshw", "Computer Networking Course - Network Engineering [CompTIA Network+ Exam Prep]", "freeCodeCamp.org")],
  cybersecurity: [watch("U_P23SqJaDc", "Cyber Security Full Course for Beginner", "My CS"), watch("inWWhr5tnEA", "What Is Cyber Security | How It Works? | Cyber Security In 7 Minutes | Cyber Security | Simplilearn", "Simplilearn")],
  "it-support": [watch("yV5Ge0926CA", "IT Support Full Course: The Ultimate Helpdesk & Networking Primer", "Exam Pass Pro")],
};

/** "skill/step" → the part of a video that teaches it. */
const parts: Record<string, Video> = Object.fromEntries(
  (
    [
      ["web-pages/links", "HD13eq_Pmp8", "9:40"],
      ["css/start", "OXGznpKZ_sA", "1:08"],
      ["css/selectors", "OXGznpKZ_sA", "14:50"],
      ["css/box-model", "OXGznpKZ_sA", "1:11:56"],
      ["css/style-page", "OXGznpKZ_sA", "8:57:23"],
      ["javascript/splash", "PkZNo7MFNFg", "1:24"],
      ["javascript/variables", "PkZNo7MFNFg", "5:56"],
      ["javascript/math", "PkZNo7MFNFg", "14:05"],
      ["javascript/arrays", "PkZNo7MFNFg", "40:44"],
      ["javascript/conditionals", "PkZNo7MFNFg", "1:09:24"],
      ["javascript/loops", "PkZNo7MFNFg", "2:10:15"],
      ["javascript/functions", "PkZNo7MFNFg", "51:41"],
      ["github/first-repo", "RGOj5yH7evk", "7:05"],
      ["github/changes", "RGOj5yH7evk", "17:30"],
      ["github/review", "RGOj5yH7evk", "32:42"],
      ["python/variables", "8DvywoWv6fI", "56:55"],
      ["python/conditions", "8DvywoWv6fI", "1:26:00"],
      ["python/functions", "8DvywoWv6fI", "1:52:48"],
      ["python/loops", "8DvywoWv6fI", "2:15:21"],
      ["python/strings", "8DvywoWv6fI", "2:58:39"],
      ["python/files", "8DvywoWv6fI", "3:27:33"],
      ["python/lists", "8DvywoWv6fI", "3:48:42"],
      ["python/dictionaries", "8DvywoWv6fI", "4:28:44"],
      ["sql/select", "HXV3zeQKqGY", "1:56:11"],
      ["sql/text", "HXV3zeQKqGY", "2:45:13"],
      ["sql/joins", "HXV3zeQKqGY", "3:01:36"],
      ["sql/create", "HXV3zeQKqGY", "1:15:49"],
      ["social-media-strategy/goals", "ZYWv5max694", "4:37"],
      ["graphic-design/communicate", "GQS7wPujL2k", "4:03"],
      ["graphic-design/fonts", "GQS7wPujL2k", "18:02"],
      ["graphic-design/colour", "GQS7wPujL2k", "11:27"],
      ["graphic-design/flyer", "GQS7wPujL2k", "32:58"],
      ["video-editing/first-edit", "VUMVsGm0xOE", "0:19"],
      ["video-editing/cut", "VUMVsGm0xOE", "3:25"],
      ["video-editing/captions", "VUMVsGm0xOE", "8:53"],
      ["video-editing/music", "VUMVsGm0xOE", "15:58"],
      ["seo/how-search-works", "xsVTqzratPs", "1:25"],
      ["seo/titles", "xsVTqzratPs", "46:26"],
      ["node-backend/intro", "Oe421EPjeBE", "4:59"],
      ["node-backend/setup", "Oe421EPjeBE", "7:50"],
      ["node-backend/skeleton", "Oe421EPjeBE", "4:51:50"],
      ["node-backend/routes", "Oe421EPjeBE", "5:39:13"],
      ["node-backend/forms", "Oe421EPjeBE", "6:49:01"],
      ["react/props", "bMknfKXIFA8", "2:52:29"],
      ["react/lists", "bMknfKXIFA8", "3:47:08"],
      ["react/state", "bMknfKXIFA8", "5:32:13"],
    ] as const
  ).map(([step, id, at]) => {
    const course = courses[step.split("/")[0]].find((v) => v.url.endsWith(id))!;
    return [step, { ...course, start: at.split(":").reduce((total, n) => total * 60 + Number(n), 0) }];
  }),
);

/** Every "skill/step" named in `parts`, so a test can catch one that no longer exists. */
export const stepsWithParts = Object.keys(parts);

export const videosFor = (skillId: string, stepId: string): Video[] => {
  const part = parts[`${skillId}/${stepId}`];
  return [...(part ? [part] : []), ...(courses[skillId] ?? []).filter((v) => v.url !== part?.url)];
};
