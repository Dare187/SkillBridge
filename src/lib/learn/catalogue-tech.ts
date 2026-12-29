import type { LearnStep, SkillPath } from "./schema";

/** More tech skill paths. The rules at the top of catalogue.ts apply here too. */

const css = (slug: string) => `https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/${slug}`;
const js = (slug: string) => `https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/${slug}`;
const github = (slug: string) => `https://docs.github.com/en/get-started/start-your-journey/${slug}`;
const py = (slug: string) => `https://www.py4e.com/lessons/${slug}`;
const sql = (slug: string) => `https://sqlbolt.com/lesson/${slug}`;
const social = (slug: string) => `https://www.canva.com/design-school/courses/social-media-mastery/view/${slug}/${slug}`;

const playground = { name: "MDN Playground", url: "https://developer.mozilla.org/en-US/play", note: "Write code and see the result beside it, in your browser." };

type Check = [question: string, options: string[], answer: number, why: string];
/** One step: id, title, minutes, [lesson title, link], task, proof, quick question. */
const from =
  (provider: string) =>
  (id: string, title: string, minutes: number, [lesson, url, note]: [string, string, string?], task: string, proof: string, [question, options, answer, why]: Check): LearnStep => ({
    id,
    title,
    minutes,
    resource: { title: lesson, provider, kind: "lesson", url, ...(note ? { note } : {}) },
    task,
    proof,
    check: { question, options, answer, why },
  });

const mdn = from("MDN Web Docs");
const gh = from("GitHub Docs");
const p4e = from("Python for Everybody");
const bolt = from("SQLBolt");
const canva = from("Canva Design School");
const hubspot = from("HubSpot Academy");

export const techPaths: SkillPath[] = [
  {
    id: "css",
    name: "Styling web pages (CSS)",
    summary: "Add colour, spacing and layout to plain web pages.",
    outcome: "A styled page that looks good on a phone and a computer.",
    app: playground,
    matches: /\b(css|web design|front[- ]?end|web|coding)/i,
    steps: [
      mdn("start", "Write your first styles", 75, ["Getting started with CSS", css("Getting_started")], "Take a page you made in HTML and change its colours, fonts and heading sizes.", "Paste three of your CSS rules and say what each does.", ["What does CSS control?", ["How a page looks", "Who can visit a page", "How fast the internet is"], 0, "HTML holds the content. CSS decides how it looks."]),
      mdn("selectors", "Choose what to style", 75, ["Basic CSS selectors", css("Basic_selectors")], "Style one group of items with a class, and one single item on its own.", "Paste both rules and the HTML they match.", ["What does .card match?", ["Every element with class=\"card\"", "The word card in the text", "The first element only"], 0, "A dot means a class, and many elements can share one."]),
      mdn("box-model", "Understand spacing", 90, ["The box model", css("Box_model")], "Build three cards with space inside and between them.", "Paste your card's CSS and explain padding and margin in your own words.", ["Which one adds space inside a box?", ["Margin", "Padding", "Colour"], 1, "Padding is inside the border. Margin is outside it."]),
      mdn("conflicts", "Fix rules that fight", 75, ["Handling conflicts", css("Handling_conflicts")], "Write two rules that disagree about a colour, then work out which wins and why.", "Paste both rules and explain the winner.", ["Two equal rules set different colours. Which wins?", ["The first one", "The last one", "Neither"], 1, "When rules are equally specific, the later one is used."]),
      mdn("backgrounds", "Backgrounds and borders", 60, ["Backgrounds and borders", css("Backgrounds_and_borders")], "Give your page a top banner with a background and your cards a border with rounded corners.", "Paste the CSS for your banner and one card.", ["What does border-radius do?", ["Rounds the corners", "Makes the border thicker", "Hides the border"], 0, "Bigger values give rounder corners."]),
      mdn("debugging", "Find style problems", 60, ["Debugging CSS", css("Debugging_CSS")], "Break one style on purpose, then find it using your browser's tools.", "Say what you broke and how you found it.", ["A style isn't working. What helps most?", ["Inspecting the element in the browser", "Deleting the page", "Adding more colours"], 0, "The browser shows which rules apply and which are crossed out."]),
      mdn("style-page", "Style a whole page", 150, ["Styling a biography page (challenge)", css("Styling_a_bio_page")], "Do the challenge, then style the page you built in HTML the same careful way. Check it on a phone screen.", "Paste your CSS or a link, and say what you changed for phones.", ["Why check your page on a phone?", ["Many visitors use one", "Phones make it load slower", "It isn't needed"], 0, "A page that only works on a computer loses visitors."]),
    ],
  },
  {
    id: "github",
    name: "Git and GitHub",
    summary: "Save every version of your code and put your work online.",
    outcome: "A public GitHub profile with a project people can open.",
    app: { name: "GitHub", url: "https://github.com", note: "You'll need a free GitHub account." },
    matches: /\b(git|github|version control)/i,
    steps: [
      gh("what", "See what GitHub is for", 45, ["What is GitHub?", github("what-is-github")], "Create your account and write a short profile with no phone number or address.", "Say what you wrote in your profile.", ["What is a repository?", ["A project's files and their history", "A chat room", "A type of password"], 0, "Often called a repo, it keeps the files and every saved change."]),
      gh("first-repo", "Put a project on GitHub", 60, ["Creating a repository for your project on GitHub", github("creating-a-repository-for-your-project-on-github")], "Make a repository for something you have built and add a README that explains it.", "Paste what your README says, and add the link if you can.", ["What should a README do?", ["Explain what the project is and how to use it", "Store passwords", "Repeat all the code"], 0, "It is the first thing visitors read. Never put passwords in a repository."]),
      gh("changes", "Save changes step by step", 75, ["Writing and storing your code", github("writing-and-storing-your-code")], "Make three small changes to your project, saving each with a clear message.", "Paste your three messages.", ["Which message is most useful?", ["stuff", "Fix price list on phones", "update2"], 1, "Later, you or a teammate can tell what changed without opening the files."]),
      gh("review", "Check changes before they go in", 60, ["Reviewing your proposed changes", github("reviewing-your-proposed-changes")], "Make a change on a branch, look over it, then merge it.", "Say what you noticed when you reviewed your own change.", ["Why use a branch?", ["To try a change without breaking the main version", "To hide work from everyone", "To make files smaller"], 0, "The main version stays safe until the change is ready."]),
    ],
  },
  {
    id: "javascript",
    name: "JavaScript",
    summary: "Make web pages respond: buttons, forms, lists and live data.",
    outcome: "A small working web app, such as an order calculator or a to-do list.",
    app: playground,
    matches: /\b(javascript|front[- ]?end|web app|programming|coding|software)/i,
    steps: [
      mdn("splash", "Write your first program", 120, ["A first splash into JavaScript", js("A_first_splash")], "Build the number guessing game from the lesson, then change one rule.", "Say which rule you changed and paste that part of the code.", ["What does JavaScript add to a page?", ["Behaviour, such as reacting to clicks", "Only colours", "Only headings"], 0, "HTML is content, CSS is looks and JavaScript is behaviour."]),
      mdn("variables", "Store information", 75, ["Storing the information you need — Variables", js("Variables")], "Store a product's name, price and quantity, then show them in one sentence.", "Paste your code.", ["Which one can't be given a new value later?", ["let", "const", "Both can"], 1, "Use const by default, and let when the value must change."]),
      mdn("math", "Do calculations", 75, ["Basic math in JavaScript — numbers and operators", js("Math")], "Work out an order total with a 10% discount.", "Paste your code and the answer it gave.", ["What does 10 % 3 give?", ["3.33", "1", "30"], 1, "The % sign gives what is left after dividing: 10 is three 3s and 1 left."]),
      mdn("arrays", "Work with lists", 90, ["Arrays", js("Arrays")], "Make a list of five products. Add one, remove one and show how many are left.", "Paste your code.", ["What is the position of the first item in an array?", ["1", "0", "-1"], 1, "Counting starts at 0 in JavaScript."]),
      mdn("conditionals", "Make decisions", 90, ["Making decisions in your code — conditionals", js("Conditionals")], "Show \"Free delivery\" when an order passes an amount you choose, and the delivery fee when it doesn't.", "Paste your code.", ["What does === check?", ["That two values are the same, including their type", "That one is bigger", "It sets a value"], 0, "One = sets a value. === compares two values."]),
      mdn("loops", "Repeat work", 90, ["Looping code", js("Loops")], "Loop through a list of prices and work out the total.", "Paste your loop and its result.", ["When is a loop useful?", ["When you do the same thing to many items", "When code runs once", "To change colours only"], 0, "One loop can handle five items or five thousand."]),
      mdn("functions", "Write reusable code", 100, ["Functions — reusable blocks of code", js("Functions")], "Turn your order total into a function that takes a price and a quantity.", "Paste your function and two examples of using it.", ["Why write a function?", ["To use the same code again without copying it", "To make the page prettier", "It is required on every line"], 0, "Fix a mistake once and it is fixed everywhere."]),
      mdn("events", "React to people", 100, ["Introduction to events", js("Events")], "Add a button that changes something on the page each time it's clicked.", "Paste your code and say what the button does.", ["What is an event?", ["Something that happens, like a click", "A type of list", "An error"], 0, "Your code can wait for an event and respond to it."]),
      mdn("dom", "Change the page", 110, ["DOM scripting introduction", js("DOM_scripting")], "Let people type an item, press Add and see it in a list.", "Paste the code that adds an item.", ["Which finds the element with id=\"total\"?", ["document.querySelector(\"#total\")", "document.total()", "find(total)"], 0, "The # means id, the same as in CSS."]),
      mdn("debugging", "Fix errors", 75, ["JavaScript debugging and error handling", js("Debugging_JavaScript")], "Find two errors in your own code using the browser console.", "Paste both error messages and how you fixed them.", ["Where does the browser show JavaScript errors?", ["In the console", "In the address bar", "Nowhere"], 0, "The message usually tells you the line too."]),
      mdn("app", "Build a small app", 300, ["JavaScript lessons to look back at", "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting"], "Build one useful app: an order calculator, a to-do list or a quiz. Style it and ask someone to try it.", "Say what it does, what the tester said and paste the code or a link.", ["What is a good first version of an app?", ["One thing that works well", "Every feature you can think of", "Only a logo"], 0, "Finish something small, then improve it."]),
    ],
  },
  {
    id: "python",
    name: "Python programming",
    summary: "Learn to program from zero with a clear, widely used language.",
    outcome: "A Python program that reads a file and answers a real question.",
    app: { name: "Python online shell", url: "https://www.python.org/shell/", note: "Good for short tries in the browser. For bigger programs, install Python on a computer." },
    matches: /\b(python|programming|coding|software|automation|data)/i,
    steps: [
      p4e("why", "Think like a programmer", 60, ["Why Program?", py("intro")], "Write the steps for a task you do every day, clearly enough for a computer to follow.", "Paste your steps.", ["What is a program?", ["Step-by-step instructions for a computer", "A type of computer", "A website"], 0, "The computer does exactly what the steps say, in order."]),
      p4e("variables", "Store and use values", 90, ["Variables, expressions and statements", py("memory")], "Ask for a price and a quantity, then print the total.", "Paste your program and one result.", ["What does input() give you?", ["Text", "Always a number", "A list"], 0, "Turn it into a number with int() or float() before doing sums."]),
      p4e("conditions", "Make decisions", 90, ["Conditional Execution", py("logic")], "Print \"Pass\" or \"Try again\" depending on a score.", "Paste your program and test it with two scores.", ["What shows which lines belong to an if?", ["Indentation", "Capital letters", "Brackets around the file"], 0, "Python uses the spaces at the start of a line."]),
      p4e("functions", "Write functions", 90, ["Functions", py("functions")], "Write a function that takes hours and pay per hour and returns the pay.", "Paste your function and two results.", ["What does return do?", ["Sends a value back from the function", "Prints to a printer", "Starts the program again"], 0, "The value can then be saved or used in another calculation."]),
      p4e("loops", "Repeat with loops", 100, ["Loops and Iterations", py("loops")], "Keep asking for numbers until the person types \"done\", then print the total and average.", "Paste your program and one run of it.", ["What does break do in a loop?", ["Stops the loop", "Pauses the computer", "Skips the whole program"], 0, "The program carries on after the loop."]),
      p4e("strings", "Work with text", 80, ["Strings", py("strings")], "Take an email address and print only the part after the @.", "Paste your program and its result for a made-up address.", ["What does len(\"hello\") give?", ["4", "5", "hello"], 1, "len counts every character."]),
      p4e("files", "Read files", 90, ["Files", py("files")], "Make a text file with ten lines, then count the lines that contain a word you choose.", "Paste your program and its answer.", ["Why read data from a file?", ["To handle a lot of data without typing it in", "To make the code longer", "Files are required"], 0, "The same program then works on ten lines or ten thousand."]),
      p4e("lists", "Use lists", 90, ["Lists", py("lists")], "Store ten prices in a list. Print the highest, the lowest and the sorted list.", "Paste your program and its output.", ["What does prices.append(500) do?", ["Adds 500 to the end of the list", "Removes 500", "Adds 500 to every price"], 0, "Lists can grow as your program runs."]),
      p4e("dictionaries", "Count with dictionaries", 100, ["Dictionaries", py("dictionary")], "Count how many times each word appears in a paragraph.", "Paste your program and the three most common words.", ["What does a dictionary store?", ["Names (keys) with values", "Only numbers", "Only sorted words"], 0, "Look up a key to get its value, like a phone book."]),
      p4e("project", "Build a useful program", 300, ["Python for Everybody lessons to look back at", "https://www.py4e.com/lessons"], "Write a program that reads a file of sales, scores or messages and answers three questions about it.", "Say what it answers and paste the code or a link.", ["What makes a program easier for others to use?", ["Clear names and a short explanation", "Very short names", "No spaces"], 0, "People read code more often than they write it."]),
    ],
  },
  {
    id: "sql",
    name: "Databases (SQL)",
    summary: "Ask questions of large amounts of data.",
    outcome: "A set of queries that answer real business questions.",
    app: { name: "SQLBolt", url: "https://sqlbolt.com", note: "The practice tables are on each lesson page, in your browser." },
    matches: /\b(sql|database|data|back[- ]?end|reporting)/i,
    steps: [
      bolt("select", "Get data out", 45, ["SELECT queries 101", sql("select_queries_introduction")], "Finish every exercise on the page.", "Paste your last two queries.", ["What does SELECT * mean?", ["Get every column", "Get one row", "Multiply the table"], 0, "Name the columns instead when you need only a few."]),
      bolt("where", "Filter rows", 60, ["Queries with constraints (Pt. 1)", sql("select_queries_with_constraints")], "Finish the exercises, then write one more query with two conditions.", "Paste your own query and say what it finds.", ["Which word filters rows?", ["ORDER", "WHERE", "TABLE"], 1, "Only rows that match the condition come back."]),
      bolt("text", "Search text", 45, ["Queries with constraints (Pt. 2)", sql("select_queries_with_constraints_pt_2")], "Finish the exercises.", "Paste a query that uses LIKE and explain it.", ["What does LIKE 'A%' find?", ["Text starting with A", "Text ending with A", "Only the letter A"], 0, "The % stands for any characters that follow."]),
      bolt("sort", "Sort and limit", 45, ["Filtering and sorting Query results", sql("filtering_sorting_query_results")], "Finish the exercises.", "Paste a query that shows a top five.", ["How do you show the biggest numbers first?", ["ORDER BY ... DESC", "ORDER BY ... ASC", "LIMIT 0"], 0, "DESC means descending, from biggest to smallest."]),
      bolt("joins", "Join two tables", 75, ["Multi-table queries with JOINs", sql("select_queries_with_joins")], "Finish the exercises.", "Paste one JOIN and say what connects the two tables.", ["Why join tables?", ["To combine related data kept in different tables", "To delete duplicates", "To make a backup"], 0, "Orders and customers, for example, are usually stored apart."]),
      bolt("aggregates", "Count and total", 75, ["Queries with aggregates (Pt. 1)", sql("select_queries_with_aggregates")], "Finish the exercises.", "Paste a query that uses COUNT or AVG with GROUP BY.", ["What does GROUP BY do?", ["Puts matching rows together so you can total each group", "Sorts by name", "Hides rows"], 0, "For example, total sales for each city."]),
      bolt("create", "Make your own table", 60, ["Creating tables", sql("creating_tables")], "Finish the exercises, then design a table for a shop's orders on paper or in a document.", "List your table's columns and the type of each.", ["Why give every row its own id?", ["So each row can be found exactly", "To make the table longer", "It looks better"], 0, "Two customers can share a name, but never an id."]),
      bolt("questions", "Answer business questions", 90, ["SQLBolt lessons to look back at", "https://sqlbolt.com"], "Write five questions a shop owner might ask and the SQL that would answer each, using the table you designed.", "Paste your questions and queries.", ["What should you do first with a data question?", ["Work out exactly what is being asked", "Write the longest query you can", "Make a chart"], 0, "A clear question usually shows you which columns you need."]),
    ],
  },
  {
    id: "social-media-strategy",
    name: "Social media strategy",
    summary: "Plan posts that reach the right people and learn from the results.",
    outcome: "A one-month social media plan for a real business, with goals and a way to measure them.",
    app: { name: "Canva", url: "https://www.canva.com", note: "You'll need free Canva and HubSpot Academy accounts. Sign in before opening the lessons." },
    matches: /\b(social media|marketing|content plan|strategy|community|analytics|audience)/i,
    steps: [
      canva("focus", "Choose who you're talking to", 45, ["Find your focus", social("find-your-focus")], "Pick a real business. Describe the customer it most wants to reach, and which app they use most.", "Describe the business, the customer and the app.", ["Why choose one main audience?", ["Your posts can speak to what they care about", "Other people can't see them", "Apps require it"], 0, "Posts for everyone often interest no one."]),
      canva("goals", "Set clear goals", 45, ["Set your goals", social("set-your-goals")], "Write two goals with a number and a date for each.", "Paste your two goals.", ["Which goal is clearest?", ["Get popular", "Get 20 enquiries by the end of March", "Post more"], 1, "You can check a number and a date."]),
      canva("tailor", "Fit each app", 45, ["Tailor your content", social("tailor-your-content")], "Take one idea and write it two ways, for two different apps.", "Paste both versions and explain the differences.", ["Why change a post for each app?", ["People use each app differently", "Copying is illegal", "It hides mistakes"], 0, "A long caption can work on one app and be skipped on another."]),
      canva("mix", "Mix your content", 45, ["Educate, inspire, entertain", social("educate-inspire-entertain")], "Write nine post ideas: three that teach, three that inspire and three that entertain.", "Paste your nine ideas.", ["What happens if every post only sells?", ["People may stop paying attention", "Sales always double", "Nothing changes"], 0, "Useful and enjoyable posts give people a reason to stay."]),
      canva("video", "Make a short video", 90, ["Master your videos", social("master-your-videos")], "Make a video of 30 seconds or less that shows a product or answers a question. Ask before you film anyone.", "Say what it shows and how you start it. Add a link if you can.", ["What matters most in the first seconds?", ["Showing why it's worth watching", "A long introduction", "A list of credits"], 0, "People decide quickly whether to keep watching."]),
      canva("community", "Reply and build trust", 45, ["Build your community", social("build-your-community")], "Write polite replies to a happy customer, a question about price and a complaint.", "Paste your three replies.", ["How should you answer a public complaint?", ["Delete it", "Reply calmly and offer to fix it", "Argue back"], 1, "Everyone else is reading your answer too."]),
      hubspot("full-course", "Take the full course", 400, ["Social Media Marketing certification course", "https://academy.hubspot.com/courses/social-media", "The free course is 5 hours 18 minutes. Take it in parts and make notes."], "Finish the course and try its test. If you earn the certificate, save it.", "Say three things you'll do differently, and whether you earned the certificate.", ["Which result matters most if your goal is enquiries?", ["How many people sent an enquiry", "How many posts you made", "How long your captions are"], 0, "Measure what matches the goal."]),
      canva("month-plan", "Plan a full month", 180, ["Make your mark", social("make-your-mark")], "Build a one-month plan for your business: goals, audience, post ideas by date, and what you'll measure each week.", "Say who it's for and paste the plan or a view link.", ["At the end of the month, what should you do?", ["Compare results with your goals and adjust", "Start again without looking", "Post the same things again"], 0, "The next month's plan should use what you learned."]),
    ],
  },
];
