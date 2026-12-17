/* MY CAREER SNAPSHOT: every word on the screen and on the printout lives in this one file.
   This page pulls the results of the three activities together, next to the journal's "Top 3 Careers" table.

   [JOURNAL]  = Carly's Career Exploration Journal, word for word.
   [ADAPTED]  = the journal's wording, lightly changed to work on a screen (noted where).
   [DRAFT]    = new wording written for this page. For Emily's review. */

window.ACTIVITY_CONTENT = {
  lang: "en",
  meta: { id: "my-snapshot", name: "My snapshot", pageTitle: "My career snapshot | JA Canada" },

  common: {
    skip: "Skip to the page",
    logoAlt: "JA Canada",
    sound: "Sound", soundOn: "On", soundOff: "Off", soundChoice: "Sound effects",
    soundOnMsg: "Sound is on.", soundOffMsg: "Sound is off.",
    motion: "Less motion", motionOffMsg: "Animations are off.", motionOnMsg: "Animations are on.",
    newTab: "(opens in a new tab)",
    print: "Print or save my snapshot",
    printTip: "To keep a copy, choose “Save as PDF” in the print window.",
    nameLine: "Name", dateLine: "Date", draft: "Draft"
  },

  /* [DRAFT] */
  page: {
    eyebrow: "Career exploration",
    title: "My career snapshot",
    lead: "Here’s what you found out about yourself, in one place. Take it with you into the Career Exploration Centre and see which jobs fit.",
    privacy: "Nothing on this page is saved or sent anywhere. If you close the tab, it’s gone, so print it or save it as a PDF if you want to keep it."
  },

  /* [DRAFT] Version 3: the three finishing markers, the same words each activity shows on its last step. */
  badges: {
    title: "What you’ve finished",
    v: "Compass set", i: "Town built", w: "Workday built",
    done: "Done", notYet: "Not yet",
    count: "{n} of 3 done"
  },

  /* [DRAFT] headings for the four parts. The kickers (compass, map, toolkit, workday) match the pictures the three activities use.
      The four words (values, interests, skills, preferences) are the journal's. */
  parts: {
    v: { kicker: "My compass", title: "What matters most to me", sub: "My top values", empty: "You haven’t done Values yet.", go: "Do the Values activity", redo: "Do Values again", href: "../values/index.html" },
    i: { kicker: "My map", title: "What I like doing", sub: "My top interest areas", empty: "You haven’t done Interests & Skills yet.", go: "Do the Interests & Skills activity", redo: "Do Interests & Skills again", href: "../interests-skills/index.html" },
    s: { kicker: "My toolkit", title: "Skills I’m building", sub: "My strengths, and what I’m working on", strong: "Strengths", building: "Still building" },
    w: { kicker: "My workday", title: "What I want in a workday", sub: "My must-haves", consider: "Would consider", no: "Not for me", empty: "You haven’t done Work Preferences yet.", go: "Do the Work Preferences activity", redo: "Do Work Preferences again", href: "../work-preferences/index.html" }
  },

  careers: {
    // [JOURNAL] heading
    title: "Top 3 Careers – Dive Deeper",
    // [DRAFT]
    text: "After you explore the booths, write in up to 3 careers that caught your eye. Then tap everything on your snapshot that fits each one.",
    // [JOURNAL] "Career 1: ______"
    careerLabel: "Career {n}",
    placeholder: "Type a career",
    // [JOURNAL] the four row headings of the table, word for word
    rows: { v: "Values I Have That Fit", i: "Interests I Have That Fit", s: "Skills I Have That Fit", w: "Preferences I Have That Fit" },
    // [DRAFT]
    nothingYet: "Do the activity first, or write these in by hand on your printout.",
    fitCount: "{n} of your {total} fit",
    cecLink: "Visit the Career Exploration Centre",
    cecUrl: "https://www.javirtualcentre.org/"
  },

  connections: {
    // [JOURNAL] heading (the journal adds "Complements the Sample Discussion Prompts in Teacher Guide")
    title: "Making Connections",
    // [JOURNAL] both questions, word for word
    q1: "What skills did you notice being needed across multiple career paths? What does that tell you?",
    q2: "What jobs did you notice being needed across multiple industries? What does that tell you?",
    // [DRAFT]
    hint: "Only you see what you type. It shows on your printout."
  },

  closing: {
    snapshotTitle: "This is a snapshot",
    // first sentence [DRAFT], second sentence [JOURNAL]
    snapshot: "This is where you’re at today. Some of your values, interests, skills, or work preferences may change over time, and that’s okay.",
    // [DRAFT]
    talkTitle: "Talk it over",
    talkText: "Show this page to someone who knows you well, like a friend, a parent or a teacher. Ask them: does this sound like me? What jobs can you see me in?",
    printTitle: "My career snapshot",
    printFooter: "JA Canada Career Exploration Centre: javirtualcentre.org",
    backToAll: "All three activities"
  }
};
