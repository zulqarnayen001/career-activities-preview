/* VALUES activity: every word on the screen and on the printout lives in this one file.
   To change wording, edit it here. For French, translate the text inside the quotes and set lang to "fr".

   Where the wording comes from:
   [JOURNAL]  = Carly's Career Exploration Journal, word for word (curly apostrophes included).
   [ADAPTED]  = the journal's wording, lightly changed to work on a screen (noted where).
   [DRAFT]    = new wording written for this activity. For Emily's review.
   Add ?review=1 to the page address to see a DRAFT tag next to the draft result lines. */

window.ACTIVITY_CONTENT = {
  lang: "en",

  /* [DRAFT] The first screen, before the student has chosen sound or no sound. */
  cover: {
    time: "About 3 minutes",
    private: "Nothing is saved or sent",
    withSound: "Start with sound",
    noSound: "Start without sound",
    note: "Sound adds a host voice, sound effects and a little music. You can switch it off any time at the top of the page."
  },

  /* The host voice. Each clip is a recording of words that are on the screen at that moment (so the screen is the transcript):
       intro     intro.title + intro.hook + intro.definition + intro.howTo + the first of intro.points
       guess     guess.title + guess.text
       play      "Round 1" + play.prompt
       round-2   rounds[2].title + text        round-3   rounds[3].title + text
       results   results.lead
     If any of that wording changes, re-record the clip or take its name out of this list. French: record French clips, or empty the list. */
  host: {
    path: "audio/host/",
    clips: ["intro-1", "intro-2", "intro-3", "intro-4", "guess", "play", "round-2", "round-3", "results"]
  },

  /* [DRAFT] Version 3: what the host says, beat by beat.
     "say" is word for word what the clip says. It is also the caption, shown when captions are on (always on when sound is off).
     "show" is the short line on screen while that clip plays. The screen adds to the voice; it doesn't repeat it.
     Change a "say" line and that clip needs re-recording, or take its name out of host.clips above. */
  beats: {
    intro: [
      { clip: "intro-1", cue: "open",
        say: "What matters most to you at work? Think of your values as your compass. They point you toward work that feels right.",
        show: "Your values are your compass." },
      // "say" and "show" here are both [JOURNAL], word for word: it's Carly's definition.
      { clip: "intro-2", cue: "gems",
        say: "Values are things you think are really important. Unlike interests and skills which focus on what you do in your job, values define what you want to get out of your job.",
        show: "Values are things you think are really important. Unlike interests and skills which focus on what you do in your job, values define what you want to get out of your job." },
      // "say" is [JOURNAL], word for word. The three labels sit on a small bracket picture.
      { clip: "intro-3", cue: "bracket",
        say: "From each pair of statements, choose one to advance to the next round. By the end of Round 3, you’ll have 2 top values.",
        steps: ["16 statements", "2 at a time", "2 top values"] },
      { clip: "intro-4", cue: "ready",
        say: "There are no right or wrong answers. Go with the one that sounds more like you.",
        chips: ["No wrong answers", "About 3 minutes", "Nothing is saved"] }
    ],
    guess:   { clip: "guess",   say: "Take a guess. These are the 8 values in this activity. Which do you think will come out on top for you? Pick up to 2." },
    play:    { clip: "play",    say: "Round 1. Which sounds more like you?" },
    round2:  { clip: "round-2", say: "Round 2. 8 statements made it through. Now they go head to head." },
    round3:  { clip: "round-3", say: "Round 3: the final. 4 statements left. The 2 you pick now show your top values." },
    results: { clip: "results", say: "Your compass is pointing at what matters most to you today. Take it with you into the booths." }
  },

  /* [DRAFT] A link back to the page that lists the three activities. For review builds.
     Delete this line when the activity is packaged on its own. */
  home: { label: "All activities", href: "../index.html" },
  /* One quiet instrumental loop. Plays at the cover, between rounds and at the start of the results. Take this block out to have no music. */
  music: { src: "audio/music.mp3" },

  meta: {
    id: "values",
    name: "Values",
    pageTitle: "What matters most to you at work? | JA Canada"
  },

  /* [DRAFT] Shared button and status wording */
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
    // [DRAFT] version 3
    captions: "Captions",
    captionsOnMsg: "Captions are on.",
    captionsOffMsg: "Captions are off.",
    next: "Next",
    back: "Back",
    skipIntro: "Skip the intro",
    stepOf: "Step {n} of {m}",
    dragHint: "Drag to turn",
    newTab: "(opens in a new tab)",
    print: "Print or save my results",
    printTip: "To keep a copy, choose “Save as PDF” in the print window.",
    restart: "Start over",
    nameLine: "Name",
    dateLine: "Date",
    draft: "Draft"
  },

  intro: {
    eyebrow: "Values",
    title: "What matters most to you at work?",
    // [DRAFT] The one idea to remember: values = your compass.
    hook: "Think of your values as your compass. They point you toward work that feels right.",
    // [JOURNAL]
    definition: "Values are things you think are really important. Unlike interests and skills which focus on what you do in your job, values define what you want to get out of your job.",
    // [JOURNAL]
    howTo: "From each pair of statements, choose one to advance to the next round. By the end of Round 3, you’ll have 2 top values.",
    // [DRAFT]
    points: [
      "There are no right or wrong answers. Go with the one that sounds more like you.",
      "It takes about 3 minutes.",
      "Nothing you pick is saved or sent anywhere."
    ],
    start: "Start",
    // [DRAFT]
    credit: "Based on the values activity in JA Canada’s Career Exploration Journal.",
    artAlt: "A compass with eight gems around its face, one for each value. A gem grows each time one of your picks moves on."
  },

  /* [DRAFT] The quick guess before the bracket */
  guess: {
    eyebrow: "Before you start",
    title: "Take a guess",
    text: "These are the 8 values in this activity. Which do you think will come out on top for you? Pick up to 2.",
    count: "{n} of 2 picked",
    go: "Lock in my guess",
    skip: "Skip the guess"
  },

  /* The 8 values. Names and keywords: [JOURNAL], the colour-coded legend, word for word.
     "meaning" lines: [DRAFT], put together from Carly's own statements for each value. */
  values: {
    secure:     { name: "Feeling Secure",         words: ["Safety", "Stability", "Routine", "Balance"],
                  meaning: "You want to know what to expect from your day and feel like things are under control." },
    creating:   { name: "Creating and Exploring", words: ["Creativity", "Innovation", "Variety"],
                  meaning: "You want the freedom to try new ideas, and variety in what you do." },
    growing:    { name: "Growing",                words: ["Accomplishment", "Challenge", "Learning", "Promotion"],
                  meaning: "You want to keep learning, take on bigger challenges and see that you’re getting better." },
    difference: { name: "Making A Difference",    words: ["Impact", "Fulfillment", "Integrity"],
                  meaning: "You want your work to matter to other people and genuinely help them." },
    connecting: { name: "Connecting With Others", words: ["Belonging", "Community", "Teamwork"],
                  meaning: "You want to feel like part of a team and work closely with people you get along with." },
    excitement: { name: "Seeking Excitement",     words: ["Competition", "Intensity", "Fun"],
                  meaning: "You want your day to be full of energy, with work that’s thrilling and intense." },
    freedom:    { name: "Having Freedom",         words: ["Autonomy", "Independence", "Flexibility"],
                  meaning: "You want to make your own decisions and have control over your tasks and schedule." },
    leading:    { name: "Leading Others",         words: ["Responsibility", "Prestige", "Influence"],
                  meaning: "You want to be the one people look to for direction, and to guide others." }
  },

  /* The 16 statements, [JOURNAL], in the journal's bracket order.
     0 to 7 are the left column (top to bottom), 8 to 15 the right column.
     "value" is the colour the journal gives each statement. */
  statements: [
    { value: "secure",     text: "I want to know what to expect from my day and feel like things are under control." },
    { value: "excitement", text: "I want my day to be full of energy and unpredictability, in a good way." },
    { value: "freedom",    text: "I want to make my own decisions and do things my own way, even if that means working on my own." },
    { value: "connecting", text: "I want to feel like part of a team, even if that means compromising on how things get done." },
    { value: "growing",    text: "I want to keep learning and taking on bigger challenges, even if it’s just for my own growth." },
    { value: "difference", text: "I want to feel like my work matters to others, even if it doesn’t challenge me personally." },
    { value: "leading",    text: "I want to be responsible for guiding others, even if it means less control over my own time." },
    { value: "freedom",    text: "I want control over my tasks and schedule, without needing to manage anyone else." },

    { value: "leading",    text: "I want to be the one people look to for direction and be recognized for providing that." },
    { value: "difference", text: "I want my work to genuinely help people, even if no one notices or gives me credit." },
    { value: "growing",    text: "I want clear proof that I’m moving up or getting better at something." },
    { value: "creating",   text: "I want the freedom to try new ideas, even if that doesn’t earn me a promotion or obvious perk." },
    { value: "connecting", text: "I want to work closely with people I get along with, even if the work itself is pretty calm." },
    { value: "excitement", text: "I want work that’s thrilling and intense, even if I’m mostly doing it on my own." },
    { value: "secure",     text: "I like having a routine and knowing my tasks won’t change much day-to-day." },
    { value: "creating",   text: "I like having variety and trying different things, even if it means less routine." }
  ],

  /* [DRAFT] */
  play: {
    roundLabel: "Round {r} of 3",
    matchLabel: "Matchup {m} of {n}",
    toGo: "{n} to go",
    lastOne: "Last one",
    prompt: "Which sounds more like you?",
    or: "or",
    optionA: "First statement",
    optionB: "Second statement",
    hintPointer: "Click the one you’d pick, or press 1 or 2.",
    hintTouch: "Tap the one you’d pick.",
    undo: "Undo my last pick",
    picked: "Picked. It moves on to the next round.",
    crystalNote: "Watch your compass: the needle swings to each pick, and its gem grows when it moves on.",
    stageLabel: "Your compass so far: {n} of 14 picks made.",
    // [DRAFT] version 3: short pop-ups at the milestones, and the words for the stepped progress bar
    milestones: { round1: "Round 1 done", round2: "Round 2 done", last: "Last pick" },
    progressAlt: "Pick {k} of 14. Round {r} of 3.",
    left: "{n} left"
  },

  /* [DRAFT] */
  rounds: {
    2: { title: "Round 2", text: "8 statements made it through. Now they go head to head.", button: "Start round 2" },
    3: { title: "Round 3: the final", text: "4 statements left. The 2 you pick now show your top values.", button: "Start the final round" }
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
    // [DRAFT] The compass line that opens the results (v2).
    lead: "Your compass is pointing at what matters most to you today. Take it with you into the booths.",
    titleTwo: "Your top 2 values",
    titleOne: "Your top value",
    // [ADAPTED] from the journal: "If both of the statements you chose are the same colour, then you'll only have 1 top value, but you'll know it's really important to you."
    sameValue: "Both of your final picks point to the same value. That means you have 1 top value, and you know it’s really important to you.",
    youPicked: "You picked",
    // [ADAPTED] from the journal: "underline or circle the part of it that feels most important to you at this time"
    wordsPrompt: "Which part feels most important to you right now? Tap one.",
    wordChosen: "most important to me",

    /* [DRAFT] Guess compared with picks */
    guessTitle: "Your guess and your picks",
    guessMatchAll: "You guessed {guess}. Your picks agree.",
    guessMatchSome: "You guessed {guess}. {hit} came out on top, just like you thought.",
    guessMiss: "You guessed {guess}. When you had to choose, {top} won out. Worth a thought: which one feels more true?",

    /* [DRAFT] */
    closeTitle: "Close behind",
    closeText: "These made it to your final round too:",
    chartTitle: "How far each value went",
    chartCaption: "A longer bar means that value went further in your bracket.",
    chartLevels: ["Out in round 1", "Made round 2", "Made the final", "Top value"],
    chartAlt: "Chart of the 8 values and how far each one went in your bracket.",
    turnHint: "Drag to turn the compass.",
    bracketTitle: "See every pick you made",
    bracketRound: "Round {r}",
    bracketOver: "over",

    /* [DRAFT] */
    carryTitle: "A question to take with you",
    carryTwo: "Would this job fit what matters most to me: {a} and {b}?",
    carryOne: "Would this job fit what matters most to me: {a}?",
    // [DRAFT] (from the 16 Dec prototype)
    carryText: "As you explore the booths in the Career Exploration Centre, keep your values in mind. For each job you see, ask yourself that question.",
    cecLink: "Visit the Career Exploration Centre",
    cecUrl: "https://www.javirtualcentre.org/",

    /* Next step. Options 1 to 3 are [JOURNAL]: the examples in the goal pyramid, word for word. Option 4 and the rest are [DRAFT]. */
    stepTitle: "Pick one next step",
    stepText: "Small is fine. Choose one, or write your own.",
    steps: [
      "Notice what subjects, tasks, or activities energize you",
      "Connect with someone working in a field that interests you",
      "Gain experience and build skills in a field of interest",
      "Explore one booth in the Career Exploration Centre and look for my values in the jobs there"
    ],
    stepOwn: "Or write your own next step",
    stepOwnHint: "Only you see this. It shows on your printout.",
    // [DRAFT]
    talkTitle: "Talk it over",
    talkText: "Show your results to someone who knows you well, like a friend, a parent or a teacher. Ask them: does this sound like me?",

    snapshotTitle: "This is a snapshot",
    // first sentence [DRAFT], second sentence [JOURNAL]
    snapshot: "These are your top values today. Some of your values, interests, skills, or work preferences may change over time, and that’s okay.",

    /* [DRAFT] Version 3: the results open one step at a time. */
    walk: {
      steps: ["Your top values", "Make it yours", "The bigger picture", "Take it with you", "Your values card"],
      skip: "Skip to my values card",
      // step 1: each top value starts closed and opens when its gem is tapped
      sealed: ["Your first top value", "Your second top value"],
      sealedOne: "Your top value",
      openHint: "Tap a glowing gem to open it.",
      open: "Open",
      openAll: "Open both",
      opened: "{n} of {m} opened",
      // steps 2 to 5
      yoursTitle: "Make it yours",
      biggerTitle: "The bigger picture",
      callTitle: "Did you call it?",
      noGuess: "You skipped the guess this time.",
      takeTitle: "Take it with you",
      cardTitle: "Your values card",
      cardText: "Everything you found today, on one page.",
      badge: "Compass set",
      badgeText: "You finished Values.",
      cardTop: "What matters most to me",
      cardWord: "The part that matters most",
      cardQuestion: "My question for the booths",
      cardStep: "My next step",
      cardStepNone: "No next step picked yet"
    },

    allValuesTitle: "All 8 values",
    printTitle: "My values snapshot",
    printGuess: "My guess before I started",
    printStep: "My next step",
    printFooter: "JA Canada Career Exploration Centre: javirtualcentre.org"
  }
};
