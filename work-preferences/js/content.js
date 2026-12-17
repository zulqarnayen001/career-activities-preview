/* WORK PREFERENCES activity: every word on the screen and on the printout lives in this one file.
   To change wording, edit it here. For French, translate the text inside the quotes and set lang to "fr".

   Where the wording comes from:
   [JOURNAL]  = Carly's Career Exploration Journal, word for word (curly apostrophes included).
   [ADAPTED]  = the journal's wording, lightly changed to work on a screen (noted where).
   [DRAFT]    = new wording written for this activity. For Emily's review.
   Add ?review=1 to the page address to see a DRAFT tag next to the draft example lines. */

window.ACTIVITY_CONTENT = {
  lang: "en",

  /* [DRAFT] The first screen, before the student has chosen sound or no sound. */
  cover: {
    time: "About 5 minutes",
    private: "Nothing is saved or sent",
    withSound: "Start with sound",
    noSound: "Start without sound",
    note: "Sound adds a host voice, sound effects and a little music. You can switch it off any time at the top of the page."
  },

  /* The host voice. Each clip is a recording of words that are on the screen at that moment (so the screen is the transcript):
       intro          intro.title + intro.hook + intro.definition + intro.howTo + the second of intro.points
       group-1..3     that group's cardTitle + cardText
       must           must.title + must.text          sort   sort.title + sort.text
       results        results.title + results.lead    results-open   results.title + results.leadOpen
     If any of that wording changes, re-record the clip or take its name out of this list. French: record French clips, or empty the list. */
  host: {
    path: "audio/host/",
    clips: ["intro-1", "intro-2", "intro-3", "intro-4", "group-1", "group-2", "group-3", "quick", "must", "results", "results-open"]
  },

  /* [DRAFT] Version 3: what the host says, beat by beat.
     "say" is word for word what the clip says. It is also the caption, shown when captions are on (always on when sound is off).
     "show", "steps" and "chips" are the short words on screen while that clip plays. The screen adds to the voice; it doesn't repeat it.
     Change a "say" line and that clip needs re-recording, or take its name out of host.clips above. */
  beats: {
    intro: [
      { clip: "intro-1", cue: "plan",
        say: "How do you like to get things done? Picture your ideal workday. Where are you? Who’s around? What’s the pace?",
        show: "Picture your ideal workday." },
      // [JOURNAL], word for word.
      { clip: "intro-2", cue: "walls",
        say: "Work preferences describe the conditions you want or need to work in. They reflect how you like to work, interact with others, and organize your time.",
        show: "Work preferences describe the conditions you want or need to work in. They reflect how you like to work, interact with others, and organize your time." },
      { clip: "intro-3", cue: "how",
        say: "Pick the option you’d prefer within each question.",
        steps: ["17 quick questions", "This or that", "Your 3 must-haves"] },
      { clip: "intro-4", cue: "ready",
        say: "No right or wrong answers. No preference and Not sure yet count too.",
        chips: ["No wrong answers", "About 5 minutes", "Nothing is saved"] }
    ],
    groups: [
      { clip: "group-1", say: "Part 1 of 3: Your Work Environment. 5 questions about the place and the pace." },
      { clip: "group-2", say: "Part 2 of 3: Your Work Style. 5 done. Next, 7 questions about how you like to work and who with." },
      { clip: "group-3", say: "Part 3 of 3: Your Career Path. 12 done. Last, 5 questions about how you want to get there." }
    ],
    quick:       { clip: "quick",        say: "Quick sort. You passed on these. Tap one you’d still consider. Tap it again if it’s not for you." },
    must:        { clip: "must",         say: "Pick your top 3 must-haves. These are the options you chose. Which ones matter most to you? Pick up to 3." },
    results:     { clip: "results",      say: "How you’d like to work. This is how you sorted things today. Use it as a checklist when you look at jobs." },
    resultsOpen: { clip: "results-open", say: "How you’d like to work. You kept things open today, and that’s a fair answer. Use the lists below as things to notice while you explore." }
  },

  /* [DRAFT] A link back to the page that lists the three activities. For review builds.
     Delete this line when the activity is packaged on its own. */
  home: { label: "All activities", href: "../index.html" },
  /* One quiet instrumental loop. Plays at the cover, between the three parts and at the start of the results. Take this block out to have no music. */
  music: { src: "audio/music.mp3" },

  meta: {
    id: "work-preferences",
    name: "Work Preferences",
    pageTitle: "How do you like to get things done? | JA Canada"
  },

  /* [DRAFT] Shared button and status wording (same as the other two activities) */
  common: {
    skip: "Skip to the activity",
    logoAlt: "JA Canada",
    sound: "Sound",
    soundOn: "On",
    soundOff: "Off",
    soundChoice: "Sound effects",
    soundOnMsg: "Sound is on.",
    soundOffMsg: "Sound is off.",
    motion: "Less motion",
    motionOffMsg: "Animations are off.",
    motionOnMsg: "Animations are on.",
    listen: "Listen again",
    music: "Music",
    musicOnMsg: "Music is on.",
    musicOffMsg: "Music is off.",
    listenPause: "Pause",
    newTab: "(opens in a new tab)",
    print: "Print or save my results",
    printTip: "To keep a copy, choose “Save as PDF” in the print window.",
    restart: "Start over",
    nameLine: "Name",
    dateLine: "Date",
    draft: "Draft",
    back: "Back",
    next: "Next",
    // [DRAFT] version 3
    captions: "Captions",
    captionsOnMsg: "Captions are on.",
    captionsOffMsg: "Captions are off.",
    skipIntro: "Skip the intro",
    stepOf: "Step {n} of {m}",
    dragHint: "Drag to turn"
  },

  intro: {
    eyebrow: "Work preferences",
    // [JOURNAL] the journal's own line for this section: "Work Preferences: How do you like to get things done?"
    title: "How do you like to get things done?",
    // [DRAFT] The one idea to remember: work preferences = your workday.
    hook: "Picture your ideal workday. Where are you? Who’s around? What’s the pace?",
    // [JOURNAL]
    definition: "Work preferences describe the conditions you want or need to work in. They reflect how you like to work, interact with others, and organize your time.",
    // [ADAPTED] journal: "Here are some examples – circle the option you’d prefer within each question:"
    howTo: "Here are some examples. Pick the option you’d prefer within each question.",
    // [DRAFT]
    points: [
      "17 quick questions about where you work, how you work and your career path.",
      "No right or wrong answers. “No preference” and “Not sure yet” count too.",
      "It takes about 5 minutes. Nothing you pick is saved or sent anywhere."
    ],
    start: "Start",
    // [DRAFT]
    credit: "Based on the work preferences activity in JA Canada’s Career Exploration Journal."
  },

  /* The 3 groups. Names: [JOURNAL]. "zone" (the short name beside the little model) and the card text: [DRAFT]. */
  groups: [
    { name: "Your Work Environment", zone: "Where I work",
      cardTitle: "Part 1 of 3: Your Work Environment", cardText: "5 questions about the place and the pace.", button: "Start" },
    { name: "Your Work Style", zone: "How I work",
      cardTitle: "Part 2 of 3: Your Work Style", cardText: "5 done. Next, 7 questions about how you like to work and who with.", button: "Keep going" },
    { name: "Your Career Path", zone: "My path",
      cardTitle: "Part 3 of 3: Your Career Path", cardText: "12 done. Last, 5 questions about how you want to get there.", button: "Keep going" }
  ],

  /* The 17 questions, in the journal's order.
     options[].text    [JOURNAL] word for word unless the line above it says [ADAPTED] (5 options; every change
                       is listed in the README's "Wording changes" table). The journal writes each question as one line
                       ("Indoors OR Outdoors OR A combination of indoors and outdoors?"); here each option
                       sits on its own card, so the "OR" and the closing question mark are left off.
     options[].list    [ADAPTED] only where the journal's words need a few more to make sense on their own in a list.
     options[].example [DRAFT] one line on what the option can look like at work. For Emily's review.
     topic             [DRAFT] a short label for the question, used in lists and for screen readers. */
  questions: [
    /* ---- Your Work Environment ---- */
    { group: 0, topic: "Indoors or outdoors", options: [
      { text: "Indoors", example: "You’re inside all day, like a dental hygienist in a clinic or a developer at a desk." },
      { text: "Outdoors", example: "You’re outside in all kinds of weather, like a landscaper or a power line technician." },
      { text: "A combination of indoors and outdoors", example: "Part of the day outside, part inside, like a surveyor who measures land and then maps it." }
    ] },
    { group: 0, topic: "Your workplace", options: [
      { text: "From an office", example: "You go to the same building most days, like a bank branch or a design studio." },
      { text: "From different job sites", example: "You go where the work is, like an electrician or a home care nurse." },
      { text: "Remotely", example: "You work from home or anywhere with wifi, and meet your team on video calls." }
    ] },
    { group: 0, topic: "Travel", options: [
      { text: "Close to home", example: "Your work is in your own town, and you’re home for supper most nights." },
      { text: "Travelling often", example: "You’re often on the road or in the air, like a flight attendant or a sales rep who covers a whole province." }
    ] },
    { group: 0, topic: "Pace", options: [
      { text: "A relaxed, slow pace", example: "You have time to do each task carefully, like a librarian or a furniture maker." },
      { text: "An exciting but stressful fast pace", example: "Things move quickly and every minute counts, like a paramedic or a line cook at the dinner rush." }
    ] },
    { group: 0, topic: "Size of employer", options: [
      { text: "For a small employer in your community", example: "Like a local bakery or a family-run garage, where everyone knows everyone." },
      // [ADAPTED] journal: "A large employer that operates globally" ("For" added so the two options match)
      { text: "For a large employer that operates globally", example: "Like a bank or a mining company with thousands of people in many countries." }
    ] },

    /* ---- Your Work Style ---- */
    { group: 1, topic: "On your own or with others", options: [
      { text: "On my own", example: "You plan and finish your work by yourself, like a long-haul truck driver or a freelance illustrator." },
      { text: "With a team", example: "You get things done together, like a construction crew or a hospital unit." },
      { text: "A combination of on my own and with a team", example: "You do your own part, then bring it back to the group, like a web developer on a project team." }
    ] },
    { group: 1, topic: "Your tasks", options: [
      { text: "Perform the same tasks every day or week", example: "You get really good at a set routine, like a payroll clerk or a machine operator." },
      { text: "Have a lot of variety in your tasks", example: "No two days look the same, like an event planner or a general contractor." }
    ] },
    { group: 1, topic: "Who you deal with", options: [
      { text: "Interact primarily with my own co-workers", example: "Most of your day is with the same crew, like a lab technician or a warehouse team." },
      { text: "Interact with the public", example: "You meet new people all day, like a pharmacist or a tour guide." },
      // [ADAPTED] the journal writes "a combination"; capital A added for the card, and "list" spells out what it combines
      { text: "A combination", list: "A combination of my own co-workers and the public", example: "Some of both, like a mechanic who works with the shop crew and explains repairs to customers." }
    ] },
    { group: 1, topic: "Your schedule", options: [
      { text: "Work a routine schedule", example: "The same days and hours every week, like Monday to Friday, 9 to 5." },
      { text: "Have variety in the days and hours when you work", example: "Shifts that change, like nights one week and weekends the next." }
    ] },
    { group: 1, topic: "Direction", options: [
      { text: "Receive a lot of direction", example: "Someone shows you the steps and checks in often, like an apprentice learning from a journeyperson." },
      // [ADAPTED] journal: "Be left to figure out how to do things by yourself" ("Be left to" dropped so it doesn't sound like the worse choice)
      { text: "Figure out how to do things by yourself", example: "You’re given the goal and you work out how to get there, like a researcher or a small business owner." }
    ] },
    { group: 1, topic: "Frontlines or behind the scenes", options: [
      { text: "On the frontlines", example: "You’re the one people see and talk to, like a firefighter or a restaurant server." },
      { text: "Behind the scenes", example: "You keep things running where few people see it, like a sound technician or a data analyst." }
    ] },
    { group: 1, topic: "People or things", options: [
      { text: "Working directly with people", example: "Your work is helping, teaching or caring for people, like a youth worker or a nurse." },
      { text: "Working with data, information, or machines", example: "Your work is numbers, files or equipment, like an accountant or a heavy equipment operator." }
    ] },

    /* ---- Your Career Path ---- */
    { group: 2, topic: "Getting started", options: [
      { text: "Enter the workforce as soon as possible", example: "You start earning soon after high school and learn on the job." },
      // [ADAPTED] journal: "Complete many years of post-secondary schooling (college, university, or apprenticeship) to enter the career path I want"
      { text: "Study or train for a few years first (college, university, or apprenticeship) to enter the career path I want", example: "You finish a program or an apprenticeship before you start, like an engineer, a nurse or a Red Seal electrician." }
    ] },
    { group: 2, topic: "Who you work for", options: [
      { text: "Your own boss", example: "You run your own business, find your own customers and make the calls." },
      { text: "Someone else’s employee", example: "You have a manager, a set role and a regular paycheque." }
    ] },
    { group: 2, topic: "Your route", options: [
      { text: "Follow a very structured career path", example: "The steps are laid out for you, like apprentice to journeyperson, or student to licensed pharmacist." },
      { text: "Create your own path as you go along", example: "You try things, and you change direction when something fits better." }
    ] },
    { group: 2, topic: "Staying or moving", options: [
      { text: "In one job for a long time", example: "You stay with one employer for years and grow there." },
      // [ADAPTED] journal: "Always searching for your next gig" (reworded so it reads as a choice, not a problem)
      { text: "Moving on to a new job or gig every so often", example: "You move from contract to contract, like a film crew member or a freelancer." }
    ] },
    { group: 2, topic: "Well-known or not", options: [
      { text: "At an employer everyone has heard of", example: "Like a big bank, a national retailer or a major hospital." },
      { text: "At an employer that isn’t (yet) well-known", example: "Like a start-up or a small company that’s just getting going." }
    ] }
  ],

  /* [DRAFT] except where noted */
  play: {
    // [ADAPTED] journal: "circle the option you’d prefer within each question"
    prompt: "Which would you prefer?",
    qLabel: "Question {n} of 17",
    toGo: "{n} to go",
    lastOne: "Last one",
    or: "or",
    // Emily's wording for the two extra buttons (15 Dec call)
    noPref: "No preference",
    notSure: "Not sure yet",
    yourAnswer: "Your answer",
    hint2: "Click the one you’d pick, or press 1 or 2.",
    hint3: "Click the one you’d pick, or press 1, 2 or 3.",
    hintTouch: "Tap the one you’d pick.",
    sceneNote: "Each answer adds a piece to your workday.",
    back: "Back one question",
    picked: "Got it.",
    stageLabel: "Your workday so far: {n} of 17 questions answered.",
    zoneLegend: "The little model has 3 areas:",
    // [DRAFT] version 3
    milestones: { part1: "Part 1 done", part2: "Part 2 done", last: "Last question" },
    progressAlt: "Question {n} of 17. Part {p} of 3."
  },

  /* Must-haves. Title [ADAPTED] from the journal: "Based on the exercise above, pick your: Top 3 Must-Haves". Rest [DRAFT]. */
  /* [DRAFT] Version 3: a quick sort at the end of each part, in place of one long sort at the end.
     The student sees only that part's passed-on options as picture tiles. One tap: would consider. Second tap: not for me. Third tap: clear. */
  quick: {
    eyebrow: "Quick sort",
    title: "Anything here you’d still consider?",
    text: "You passed on these. Tap one you’d still consider. Tap it again if it’s not for you.",
    none: "Not tagged",
    consider: "I’d consider it",
    notForMe: "Not for me",
    count: "{a} to consider, {b} not for me",
    next: "Keep going",
    nextLast: "Pick my must-haves",
    skip: "Skip this"
  },

  must: {
    slot: "Must-have {n}",
    eyebrow3: "Last step",
    eyebrow: "Step 2 of 3",
    title: "Pick your top 3 must-haves",
    text: "These are the options you chose. Which ones matter most to you? Pick up to 3.",
    count: "{n} of 3 picked.",
    full: "You have 3. Take one off to pick a different one.",
    tagOn: "Must-have",
    next: "Next",
    back: "Back to the questions"
  },

  /* Consider / not for me. Title [ADAPTED] from the journal: "3 Preferences You’d Consider" and
     "3 Preferences You Know Are Not For You". Rest [DRAFT]. */
  sort: {
    eyebrow: "Step 3 of 3",
    title: "3 you’d consider, and 3 you know are not for you",
    text: "These are the options you passed on. Tag up to 3 you’d still consider, and up to 3 you know are not for you. Leave the rest as they are.",
    consider: "I’d consider it",
    notForMe: "Not for me",
    count: "Would consider: {a} of 3. Not for me: {b} of 3.",
    fullConsider: "You have 3 you’d consider. Take one off to add a different one.",
    fullNot: "You have 3 that are not for you. Take one off to add a different one.",
    next: "See my results",
    back: "Back to my must-haves"
  },

  /* [DRAFT] The panel that links the three activities into one "My career snapshot" page.
     Nothing is stored: the results ride along in the link. Delete this block if the activity is packaged on its own. */
  snapshot: {
    title: "Build your career snapshot",
    text: "This is 1 of 3 short activities. Do the other two and you’ll get everything on one page to take into the Career Exploration Centre.",
    names: { v: "Values", i: "Interests & Skills", w: "Work Preferences" },
    done: "Done",
    go: "Do {name} next",
    goLater: "Do {name}",
    open: "See my career snapshot",
    links: { v: "../values/index.html", i: "../interests-skills/index.html", w: "../work-preferences/index.html", snapshot: "../my-snapshot/index.html" }
  },

  results: {
    eyebrow: "Your results",
    title: "How you’d like to work",
    lead: "This is how you sorted things today. Use it as a checklist when you look at jobs.",
    leadOpen: "You kept things open today, and that’s a fair answer. Use the lists below as things to notice while you explore.",
    sceneCaption: "Your workday, built from your answers. Drag to turn it.",
    // [DRAFT] Label on the must-have chips beside the model.
    mustChip: "Must-have",
    sceneCaption2d: "Your answers, by area.",

    /* Short headings for the three lists: [ADAPTED] from the journal's "Top 3 Must-Haves",
       "3 Preferences You’d Consider" and "3 Preferences You Know Are Not For You". */
    mustTitle: "Must-haves",
    considerTitle: "Would consider",
    notTitle: "Not for me",
    // [DRAFT]
    mustEmpty: "None picked yet. That’s okay.",
    considerEmpty: "None tagged yet.",
    notEmpty: "None tagged yet.",

    // [DRAFT]
    openTitle: "Open either way",
    openText: "You have no preference on these, which keeps more jobs on the table:",
    openEmpty: "Nothing here. You had a preference, or weren’t sure yet, on every question.",
    unsureTitle: "Still figuring out",
    unsureText: "You weren’t sure about these yet. At the booths, notice which one the jobs are, and how that sits with you:",
    unsureEmpty: "Nothing here. You gave an answer on every question.",
    joinOr: " or ",

    /* [DRAFT] Booth checklist */
    checkTitle: "Look for these in each job you explore",
    checkText: "Your must-haves make a quick checklist:",
    checkFallbackText: "You don’t have must-haves yet, so start with these questions:",
    checkFallback: [
      "Where would I be working, and with who?",
      "What would a regular day look like?",
      "How do people get into this job?"
    ],
    carryTitle: "A question to take with you",
    carryMust: "Does this job have my must-haves?",
    carryOpen: "What would a regular day in this job look like for me?",
    carryText: "As you explore the booths in the Career Exploration Centre, keep this list handy. For each job you see, ask yourself that question.",
    cecLink: "Visit the Career Exploration Centre",
    cecUrl: "https://www.javirtualcentre.org/",

    /* Next step. Options 1 to 3 are [JOURNAL]: the examples in the goal pyramid, word for word. Option 4 and the rest are [DRAFT]. */
    stepTitle: "Pick one next step",
    stepText: "Small is fine. Choose one, or write your own.",
    steps: [
      "Notice what subjects, tasks, or activities energize you",
      "Connect with someone working in a field that interests you",
      "Gain experience and build skills in a field of interest",
      "Explore one booth in the Career Exploration Centre and check a job there against my must-haves"
    ],
    stepOwn: "Or write your own next step",
    stepOwnHint: "Only you see this. It shows on your printout.",
    // [DRAFT]
    talkTitle: "Talk it over",
    talkText: "Show your results to someone who knows you well, like a friend, a parent or a teacher. Ask them: does this sound like how I like to work?",

    snapshotTitle: "This is a snapshot",
    // first sentence [DRAFT], second sentence [JOURNAL]
    snapshot: "This is how you’d like to work today. Some of your values, interests, skills, or work preferences may change over time, and that’s okay.",
    // [JOURNAL] the closing line of the journal's work preferences page, word for word
    closing: "As you explore the booths through the next section, remember that you can come back to this section and keep adding to it as you learn more about potential career paths.",
    change: "Change my picks",
    // [DRAFT] the quick takeaway
    takeawayTitle: "The takeaway",
    takeaway: "No job has everything. Knowing your must-haves, and what you’d trade, helps you ask better questions about any job you look at.",

    // [DRAFT]
    /* [DRAFT] Version 3: the results open one step at a time. */
    walk: {
      steps: ["Your must-haves", "The rest of your picture", "Still open", "Take it with you", "Your workday card"],
      skip: "Skip to my workday card",
      // step 1: each must-have starts closed and opens when its flag is tapped
      sealed: ["Your first must-have", "Your second must-have", "Your third must-have"],
      openHint: "Tap a flag to open it.",
      open: "Open",
      openAll: "Open them all",
      opened: "{n} of {m} opened",
      // steps 2 to 5
      restTitle: "The rest of your picture",
      openTitle: "Still open",
      takeTitle: "Take it with you",
      cardTitle: "Your workday card",
      cardText: "Everything you found today, on one page.",
      badge: "Workday built",
      badgeText: "You finished Work Preferences.",
      cardMust: "My must-haves",
      cardConsider: "I’d consider",
      cardNot: "Not for me",
      cardNone: "None yet"
    },

    allTitle: "See all 17 answers",
    printTitle: "My work preferences snapshot",
    printAll: "All 17 answers",
    printStep: "My next step",
    printFooter: "JA Canada Career Exploration Centre: javirtualcentre.org"
  }
};
