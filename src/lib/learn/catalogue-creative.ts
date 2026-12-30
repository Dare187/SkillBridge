import type { SkillPath } from "./schema";
import { from } from "./step";

/** Design, video, writing, marketing and admin paths. The rules at the top of catalogue.ts apply here too. */

const basics = (slug: string) => `https://www.canva.com/design-school/courses/graphic-design-basics-from-the-experts/view/${slug}`;
const logo = (slug: string) => `https://www.canva.com/design-school/courses/creating-a-logo/view/${slug}`;
const writing = (slug: string) => `https://developers.google.com/tech-writing/one/${slug}`;
const search = (slug: string) => `https://developers.google.com/search/docs/${slug}`;
const help = (path: string) => `https://support.google.com/${path}?hl=en`;
const capcut = (slug: string) => `https://www.capcut.com/resource/${slug}`;
const hubspotCourse = (slug: string) => `https://academy.hubspot.com/courses/${slug}`;

const canva = from("Canva Design School");
const google = from("Google");
const gHelp = from("Google Help");
const cap = from("CapCut");
const yt = from("YouTube Help");
const hub = from("HubSpot Academy");

const canvaApp = { name: "Canva", url: "https://www.canva.com", note: "You'll need a free Canva account. Sign in before you open the lessons, because some of them ask for it." };
const docsApp = { name: "Google Docs", url: "https://docs.google.com", note: "You'll need a free Google account." };

export const creativePaths: SkillPath[] = [
  {
    id: "graphic-design",
    name: "Graphic design basics",
    summary: "Learn the rules that make a design look professional.",
    outcome: "A flyer for a real business or event, and the reasons behind each choice.",
    app: canvaApp,
    matches: /\b(graphic|design|visual|creative|branding)/i,
    steps: [
      canva("communicate", "Design with a message", 40, ["Design to communicate", basics("design-to-communicate/design-to-communicate")], "Find two flyers near you or online. Write what each one wants people to do.", "Describe both flyers and say which one is clearer, and why.", ["What should you decide before you start designing?", ["What you want people to understand or do", "Which effects to use", "How many colours exist"], 0, "Every choice after that should help the message."]),
      canva("moodboard", "Collect ideas in a mood board", 45, ["Moodboard magic", basics("moodboard-magic/creating-effective-moodboards")], "Make a mood board for a food business: colours, photos and lettering that fit together.", "Say what feeling your board gives and list what's on it.", ["What is a mood board for?", ["Agreeing on a look before designing", "Selling a design", "Storing old files"], 0, "It is quicker to change a mood board than a finished design."]),
      canva("proximity", "Group things that belong together", 40, ["Practise proximity", basics("practise-proximity/proximity-in-design")], "Lay out an event notice so that the date, time and place sit together.", "Say how you grouped the details and what you moved apart.", ["What do people assume about things placed close together?", ["That they are related", "That they are mistakes", "That they cost more"], 0, "Spacing tells people what goes with what."]),
      canva("alignment", "Line things up", 40, ["Ace alignment", basics("ace-alignment/aligning-elements-for-balance")], "Take your event notice and line every item up with at least one other.", "Say what you lined up and how the notice changed.", ["What does good alignment do?", ["Makes a design look tidy and planned", "Makes text bigger", "Adds colour"], 0, "Items that share an edge look like they belong to one design."]),
      canva("fonts", "Choose and pair fonts", 50, ["What the font!?", basics("what-the-font/choosing-the-right-font")], "Set the same headline in three fonts: one for a bank, one for a toy shop and one for a wedding.", "Name the fonts and say why each fits.", ["What should you check first when choosing a font?", ["That people can read it easily", "That nobody else uses it", "That it is the newest"], 0, "A beautiful font that can't be read has failed."]),
      canva("contrast", "Make the main thing stand out", 40, ["Make it pop!", basics("make-it-pop/creating-impactful-designs-with-contrast")], "Make one part of your notice clearly the most important, using size, weight or colour.", "Say what stands out now and how you did it.", ["If everything on a flyer is big and bold, what happens?", ["Nothing stands out", "Everything is easier to read", "It prints faster"], 0, "Contrast works only when some things are quieter."]),
      canva("colour", "Use colour on purpose", 50, ["Color combinations", basics("color-combinations/color-combinations")], "Pick three colours for the food business and use them in one design.", "List your colours and what each one is for.", ["Why keep to a few colours?", ["The design feels like one piece", "More colours aren't allowed", "It makes the file open"], 0, "A small set of colours is easier to repeat and recognise."]),
      canva("flyer", "Design a real flyer", 120, ["Share and publish", basics("share-and-publish/sharing-and-publishing-your-designs")], "Design a flyer for a real business, event or club. Ask two people what they notice first, then improve it.", "Say who it's for, what people noticed first and what you changed. Add a view link if you can.", ["Someone notices the wrong thing first. What should you do?", ["Change the sizes or contrast so the main message wins", "Tell them to look again", "Add more text"], 0, "The design should guide the eye without you explaining it."]),
    ],
  },
  {
    id: "logo-design",
    name: "Logo design",
    summary: "Design a simple logo and show a client how to use it.",
    outcome: "A logo for a real or made-up business, with a one-page guide.",
    app: canvaApp,
    matches: /\b(logo|brand|graphic|visual identity)/i,
    steps: [
      canva("how-logos-work", "See how logos work", 35, ["The how and why of designing logos", logo("the-how-and-why-of-designing-logos/how-logos-work")], "Pick three logos you see every day. Write what makes each easy to remember.", "List the three and what you noticed.", ["What makes a logo easy to remember?", ["It is simple", "It has many details", "It uses every colour"], 0, "Simple shapes are recognised quickly, even when small."]),
      canva("psychology", "Match the logo to the business", 40, ["The psychology of logo design", logo("the-psychology-of-logo-design/psychology-of-logo-design")], "Choose a business. Write three words people should feel when they see its logo.", "Name the business, the three words, and the shapes or colours that suit them.", ["Who should a logo appeal to most?", ["The business's customers", "The designer", "Other designers"], 0, "Your own taste matters less than what the customers understand."]),
      canva("process", "Sketch before you design", 60, ["The logo design thinking process", logo("the-logo-design-thinking-process/how-to-make-a-logo")], "Draw ten small, quick ideas on paper. Circle the best two.", "Describe your best two ideas and why you chose them.", ["Why sketch many ideas first?", ["The first idea is rarely the best", "Clients count them", "Paper is required"], 0, "Quick sketches let you try and throw away ideas cheaply."]),
      canva("make-it", "Build your logo", 90, ["Make a logo from scratch with Canva", logo("make-a-logo-from-scratch-with-canva/creating-your-logo")], "Build your best idea from simple shapes and letters. Don't copy another logo. Test it very small and in black and white.", "Describe the logo and what you changed after testing it. Add a view link if you can.", ["Why test a logo in black and white?", ["It must still work without colour", "Colour isn't allowed", "It saves time"], 0, "Logos end up on stamps, receipts and photocopies."]),
      canva("guide", "Write a one-page guide", 75, ["Why logo guidelines are important", logo("why-logo-guidelines-are-important/how-to-make-a-logo-style-sheet")], "Make one page showing the logo, its colours and fonts, and two things people must not do to it.", "Paste your two rules and say why each matters.", ["What is a logo guide for?", ["Keeping the logo the same everywhere", "Making it more expensive", "Explaining the company's history"], 0, "Without a guide, people stretch it and change its colours."]),
    ],
  },
  {
    id: "video-editing",
    name: "Video filming and editing",
    summary: "Plan, film and edit short videos with a phone.",
    outcome: "Three finished short videos with captions and clear sound.",
    app: { name: "CapCut", url: "https://www.capcut.com", note: "The free version is enough. Skip anything marked Pro. Always film your own clips, and ask before you film anyone." },
    matches: /\b(video|film|content creation|storytelling|multimedia)/i,
    steps: [
      yt("film", "Film well with a phone", 50, ["Tips to film with mobile", help("youtube/answer/12948118")], "Film the same 10-second clip twice: once facing a window and once with the window behind you.", "Say which clip looks better and why.", ["Where should the light be?", ["In front of the person you're filming", "Behind them", "It doesn't matter"], 0, "Light from behind turns a face into a dark shape."]),
      yt("prepare", "Prepare before you film", 45, ["Filming tips", help("youtube/answer/12340105")], "Plan a 30-second video: what you'll show, in what order, and where.", "Paste your plan.", ["Why plan before filming?", ["You film what you need and waste less time", "It makes the video longer", "Phones require it"], 0, "Missing a shot often means going back to film again."]),
      cap("first-edit", "Make your first edit", 75, ["How to start video editing as a complete beginner", capcut("how-to-start-video-editing-as-a-complete-beginner")], "Follow the lesson with three clips you filmed yourself, then export the video.", "Say what your three clips show and what you cut out.", ["What does trimming a clip do?", ["Removes parts from its start or end", "Makes it brighter", "Adds music"], 0, "Most first edits get better just by cutting."]),
      cap("cut", "Cut out what isn't needed", 60, ["How to cut and edit video clips", capcut("cut-edit-video-clips"), "The steps are for a computer. On a phone, tap a clip and use Split and Delete."], "Take a one-minute clip and cut it to 20 seconds without losing the point.", "Say what you removed and how you decided.", ["Which part should you cut first?", ["Pauses and anything that repeats", "The main point", "The ending"], 0, "Every second should give people a reason to stay."]),
      cap("captions", "Add captions", 60, ["How to add subtitles in CapCut", capcut("how-to-add-subtitle-in-capcut")], "Add captions to a video with speech. Read every word and fix the mistakes.", "Say how many mistakes you fixed and paste two of them.", ["Why add captions?", ["Many people watch without sound, and some can't hear it", "They make the file smaller", "They hide mistakes"], 0, "Always check automatic captions, especially names."]),
      cap("music", "Use music and pictures", 60, ["How to make a video with pictures and music", capcut("make-a-video-with-pictures-and-music")], "Make a 20-second video from your own photos, with music you're allowed to use.", "Say where the music came from and how you matched it to the pictures.", ["Which music is safe to use for a client?", ["Music you have permission or a licence to use", "Any popular song", "Any song under a minute"], 0, "Using a song without permission can get a video removed. A free app's music may not cover business use, so check."]),
      canva("hook", "Win the first few seconds", 60, ["Master your videos", "https://www.canva.com/design-school/courses/social-media-mastery/view/master-your-videos/master-your-videos"], "Make two different openings for the same video. Ask three people which one they'd keep watching.", "Describe both openings and what people said.", ["What should the start of a short video do?", ["Show why it's worth watching", "Thank everyone", "Show a long logo"], 0, "People decide in moments whether to stay."]),
      cap("portfolio", "Make three videos to show", 240, ["CapCut beginner guide to look back at", capcut("capcut-tutorial-for-beginners")], "Make three finished videos of under a minute: one that explains, one that sells and one that tells a story.", "Describe all three and what you'd do better next time. Add links if you can.", ["What belongs in a portfolio?", ["Your best few pieces", "Everything you've ever made", "Other people's videos"], 0, "A few strong pieces beat many weak ones."]),
    ],
  },
  {
    id: "clear-writing",
    name: "Clear writing",
    summary: "Write emails, posts and documents that people understand the first time.",
    outcome: "A short document, edited until every sentence earns its place.",
    app: docsApp,
    matches: /\b(writ|communication|copy|report|documentation|email)/i,
    steps: [
      google("words", "Use the right words", 35, ["Words", writing("words")], "Take a message you've sent. Replace any word a stranger wouldn't know.", "Paste the before and after.", ["You use a term your reader may not know. What should you do?", ["Explain it the first time", "Use it more often", "Put it in capitals"], 0, "One short explanation saves the reader from guessing."]),
      google("active", "Say who does what", 40, ["Active voice", writing("active-voice")], "Write five sentences that say who does what. Then rewrite any that hide the doer.", "Paste your five sentences.", ["Which one is active?", ["The report was sent.", "Ada sent the report.", "The report has been sent."], 1, "It names who did it, so nobody has to ask."]),
      google("clear", "Make sentences clear", 35, ["Clear sentences", writing("clear-sentences")], "Find three weak verbs in your own writing and replace them with exact ones.", "Paste the three changes.", ["Which is clearer?", ["An issue happened with the payment.", "The bank rejected the payment.", "There was a payment thing."], 1, "An exact verb tells the reader what really happened."]),
      google("short", "Keep sentences short", 45, ["Short sentences", writing("short-sentences")], "Cut a 100-word message to 60 words without losing anything important.", "Paste the shorter version.", ["How many ideas should most sentences hold?", ["One", "Three", "As many as fit"], 0, "Split long sentences and each idea gets its own space."]),
      google("lists", "Use lists well", 40, ["Lists and tables", writing("lists-and-tables")], "Turn a paragraph of instructions into a numbered list.", "Paste your list.", ["When should a list be numbered?", ["When the order matters", "Always", "When it's short"], 0, "Numbers tell people to follow the items in order."]),
      google("paragraphs", "Build good paragraphs", 35, ["Paragraphs", writing("paragraphs")], "Write three paragraphs on one topic. Start each with its main point.", "Paste only the first sentence of each. They should tell the story alone.", ["What should a paragraph's first sentence do?", ["Give the main point", "Greet the reader", "Repeat the title"], 0, "Many people read only the first line of each paragraph."]),
      google("audience", "Write for your reader", 40, ["Audience", writing("audience")], "Explain the same thing twice: once to a child and once to a colleague.", "Paste both versions.", ["What should you know before you write?", ["Who will read it and what they already know", "How long it must look", "Which font to use"], 0, "The right amount of detail depends on the reader."]),
      google("document", "Write a full document", 100, ["Documents", writing("documents")], "Write a one-page guide to something you know well. Ask someone to follow it, then fix what confused them.", "Say what confused your reader and paste the part you rewrote.", ["How do you find out if a guide is clear?", ["Watch someone use it", "Read it once yourself", "Make it longer"], 0, "You already know what you meant. A new reader doesn't."]),
    ],
  },
  {
    id: "seo",
    name: "Getting found on Google (SEO)",
    summary: "Help pages show up when people search.",
    outcome: "A search check for a real website, with five fixes in order of importance.",
    app: { name: "Google Search", url: "https://www.google.com", note: "All you need is a browser. Google Docs is useful for your notes." },
    matches: /\b(seo|search engine|marketing|content|website)/i,
    steps: [
      google("how-search-works", "See how search works", 45, ["In-depth guide to how Google Search works", search("fundamentals/how-search-works")], "Explain in your own words how a new page ends up in search results.", "Paste your explanation, in under 100 words.", ["Can you pay Google to rank higher in the normal results?", ["Yes", "No", "Only in some countries"], 1, "Adverts are separate, and they're labelled."]),
      google("starter", "Learn the basics of SEO", 75, ["SEO starter guide", search("fundamentals/seo-starter-guide")], "Choose a small website. List three things it does well and three it could improve.", "Name the site and paste both lists.", ["What helps a page most over time?", ["Being useful to the people searching", "Repeating one word many times", "Hidden text"], 0, "Tricks can hurt a site. Useful pages last."]),
      google("helpful", "Judge if a page is helpful", 60, ["Creating helpful, reliable, people-first content", search("fundamentals/creating-helpful-content")], "Search for a question you know the answer to. Judge the top result using the lesson's questions.", "Say what you searched and whether the page truly helped.", ["Who should a page be written for first?", ["People", "Search engines", "Other writers"], 0, "Search engines try to reward pages that satisfy people."]),
      google("titles", "Write better titles", 45, ["Title links", search("appearance/title-link")], "Rewrite the titles of three pages so that each says exactly what's inside.", "Paste the old and new titles.", ["Which title is best?", ["Home", "Birthday cakes in Ibadan: prices and orders", "Cakes cakes cakes cheap cakes"], 1, "It tells people what they'll get and where."]),
      google("snippets", "Write better descriptions", 45, ["Snippets", search("appearance/snippet")], "Write a short description for each of your three pages.", "Paste your three descriptions.", ["What is a description under a search result for?", ["Helping people decide whether to open the page", "Listing every keyword", "Showing the price of the site"], 0, "Google may show its own text instead, but a good one is often used."]),
      google("check", "Do a search check for a business", 120, ["SEO starter guide to look back at", search("fundamentals/seo-starter-guide")], "Check a real small business online: its titles, descriptions, helpfulness and how it looks on a phone. Write five fixes, most important first.", "Paste your five fixes and why the first comes first.", ["What should come first in your list of fixes?", ["The one that helps visitors most", "The easiest one", "The newest trick"], 0, "Clients want to know what is worth doing first."]),
    ],
  },
  {
    id: "content-writing",
    name: "Writing articles and web content",
    summary: "Plan, write and edit articles for a business.",
    outcome: "Three finished articles and a content plan.",
    app: { ...docsApp, note: "You'll need free Google and HubSpot Academy accounts." },
    matches: /\b(content|copywriting|blog|article|storytelling|writing)/i,
    steps: [
      hub("course", "Take the content marketing course", 560, ["Content Marketing certification course", hubspotCourse("content-marketing"), "Free, and a little over 8 hours. Take it in parts and make notes."], "Finish the course and try its test. If you earn the certificate, save it.", "Say three things you'll use in your own writing, and whether you earned the certificate.", ["What is content marketing?", ["Earning attention by being useful", "Paying for every view", "Sending messages to strangers"], 0, "Helpful content brings people in and builds trust."]),
      google("first-article", "Write your first article", 150, ["Helpful content questions to check against", search("fundamentals/creating-helpful-content")], "Write 500 words answering a question that a business's customers really ask. Use your own words and check your facts.", "Paste the title, the opening paragraph and where you checked your facts.", ["You find the perfect paragraph on another site. What should you do?", ["Copy it", "Learn from it, then write your own and credit the source", "Change three words"], 1, "Copying can cost you the client, even with a few words changed."]),
      google("edit", "Edit it hard", 75, ["Short sentences to look back at", writing("short-sentences")], "Leave the article for a day. Then cut a fifth of it and read it aloud.", "Say what you cut and what reading aloud showed you.", ["Why wait before editing?", ["You see mistakes you missed", "Files need time", "It makes it longer"], 0, "After a break, you read what's there and not what you meant."]),
      hub("plan", "Plan a month and write two more", 300, ["Content marketing course to look back at", hubspotCourse("content-marketing")], "Plan four articles for one business, then write two of them.", "Paste your plan and both opening paragraphs. Add a view link if you can.", ["What should decide the topics in a content plan?", ["What the customers need to know", "What's easiest to write", "What's longest"], 0, "Good topics start with the reader's questions."]),
    ],
  },
  {
    id: "digital-marketing",
    name: "Digital marketing basics",
    summary: "Understand the main ways a business finds customers online.",
    outcome: "A simple marketing plan and a set of three emails for a real business.",
    app: { ...docsApp, note: "You'll need free Google and HubSpot Academy accounts." },
    matches: /\b(marketing|advertis|campaign|email marketing|growth)/i,
    steps: [
      hub("course", "Take the digital marketing course", 270, ["Digital Marketing certification course", hubspotCourse("digital-marketing"), "Free, and about three and a half hours. Take it in parts and make notes."], "Finish the course and try its test. If you earn the certificate, save it.", "Name the three channels that would suit a small business near you, and say why.", ["What should you choose first?", ["Who you want to reach", "The colour of the advert", "The biggest budget"], 0, "The right channel depends on where those people already are."]),
      hub("email-course", "Take the email marketing course", 290, ["Email Marketing certification course", hubspotCourse("email-marketing"), "Free, and about 4 hours. Take it in parts."], "Finish the course and try its test.", "Say three rules you'll follow when sending emails for a business.", ["Who should get marketing emails?", ["People who agreed to receive them", "Anyone whose address you can find", "Everyone in your phone"], 0, "Sending to people who never agreed is spam, and it can break the law."]),
      hub("emails", "Write three emails", 100, ["Email marketing course to look back at", hubspotCourse("email-marketing")], "Write three emails for a business: a welcome, a helpful tip and an offer.", "Paste the three subject lines and one full email.", ["What makes a good subject line?", ["It says honestly what's inside", "It uses capitals", "It promises a prize"], 0, "Misleading subject lines lose trust quickly."]),
      hub("plan", "Write a marketing plan", 180, ["Digital marketing course to look back at", hubspotCourse("digital-marketing")], "Write a one-page plan for a real small business: customers, goal, two channels, budget and what to measure.", "Paste your plan.", ["Which goal can you check?", ["Be better known", "Get 30 orders in February", "Do more marketing"], 1, "A number and a date tell you whether it worked."]),
    ],
  },
  {
    id: "online-admin",
    name: "Online office skills",
    summary: "Handle email, calendars, documents and forms for someone else.",
    outcome: "A sample workspace that shows how you'd organise a client's week.",
    app: { name: "Google Calendar", url: "https://calendar.google.com", note: "You'll need a free Google account. It also gives you Gmail, Docs and Forms." },
    matches: /\b(admin|organi[sz]|office|scheduling|time management|coordination|digital skills|record)/i,
    steps: [
      gHelp("docs", "Create and share documents", 45, ["How to use Google Docs", help("docs/answer/7068618")], "Write meeting notes in a document and share them with one person who can only comment.", "Say what you wrote and which access you gave.", ["Someone should read a file but not change it. Which access fits?", ["Editor", "Viewer", "Owner"], 1, "Give people only the access they need."]),
      gHelp("labels", "Keep an inbox in order", 45, ["Create and manage labels in Gmail", help("mail/answer/118708")], "Make four labels that would suit a busy client, and sort 20 emails into them.", "List your labels and what goes in each.", ["What do labels help you do?", ["Find and group emails quickly", "Send emails faster", "Delete spam forever"], 0, "One email can have more than one label."]),
      gHelp("events", "Put events in a calendar", 35, ["Create an event in Google Calendar", help("calendar/answer/72143")], "Add five events for a made-up client, with places and reminders.", "List your five events.", ["Your client is in another country. What must you check?", ["The time zone", "The weather", "The event's colour"], 0, "A wrong time zone means a missed meeting."]),
      gHelp("recurring", "Set up repeating events", 30, ["Create a recurring event", help("calendar/answer/37115")], "Add a weekly meeting and a monthly payment reminder.", "Say how each one repeats.", ["When is a repeating event useful?", ["For something that happens on a schedule", "For a one-time party", "Never"], 0, "Set it once and it stays on the calendar."]),
      gHelp("invites", "Invite people", 40, ["Invite people to your Google Calendar event", help("calendar/answer/37161")], "Invite a friend to a practice meeting, with a short agenda in the description.", "Paste your agenda and say whether they accepted.", ["What should every meeting invite include?", ["What it's for and what to bring", "Your full address book", "Only the word meeting"], 0, "People prepare better when they know the purpose."]),
      gHelp("forms", "Collect information with a form", 60, ["How to use Google Forms", help("docs/answer/6281888")], "Make a form that a client could use to take bookings or orders. Test it twice.", "List your questions and say what you changed after testing.", ["What should a form ask for?", ["Only what you'll use", "Everything about the person", "Their password"], 0, "Extra questions make people give up, and private details need care."]),
      gHelp("client-week", "Plan a client's week", 120, ["Google Calendar lessons to look back at", help("calendar/topic/10510646")], "Plan a full week for a made-up client: meetings, focus time, reminders and one page of notes. Write how you'd keep their information private.", "Describe the week and paste your privacy rules.", ["A client's friend asks you for the client's number. What should you do?", ["Send it", "Ask the client first", "Post it in a group"], 1, "Clients trust you with private information. Always check with them."]),
    ],
  },
];
