import { computerPaths } from "./catalogue-computer";
import { creativePaths } from "./catalogue-creative";
import { techPaths } from "./catalogue-tech";
import type { LearnStep, SkillPath } from "./schema";
import { videosFor } from "./videos";

/**
 * The skill paths. Links were taken from each provider's own pages in December 2026. When adding a path, open
 * every link first, use free lessons only, run `npm run check-links`, and never let AI write one: it can invent pages that don't exist.
 * Step ids are saved with people's progress, so don't rename them.
 */

const canva = (slug: string) => `https://www.canva.com/design-school/lessons/${slug}`;
const canvaSocial = (slug: string) => `https://www.canva.com/design-school/courses/social-media-mastery/view/${slug}/${slug}`;
const sheetsHelp = (path: string) => `https://support.google.com/docs/${path}?hl=en`;
const mdn = (slug: string) => `https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/${slug}`;

const written: SkillPath[] = [
  {
    id: "social-media-design",
    name: "Social media design",
    summary: "Make clear, good-looking posts for a business, school or club.",
    outcome: "A set of matching posts and a one-week posting plan you can show to a business.",
    app: { name: "Canva", url: "https://www.canva.com", note: "You'll need a free Canva account. Sign in before you open the lessons, because some of them ask for it." },
    matches: /\b(graphic|design|canva|social media|content|visual|marketing|creative)/i,
    steps: [
      {
        id: "find-your-way",
        title: "Find your way around Canva",
        minutes: 20,
        resource: { title: "Navigating Canva's homepage", provider: "Canva Design School", kind: "lesson", url: canva("navigating-the-homepage") },
        task: "Open Canva, start a new Instagram post, and find where templates, text and uploads are.",
        proof: "Say which template you opened and one thing you changed.",
        check: { question: "What is a template?", options: ["A ready-made design you can change", "A paid advert", "A type of font"], answer: 0, why: "A template gives you a starting layout. You change the words, colours and pictures." },
      },
      {
        id: "words",
        title: "Choose words and fonts",
        minutes: 30,
        resource: { title: "Text and the Font Library", provider: "Canva Design School", kind: "lesson", url: canva("finding-fonts-and-using-text") },
        task: "Make a post with one short headline and one line of detail. Use no more than two fonts.",
        proof: "Write your headline and say which two fonts you used, and why.",
        check: { question: "Why keep to one or two fonts in a post?", options: ["More fonts cost more", "It is easier to read and looks tidy", "Canva allows only two"], answer: 1, why: "Too many fonts compete with each other, so the message gets lost." },
      },
      {
        id: "photos",
        title: "Use your own photos",
        minutes: 30,
        resource: { title: "Uploading and editing photos", provider: "Canva Design School", kind: "lesson", url: canva("uploading-and-editing-photos") },
        task: "Take a photo of a product or object in daylight, upload it, crop it and put it in a post.",
        proof: "Say what you photographed and what you did to improve it.",
        check: { question: "Which photo is safest to use for a client's post?", options: ["Any photo from an internet search", "A photo you took yourself", "A photo from a competitor's page"], answer: 1, why: "You have the right to use your own photo. Other people's photos usually need permission." },
      },
      {
        id: "elements",
        title: "Add shapes, icons and space",
        minutes: 35,
        resource: { title: "Exploring the Element Library", provider: "Canva Design School", kind: "lesson", url: canva("using-and-editing-elements") },
        task: "Improve your post with one shape or icon, then remove anything that isn't needed.",
        proof: "Say what you added, what you removed, and why.",
        check: { question: "What does empty space around text do?", options: ["Wastes the design", "Makes the file smaller", "Helps people see the main message"], answer: 2, why: "Space separates things, so the eye goes to what matters first." },
      },
      {
        id: "contrast",
        title: "Make it easy to read",
        minutes: 25,
        resource: { title: "Colour, contrast & clarity", provider: "Canva Design School", kind: "lesson", url: canvaSocial("color-contrast-clarity") },
        task: "Look at your post on a phone from arm's length. Fix any words that are hard to read.",
        proof: "Say which colours you used for the text and background, and what you changed.",
        check: { question: "Which is easiest to read?", options: ["Yellow text on white", "Dark brown text on cream", "Red text on orange"], answer: 1, why: "Dark on light has strong contrast. The other two pairs are too close to each other." },
      },
      {
        id: "style",
        title: "Give a business its own style",
        minutes: 45,
        resource: { title: "Define your style", provider: "Canva Design School", kind: "lesson", url: canvaSocial("define-your-style") },
        task: "Pick a real or made-up business. Choose two colours and two fonts for it, then make three matching posts.",
        proof: "Name the business, list the colours and fonts, and describe the three posts. Add a link if you can.",
        check: { question: "Why use the same colours and fonts in every post?", options: ["So people recognise the business", "So posts load faster", "Because apps require it"], answer: 0, why: "Repeating a look helps people know who is speaking before they read the name." },
      },
      {
        id: "plan",
        title: "Plan a week of posts",
        minutes: 45,
        resource: { title: "Plan ahead", provider: "Canva Design School", kind: "lesson", url: canvaSocial("plan-ahead") },
        task: "Write a seven-day plan for that business: the day, the topic, and what each post should make people do.",
        proof: "Paste your seven-day plan.",
        check: { question: "What should each planned post have?", options: ["A clear purpose", "At least ten hashtags", "The price of everything"], answer: 0, why: "If you can't say what a post is for, people won't know what to do with it." },
      },
      {
        id: "share",
        title: "Finish and share your set",
        minutes: 40,
        resource: { title: "Sharing, collaborating and downloading", provider: "Canva Design School", kind: "lesson", url: canva("sharing-collaborating-and-downloading") },
        task: "Download your three posts. Show them to someone, ask what they would change, and make one improvement.",
        proof: "Say who you showed (no full names), what they said, and what you improved. Add a view link if you can.",
        check: { question: "Which link lets a client look at your design but not change it?", options: ["An edit link", "A view-only link", "Your account password"], answer: 1, why: "A view-only link shows the design safely. Never share your password." },
      },
    ],
  },
  {
    id: "google-sheets",
    name: "Spreadsheets",
    summary: "Record sales, spending or lists, and let the sheet do the maths.",
    outcome: "A working sales or budget tracker with totals, a summary and a chart.",
    app: { name: "Google Sheets", url: "https://sheets.google.com", note: "You'll need a Google account. Google Sheets is free for personal use." },
    matches: /\b(spreadsheet|excel|sheets|digital skills|bookkeep|account|budget|data|record|numbers|numerical|analytic)/i,
    steps: [
      {
        id: "first-sheet",
        title: "Make your first sheet",
        minutes: 30,
        resource: { title: "Get started with Google Sheets", provider: "Google Help", kind: "lesson", url: sheetsHelp("topic/9055343") },
        task: "Create a sheet with the columns Date, Item, Quantity and Price. Add ten rows of real or made-up sales.",
        proof: "Say what your sheet records and list its columns.",
        check: { question: "What is cell B3?", options: ["Row B, column 3", "Column B, row 3", "The third sheet"], answer: 1, why: "The letter is the column and the number is the row." },
      },
      {
        id: "tidy",
        title: "Keep it tidy",
        minutes: 30,
        resource: { title: "Edit & format a spreadsheet", provider: "Google Help", kind: "lesson", url: sheetsHelp("topic/9055295") },
        task: "Make the heading row bold, freeze it, and show the Price column as money.",
        proof: "Say how you formatted your sheet and what became easier to read.",
        check: { question: "Why put one kind of information in each column?", options: ["So you can sort and total it", "To use more columns", "It changes nothing"], answer: 0, why: "Mixed columns can't be added up or sorted properly." },
      },
      {
        id: "formulas",
        title: "Write your first formulas",
        minutes: 40,
        resource: { title: "Add formulas & functions", provider: "Google Help", kind: "lesson", url: sheetsHelp("answer/46977") },
        task: "Add a Total column that multiplies Quantity by Price, and copy it down all ten rows.",
        proof: "Paste one of your formulas and say what it works out.",
        check: { question: "What does every formula start with?", options: ["#", "=", "@"], answer: 1, why: "The equals sign tells the sheet to work something out." },
      },
      {
        id: "sum-average",
        title: "Total it up",
        minutes: 30,
        resource: { title: "See the sum & average", provider: "Google Help", kind: "lesson", url: sheetsHelp("answer/66032") },
        task: "Work out your total sales and your average sale using SUM and AVERAGE.",
        proof: "Paste both formulas and their answers.",
        check: { question: "What does =SUM(D2:D11) do?", options: ["Counts the words in D2 to D11", "Adds the numbers from D2 to D11", "Adds only D2 and D11"], answer: 1, why: "The colon means every cell from the first to the last." },
      },
      {
        id: "decisions",
        title: "Make the sheet decide",
        minutes: 45,
        resource: { title: "IF function", provider: "Google Help", kind: "lesson", url: sheetsHelp("answer/3093364") },
        task: "Add a column that says \"Restock\" when Quantity is low and \"OK\" when it isn't.",
        proof: "Paste your IF formula and explain it in your own words.",
        check: { question: "What does =IF(C2<5,\"Restock\",\"OK\") show when C2 is 3?", options: ["OK", "Restock", "3"], answer: 1, why: "3 is less than 5, so the first answer is shown." },
      },
      {
        id: "countif",
        title: "Count what matters",
        minutes: 40,
        resource: { title: "COUNTIF", provider: "Google Help", kind: "lesson", url: sheetsHelp("answer/3093480") },
        task: "Count how many times you sold your most common item.",
        proof: "Paste your COUNTIF formula and its answer.",
        check: { question: "When would you use COUNTIF?", options: ["To count rows that match a rule", "To add prices", "To change colours"], answer: 0, why: "COUNTIF counts only the cells that match what you ask for." },
      },
      {
        id: "sort-filter",
        title: "Sort and filter",
        minutes: 35,
        resource: { title: "Sort, filter, or format data", provider: "Google Help", kind: "lesson", url: sheetsHelp("topic/9066125") },
        task: "Sort your sales from biggest to smallest, then filter to show one item only.",
        proof: "Say what sorting and filtering helped you notice.",
        check: { question: "What does a filter do to the rows it hides?", options: ["Deletes them", "Keeps them, just out of sight", "Moves them to a new sheet"], answer: 1, why: "Remove the filter and every row comes back." },
      },
      {
        id: "chart",
        title: "Show it in a chart",
        minutes: 40,
        resource: { title: "Create & edit charts", provider: "Google Help", kind: "lesson", url: sheetsHelp("topic/9055207") },
        task: "Make a bar chart of total sales for each item, with a clear title.",
        proof: "Describe your chart and the one thing it shows best.",
        check: { question: "Which chart is best for comparing five products?", options: ["A bar chart", "A line chart", "No chart can do this"], answer: 0, why: "Bars are easy to compare side by side. Lines suit changes over time." },
      },
      {
        id: "deeper",
        title: "Go deeper with a full course",
        minutes: 210,
        resource: { title: "Google Sheets full course", provider: "freeCodeCamp on YouTube", kind: "video", url: "https://www.youtube.com/watch?v=N2opj8XzYBY", note: "About 3 hours. Watch it in parts and try each one in your sheet." },
        task: "Use three things from the video that you haven't tried before in your own sheet.",
        proof: "List the three things and how you used each one.",
        check: { question: "What is the best way to learn from a long video?", options: ["Watch it all at once", "Pause and try each part yourself", "Play it at double speed only"], answer: 1, why: "Doing it yourself is what makes it stick." },
      },
      {
        id: "tracker",
        title: "Build your tracker",
        minutes: 90,
        resource: { title: "Google Sheets function list", provider: "Google Help", kind: "lesson", url: sheetsHelp("table/25273"), note: "Use this to look up any function you need." },
        task: "Build a tracker for a real shop, club or household: records, totals, one IF column, a summary and a chart.",
        proof: "Say who it's for, what it tracks and what it tells them. Add a view-only link if you can.",
        check: { question: "Before you share a sheet with a view link, what should you check?", options: ["That it has no private information", "That it has many colours", "That it is very long"], answer: 0, why: "Anyone with the link can read everything in it." },
      },
    ],
  },
  {
    id: "web-pages",
    name: "Building web pages (HTML)",
    summary: "Write the code behind web pages, starting from nothing.",
    outcome: "A web page about a real business or project, built by you from a blank file.",
    app: { name: "MDN Playground", url: "https://developer.mozilla.org/en-US/play", note: "Write code and see the page beside it, in your browser. A computer is easier than a phone for this skill." },
    matches: /\b(html|css|web|coding|programming|software|version control|git\b|developer)/i,
    steps: [
      {
        id: "syntax",
        title: "Learn how HTML works",
        minutes: 90,
        resource: { title: "Basic HTML syntax", provider: "MDN Web Docs", kind: "lesson", url: mdn("Basic_HTML_syntax") },
        task: "Write a page with your first name and one sentence about something you like.",
        proof: "Paste your code.",
        check: { question: "Which one closes a paragraph?", options: ["<p>", "</p>", "<end>"], answer: 1, why: "A closing tag has a forward slash before the name." },
      },
      {
        id: "head",
        title: "Name your page",
        minutes: 60,
        resource: { title: "What's in the head? Web page metadata", provider: "MDN Web Docs", kind: "lesson", url: mdn("Webpage_metadata") },
        task: "Add a title, a character set and a description to your page.",
        proof: "Paste your <head> section.",
        check: { question: "Where does the <title> text appear?", options: ["In the browser tab", "At the bottom of the page", "Nowhere"], answer: 0, why: "The title names the tab and the page in search results." },
      },
      {
        id: "headings",
        title: "Use headings and paragraphs",
        minutes: 75,
        resource: { title: "Headings and paragraphs", provider: "MDN Web Docs", kind: "lesson", url: mdn("Headings_and_paragraphs") },
        task: "Write a page about a local business with one main heading and three sections.",
        proof: "Paste your code or list your headings in order.",
        check: { question: "How many main <h1> headings should a page usually have?", options: ["One", "Five", "One for each paragraph"], answer: 0, why: "One main heading says what the page is about. Sections use <h2> and below." },
      },
      {
        id: "lists",
        title: "Make lists",
        minutes: 60,
        resource: { title: "Lists", provider: "MDN Web Docs", kind: "lesson", url: mdn("Lists") },
        task: "Add a list of products or services, and numbered steps for how to order.",
        proof: "Paste both lists and say why each type fits.",
        check: { question: "Which tag makes a numbered list?", options: ["<ul>", "<ol>", "<nl>"], answer: 1, why: "\"ol\" means ordered list. \"ul\" is unordered, with bullets." },
      },
      {
        id: "structure",
        title: "Lay out a whole page",
        minutes: 75,
        resource: { title: "Structuring documents", provider: "MDN Web Docs", kind: "lesson", url: mdn("Structuring_documents") },
        task: "Give your page a header, a navigation area, main content and a footer.",
        proof: "Paste your page's structure and say what goes in each part.",
        check: { question: "What belongs in <main>?", options: ["The content that is special to this page", "The copyright line", "The browser settings"], answer: 0, why: "Headers, menus and footers repeat across pages. <main> doesn't." },
      },
      {
        id: "links",
        title: "Link things together",
        minutes: 75,
        resource: { title: "Creating links", provider: "MDN Web Docs", kind: "lesson", url: mdn("Creating_links") },
        task: "Add three links with clear words: one to another site, one to an email address, and one to a section of your page.",
        proof: "Paste your three links.",
        check: { question: "Which link text is most helpful?", options: ["Click here", "See our price list", "Link"], answer: 1, why: "People, and screen readers, should know where a link goes before opening it." },
      },
      {
        id: "challenge-page",
        title: "Challenge: structure a page",
        minutes: 90,
        resource: { title: "Structuring a page of content", provider: "MDN Web Docs", kind: "lesson", url: mdn("Structuring_a_page_of_content") },
        task: "Do the challenge without looking at the answer first.",
        proof: "Paste your code and say which part was hardest.",
        check: { question: "You're stuck on a challenge. What should you try first?", options: ["Copy the answer", "Re-read the lesson and test one small part", "Give up"], answer: 1, why: "Testing one small piece at a time is how developers find problems." },
      },
      {
        id: "images",
        title: "Add images properly",
        minutes: 75,
        resource: { title: "HTML images", provider: "MDN Web Docs", kind: "lesson", url: mdn("HTML_images") },
        task: "Add two images to your page, each with alt text.",
        proof: "Paste your two image tags.",
        check: { question: "What is alt text for?", options: ["Describing the image for people who can't see it", "Making the image bigger", "Hiding the image"], answer: 0, why: "Screen readers read it aloud, and it shows if the image doesn't load." },
      },
      {
        id: "tables",
        title: "Show information in a table",
        minutes: 60,
        resource: { title: "HTML table basics", provider: "MDN Web Docs", kind: "lesson", url: mdn("HTML_table_basics") },
        task: "Add a price list or opening hours as a table with headings.",
        proof: "Paste your table code.",
        check: { question: "What is a table for?", options: ["Placing menus and pictures", "Information in rows and columns", "Making text bold"], answer: 1, why: "Tables are for data. Page layout is done in other ways." },
      },
      {
        id: "forms",
        title: "Collect information with a form",
        minutes: 90,
        resource: { title: "Forms and buttons in HTML", provider: "MDN Web Docs", kind: "lesson", url: mdn("HTML_forms") },
        task: "Add a contact form with a name, an email, a message and a button. Label every box.",
        proof: "Paste your form code.",
        check: { question: "Why does every box need a <label>?", options: ["So people know what to type", "To change its colour", "It isn't needed"], answer: 0, why: "Labels help everyone, and screen readers depend on them." },
      },
      {
        id: "debugging",
        title: "Find and fix mistakes",
        minutes: 60,
        resource: { title: "Debugging HTML", provider: "MDN Web Docs", kind: "lesson", url: mdn("Debugging_HTML") },
        task: "Check your whole page for mistakes and fix every one you find.",
        proof: "List what you found and how you fixed it.",
        check: { question: "What often happens when you forget a closing tag?", options: ["The computer breaks", "The browser guesses, and the page can look wrong", "The page is deleted"], answer: 1, why: "Browsers try to repair HTML, so mistakes can be hidden until something looks odd." },
      },
      {
        id: "final-page",
        title: "Build your own page",
        minutes: 180,
        resource: { title: "HTML lessons to look back at", provider: "MDN Web Docs", kind: "lesson", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content" },
        task: "From a blank file, build a page for a real business, club or project. Use headings, a list, links, an image, a table and a form.",
        proof: "Say who the page is for and paste the code or add a link.",
        check: { question: "What shows a skill best to someone hiring?", options: ["Saying you are good at it", "Something you built that they can look at", "The number of videos you watched"], answer: 1, why: "Real work lets people judge for themselves." },
      },
    ],
  },
  ...techPaths,
  ...creativePaths,
  ...computerPaths,
];

/** Turn the options round so that the right answer isn't usually the first one. */
function turned(step: LearnStep, i: number): LearnStep {
  const { options, answer } = step.check;
  if (answer !== 0) return step;
  const by = i % options.length;
  return { ...step, check: { ...step.check, options: options.map((_, n) => options[(n - by + options.length) % options.length]), answer: by } };
}

export const skillPaths: SkillPath[] = written.map((p) => ({
  ...p,
  steps: p.steps.map(turned).map((s) => ({ ...s, videos: videosFor(p.id, s.id).filter((v) => v.url !== s.resource.url) })),
}));

export const findSkillPath = (id: string) => skillPaths.find((p) => p.id === id) ?? null;
