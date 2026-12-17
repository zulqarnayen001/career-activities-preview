/* The optional O*NET item set. Turn it on by adding ?items=onet to the page address.

   DO NOT EDIT OR TRANSLATE THE "instruction", "sponsor", "sections" OR "tieRule" TEXT BELOW.
   It is the O*NET® Interest Profiler Short Form, copied word for word from
   https://www.onetcenter.org/dl_tools/ipsf/Interest_Profiler.pdf (the form the journal links to).
   The licence is CC BY-ND 4.0: it can be copied as is, but not changed. That means no rewording,
   no dropping or reordering items, and no French version. (Details: README.md.)

   Order: each section's 10 activities are listed the way the form prints them, left column top to bottom,
   then right column top to bottom. On a wide screen the page lays them out in the same two columns.

   The lines under "ui" are JA's own wording for the screen around the form. Those are [DRAFT] and can be edited. */

window.ONET_ITEMS = {
  // O*NET, word for word
  title: "O*NET INTEREST PROFILER SHORT FORM",
  instruction: "Read the 60 work activities below. Place a check in the box by the activities you would like to do. Do not think about how much education/training is needed or how much money you will make! Count the number of checks for each shaded section and write that total in the box to the right of each section. These are your scores for each interest area.",
  sponsor: "Sponsored by the U.S. Department of Labor, Employment & Training Administration. Developed by the National Center for O*NET Development (v1)",

  sections: [
    { a: "R", total: "Realistic checks =", items: [
      "Build kitchen cabinets",
      "Lay brick or tile",
      "Repair household appliances",
      "Raise fish in a fish hatchery",
      "Assemble electronic parts",
      "Drive a truck to deliver packages to offices and homes",
      "Test the quality of parts before shipment",
      "Repair and install locks",
      "Set up and operate machines to make products",
      "Put out forest fires"
    ] },
    { a: "I", total: "Investigative checks =", items: [
      "Develop a new medicine",
      "Study ways to reduce water pollution",
      "Conduct chemical experiments",
      "Study the movement of planets",
      "Examine blood samples using a microscope",
      "Investigate the cause of a fire",
      "Develop a way to better predict the weather",
      "Work in a biology lab",
      "Invent a replacement for sugar",
      "Do laboratory tests to identify diseases"
    ] },
    { a: "A", total: "Artistic checks =", items: [
      "Write books or plays",
      "Play a musical instrument",
      "Compose or arrange music",
      "Draw pictures",
      "Create special effects for movies",
      "Paint sets for plays",
      "Write scripts for movies or television shows",
      "Perform jazz or tap dance",
      "Sing in a band",
      "Edit movies"
    ] },
    { a: "S", total: "Social checks =", items: [
      "Teach an individual an exercise routine",
      "Help people with personal or emotional problems",
      "Give career guidance to people",
      "Perform rehabilitation therapy",
      "Do volunteer work at a non-profit organization",
      "Teach children how to play sports",
      "Teach sign language to people who are deaf or hard of hearing",
      "Help conduct a group therapy session",
      "Take care of children at a day-care center",
      "Teach a high-school class"
    ] },
    { a: "E", total: "Enterprising checks =", items: [
      "Buy and sell stocks and bonds",
      "Manage a retail store",
      "Operate a beauty salon or barber shop",
      "Manage a department within a large company",
      "Start your own business",
      "Negotiate business contracts",
      "Represent a client in a lawsuit",
      "Market a new line of clothing",
      "Sell merchandise at a department store",
      "Manage a clothing store"
    ] },
    { a: "C", total: "Conventional checks =", items: [
      "Develop a spreadsheet using computer software",
      "Proofread records or forms",
      "Install software across computers on a large network",
      "Operate a calculator",
      "Keep shipping and receiving records",
      "Calculate the wages of employees",
      "Inventory supplies using a hand-held computer",
      "Record rent payments",
      "Keep inventory records",
      "Stamp, sort, and distribute mail for an organization"
    ] }
  ],

  // O*NET, word for word (the line under the three result boxes)
  tieRule: "If there are ties, choose the interest with activities that you think are the best fit for you.",

  // The credit O*NET asks for, word for word, and the licence it points to
  credit: "This page includes information from the O*NET Career Exploration Tools by the U.S. Department of Labor, Employment and Training Administration (USDOL/ETA). Used under the CC BY-ND 4.0 license. O*NET® is a trademark of USDOL/ETA.",
  licenceLabel: "CC BY-ND 4.0 license",
  licenceUrl: "https://creativecommons.org/licenses/by-nd/4.0/",

  /* [DRAFT] JA's own wording around the form */
  ui: {
    introNote: "This version uses the 60 work activities from the O*NET® Interest Profiler Short Form, exactly as written. It’s in English only.",
    time: "It takes about 10 minutes.",
    sectionLabel: "Section {n} of {total}",
    heading: "Which of these would you like to do?",
    counting: "The counting is done for you on this page.",
    none: "None of these",
    hintPointer: "Click as many as you like. Click again to take one back.",
    hintTouch: "Tap as many as you like. Tap again to take one back.",
    youChose: "You checked {n} of the {max} {name} activities.",
    snapshot: "These are your picks today. Some of your values, interests, skills, or work preferences may change over time, and that’s okay.",
    picksTitle: "See everything you checked",
    sectionName: "Section {n}"
  }
};
