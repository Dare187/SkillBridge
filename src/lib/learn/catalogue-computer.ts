import type { SkillPath } from "./schema";
import { from } from "./step";

/** Skills that need a computer. The rules at the top of catalogue.ts apply here too. */

const fig = (slug: string) => `https://help.figma.com/hc/en-us/articles/${slug}`;
const express = (slug: string) => `https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Server-side/Express_Nodejs/${slug}`;
const reactDev = (slug: string) => `https://react.dev/learn/${slug}`;
const expoDocs = (slug: string) => `https://docs.expo.dev/tutorial/${slug}/`;
const netacad = (slug: string) => `https://www.netacad.com/courses/${slug}?courseLang=en-US`;
const FIGMA_COURSE = "https://help.figma.com/hc/en-us/sections/30880632542743-Figma-Design-for-beginners";
const MESSER = "https://www.youtube.com/playlist?list=PLG49S3nxzAnnes8ZGI-OBlKEukHCX46N8";

const figma = from("Figma Learn");
const mdn = from("MDN Web Docs");
const react = from("React");
const expo = from("Expo");
const cisco = from("Cisco Networking Academy");
const owasp = from("OWASP");
const cisa = from("CISA");
const messer = from("Professor Messer on YouTube", "video");

const nodeApp = { name: "Node.js", url: "https://nodejs.org", note: "Install it on a computer, with a free code editor such as VS Code. Lesson 2 shows you how." };
const ciscoApp = { name: "Cisco Networking Academy", url: "https://www.netacad.com", note: "You'll need a free account. The courses are free." };

export const computerPaths: SkillPath[] = [
  {
    id: "ui-design",
    name: "UI/UX design with Figma",
    summary: "Design apps and websites that people find easy to use.",
    outcome: "A clickable design for a real app or website, tested with real people.",
    app: { name: "Figma", url: "https://www.figma.com", note: "You'll need a free Figma account and a computer." },
    matches: /\b(ui|ux|figma|user experience|interface|product design|web design|prototyp)/i,
    steps: [
      figma("problem", "Find a problem worth solving", 60, ["Course overview: Figma Design for beginners", fig("30848209492887-Course-overview-Figma-Design-for-beginners-2025")], "Ask three people what annoys them about an app they use. Write what they tried to do and where they got stuck.", "Paste your notes, without names.", ["What does UX mean?", ["User experience: how it feels to use something", "Using extra colours", "A type of file"], 0, "It covers the whole experience, not just how a screen looks."]),
      figma("files", "Find your way around Figma", 45, ["Navigate Figma Design files", fig("30925881896727-FD4B-Navigate-Figma-Design-files")], "Create a file and find the layers, the tools and the settings for a shape.", "Say what you made and one thing that confused you.", ["What are layers?", ["The separate parts of a design, stacked in order", "Different accounts", "Saved versions"], 0, "Selecting the right layer is how you change one part only."]),
      figma("shapes", "Draw with shapes", 45, ["Create your avatar using shapes and fills", fig("30928855233175-FD4B-Create-your-avatar-using-shapes-and-fills")], "Follow the lesson, then draw one icon of your own from simple shapes.", "Describe your icon and the shapes you used.", ["Why build icons from simple shapes?", ["They stay clear at small sizes", "Figma allows nothing else", "They use more colours"], 0, "Small icons lose fine detail."]),
      figma("text", "Set text that's easy to read", 50, ["Build your bio using text layers", fig("30938465113751-FD4B-Build-your-bio-using-text-layers")], "Design a profile screen with a name, a short bio and one button.", "List your text sizes and what each is for.", ["Why use only a few text sizes?", ["People can see what matters most", "Large text is slower", "Figma limits them"], 0, "Clear steps in size show what to read first."]),
      figma("screen", "Design a phone screen", 60, ["Create a frame using frame presets", fig("30974070391191-FD4B-Create-a-frame-using-frame-presets")], "Redesign one screen that annoyed the people you spoke to.", "Say what you changed and which problem it fixes.", ["Which button is easiest to tap?", ["A large one with space around it", "A tiny one in a corner", "Two that touch"], 0, "Thumbs are less exact than a mouse."]),
      figma("auto-layout", "Make layouts that adjust", 75, ["Auto layout fundamentals", fig("31351261703063-FD4B-Auto-layout-fundamentals")], "Build a button and a list that grow when the words get longer.", "Say what happens when you double the text.", ["Why does auto layout help?", ["Spacing stays right when content changes", "It adds photos", "It writes the text"], 0, "Real content is never exactly the length you planned."]),
      figma("components", "Reuse parts", 75, ["Components fundamentals", fig("30984647753751-FD4B-Components-fundamentals")], "Turn your button and card into components and use each at least three times.", "Say what happened when you changed the main component.", ["You change a main component. What happens to its copies?", ["They update too", "They're deleted", "Nothing"], 0, "One change keeps the whole design consistent."]),
      figma("prototype", "Make it clickable", 75, ["Add prototype connections", fig("31011968186007-FD4B-Add-prototype-connections")], "Connect at least three screens so that someone can finish one task.", "Describe the task and the path through your screens.", ["What is a prototype for?", ["Trying an idea before it's built", "Replacing the finished app", "Storing passwords"], 0, "It is much cheaper to fix a drawing than working code."]),
      figma("test", "Test and improve", 240, ["Figma Design for beginners, to look back at", FIGMA_COURSE], "Give your prototype to three people. Ask them to do one task and don't help. Fix the biggest problem you saw.", "Say where people got stuck and what you changed. Add a view link if you can.", ["Someone gets stuck in your test. What should you do?", ["Stay quiet and watch", "Show them the button", "Tell them they're wrong"], 0, "Real users won't have you beside them."]),
    ],
  },
  {
    id: "node-backend",
    name: "Backend with Node.js",
    summary: "Build the part of an app that stores data and answers requests.",
    outcome: "A working library website with a database, forms and your own changes.",
    app: nodeApp,
    matches: /\b(back[- ]?end|node|express|api|server|full[- ]?stack)/i,
    steps: [
      mdn("intro", "See what a server does", 60, ["Express/Node introduction", express("Introduction")], "Draw what happens between pressing \"Log in\" and seeing your page.", "Describe the steps in order.", ["Where does backend code run?", ["On a server", "In the visitor's browser", "Inside the screen"], 0, "That's why secrets belong there and never in the browser."]),
      mdn("setup", "Set up your computer", 90, ["Setting up a Node development environment", express("development_environment")], "Install Node and run your first server.", "Say which version you installed and paste what your server printed.", ["What is npm for?", ["Installing code that others have shared", "Drawing pages", "Sending email"], 0, "It comes with Node and records what your project needs."]),
      mdn("skeleton", "Create the project", 100, ["Express Tutorial Part 2: Creating a skeleton website", express("skeleton_website")], "Create the library project and open it in your browser.", "Paste your list of project folders and say what two of them hold.", ["Which file lists the packages your project needs?", ["package.json", "index.html", "style.css"], 0, "Anyone can install the same packages from it."]),
      mdn("database", "Add a database", 150, ["Express Tutorial Part 3: Using a Database (with Mongoose)", express("mongoose")], "Create the models and add test data. Keep the database password out of your code.", "Say what each model stores and where you kept the password.", ["Where should a database password go?", ["In an environment variable", "In the code on GitHub", "In a comment"], 0, "Anything in a public repository can be found by strangers."]),
      mdn("routes", "Decide what each address does", 120, ["Express Tutorial Part 4: Routes and controllers", express("routes")], "Add the routes, then one more route of your own.", "Paste your own route and say what it returns.", ["What does a route connect?", ["An address to the code that answers it", "Two computers", "Two colours"], 0, "For example, /books runs the code that lists books."]),
      mdn("views", "Show real data", 150, ["Express Tutorial Part 5: Displaying library data", express("Displaying_data")], "Show the list of books and a page for each one.", "Say which data each page asks for.", ["What should a visitor see if a book doesn't exist?", ["A clear \"not found\" page", "The server's error details", "An empty screen"], 0, "Error details can help attackers and confuse everyone else."]),
      mdn("forms", "Accept information safely", 180, ["Express Tutorial Part 6: Working with forms", express("forms")], "Add a form that creates an author, and reject bad input.", "List what you check and what happens when it's wrong.", ["Can a server trust what the browser sends?", ["No, it must always check", "Yes", "Only on phones"], 0, "Anyone can send anything to a server, without using your form."]),
      mdn("deploy", "Put it online", 180, ["Express Tutorial Part 7: Deploying to production", express("deployment")], "Get the project ready and put it online with a free plan, or write a checklist of what you'd do. Then add one feature of your own.", "Say what you added and paste a link or your checklist.", ["What should you check before going online?", ["That no passwords are in the code", "That the code has no spaces", "That nobody can visit"], 0, "Check your older commits too, because Git remembers them."]),
    ],
  },
  {
    id: "react",
    name: "React",
    summary: "Build pages from reusable parts that update by themselves.",
    outcome: "A small app you planned and built in React.",
    app: { name: "React's online editor", url: "https://react.dev/learn/tutorial-tic-tac-toe", note: "The lessons have an editor inside the page, so you can start without installing anything." },
    matches: /\b(react|front[- ]?end|web app|component)/i,
    steps: [
      react("quick-start", "See the main ideas", 90, ["Quick Start", "https://react.dev/learn"], "Change the counter example so that it counts down and stops at zero.", "Paste your changed code.", ["What is a component?", ["A piece of a page you can reuse", "A database", "A web address"], 0, "Pages are built by putting components together."]),
      react("game", "Build a game", 180, ["Tutorial: Tic-Tac-Toe", reactDev("tutorial-tic-tac-toe")], "Finish the game, then make one improvement from the list at the end.", "Say which improvement you made and paste that part.", ["What is state?", ["Information a component remembers", "The country you're in", "A type of style"], 0, "When state changes, React updates the page."]),
      react("props", "Pass information down", 90, ["Passing Props to a Component", reactDev("passing-props-to-a-component")], "Make one product card component and show it with four different products.", "Paste your card component.", ["What are props?", ["Values given to a component", "Pictures", "Errors"], 0, "The same card can show any product."]),
      react("lists", "Show lists", 75, ["Rendering Lists", reactDev("rendering-lists")], "Show your products from an array, and hide the ones that are sold out.", "Paste the code that shows the list.", ["Why does each list item need a key?", ["So React can tell the items apart", "To lock it", "To sort by price"], 0, "Use a real id, not the item's position."]),
      react("state", "Remember what people do", 90, ["State: A Component's Memory", reactDev("state-a-components-memory")], "Add a basket that shows how many items have been picked.", "Paste the code that changes the basket.", ["How should you change state?", ["With its set function", "By editing the page's HTML", "By reloading"], 0, "React only notices changes made that way."]),
      react("thinking", "Plan an app", 120, ["Thinking in React", reactDev("thinking-in-react")], "Draw a small app and mark its components. Write which one keeps each piece of state.", "List your components and where the state lives.", ["Two components need the same information. Where should it live?", ["In a parent they share", "In both, separately", "Nowhere"], 0, "One copy can't disagree with itself."]),
      react("build", "Build your app", 300, ["React lessons to look back at", "https://react.dev/learn"], "Build the app you planned. Ask someone to use it and fix one thing.", "Say what it does, what you fixed, and paste the code or a link.", ["Your app is getting messy. What helps most?", ["Splitting big components into smaller ones", "One very long file", "Removing the names"], 0, "Small parts are easier to read, test and reuse."]),
    ],
  },
  {
    id: "mobile-apps",
    name: "Mobile apps with Expo",
    summary: "Build apps for Android and iPhone from one set of code.",
    outcome: "An app running on your own phone, with a feature you designed.",
    app: { name: "Expo", url: "https://expo.dev", note: "You'll need a computer, and the free Expo Go app on your phone to see your work." },
    matches: /\b(mobile|android|ios|react native|expo|app development)/i,
    steps: [
      expo("create", "Get an app onto your phone", 100, ["Create your first app", expoDocs("create-your-first-app")], "Create the project and open it on your phone.", "Say which phone you used and what you changed on the first screen.", ["Why test on a real phone?", ["Touch, size and speed feel different", "Computers can't show apps", "It's required by law"], 0, "Something fine with a mouse can be awkward with a thumb."]),
      expo("navigation", "Move between screens", 90, ["Add navigation", expoDocs("add-navigation")], "Add an About screen and a tab bar.", "List your screens and how people reach each one.", ["What should people always be able to do?", ["Go back", "See every screen at once", "Turn off the tabs"], 0, "Nobody should feel trapped on a screen."]),
      expo("screen", "Build a screen", 90, ["Build a screen", expoDocs("build-a-screen")], "Build the main screen, then change its colours and words to suit your own idea.", "Describe what you changed.", ["What should a main screen make obvious?", ["The main thing to do", "Every setting", "The version number"], 0, "People open an app to get one thing done."]),
      expo("photos", "Use the phone's photos", 90, ["Use an image picker", expoDocs("image-picker")], "Let people pick a photo, and handle it when they change their mind.", "Say what happens if someone cancels.", ["When should an app ask for permission?", ["When it needs it, saying why", "For everything at the start", "Never"], 0, "People agree more often when the reason is clear."]),
      expo("modal", "Add choices", 100, ["Create a modal", expoDocs("create-a-modal")], "Add the pop-up from the lesson and a clear way to close it.", "Say how someone closes your pop-up.", ["What must every pop-up have?", ["A clear way to close it", "A sound", "An advert"], 0, "Without one, people feel stuck and leave."]),
      expo("differences", "Handle different phones", 75, ["Handle platform differences", expoDocs("platform-differences")], "Try your app on another phone or in the browser and fix one difference.", "Say what looked different and how you fixed it.", ["Why might an app look different on two phones?", ["Screens and systems differ", "Phones are random", "The code changes itself"], 0, "Test on a small, older phone too, because many people use one."]),
      expo("own-app", "Build your own app", 420, ["Expo tutorial to look back at", "https://docs.expo.dev/tutorial/introduction/"], "Build a small app that solves a problem for someone you know. Let them use it for a day.", "Say who it's for, what they said and what you changed. Add a link if you can.", ["What's a good first app?", ["One that does one job well", "A copy of WhatsApp", "One with fifty screens"], 0, "A finished small app teaches you more than a huge unfinished one."]),
    ],
  },
  {
    id: "networking",
    name: "Computer networking",
    summary: "Understand how computers connect, and find out why they don't.",
    outcome: "A drawing of a real network and a checklist for fixing connection problems.",
    app: ciscoApp,
    matches: /\b(network|wi-?fi|router|it support|cloud|infrastructure)/i,
    steps: [
      cisco("part-1", "Networking Basics: first quarter", 350, ["Networking Basics", netacad("networking-basics"), "Free, and about 22 hours in all. Do the first quarter of the modules for this step."], "Draw the network where you live or study: phones, router and internet.", "Describe your drawing and what each device does.", ["What does a home router do?", ["Passes data between your devices and the internet", "Stores your photos", "Charges phones"], 0, "Everything at home reaches the internet through it."]),
      cisco("part-2", "Networking Basics: second quarter", 350, ["Networking Basics", netacad("networking-basics"), "Do the second quarter of the modules."], "Find your own device's private IP address in its settings.", "Say where you found it and what it starts with. Don't paste a public address.", ["What is an IP address for?", ["Finding a device on a network", "Naming a file", "Locking a phone"], 0, "Data needs an address to be delivered, like a letter."]),
      cisco("part-3", "Networking Basics: third quarter", 350, ["Networking Basics", netacad("networking-basics"), "Do the third quarter of the modules."], "Explain to someone what happens when they type a web address.", "Paste your explanation.", ["What does DNS do?", ["Turns a name into an address", "Speeds up typing", "Blocks adverts"], 0, "You remember the name. Computers use the number."]),
      cisco("part-4", "Networking Basics: last quarter", 350, ["Networking Basics", netacad("networking-basics"), "Finish the course and try its final exam."], "Write a checklist for \"the internet isn't working\", with the quickest checks first.", "Paste your checklist.", ["The internet stops on one laptop only. What should you check first?", ["That laptop's connection", "The whole city's network", "A new router"], 0, "If other devices work, the problem is close to that laptop."]),
    ],
  },
  {
    id: "cybersecurity",
    name: "Cybersecurity basics",
    summary: "Protect people, accounts and small businesses from common attacks.",
    outcome: "A security check and a one-page safety guide for a real small business.",
    app: { ...ciscoApp, note: "You'll need a free account. Only ever test accounts, devices and sites that you own or have written permission to test." },
    matches: /\b(cyber|security|privacy|risk|fraud)/i,
    steps: [
      cisco("intro-1", "Introduction to Cybersecurity: first half", 200, ["Introduction to Cybersecurity", netacad("introduction-to-cybersecurity"), "Free, and about 6 hours in all. Do the first half for this step."], "List the information about you that would cause harm if it leaked, and where each piece is kept.", "Paste the types of information only, not the details.", ["What does cybersecurity protect?", ["Information, devices and people", "Only banks", "Only computers"], 0, "Most attacks end up hurting people."]),
      cisco("intro-2", "Introduction to Cybersecurity: second half", 200, ["Introduction to Cybersecurity", netacad("introduction-to-cybersecurity"), "Finish the course and try its final quiz."], "Read about one real data breach. Write what went wrong and what would have prevented it.", "Paste your summary and where you read about it.", ["You find a weakness in a company's website. What should you do?", ["Report it to them privately", "Post it online", "Try to get in"], 0, "Testing or entering a system without permission is a crime in many countries, Nigeria included."]),
      cisa("phishing", "Spot fake messages", 60, ["Recognize and report phishing", "https://www.cisa.gov/secure-our-world/recognize-and-report-phishing"], "Find three warning signs in a scam message you've received. Don't open its links.", "List the three signs.", ["\"Your account closes today. Click here.\" What should you do?", ["Open the official app or site yourself", "Click quickly", "Reply with your PIN"], 0, "Urgency is meant to stop you thinking."]),
      cisa("passwords", "Lock accounts properly", 75, ["Use strong passwords", "https://www.cisa.gov/secure-our-world/use-strong-passwords"], "Give your email account a long password that you use nowhere else, and turn on a second step for signing in.", "Say what you changed. Never write a password here.", ["Why is reusing a password risky?", ["One leak opens your other accounts", "It wears out", "Sites forbid it"], 0, "Attackers try leaked passwords everywhere."]),
      owasp("web-risks", "Learn the main website risks", 120, ["OWASP Top Ten", "https://owasp.org/www-project-top-ten/"], "Choose two risks and explain each to someone who isn't technical.", "Paste both explanations.", ["What is the OWASP Top Ten?", ["A list of serious website security risks", "Ten famous hackers", "Ten antivirus apps"], 0, "Developers use it to check their own work."]),
      cisa("small-business", "Check a small business", 240, ["Secure Our World", "https://www.cisa.gov/secure-our-world"], "With the owner's permission, check a small business: passwords, updates, backups, who has access, and what staff do with odd messages. Write one page of advice.", "Paste your advice, without naming the business or its weak points.", ["What must you have before checking someone else's security?", ["Their clear permission", "A fast laptop", "Their password"], 0, "Permission is the difference between helping and breaking the law."]),
    ],
  },
  {
    id: "it-support",
    name: "Computer support",
    summary: "Fix common computer problems and explain them kindly.",
    outcome: "A set of support notes and fix guides you can show to an employer.",
    app: { ...ciscoApp, note: "You'll need a free account. Practise on your own computer, and back up files before you change anything." },
    matches: /\b(it support|help ?desk|technical support|technician|computer|hardware|troubleshoot)/i,
    steps: [
      cisco("hardware-1", "Computer Hardware Basics: first half", 200, ["Computer Hardware Basics", netacad("computer-hardware-basics"), "Free, and about 6 hours in all. Do the first half for this step."], "Find your computer's processor, memory and storage in its settings.", "List all three and what each does.", ["What does more memory (RAM) help with?", ["Having more things open at once", "A bigger screen", "Faster internet"], 0, "Storage keeps files. Memory holds what you're using now."]),
      cisco("hardware-2", "Computer Hardware Basics: second half", 200, ["Computer Hardware Basics", netacad("computer-hardware-basics"), "Finish the course and try its final quiz."], "Write a safe order of steps for opening a desktop computer.", "Paste your steps.", ["What must you do before opening a computer?", ["Turn it off and unplug it", "Turn up the sound", "Open every app"], 0, "Never open a power supply, even when it's unplugged. It can hold a dangerous charge."]),
      messer("laptops", "Know what's inside a laptop", 60, ["Laptop Hardware", "https://www.youtube.com/watch?v=zODZ0i-Iark"], "Look up your laptop's model and find out which parts can be replaced.", "Say what can and can't be replaced.", ["Why check the exact model first?", ["Parts differ between models", "To know its colour", "To register it"], 0, "The wrong part won't fit and may not be returnable."]),
      messer("troubleshoot", "Find the cause of a problem", 75, ["Troubleshooting Hardware", "https://www.youtube.com/watch?v=HgeURynWn_w"], "Choose a problem you've had. Write the likely causes, from easiest to check to hardest.", "Paste your list.", ["What should you try first?", ["The simplest likely cause", "The most expensive fix", "Everything at once"], 0, "Change one thing at a time, or you won't know what fixed it."]),
      messer("deeper", "Go deeper on hardware", 420, ["CompTIA A+ Core 1 training videos", MESSER, "This is a long series. Choose about 5 hours of videos on topics that are new to you."], "Take notes on ten videos, with one line for each.", "Paste your ten lines.", ["What is the best way to use a long video series?", ["Watch, pause and write a note", "Leave it playing overnight", "Skip to the end"], 0, "Writing it in your own words is what makes it stay."]),
      messer("tickets", "Help people well", 240, ["CompTIA A+ Core 1 training videos to look back at", MESSER], "Help three people with real computer problems. For each, write a support note: the problem, what you checked, what fixed it, and what to do next time.", "Paste your three notes, without names or private details.", ["Someone gives you their password so you can help. What should you do?", ["Ask them to type it themselves", "Write it down", "Send it to yourself"], 0, "Good support never needs to know a password."]),
    ],
  },
];
