/* INTERESTS & SKILLS activity: every word on the screen and on the printout lives in this one file.
   To change wording, edit it here. For French, translate the text inside the quotes and set lang to "fr".
   (The optional O*NET item set is in js/content-onet.js. That one is English only and must not be translated.)

   Where the wording comes from:
   [JOURNAL]  = Carly's Career Exploration Journal, word for word (curly apostrophes included).
   [ADAPTED]  = the journal's wording, changed where it helps a 13 to 18 year old (simpler, or "you like"
                instead of "you are a"). Every change is listed in the "Wording changes" table in README.md.
   [DRAFT]    = new wording written for this activity. For Emily's review.
   Add ?review=1 to the page address to see a DRAFT tag next to the draft lines. */

window.ACTIVITY_CONTENT = {
  lang: "en",

  /* [DRAFT] The first screen, before the student has chosen sound or no sound. */
  cover: {
    time: "About 6 minutes",
    private: "Nothing is saved or sent",
    withSound: "Start with sound",
    noSound: "Start without sound",
    note: "Sound adds a host voice, sound effects and a little music. You can switch it off any time at the top of the page."
  },

  /* The host voice. Each clip is a recording of words that are on the screen at that moment (so the screen is the transcript):
       intro     intro.title + intro.hook + intro.definition + intro.howTo + the first of intro.points
       guess     guess.title + guess.text
       scene-N   that scene's title + setup (+ play.prompt on the first one)
       reveal    reveal.text
       skills    skills.title + skills.prompt
       results   results.title + results.lead
     If any of that wording changes, re-record the clip or take its name out of this list. French: record French clips, or empty the list. */
  host: {
    path: "audio/host/",
    clips: ["intro-1", "intro-2", "intro-3", "intro-4", "intro-5", "guess", "scene-1", "scene-2", "scene-3", "scene-4", "scene-5", "scene-6", "reveal", "skills-1", "skills-2", "skills-3", "results"]
  },

  /* [DRAFT] Version 3: what the host says, beat by beat.
     "say" is word for word what the clip says. It is also the caption, shown when captions are on (always on when sound is off).
     "show", "steps" and "chips" are the short words on screen while that clip plays. The screen adds to the voice; it doesn't repeat it.
     Change a "say" line and that clip needs re-recording, or take its name out of host.clips above. */
  beats: {
    intro: [
      { clip: "intro-1", cue: "arrive",
        say: "What do you enjoy doing? Think of your interests as a map. They show you where to start exploring.",
        show: "Your interests are your map." },
      // [JOURNAL], word for word.
      { clip: "intro-2", cue: "town",
        say: "Interests describe the general types of tasks you might like to do at work.",
        show: "Interests describe the general types of tasks you might like to do at work." },
      // "say" is [ADAPTED] (same as intro.holland).
      { clip: "intro-3", cue: "districts",
        say: "We’ll explore yours using the Holland Code, a tool developed by a psychologist. It groups career interests into 6 areas. Most people have a mix of interests, but are strongest in 2 or 3.",
        steps: ["6 interest areas", "Most people are strongest in 2 or 3"] },
      { clip: "intro-4", cue: "how",
        say: "You’ll see 6 everyday situations. For each thing you could do, choose “I’d enjoy this” or “Not for me”. After that, you’ll check in on 6 skills.",
        steps: ["6 everyday scenes", "Enjoy it, or not for me", "6 skills"] },
      { clip: "intro-5", cue: "ready",
        say: "There are no right or wrong answers. Don’t worry about what you’re good at yet. Just go with what you’d enjoy.",
        chips: ["No wrong answers", "About 6 minutes", "Nothing is saved"] }
    ],
    guess:   { clip: "guess",   say: "Take a guess. These are the 6 interest areas. Which do you think will come out on top for you? Pick up to 2." },
    // One per scene, in order: the scene's title and its setup line.
    scenes: [
      { clip: "scene-1", say: "A free Saturday. You’ve got a whole Saturday with nothing planned. What sounds good?" },
      { clip: "scene-2", say: "A group project at school. Your group has two weeks to finish a big project. Which parts would you enjoy?" },
      { clip: "scene-3", say: "A big school event. Your school is putting on a big event, like a fundraiser or a culture night. Where would you jump in?" },
      { clip: "scene-4", say: "A summer job. You’re looking for a part-time or summer job. Which of these would you enjoy?" },
      { clip: "scene-5", say: "The power goes out. A big snowstorm knocks out the power in your town for two days. How would you want to help?" },
      { clip: "scene-6", say: "Try a job for a day. You get to try out a job for one day. Which ones would you say yes to?" }
    ],
    reveal:  { clip: "reveal",  say: "Look at your town. The tallest towers and the busiest districts are the areas you picked the most." },
    // The skills opener. "show" on the first two is the journal's own wording (see skills.definition and skills.connected).
    skills: [
      { clip: "skills-1", say: "What are you good at doing?",
        show: "Skills are the specific things a person must be able to do to be good at a task or a job. Some come more easily to us, and some we improve over time through learning, experience, and practice." },
      { clip: "skills-2", say: "Here are 6 transferable skills, the kind that can be used in many different careers.",
        show: "Your interests and your skills are connected, but they aren’t necessarily the same. This is because you can enjoy learning about or doing something without having to be good at it." },
      { clip: "skills-3", say: "How do you feel about each one right now?",
        chips: ["Still building it", "I’m okay at it", "It’s a strength"] }
    ],
    results: { clip: "results", say: "Your interests and skills. Here’s what you picked today. It’s a starting point for exploring, and you’re the one who decides what fits." }
  },

  /* [DRAFT] A link back to the page that lists the three activities. For review builds.
     Delete this line when the activity is packaged on its own. */
  home: { label: "All activities", href: "../index.html" },

  /* One quiet instrumental loop. Plays at the cover, the reveal and the start of the results. Take this block out to have no music. */
  music: { src: "audio/music.mp3" },

  meta: {
    id: "interests-skills",
    /* Which item set opens by default: "ja" = JA's own 36 items in six scenes (can be translated),
       "onet" = the O*NET Interest Profiler's 60 items, word for word (English only).
       Either one can also be opened with ?items=ja or ?items=onet at the end of the address. */
    items: "ja",
    name: "Interests and Skills",
    pageTitle: "What do you enjoy doing? | JA Canada"
  },

  /* [DRAFT] Shared button and status wording (same as the Values activity) */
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
    eyebrow: "Interests and skills",
    // [JOURNAL] "Interests: What do you enjoy doing?"
    title: "What do you enjoy doing?",
    // [DRAFT] The one idea to remember: interests = your map.
    hook: "Think of your interests as a map. They show you where to start exploring.",
    // [JOURNAL]
    definition: "Interests describe the general types of tasks you might like to do at work.",
    // [ADAPTED] one long journal sentence split into short ones; "categories" becomes "areas"
    holland: "We’ll explore yours using the Holland Code, a tool developed by a psychologist. It groups career interests into 6 areas. Most people have a mix of interests, but are strongest in 2 or 3.",
    // [DRAFT]
    howTo: "You’ll see 6 everyday situations. For each thing you could do, choose “I’d enjoy this” or “Not for me”. After that, you’ll check in on 6 skills.",
    // [DRAFT]
    points: [
      "There are no right or wrong answers. Don’t worry about what you’re good at yet. Just go with what you’d enjoy.",
      "It takes about 6 minutes.",
      "Nothing you pick is saved or sent anywhere."
    ],
    start: "Start",
    // [DRAFT]
    credit: "Based on the interests and skills pages in JA Canada’s Career Exploration Journal."
  },

  /* [DRAFT] The quick guess before the scenes */
  guess: {
    eyebrow: "Before you start",
    title: "Take a guess",
    text: "These are the 6 interest areas. Which do you think will come out on top for you? Pick up to 2.",
    count: "{n} of 2 picked",
    go: "Lock in my guess",
    skip: "Skip the guess"
  },

  /* The 6 interest areas, in the order they sit on the Holland Code wheel.
     name:    [JOURNAL] the category name.
     plain:   [ADAPTED] a plain-words tag for the name, in place of the journal's "doer", "thinker" and so on.
     line:    [JOURNAL] or [ADAPTED] the "You like..." sentence from the profile.
     profile: [ADAPTED] the journal's profile without its first sentence ("You are a doer."), so it describes what
              the student likes and doesn't label them. S, E and C also have one phrase simplified. See README.
     jobs:    [DRAFT] Canadian job examples to look up. Check the titles against the NOC before launch.
     booths:  job titles as they appear in the Career Exploration Centre booths (read from the live site, 17 Dec 2026).
              The titles are the booths' own. Which titles go with which interest area is [DRAFT].
     sectors: [JOURNAL] sector names from "Expand Your Exploration". Which ones go with which area is [DRAFT].
     skills:  [DRAFT] two transferable skills this kind of work often leans on.
     subjects: [DRAFT] school subjects that connect (Emily, 15 Dec: fold school subjects into the interest results). */
  order: ["R", "I", "A", "S", "E", "C"],
  areas: {
    R: {
      name: "Realistic", plain: "Making and fixing",
      line: "You like hands-on tasks like making or fixing things.",
      profile: "You like hands-on tasks like making or fixing things. You might be interested in careers that involve crafting, building, or repairing cars or electronics.",
      jobs: ["Electrician", "Carpenter", "Welder", "Heavy equipment operator", "Power line technician"],
      booths: [["Skilled Trades", ["Carpenter", "Electrician", "Automotive Service Technician", "Heavy Equipment Technician"]], ["Mining", ["Miner", "Millwright", "Welder", "Production Driller"]], ["Energy", ["Field Technician/Safety", "Operations Technician"]]],
      sectors: [],
      skills: ["problem", "adaptability"],
      subjects: ["Tech ed (construction, auto, manufacturing)", "Science labs", "Physical education"]
    },
    I: {
      name: "Investigative", plain: "Finding things out",
      line: "You like research tasks like collecting and analyzing data and information.",
      profile: "You like research tasks like collecting and analyzing data and information. You might be interested in careers that involve interviewing experts, running lab tests, or writing a persuasive essay or report.",
      jobs: ["Medical laboratory technologist", "Geoscientist", "Data scientist", "Environmental technician", "Pharmacist"],
      booths: [["Technology", ["Cybersecurity Expert", "Robotics Engineer", "Machine Learning and AI Developer and Engineer"]], ["Mining", ["Geologist", "Environmental Technician", "Assayer"]], ["Energy", ["Geophysicist", "Lab Technician", "Gas Quality Specialist"]]],
      sectors: [],
      skills: ["problem", "creativity"],
      subjects: ["Science", "Math", "Computer science"]
    },
    A: {
      name: "Artistic", plain: "Creating",
      line: "You like expressive tasks, like communicating ideas through visuals, words, or performance.",
      profile: "You like expressive tasks, like communicating ideas through visuals, words, or performance. You might be interested in careers that involve painting a mural, writing poetry, or singing.",
      jobs: ["Graphic designer", "Animator", "Writer", "Film or video editor", "Interior designer"],
      booths: [["Technology", ["Graphic and Animation Designer", "User Experience Designer", "Audio and Video Technician"]], ["Skilled Trades", ["Baking", "Cooking", "Landscape Horticulturist", "Stonemason"]]],
      sectors: ["Arts and Entertainment", "Media"],
      skills: ["creativity", "communication"],
      subjects: ["Visual arts", "Music or drama", "English or French", "Media arts"]
    },
    S: {
      name: "Social", plain: "Helping people",
      line: "You like tasks where you support people, like giving advice or leading group activities.",
      profile: "You like tasks where you support people, like giving advice or leading group activities. You might be interested in careers that involve tutoring, coaching, or caring for others.",
      jobs: ["Registered nurse", "Teacher", "Social worker", "Early childhood educator", "Recreation program leader"],
      booths: [["Mining", ["Trainer", "Health and Safety", "Indigenous Relations"]], ["Energy", ["Community Relations Manager"]], ["Technology", ["IT Repair, Support and Hardware Technicians"]]],
      sectors: ["Education", "Healthcare", "Hospitality and Tourism"],
      skills: ["communication", "collaboration"],
      subjects: ["Social studies", "Health and family studies", "Leadership or peer tutoring"]
    },
    E: {
      name: "Enterprising", plain: "Leading and persuading",
      line: "You like tasks where you convince people, like motivating or influencing others.",
      profile: "You like tasks where you convince people, like motivating or influencing others. You might be interested in a career that involves leading a team, debating, or selling things.",
      jobs: ["Business owner", "Sales representative", "Marketing specialist", "Construction manager", "Lawyer"],
      booths: [["Technology", ["IT Sales Representative", "Digital Marketer & Communications Specialist", "Sustainability Manager"]], ["Mining", ["Supervisor", "Manager", "Mining Procurement Officer"]], ["Energy", ["President and Founder, RenuWell Energy"]]],
      sectors: ["Finance and Insurance", "Real Estate", "Law and Law Enforcement"],
      skills: ["leadership", "communication"],
      subjects: ["Business", "Marketing or entrepreneurship", "Law", "Student council or debate"]
    },
    C: {
      name: "Conventional", plain: "Organizing",
      line: "You like tasks that keep things in order, like arranging data and information or creating and following clear systems and processes.",
      profile: "You like tasks that keep things in order, like arranging data and information or creating and following clear systems and processes. You might be interested in a career that involves managing files and records, handling confidential data, and using clear rules and procedures.",
      jobs: ["Bookkeeper", "Payroll administrator", "Supply chain coordinator", "Database analyst", "Court clerk"],
      booths: [["Mining", ["Mine Dispatcher", "Mine Control Room Operator", "Survey & Mapping Technician"]], ["Technology", ["Network and Telecommunication Technicians", "Artificial Intelligence Testing Technician"]], ["Skilled Trades", ["Surveying and Geomatics Technician", "Water Treatment Operator"]]],
      sectors: ["Public Administration", "Finance and Insurance"],
      skills: ["collaboration", "problem"],
      subjects: ["Accounting", "Math", "Computer applications"]
    }
  },

  /* [DRAFT] The 6 scenes. Every scene has one thing to do for each interest area ("a" is the area).
     The tiles are listed in the order they show on screen. The order is mixed on purpose, so an area
     never sits in the same spot twice. Keep one tile per area in each scene if you edit these. */
  scenes: [
    {
      title: "A free Saturday",
      setup: "You’ve got a whole Saturday with nothing planned. What sounds good?",
      tiles: [
        { a: "A", text: "Make something: a drawing, a video, a song or a story" },
        { a: "R", text: "Fix up a bike, or build something with tools" },
        { a: "S", text: "Help a friend with something they’re stuck on" },
        { a: "C", text: "Sort your room, your photos or your games until everything is where it should be" },
        { a: "I", text: "Spend hours figuring out how something works" },
        { a: "E", text: "Sell things online, or run a small side business" }
      ]
    },
    {
      title: "A group project at school",
      setup: "Your group has two weeks to finish a big project. Which parts would you enjoy?",
      tiles: [
        { a: "I", text: "Dig into the research and work out what the facts really say" },
        { a: "E", text: "Take the lead and pitch your idea to the class" },
        { a: "C", text: "Keep the plan, the deadlines and the files in order" },
        { a: "R", text: "Build the model or set up the equipment" },
        { a: "A", text: "Design the slides, poster or video so it looks great" },
        { a: "S", text: "Make sure everyone gets a say and nobody is left out" }
      ]
    },
    {
      title: "A big school event",
      setup: "Your school is putting on a big event, like a fundraiser or a culture night. Where would you jump in?",
      tiles: [
        { a: "E", text: "Talk local businesses into sponsoring it" },
        { a: "A", text: "Perform, or design the posters and decorations" },
        { a: "R", text: "Set up the stage, the lights and the sound gear" },
        { a: "S", text: "Welcome people and help them find their way around" },
        { a: "C", text: "Keep track of the budget and the ticket sales" },
        { a: "I", text: "Survey students to find out what they want, then study the results" }
      ]
    },
    {
      title: "A summer job",
      setup: "You’re looking for a part-time or summer job. Which of these would you enjoy?",
      tiles: [
        { a: "S", text: "Being a camp counsellor or coaching younger kids" },
        { a: "C", text: "Checking in stock, cashing out and keeping the records right" },
        { a: "I", text: "Collecting and testing water samples for a conservation area" },
        { a: "E", text: "Selling at a busy shop and trying to beat your own sales record" },
        { a: "R", text: "Landscaping, or helping on a construction site" },
        { a: "A", text: "Taking photos and making social posts for a local business" }
      ]
    },
    {
      title: "The power goes out",
      setup: "A big snowstorm knocks out the power in your town for two days. How would you want to help?",
      tiles: [
        { a: "R", text: "Clear fallen branches and get a generator running" },
        { a: "S", text: "Check on neighbours and help out at the warming centre" },
        { a: "A", text: "Make clear, eye-catching signs and updates so people know what’s going on" },
        { a: "I", text: "Study the outage map and work out what went wrong" },
        { a: "E", text: "Round up volunteers and get everyone moving on a plan" },
        { a: "C", text: "Keep the lists: who needs what, and which supplies are running low" }
      ]
    },
    {
      title: "Try a job for a day",
      setup: "You get to try out a job for one day. Which ones would you say yes to?",
      tiles: [
        { a: "C", text: "Check a company’s network for security problems and log what you find" },
        { a: "I", text: "Test rock samples in a mine’s lab to see what’s in them" },
        { a: "E", text: "Pitch a clean energy project to a town council" },
        { a: "A", text: "Design how a new app or game looks and feels" },
        { a: "S", text: "Teach new crew members at a wind farm how to work safely" },
        { a: "R", text: "Wire a new house alongside an electrician" }
      ]
    }
  ],

  /* [DRAFT] */
  play: {
    sceneLabel: "Scene {n} of {total}",
    toGo: "{n} to go",
    lastOne: "Last one",
    prompt: "Tap everything you’d enjoy.",
    count: "{n} picked",
    none: "None of these",
    next: "Next",
    finish: "See my interests",
    back: "Back",
    hintPointer: "Click as many as you like, or press 1 to 6. Click again to take one back.",
    hintTouch: "Tap as many as you like. Tap again to take one back.",
    skylineNote: "Watch your town: something gets built each time you tap.",
    skylineNote2d: "The shape on the wheel grows each time you tap something.",
    picked: "Picked.",
    unpicked: "Taken back.",
    stageLabel: "So far: {n} things picked.",
    /* [DRAFT] Version 3: the cards come one at a time. */
    enjoy: "I’d enjoy this",
    notForMe: "Not for me",
    cardOf: "Card {n} of 6",
    undo: "Undo",
    openScene: "Let’s go",
    hintPointer3: "Click a button, or use the arrow keys: right if you’d enjoy it, left if not.",
    hintTouch3: "Swipe right if you’d enjoy it, left if not. Or tap a button.",
    enjoyed: "On your map.",
    passed: "Passed.",
    built: "{n} built in this scene",
    builtNone: "Nothing built in this scene, and that’s fine",
    milestones: { half: "Halfway there", last: "Last scene" },
    progressAlt: "Scene {s} of 6, card {n} of 6."
  },

  /* [DRAFT] Only shown when areas come out even. The idea is the journal activity's own rule for ties. */
  tie: {
    eyebrow: "A close call",
    title: "These came out even",
    eyebrowZero: "Your call",
    titleZero: "Nothing jumped out",
    textOne: "Which one fits you best? Pick 1.",
    textMany: "Which ones fit you best? Pick {n}.",
    textZero: "That’s okay. Which of these sound most like you? Pick up to 3.",
    count: "{n} of {total} picked",
    go: "That’s my pick"
  },

  /* [DRAFT] */
  reveal: {
    eyebrow: "Your interests",
    titleMany: "Your top interest areas",
    titleOne: "Your top interest area",
    // [DRAFT] Reworded for the town (v2).
    text: "Look at your town. The tallest towers and the busiest districts are the areas you picked the most.",
    text2d: "The points furthest from the middle are the areas you picked the most.",
    score: "{n} of {max}",
    chosen: "Your pick",
    go: "Next: check in on your skills",
    change: "Go back and change my picks",
    guessTitle: "Your guess and your picks",
    guessMatchAll: "You guessed {guess}. Your picks agree.",
    guessMatchSome: "You guessed {guess}. {hit} came out near the top, just like you thought.",
    guessMiss: "You guessed {guess}. Your picks leaned toward {top}. Worth a thought: which feels more true?"
  },

  skills: {
    eyebrow: "Skills",
    // [JOURNAL] "Skills: What are you good at doing?"
    title: "What are you good at doing?",
    // First sentence [JOURNAL]. Second sentence [ADAPTED]: the journal's "inherent abilities" and "acquired knowledge" said in plain words.
    definition: "Skills are the specific things a person must be able to do to be good at a task or a job. Some come more easily to us, and some we improve over time through learning, experience, and practice.",
    // [JOURNAL]
    connected: "Your interests and your skills are connected, but they aren’t necessarily the same. This is because you can enjoy learning about or doing something without having to be good at it.",
    // [ADAPTED] from the journal: "Transferable Skills: Those which can be used in many different careers, such as:"
    prompt: "Here are 6 transferable skills, the kind that can be used in many different careers. How do you feel about each one right now?",
    // [DRAFT] The three levels, as agreed in the 15 December meeting notes
    levels: ["Still building it", "I’m okay at it", "It’s a strength"],
    notRated: "Not rated",
    // [DRAFT] The first skills shown are the ones that go with the student's own top interest areas (Emily, 15 Dec: "tie the skills to some of the feedback that they get").
    tiedLead: "The first ones come up a lot in the kinds of work you picked: {areas}.",
    goesWith: "Comes up a lot in: {areas}",
    count: "{n} of 6 rated",
    go: "See my results",
    back: "Back to my interests",
    // [DRAFT] version 3: one skill at a time
    start: "Rate my skills",
    cardOf: "Skill {n} of 6",
    toolkit: "Your toolkit",
    change: "Change",
    /* Skill names: [JOURNAL]. Examples: [DRAFT]. */
    list: [
      { key: "communication", name: "Communication", icon: "communication", example: "Explaining an idea so it makes sense to someone else, out loud or in writing." },
      { key: "collaboration", name: "Collaboration", icon: "collaboration", example: "Working in a group, sharing the load and sorting out disagreements." },
      { key: "creativity",    name: "Creativity",    icon: "creativity",    example: "Coming up with new ideas, or a different way to do something." },
      { key: "problem",       name: "Problem-solving", icon: "problem-solving", example: "Figuring out what went wrong and trying fixes until one works." },
      { key: "adaptability",  name: "Adaptability",  icon: "adaptability",  example: "Rolling with it when plans change, like a new coach, a new school or a new schedule." },
      { key: "leadership",    name: "Leadership",    icon: "leadership",    example: "Getting a group moving and helping other people do their best." }
    ]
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
    title: "Your interests and skills",
    // [DRAFT]
    lead: "Here’s what you picked today. It’s a starting point for exploring, and you’re the one who decides what fits.",

    /* [DRAFT] Lines around each top area. The profile itself is [JOURNAL] or [ADAPTED], see "areas" above. */
    youChose: "You picked {n} of the {max} {name} tasks.",
    youChoseSelf: "You chose this one yourself.",
    profileLabel: "How the journal describes it",
    jobsLabel: "Jobs to look up",
    subjectsLabel: "School subjects that connect",
    // [ADAPTED] from the journal: "Challenge yourself! Explore one booth you think you'll enjoy. Explore one booth you think you won't enjoy. Keep an open mind. You might discover a career path that surprises you."
    challenge: "Challenge yourself! Explore one booth you think you’ll enjoy, and one booth you think you won’t. Keep an open mind. You might discover a career path that surprises you.",
    boothsLabel: "In the Career Exploration Centre",
    boothName: "{booth} booth",
    // [JOURNAL] from "Expand Your Exploration"
    sectorsLead: "Might you be curious about any of these other sectors?",

    /* [DRAFT] Version 3: the results open one step at a time. */
    walk: {
      steps: ["Your top areas", "What’s out there", "Your skills", "The bigger picture", "Take it with you", "Your map card"],
      skip: "Skip to my map card",
      // step 1: each top area starts closed and opens when its district is tapped
      sealed: ["Your strongest area", "Your second area", "Your third area"],
      sealedOne: "Your top area",
      openHint: "Tap a glowing district to open it.",
      open: "Open",
      openAll: "Open them all",
      opened: "{n} of {m} opened",
      // step 2: one top area at a time, with three tabs
      outTitle: "What’s out there",
      outText: "Pick a tab to see where each of your areas can take you.",
      tabs: ["Jobs", "School subjects", "Booths"],
      // steps 3 to 6
      skillsTitle: "Your skills",
      biggerTitle: "The bigger picture",
      callTitle: "Did you call it?",
      noGuess: "You skipped the guess this time.",
      takeTitle: "Take it with you",
      cardTitle: "Your map card",
      cardText: "Everything you found today, on one page.",
      badge: "Town built",
      badgeText: "You finished Interests and Skills.",
      cardTop: "My top interest areas",
      cardStrong: "My strengths today",
      cardBuilding: "Skills I’m building",
      cardNone: "None yet"
    },

    /* The wheel */
    wheelTitle: "Your interest wheel",
    wheelAlt: "Chart of the 6 interest areas and how many tasks you picked in each one.",
    wheelCaption: "The further a point is from the middle, the more tasks you picked in that area.",
    scoreLine: "{name}: {n} of {max}",
    topMark: "one of your top areas",
    turnHint: "Drag to turn the towers.",

    /* How the areas connect */
    connectTitle: "How your top areas connect",
    // [ADAPTED] "have more overlap" becomes "have more in common"
    connectRule: "Interests that sit next to each other on the Holland Code wheel have more in common than those that sit across from each other.",
    // [DRAFT]
    pairNext: "{a} and {b} sit next to each other.",
    pairNear: "{a} and {b} are one step apart.",
    pairAcross: "{a} and {b} sit across from each other.",
    // [DRAFT]
    nextNote: "Areas that sit side by side show up together in a lot of jobs.",
    // [ADAPTED] "top strengths" becomes "top areas" (these are interests, not strengths)
    acrossNote: "If your top areas are across from each other, you likely have a less common combination of interests.",
    /* Examples for the three "across" pairs. RS is [ADAPTED] (the journal's sentence with its dash swapped for a comma). IE and AC are [DRAFT]. */
    acrossExamples: {
      RS: "For example, not many people are strongly interested in both realistic and social tasks, but if you are, you could make a great physiotherapist, paramedic, or technological education teacher.",
      IE: "For example, if you like both investigative and enterprising tasks, you could make a great science entrepreneur, market researcher, or engineering manager.",
      AC: "For example, if you like both artistic and conventional tasks, you could make a great web designer, book editor, or museum collections technician."
    },

    /* [DRAFT] Skills */
    skillsTitle: "Your skills check-in",
    skillsLead: "You rated 6 transferable skills. Here’s where you put them today.",
    skillsLink: "{area} work often leans on {s1} and {s2}.",
    youSaid: "You said",
    // [JOURNAL]
    askLead: "As you explore careers, pay attention to the skills that different roles demand.",
    askTitle: "Ask yourself:",
    ask: [
      "What skills seem important for the careers that interest me most?",
      "Which of these skills do I already have?",
      "Which of these skills would I like to develop?",
      "What kinds of learning, experience, and/or practice could help me develop these skills?"
    ],

    /* [DRAFT] Where to look next. Link names are the sites' own names. */
    linksTitle: "Look up jobs that fit",
    linksText: "These are Canadian sites. Search for a job from your list, or browse by interest.",
    links: [
      { label: "Search jobs by interest", ext: "Government of Canada, OaSIS", url: "https://noc.esdc.gc.ca/OaSIS/OaSISAdvancedSearch" },
      { label: "Job profiles: pay, outlook and what you need", ext: "Job Bank", url: "https://www.jobbank.gc.ca/career-planning/search-job-profile" },
      { label: "National Occupational Classification (NOC)", ext: "900+ profiles of different occupations", url: "https://noc.esdc.gc.ca/" },
      { label: "Labour Market Information Council (LMIC)", ext: "which occupations and skills are in demand", url: "https://lmic-cimt.ca/" }
    ],
    cecLink: "Visit the Career Exploration Centre",
    cecUrl: "https://www.javirtualcentre.org/",
    // [DRAFT]
    testedText: "Want to go deeper? Job Bank has free career quizzes you can try next.",
    testedLabel: "Career quizzes and tests on Job Bank",
    testedUrl: "https://www.jobbank.gc.ca/career-planning/quizzes",

    /* Next step. Options 1 to 3 are [JOURNAL]: the examples in the goal pyramid, word for word. Option 4 and the rest are [DRAFT]. */
    stepTitle: "Pick one next step",
    stepText: "Small is fine. Choose one, or write your own.",
    steps: [
      "Notice what subjects, tasks, or activities energize you",
      "Connect with someone working in a field that interests you",
      "Gain experience and build skills in a field of interest",
      "Look up one job from my list and find out what it takes to get there"
    ],
    stepOwn: "Or write your own next step",
    stepOwnHint: "Only you see this. It shows on your printout.",
    // [DRAFT]
    talkTitle: "Talk it over",
    talkText: "Show your results to someone who knows you well, like a friend, a parent or a teacher. Ask them: does this sound like me?",

    snapshotTitle: "This is a snapshot",
    // first sentence [DRAFT], second sentence [JOURNAL]
    snapshot: "This is a quick reflection activity, and these are your picks today. Some of your values, interests, skills, or work preferences may change over time, and that’s okay.",

    /* [DRAFT] The quick takeaway at the end */
    takeTitle: "Your quick takeaway",
    takeAreasMany: "Today you leaned toward {areas}.",
    takeAreasOne: "Today you leaned toward {areas}.",
    takeStrengths: "Skills you see as a strength: {skills}.",
    takeBuilding: "Skills you’re still building: {skills}.",
    takeQuestion: "One question to take to the booths: “Would I get to do the kinds of tasks I enjoy in this job?”",

    /* [DRAFT] */
    allTitle: "All 6 interest areas",
    picksTitle: "See everything you picked",
    picksNone: "Nothing picked in this one.",
    printTitle: "My interests and skills snapshot",
    printTop: "My top interest areas",
    printSkills: "My skills check-in",
    printConnect: "How my top areas connect",
    printJobs: "Jobs to look up",
    printAsk: "Questions to ask myself",
    printGuess: "My guess before I started",
    printStep: "My next step",
    printFooter: "JA Canada Career Exploration Centre: javirtualcentre.org"
  }
};
