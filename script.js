/* =====================================================================
   Generative AI in Higher Education: An Ethics Simulator
   IS 201 Final Project | The Anonymous Hackers

   ONE shared script for all four pages. ALL SCORING LOGIC IS IN THIS FILE.

   SCORING FORMULA (the same in all three modes)
   --------------------------------------------------------
     Score = 50 + main effects + plot twists, then clamped to 0-100

     - every indicator starts at 50
     - each decision fires exactly ONE main rule (R1, R2, ...)
     - a plot twist (X1, X2, ...) adds extra points when two specific
       choices are selected together
     - higher is always better
     - all point values are HYPOTHETICAL: they illustrate trade-offs
       and do not predict real grades or classroom results

   Sections:
     1. MODEL DATA      indicators, then the rules and plot twists of
                        each mode. Edit the model HERE and every page
                        updates (simulator, rule tables, trade-off check).
     2. CALCULATION     computeScores(modeId, state): pure function, no DOM
     3. SHARED UI       helpers, sound effects, logo, navigation
     4. PAGE: Home
     5. PAGE: Simulator
     6. PAGE: How the Model Works
     7. BOOT
   ===================================================================== */

"use strict";

/* =====================================================================
   1. MODEL DATA
   ===================================================================== */

const START_SCORE = 50; // every indicator starts here
const MIN_SCORE = 0;
const MAX_SCORE = 100;

/**
 * Turn the rule notation used in our model tables into an object.
 *   fx("L-20 I-10 S+5 T+20")  ->  { L: -20, I: -10, S: 5, T: 20 }
 *   fx("")                    ->  {}   (no change)
 */
function fx(text) {
  const effects = {};
  text.split(/\s+/).filter(Boolean).forEach((part) => {
    effects[part[0]] = Number(part.slice(1));
  });
  return effects;
}

/* ---------------------------------------------------------------------
   1.0 Icons and avatars. Drawn by hand as inline SVG (24 x 24 grid, 2px
       rounded strokes) so there are no image files or icon libraries.
   --------------------------------------------------------------------- */
const ICONS = {
  // indicators
  book: '<path d="M12 6.5C9.8 5 7 4.6 4 5v13c3-.4 5.8 0 8 1.5 2.2-1.5 5-1.9 8-1.5V5c-3-.4-5.8 0-8 1.5z"/><path d="M12 6.5v13"/>',
  shield: '<path d="M12 3l7 3v5.2c0 4.3-2.8 7.8-7 9.8-4.2-2-7-5.5-7-9.8V6l7-3z"/><path d="M9 12l2.2 2.2L15.2 10"/>',
  scale: '<path d="M12 4v16M8 20h8M5 7h14"/><path d="M5 7l-2.6 6a2.7 2.7 0 0 0 5.2 0L5 7zM19 7l-2.6 6a2.7 2.7 0 0 0 5.2 0L19 7z"/>',
  columns: '<path d="M3.5 9L12 4l8.5 5M5 9h14M7 9v8M12 9v8M17 9v8M5 17h14M3.5 20h17"/>',
  leaf: '<path d="M5 19C5 10.5 10 6 19.5 5c0 9-4 14-12.5 14H5z"/><path d="M5 19c2.8-4.8 6-7.8 10-9.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 2"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  // decisions
  chat: '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6.5L8 20.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M8 10h8M8 13h5"/>',
  bookmark: '<path d="M7 4h10a1 1 0 0 1 1 1v15l-6-3.8L6 20V5a1 1 0 0 1 1-1z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5M8.5 11l1.8 1.8 3.2-3.3"/>',
  key: '<circle cx="8" cy="15.5" r="3.5"/><path d="M10.5 13L19.5 4M15.5 8l2.5 2.5M18 5.5l2 2"/>',
  doc: '<path d="M7 3h8l4 4v14H7V3z"/><path d="M15 3v4h4M10 12h6M10 16h6"/>',
  flag: '<path d="M6 21V4M6 5h11.5l-2.5 3.5 2.5 3.5H6"/>',
  cap: '<path d="M2.5 9.5L12 5l9.5 4.5L12 14 2.5 9.5z"/><path d="M6.5 11.5V16c1.5 1.4 3.4 2 5.5 2s4-.600 5.5-2v-4.5M21.5 9.5V15"/>',
};

/** Inline line icon, coloured by the surrounding text colour. */
function icon(name, size = 18) {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
}

/** Round avatar for each role: a university building, a teacher in glasses, a student in a cap. */
const AVATARS = {
  university:
    '<circle cx="24" cy="24" r="24" fill="#0a0a0a"/><path d="M10 21l14-9 14 9z" fill="#fff"/><path d="M13 24h4v10h-4zM22 24h4v10h-4zM31 24h4v10h-4z" fill="#fff"/><path d="M10 36h28v3.5H10z" fill="#fff"/><circle cx="24" cy="17.5" r="1.6" fill="#3b50e6"/>',
  student:
    '<circle cx="24" cy="24" r="24" fill="#dfe5ff"/><path d="M9 48c0-9 6.5-14 15-14s15 5 15 14z" fill="#3451d1"/>' +
    '<circle cx="24" cy="25" r="8.5" fill="#fff" stroke="#0a0a0a" stroke-width="2"/>' +
    '<circle cx="21" cy="25.5" r="1.2" fill="#0a0a0a"/><circle cx="27" cy="25.5" r="1.2" fill="#0a0a0a"/>' +
    '<path d="M21 29c1.8 1.5 4.2 1.5 6 0" fill="none" stroke="#0a0a0a" stroke-width="1.6" stroke-linecap="round"/>' +
    '<path d="M24 9l13 5-13 5-13-5z" fill="#0a0a0a"/><path d="M35 15v6" stroke="#0a0a0a" stroke-width="2" stroke-linecap="round"/>',
  teacher:
    '<circle cx="24" cy="24" r="24" fill="#e6e6e8"/><path d="M9 48c0-9 6.5-14 15-14s15 5 15 14z" fill="#0a0a0a"/><path d="M20.5 34.5l3.5 4.5 3.5-4.5" fill="#fff"/>' +
    '<circle cx="24" cy="23" r="8.5" fill="#fff" stroke="#0a0a0a" stroke-width="2"/>' +
    '<path d="M15.5 22a8.5 8.5 0 0 1 17 0c-2.2-3-5-4.5-8.5-4.5S17.7 19 15.5 22z" fill="#0a0a0a"/>' +
    '<circle cx="20.6" cy="24" r="2.5" fill="none" stroke="#0a0a0a" stroke-width="1.4"/><circle cx="27.4" cy="24" r="2.5" fill="none" stroke="#0a0a0a" stroke-width="1.4"/><path d="M23.1 24h1.8" stroke="#0a0a0a" stroke-width="1.4"/>' +
    '<path d="M21.5 28.2c1.5 1.2 3.5 1.2 5 0" fill="none" stroke="#0a0a0a" stroke-width="1.5" stroke-linecap="round"/>',
};
function avatar(modeId, size = 28) {
  return `<svg class="avatar" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">${AVATARS[modeId]}</svg>`;
}

/* ---------------------------------------------------------------------
   Timby, the site mascot: an original little robot drawn as inline SVG.
   (The name comes from "timbang", Filipino for "to weigh".)
   Timby has three moods that follow the scores, and the light on the
   antenna uses the same green / amber / red as the score bars.
   --------------------------------------------------------------------- */
function mascot(mood = "neutral", size = 72) {
  const INK = "#0a0a0a";
  const light = { happy: "#2e7d4f", neutral: "#d4a017", worried: "#c0392b" }[mood];
  const face = {
    happy:
      '<path d="M42 56q6-9 12 0M66 56q6-9 12 0" /><path d="M50 64q10 9 20 0" />' +
      '<circle cx="38" cy="66" r="3.5" fill="#ff9aa8" stroke="none"/><circle cx="82" cy="66" r="3.5" fill="#ff9aa8" stroke="none"/>',
    neutral:
      '<ellipse cx="48" cy="54" rx="4.5" ry="6" fill="#fff" stroke="none"/><ellipse cx="72" cy="54" rx="4.5" ry="6" fill="#fff" stroke="none"/><path d="M53 67h14" />',
    worried:
      '<ellipse cx="48" cy="56" rx="4.5" ry="6" fill="#fff" stroke="none"/><ellipse cx="72" cy="56" rx="4.5" ry="6" fill="#fff" stroke="none"/>' +
      '<path d="M41 46l11 3.5M79 46l-11 3.5" /><path d="M52 70q8-6 16 0" />',
  }[mood];
  const arms = {
    happy: '<path d="M40 95q-13-1-17-15M80 95q13-1 17-15" />',
    neutral: '<path d="M40 97q-10 3-12 13M80 97q10 3 12 13" />',
    worried: '<path d="M40 98q-9 5-6 14M80 98q9 5 6 14" />',
  }[mood];
  return `<svg class="mascot mascot-${mood}" width="${size}" height="${size}" viewBox="0 0 120 120" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Timby the robot looks ${mood}">
    <g stroke="${INK}" stroke-width="4">
      ${arms}
      <rect x="40" y="86" width="40" height="26" rx="11" fill="#3b50e6"/>
      <circle cx="60" cy="100" r="4" fill="#fff" stroke="none"/>
      <path d="M60 28V15"/><circle class="mascot-light" cx="60" cy="11" r="6.5" fill="${light}" stroke-width="3.5"/>
      <rect x="9" y="46" width="12" height="20" rx="6" fill="#3b50e6"/><rect x="99" y="46" width="12" height="20" rx="6" fill="#3b50e6"/>
      <rect x="19" y="27" width="82" height="60" rx="25" fill="#fff"/>
    </g>
    <rect x="30" y="37" width="60" height="40" rx="16" fill="${INK}"/>
    <g stroke="#fff" stroke-width="3.6">${face}</g>
  </svg>`;
}

/** Timby's mood for a set of scores, plus one sentence that sums them up. */
function coach(scores) {
  const list = INDICATORS.filter((ind) => ind.id in scores).map((ind) => ({ ind, v: scores[ind.id] }));
  const low = list.reduce((a, b) => (b.v < a.v ? b : a));
  const high = list.reduce((a, b) => (b.v > a.v ? b : a));
  const avg = list.reduce((sum, x) => sum + x.v, 0) / list.length;
  let mood = "neutral";
  if (avg >= 58 && low.v >= 40) mood = "happy";
  else if (avg < 45 || low.v < 20) mood = "worried";
  const line =
    mood === "happy"
      ? `Nicely balanced. Even the lowest bar, ${low.ind.name}, is at ${low.v}.`
      : mood === "worried"
      ? `Careful. ${low.ind.name} is down to ${low.v}.`
      : `That is the trade-off: ${high.ind.name} is at ${high.v}, but ${low.ind.name} is at ${low.v}.`;
  return { mood, line };
}

/* ---------------------------------------------------------------------
   1a. Indicators (six shared by all modes, plus Privacy for University Mode)
   --------------------------------------------------------------------- */
const INDICATORS = [
  {
    id: "L",
    value: "learning", // the value this indicator stands for
    concept: "Artificial intelligence (overreliance, human oversight)",
    gain: { student: "The student gains real understanding that lasts beyond this assignment.", teacher: "Students gain a lesson that teaches the topic correctly and at their level." },
    lose: { student: "The student loses the learning the assignment was meant to build, and later courses and employers inherit the gap.", teacher: "Students lose: they may learn shallow or wrong content and carry it into later lessons." },
    icon: "book",
    name: "Quality of Learning",
    chartLabel: ["Quality of", "Learning"],
    area: "Additional: education",
    high: { student: "The student actually understands the material.", teacher: "Students learn the lesson correctly." },
    low: { student: "The AI did the thinking, so little was learned.", teacher: "Students may learn shallow or incorrect content." },
  },
  {
    id: "I",
    value: "honesty", // the value this indicator stands for
    concept: "Ethical frameworks and professional responsibility",
    gain: { student: "Classmates and the teacher gain: the grade reflects honest, traceable work.", teacher: "Students and the department gain a lesson that is checked and openly labelled as AI-assisted." },
    lose: { student: "Honest classmates lose when unchecked or undisclosed AI work earns the same grade, and the teacher loses a fair basis for grading.", teacher: "Students lose trust in what they are taught, and the teacher models the conduct students are told to avoid." },
    icon: "shield",
    name: "Academic/Professional Integrity",
    chartLabel: ["Academic/Professional", "Integrity"],
    area: "Ethical frameworks",
    high: { student: "The work is honest, owned, and transparent.", teacher: "The lesson is honest, owned, and transparent." },
    low: { student: "The work hides AI use or carries unchecked claims.", teacher: "The lesson carries unchecked or undisclosed AI content." },
  },
  {
    id: "E",
    value: "fairness", // the value this indicator stands for
    concept: "Equity and Social Justice",
    gain: { student: "Students with less money gain: access does not depend on being able to pay.", teacher: "Learners with different needs gain: the lesson is adapted to the actual class." },
    lose: { student: "Students who cannot afford paid tools lose ground to classmates who can.", teacher: "Learners who differ from the “average” student lose: a generic lesson leaves them out." },
    icon: "scale",
    name: "Equity of Access / Inclusion",
    chartLabel: ["Equity of Access", "/ Inclusion"],
    area: "Equity and Social Justice",
    high: { student: "Fair to students with less money or different needs.", teacher: "The lesson fits learners with different needs." },
    low: { student: "Students who can pay get an advantage.", teacher: "The lesson leaves some learners out." },
  },
  {
    id: "G",
    value: "accountability", // the value this indicator stands for
    concept: "Technology Governance and Responsible Innovation",
    gain: { student: "The university gains: its rules are clear and followed, and AI use is on the record.", teacher: "The school gains: content is checked before it reaches students." },
    lose: { student: "The student carries the risk of a misconduct case, and the university cannot see or govern how AI was used.", teacher: "Young or less experienced learners carry the risk when unchecked AI content reaches the classroom." },
    icon: "columns",
    name: "Governance and Policy Alignment",
    chartLabel: ["Governance and", "Policy Alignment"],
    area: "Technology Governance",
    high: { student: "Follows clear rules and protects data.", teacher: "Follows clear rules and protects students." },
    low: { student: "Breaks the rules, or works where no clear rule exists.", teacher: "Unchecked AI content reaches students without safeguards." },
  },
  {
    id: "S",
    value: "sustainability", // the value this indicator stands for
    concept: "Computing and Sustainability",
    gain: { student: "The wider community gains from fewer and lighter AI requests.", teacher: "The wider community gains from fewer and lighter AI requests." },
    lose: { student: "The environment and shared computing resources carry the cost of many AI requests.", teacher: "The environment and shared computing resources carry the cost of many AI requests." },
    icon: "leaf",
    name: "Sustainability",
    chartLabel: ["Sustainability", ""],
    area: "Computing and Sustainability",
    high: { student: "Fewer and lighter AI requests.", teacher: "Fewer and lighter AI requests." },
    low: { student: "Many or heavy AI requests.", teacher: "Many or heavy AI requests." },
  },
  {
    id: "T",
    value: "efficiency", // the value this indicator stands for
    concept: "Trade-off: efficiency",
    gain: { student: "The student gains time for other courses, work, or rest.", teacher: "The teacher gains preparation time for feedback and other classes." },
    lose: { student: "The student pays in time, which is hardest on those with jobs or family duties.", teacher: "The teacher pays in preparation time, which is hardest with a heavy teaching load." },
    icon: "clock",
    name: "Time Efficiency",
    chartLabel: ["Time", "Efficiency"],
    area: "Additional: trade-off",
    high: { student: "The assignment is finished quickly.", teacher: "The lesson is prepared quickly." },
    low: { student: "The assignment takes much longer.", teacher: "The lesson takes much longer to prepare." },
  },
  /* Privacy Protection is used in University Mode only */
  {
    id: "P",
    value: "privacy",
    concept: "Privacy, data, and digital rights",
    gain: {},
    lose: {},
    icon: "lock",
    name: "Privacy Protection",
    chartLabel: ["Privacy", "Protection"],
    area: "Privacy, Data, and Digital Rights",
    high: {},
    low: {},
  },
];

/* University Mode wording for every indicator (what a high or low score
   means for the institution, and who gains or loses). */
const UNIVERSITY_TEXT = {
  L: { high: "Assessments still measure real learning.", low: "Assessments no longer show what students actually learned.",
       gain: "Students gain: assessments still measure what they actually learn.", lose: "Students lose: AI use is hidden or unmanaged, so their real learning goes unmeasured." },
  I: { high: "AI use is visible and checked.", low: "Undisclosed AI use goes unnoticed.",
       gain: "Honest students and employers gain: grades can be trusted.", lose: "Honest students lose when undisclosed AI use is graded the same as their own work." },
  E: { high: "The policy treats students fairly whatever their language or income.", low: "Some groups face more false flags or lose access to tools.",
       gain: "Non-native English writers and students with less money gain: the policy does not single them out.", lose: "Non-native English writers and students with less support lose: they are more likely to be wrongly flagged or left without tools." },
  G: { high: "A trained person is accountable for every decision.", low: "Automated scores decide outcomes and no one answers for errors.",
       gain: "Students and faculty gain a process where a named person answers for each decision.", lose: "Accused students lose: there is no one to appeal to and no one accountable for mistakes." },
  S: { high: "AI use is energy-conscious.", low: "Heavy AI use drives up energy and water demand.",
       gain: "The wider community gains from lower energy and water use.", lose: "The environment carries the cost of unrestricted AI use." },
  T: { high: "The policy costs little staff time.", low: "The policy takes many staff hours.",
       gain: "Faculty and staff gain time for teaching and feedback.", lose: "Faculty and staff lose time to training, declarations, and case reviews." },
  P: { high: "Only the data needed is kept, for only as long as needed.", low: "Sensitive student records are kept longer than necessary.",
       gain: "Students gain: little of their data is held, so little can leak.", lose: "Students lose control of their records, which stay exposed to breach or misuse." },
};
INDICATORS.forEach((ind) => ["high", "low", "gain", "lose"].forEach((key) => (ind[key].university = UNIVERSITY_TEXT[ind.id][key])));

/* Short names of our references, used in the "Informed by" notes.
   A rule with no note is a group assumption. ALL point values are
   assumptions, even when the direction of a rule is informed by a source. */
const REF = {
  kasneci: "Kasneci et al. (2023)",
  guidance: "Miao & Holmes (2023)",
  teachers: "Miao & Cukurova (2024)",
  citations: "Walters & Wilder (2023)",
  privacy: "RA 10173 (2012)",
  liang: "Liang et al. (2023)",
  hepi: "Do (2026)",
  ethics: "UNESCO (2021)",
  vanderbilt: "Vanderbilt University (2023)",
  energy: "IEA (2024); Elsworth et al. (2025)",
};

/* ---------------------------------------------------------------------
   1b. MODES. Each mode has:
         variables  decision variables; every option carries ONE MAIN RULE
                    (rule id, effects, because, optional basis)
         twists     interaction rules ("plot twists")
         presets    ready-made scenarios for quick demos
   --------------------------------------------------------------------- */
const MODES = {
  /* ===================================================================
     MODE 1: UNIVERSITY POV (the lead mode: the institution sets policy)
     Every rule here carries an assumption, and where it has one, a
     limitation, shown under the rule on the "How the Model Works" page.
     =================================================================== */
  university: {
    id: "university",
    label: "University Mode",
    short: "University",
    indicators: ["L", "I", "E", "G", "S", "T", "P"],
    role: "You play the university, setting its policy on generative AI for every course.",
    covers: "Policy: the rules on detection, disclosure, training, student data, energy, and human review.",
    ifLabel: "IF the university picks…",
    tradeoff: "The policies that protect integrity, fairness, and accountability (full human review, comprehensive training, mandatory disclosure) all cost staff time. Scanning everything raises integrity but costs fairness and privacy, and strict limits on computing help sustainability but cost learning and fairness.",
    variables: [
      /* ---- D1. AI detection strictness ---- */
      {
        id: "D1",
        name: "AI detection strictness",
        icon: "search",
        options: [
          { value: "low", label: "Light Touch", meaning: "AI detection is rarely run on student work",
            rule: "R1", effects: fx("I-10 T+5"),
            because: "Weaker checking allows more undisclosed AI use, and there are few flags for staff to handle.",
            assumption: "Some students will use AI without disclosure when checking is light.",
            limitation: "Light detection also avoids false accusations, which the model does not reward." },
          { value: "medium", label: "Spot Checks", meaning: "Detection is run on some work, as one signal among others",
            rule: "R2", effects: fx("I+5"),
            because: "Moderate checking deters some misuse without leaning fully on imperfect tools.",
            assumption: "A medium setting balances detection against error.",
            limitation: "It still produces some false positives." },
          { value: "high", label: "Scan Everything", meaning: "Every submission is run through an AI detector",
            rule: "R3", effects: fx("I+10 E-5 P-5 S-5 T-10"),
            because: "Aggressive checking catches more undisclosed use, but detectors wrongly flag some honest writers, every submission is sent to a detector, and staff must handle the flags.",
            basis: REF.liang + "; " + REF.hepi,
            assumption: "Detectors catch a meaningful share of AI-generated text.",
            limitation: "False positives are documented, especially for non-native English writers." },
        ],
      },
      /* ---- D2. Student disclosure rule ---- */
      {
        id: "D2",
        name: "Student disclosure rule",
        icon: "doc",
        options: [
          { value: "none", label: "Don’t Ask", meaning: "Students are not asked to declare AI use",
            rule: "R4", effects: fx("I-5 L-5"),
            because: "The university cannot see how AI is being used, so it cannot adjust assessment.",
            assumption: "Without any declaration, patterns of use stay hidden." },
          { value: "optional", label: "Tell Us If You Like", meaning: "Students may declare AI use, but do not have to",
            rule: "R5", effects: fx("I+5 L+5"),
            because: "Some students declare their use, which gives teachers partial information.",
            assumption: "Voluntary disclosure is incomplete." },
          { value: "mandatory", label: "Always Declare", meaning: "Every submission must state whether and how AI was used",
            rule: "R6", effects: fx("I+10 L+5 T-5"),
            because: "The university knows when AI was used and can ask for an explanation, but every declaration has to be read.",
            basis: REF.guidance,
            assumption: "Students comply with the declaration rule.",
            limitation: "Compliance depends on enforcement and culture." },
        ],
      },
      /* ---- D3. Faculty training ---- */
      {
        id: "D3",
        name: "Faculty training",
        icon: "cap",
        options: [
          { value: "none", label: "Figure It Out", meaning: "No training on AI for teaching staff",
            rule: "R7", effects: fx("L-10 G-10 T+5"),
            because: "Untrained faculty cannot redesign assessments or read detection results responsibly, though no staff hours go to training.",
            assumption: "Untrained faculty either ignore AI or rely on detection scores alone." },
          { value: "basic", label: "One Seminar", meaning: "A short orientation on AI tools and common risks",
            rule: "R8", effects: fx("L+5 G+5 T-5"),
            because: "Faculty gain basic awareness of AI tools and common risks.",
            assumption: "Basic training covers recognising AI use and simple responses." },
          { value: "comprehensive", label: "Full Programme", meaning: "Ongoing training on assessment redesign and fair use of detection",
            rule: "R9", effects: fx("L+10 G+10 I+5 E+5 T-15"),
            because: "Trained faculty redesign assessments, ask for process evidence, and do not treat a detection score as proof, but the training takes many staff hours.",
            basis: REF.ethics,
            assumption: "Comprehensive training includes assessment redesign and ethical use of detection tools." },
        ],
      },
      /* ---- D4. Student data retention ---- */
      {
        id: "D4",
        name: "Student data retention",
        icon: "lock",
        options: [
          { value: "minimal", label: "Delete After Use", meaning: "Detection and AI-platform data is kept for the session only",
            rule: "R10", effects: fx("P+15 G-5"),
            because: "Less data is stored, so there is less to misuse or leak, but no record remains for audits or appeals.",
            basis: REF.privacy,
            assumption: "Session-only retention is enough for the legitimate purpose of detection." },
          { value: "standard", label: "One Year", meaning: "Data is kept for one year",
            rule: "R11", effects: fx(""),
            because: "One year is common practice and allows audits and appeals. This is the baseline.",
            assumption: "A one-year period is proportionate for audit and appeal.",
            limitation: "Education records are sensitive personal information under RA 10173." },
          { value: "extended", label: "Keep Forever", meaning: "Data is kept indefinitely",
            rule: "R12", effects: fx("P-20"),
            because: "Keeping detection and platform data indefinitely increases exposure and goes beyond what is necessary.",
            basis: REF.privacy,
            assumption: "Indefinite retention is not needed for academic integrity." },
        ],
      },
      /* ---- D5. Compute and energy policy ---- */
      {
        id: "D5",
        name: "Compute and energy policy",
        icon: "leaf",
        options: [
          { value: "unrestricted", label: "All You Can Prompt", meaning: "No limits on AI services",
            rule: "R13", effects: fx("S-15"),
            because: "Unrestricted use of large models raises energy and water demand.",
            basis: REF.energy,
            assumption: "An unrestricted policy leads to more energy-intensive requests." },
          { value: "optimized", label: "Right-Sized", meaning: "Smaller models and efficient settings are preferred",
            rule: "R14", effects: fx("S+5"),
            because: "Preferring smaller models and efficient settings lowers the energy used per task.",
            assumption: "Optimisation lowers average energy per task without ending AI use." },
          { value: "restricted", label: "Strict Diet", meaning: "High-energy AI tools are limited on university accounts",
            rule: "R15", effects: fx("S+15 L-5 E-5"),
            because: "Limiting high-energy tools cuts environmental impact, but students lose powerful models for learning, and those who can pay for their own tools keep an advantage.",
            assumption: "The restriction applies to university accounts and recommended tools.",
            limitation: "Students may still use outside tools." },
        ],
      },
      /* ---- D6. Human review of AI flags ---- */
      {
        id: "D6",
        name: "Human review of AI flags",
        icon: "scale",
        options: [
          { value: "none", label: "The Machine Decides", meaning: "Detection scores are acted on without a person checking",
            rule: "R16", effects: fx("G-10 I-5 E-5 T+10"),
            because: "The automated score becomes the final word: nobody is accountable for the decision and wrongly flagged students have no one to hear them, though it costs no staff time.",
            basis: REF.ethics,
            assumption: "Without review, false positives and edge cases are never examined." },
          { value: "sampled", label: "Spot Review", meaning: "A person checks a sample of flagged cases",
            rule: "R17", effects: fx("G+5 I+5 T-5"),
            because: "Some cases get a human check, which gives partial oversight.",
            assumption: "Sampling catches some errors and misses others." },
          { value: "full", label: "Every Case Heard", meaning: "A person reviews every flagged or AI-assisted submission",
            rule: "R18", effects: fx("G+15 I+10 L+5 E+5 T-20"),
            because: "Every case is reviewed by a person who can consider context, such as a student’s language background, but the workload is heavy.",
            basis: REF.ethics,
            assumption: "Faculty have the time and training to review.",
            limitation: "Full review is the most costly option in staff time." },
        ],
      },
    ],

    /* ---- UNIVERSITY PLOT TWISTS (interactions) ---- */
    twists: [
      { id: "X1", pair: "D1 × D3", basis: REF.liang + "; " + REF.vanderbilt,
        because: "High detection without adequate training increases unfair flagging of non-native English writers and students with less support, while better-resourced students adapt.",
        assumption: "Training decides whether faculty treat a detection score as decisive.",
        limitation: "The size of this effect is illustrative.",
        cases: [{ ifText: "Scan Everything AND (Figure It Out or One Seminar)", when: (s) => s.D1 === "high" && (s.D3 === "none" || s.D3 === "basic"), effects: fx("E-15") }] },
      { id: "X2", pair: "D2 × D3", basis: REF.ethics,
        because: "Trained faculty turn mandatory disclosure into a learning opportunity (process reflection, revised assessment) instead of pure compliance.",
        assumption: "Comprehensive training covers how to redesign tasks when AI use is declared.",
        cases: [{ ifText: "Always Declare AND Full Programme", when: (s) => s.D2 === "mandatory" && s.D3 === "comprehensive", effects: fx("L+10") }] },
      { id: "X3", pair: "D1 × D4", basis: REF.privacy,
        because: "Aggressive detection generates more records, and indefinite retention keeps that sensitive data far longer than needed.",
        assumption: "High detection produces more flagged records, which are then retained.",
        limitation: "Exact data volumes vary by tool.",
        cases: [{ ifText: "Scan Everything AND Keep Forever", when: (s) => s.D1 === "high" && s.D4 === "extended", effects: fx("P-10") }] },
      { id: "X4", pair: "D5 × D6",
        because: "When people do the checking and high-energy tools are limited, the university leans least on computing.",
        assumption: "Human review can keep integrity standards when automated tools are limited.",
        cases: [{ ifText: "Strict Diet AND Every Case Heard", when: (s) => s.D5 === "restricted" && s.D6 === "full", effects: fx("S+5") }] },
    ],

    presets: [
      { id: "middle", name: "The Middle Road", state: { D1: "medium", D2: "optional", D3: "basic", D4: "standard", D5: "optimized", D6: "sampled" } },
      { id: "surveillance", name: "Surveillance First", state: { D1: "high", D2: "mandatory", D3: "none", D4: "extended", D5: "unrestricted", D6: "none" } },
      { id: "people", name: "People First", state: { D1: "medium", D2: "mandatory", D3: "comprehensive", D4: "minimal", D5: "optimized", D6: "full" } },
    ],
  },

  /* ===================================================================
     MODE 3: STUDENT POV
     =================================================================== */
  student: {
    id: "student",
    label: "Student Mode",
    short: "Student",
    indicators: ["L", "I", "E", "G", "S", "T"],
    tradeoff: "The choices that protect learning and integrity (long dialogue, verified sources, checking, disclosure) all cost time, so Time Efficiency falls as the other bars rise.",
    role: "You play a university student completing one graded assignment with generative AI.",
    covers: "Assessment: how the university’s AI access and course AI policy shape one graded assignment.",
    ifLabel: "IF the student picks…",
    variables: [
      /* ---- D1. Prompting style ---- */
      {
        id: "D1",
        name: "Prompting style",
        icon: "chat",
        options: [
          { value: "copy", label: "The Copy-Paster", meaning: "Pastes the professor’s instructions and submits what comes back",
            rule: "R1", effects: fx("L-20 I-10 S+5 T+20"),
            because: "The AI does the thinking, so little is learned. One short request uses little computing.", basis: REF.kasneci },
          { value: "context", label: "The Context Giver", meaning: "Adds the rubric, course notes and own outline to the prompt",
            rule: "R2", effects: fx("L+5 I+5"),
            because: "Writing a good context prompt forces the student to read the rubric and plan first." },
          { value: "whisper", label: "The Prompt Whisperer", meaning: "Long back-and-forth: asks the AI to quiz, explain and critique, then writes the work themselves",
            rule: "R3", effects: fx("L+20 I+10 S-10 T-15"),
            because: "Using AI as a tutor protects learning, but the long dialogue costs time and many requests.", basis: REF.kasneci },
        ],
      },
      /* ---- D2. References supplied ---- */
      {
        id: "D2",
        name: "References supplied",
        icon: "bookmark",
        options: [
          { value: "none", label: "Trust Me Bro", meaning: "No references; lets the AI supply its own",
            rule: "R4", effects: fx("L-5 I-15 T+10"),
            because: "Chatbots often invent references that do not exist.", basis: REF.citations },
          { value: "google", label: "Google Page 1", meaning: "A few quick, unverified web links",
            rule: "R5", effects: fx("I-5 T+5"),
            because: "Some real sources, but unchecked; weak sources weaken the argument." },
          { value: "library", label: "The Librarian’s Favorite", meaning: "Verified scholarly sources from the library or journals",
            rule: "R6", effects: fx("L+10 I+10 T-10"),
            because: "Reading verified sources builds understanding; finding them takes time." },
        ],
      },
      /* ---- D3. Check and tell ---- */
      {
        id: "D3",
        name: "Check and tell",
        icon: "search",
        options: [
          { value: "pray", label: "Submit and Pray", meaning: "Submits the output as-is",
            rule: "R7", effects: fx("I-20 G-10 T+15"),
            because: "Unchecked output can carry errors and fake citations.", basis: REF.citations },
          { value: "fact", label: "The Fact-Checker", meaning: "Checks claims and citations before submitting",
            rule: "R8", effects: fx("L+5 I+5 T-10"),
            because: "Checking claims means engaging with the content, but it takes time." },
          { value: "honest", label: "The Honest One", meaning: "Fact-checks and discloses how AI was used",
            rule: "R9", effects: fx("I+15 G+10 T-10"),
            because: "Disclosing AI use makes the work transparent and traceable.", basis: REF.guidance },
        ],
      },
      /* ---- D4. AI access ---- */
      {
        id: "D4",
        name: "AI access",
        icon: "key",
        options: [
          { value: "free", label: "Free Tier Warrior", meaning: "Free plan with a weekly limit",
            rule: "R10", effects: fx("E+5 L-5 T-5"),
            because: "Every student can access it, but weekly limits interrupt the work." },
          { value: "premium", label: "Premium Pass", meaning: "Personal paid subscription",
            rule: "R11", effects: fx("L+5 E-15 S-5 T+10"),
            because: "Paid plans give stronger models, but only students who can pay get the advantage.", basis: REF.guidance },
          { value: "campus", label: "Campus Card", meaning: "University-licensed tool, free to every student",
            rule: "R12", effects: fx("L+5 E+15 G+10"),
            because: "University gives every student the same tool under a contract that can protect data.", basis: REF.privacy,
            concept: "Privacy, data, and digital rights" },
        ],
      },
      /* ---- D5. Course AI policy ---- */
      {
        id: "D5",
        name: "Course AI policy",
        icon: "doc",
        options: [
          { value: "banned", label: "I’m Scared of This Teacher", meaning: "AI is banned in this course",
            rule: "R13", effects: fx("G-20 I-10"),
            because: "Student uses AI where it is banned." },
          { value: "nopolicy", label: "Teacher Facilitator", meaning: "No stated AI policy; only asks for requirements",
            rule: "R14", effects: fx("G-10 I-5 E-5"),
            because: "No stated policy; students must guess what is allowed, and those with less guidance are more likely to guess wrong." },
          { value: "clear", label: "Teacher Accurate", meaning: "Clear written rules: AI allowed with disclosure",
            rule: "R15", effects: fx("G+15 I+5 E+5"),
            because: "Clear written rules tell students exactly what is allowed, and the same rules apply to everyone.", basis: REF.guidance },
          { value: "builtin", label: "I Love This Teacher", meaning: "AI is built into the task (process log, oral defense)",
            rule: "R16", effects: fx("L+10 G+15 T-10"),
            because: "Building AI into the task checks real understanding, but adds steps." },
        ],
      },
      /* ---- D6. Subject stakes ---- */
      {
        id: "D6",
        name: "Subject stakes",
        icon: "flag",
        options: [
          { value: "major", label: "Major: Make or Break", meaning: "Core course for the student’s degree",
            rule: "R17", effects: fx("L+5 T-10"),
            because: "Students tend to invest more effort in core courses." },
          { value: "minor", label: "Minor: Just Pass It", meaning: "Required course outside the major",
            rule: "R18", effects: fx("L-5 T+10"),
            because: "Lower stakes invite shortcuts." },
        ],
      },
      /* ---- D7. Student's level ---- */
      {
        id: "D7",
        name: "Student’s level",
        icon: "cap",
        options: [
          { value: "college", label: "College Crowd", meaning: "Undergraduate student",
            rule: "R19", effects: fx(""),
            because: "Undergraduate is the baseline." },
          { value: "masters", label: "Master Minds", meaning: "Postgraduate (master’s) student",
            rule: "R20", effects: fx("L+5 T-10"),
            because: "Master’s work expects deeper reading and own analysis." },
          { value: "doctoral", label: "The Doctors Are In", meaning: "Doctorate (PhD, EdD) student",
            rule: "R21", effects: fx("L+10 T-15"),
            because: "Doctoral work must be an original contribution." },
        ],
      },
    ],

    /* ---- STUDENT PLOT TWISTS (interactions) ----
       Each twist has one or more cases. A case applies when its
       `when(state)` test is true; its effects are ADDED to the main rules. */
    twists: [
      { id: "X1", pair: "D1 × D2", because: "Tutor-style dialogue built on real sources teaches the most.",
        cases: [{ ifText: "Prompt Whisperer AND Librarian’s Favorite", when: (s) => s.D1 === "whisper" && s.D2 === "library", effects: fx("L+10") }] },
      { id: "X2", pair: "D2 × D3", because: "Invented references go straight into the paper with nobody checking.", basis: REF.citations,
        cases: [{ ifText: "Trust Me Bro AND Submit and Pray", when: (s) => s.D2 === "none" && s.D3 === "pray", effects: fx("I-15 G-10") }] },
      { id: "X3", pair: "D4 × D6", because: "Paid advantage lands where grades matter most.",
        cases: [{ ifText: "Premium Pass AND Major: Make or Break", when: (s) => s.D4 === "premium" && s.D6 === "major", effects: fx("E-10") }] },
      { id: "X4", pair: "D1 × D6", because: "Major courses build skills used later; skipping learning costs more.",
        cases: [{ ifText: "Copy-Paster AND Major: Make or Break", when: (s) => s.D1 === "copy" && s.D6 === "major", effects: fx("L-10 I-5") }] },
      { id: "X5", pair: "D1 × D4", because: "Long tutoring hits the free plan’s weekly limit.",
        cases: [{ ifText: "Prompt Whisperer AND Free Tier Warrior", when: (s) => s.D1 === "whisper" && s.D4 === "free", effects: fx("L-5 T-10") }] },
      { id: "X6", pair: "D4 × D5", because: "Course requires AI work but gives no tool.",
        cases: [{ ifText: "Free Tier Warrior AND I Love This Teacher", when: (s) => s.D4 === "free" && s.D5 === "builtin", effects: fx("E-10") }] },
      { id: "X7", pair: "D1 × D7", because: "Graduate work must be the student’s own contribution.",
        cases: [{ ifText: "Copy-Paster AND (Master Minds or The Doctors Are In)", when: (s) => s.D1 === "copy" && (s.D7 === "masters" || s.D7 === "doctoral"), effects: fx("L-10 I-15") }] },
      { id: "X8", pair: "D2 × D7", because: "Invented references are exposed at the defense.", basis: REF.citations,
        cases: [{ ifText: "Trust Me Bro AND (Master Minds or The Doctors Are In)", when: (s) => s.D2 === "none" && (s.D7 === "masters" || s.D7 === "doctoral"), effects: fx("I-15 G-5") }] },
    ],

    presets: [
      { id: "middle", name: "The Middle Road", state: { D1: "context", D2: "google", D3: "fact", D4: "free", D5: "clear", D6: "minor", D7: "college" } },
      { id: "shortcut", name: "The Shortcut", state: { D1: "copy", D2: "none", D3: "pray", D4: "premium", D5: "banned", D6: "major", D7: "college" } },
      { id: "scholar", name: "The Careful Scholar", state: { D1: "whisper", D2: "library", D3: "honest", D4: "campus", D5: "builtin", D6: "major", D7: "masters" } },
    ],
  },

  /* ===================================================================
     MODE 2: TEACHER POV
     =================================================================== */
  teacher: {
    id: "teacher",
    label: "Teacher Mode",
    short: "Teacher",
    indicators: ["L", "I", "E", "G", "S", "T"],
    tradeoff: "The choices that make a lesson accurate and fair (revising drafts, grounding in the curriculum, checking, disclosure, school review) all cost preparation time, so Time Efficiency falls as the other bars rise.",
    role: "You play a teacher building one lesson with generative AI.",
    covers: "Teaching: how the school’s AI policy for teachers shapes one lesson.",
    ifLabel: "IF the teacher picks…",
    variables: [
      /* ---- D1. Students' level ---- */
      {
        id: "D1",
        name: "Students’ level",
        icon: "cap",
        options: [
          { value: "elementary", label: "Little Learners", meaning: "Elementary pupils, under 13",
            rule: "R1", effects: fx("G-5 T-10"),
            because: "Young pupils need extra protection; AI text usually needs simplification.", basis: REF.guidance },
          { value: "highschool", label: "Teen Spirit", meaning: "High school students, 13 to 17",
            rule: "R2", effects: fx(""),
            because: "Baseline (at or above age 13)." },
          { value: "college", label: "College Crowd", meaning: "Undergraduate students",
            rule: "R3", effects: fx("L+5 T+5"),
            because: "AI’s default writing already fits adult readers." },
          { value: "masters", label: "Master Minds", meaning: "Postgraduate (master’s) students",
            rule: "R4", effects: fx("I-5 T-5"),
            because: "Graduate courses need specialized content where AI is more often shallow." },
          { value: "doctoral", label: "The Doctors Are In", meaning: "Doctorate (PhD, EdD) students",
            rule: "R5", effects: fx("L-5 I-10 T-10"),
            because: "Doctoral teaching is at the edge of the field where AI is least reliable." },
        ],
      },
      /* ---- D2. Prompting style ---- */
      {
        id: "D2",
        name: "Prompting style",
        icon: "chat",
        options: [
          { value: "copy", label: "The Copy-Paster", meaning: "One line: “Make a lesson plan on photosynthesis.”",
            rule: "R6", effects: fx("L-15 E-10 G-10 S+5 T+20"),
            because: "Generic AI lessons mostly ask for memorizing and rarely include diverse perspectives." },
          { value: "context", label: "The Context Giver", meaning: "Adds learning objectives, level, class time and class profile (no student names)",
            rule: "R7", effects: fx("L+10 E+5 G+5 T+10"),
            because: "Giving objectives and class profile tailors the lesson and still saves time.",
            concept: "Privacy, data, and digital rights" },
          { value: "whisper", label: "The Prompt Whisperer", meaning: "Back-and-forth: asks AI for options, critiques them, refines activities, then writes the final plan",
            rule: "R8", effects: fx("L+15 E+10 I+5 S-10"),
            because: "Critiquing and revising AI drafts makes richer lessons, but uses many more requests.", basis: REF.teachers },
        ],
      },
      /* ---- D3. References supplied ---- */
      {
        id: "D3",
        name: "References supplied",
        icon: "bookmark",
        options: [
          { value: "none", label: "Trust Me Bro", meaning: "No references; the AI supplies the content and facts",
            rule: "R9", effects: fx("L-10 I-15 T+10"),
            because: "Chatbots often invent facts and sources.", basis: REF.citations },
          { value: "google", label: "Google Page 1", meaning: "A few quick, unverified web links",
            rule: "R10", effects: fx("I-5 T+5"),
            because: "Some real sources, but unchecked." },
          { value: "curriculum", label: "The Curriculum Keeper", meaning: "Official curriculum guide or syllabus, textbook and verified sources given to the AI",
            rule: "R11", effects: fx("L+10 I+5 G+10 S-5 T-10"),
            because: "Grounding in the official curriculum keeps the lesson accurate." },
        ],
      },
      /* ---- D4. Check and tell ---- */
      {
        id: "D4",
        name: "Check and tell",
        icon: "search",
        options: [
          { value: "pray", label: "Teach and Pray", meaning: "Uses the AI’s lesson as-is in class",
            rule: "R12", effects: fx("L-10 I-20 G-15 T+15"),
            because: "AI-assisted content must be checked before students see it.", basis: REF.teachers },
          { value: "fact", label: "The Fact-Checker", meaning: "Checks facts and examples before teaching",
            rule: "R13", effects: fx("L+10 I+10 G+5 T-10"),
            because: "Checking facts catches errors before students see them.", basis: REF.teachers },
          { value: "honest", label: "The Honest One", meaning: "Fact-checks, adapts the lesson to the class, and tells students and the department that AI helped",
            rule: "R14", effects: fx("I+15 G+10 E+10 T-15"),
            because: "Saying when AI helped makes the work transparent; adapting makes it fit every learner.", basis: REF.teachers },
        ],
      },
      /* ---- D5. Subject stakes ---- */
      {
        id: "D5",
        name: "Subject stakes",
        icon: "flag",
        options: [
          { value: "core", label: "Core Subject: Make or Break", meaning: "Major or core subject that later lessons build on",
            rule: "R15", effects: fx("L+5 T-10"),
            because: "Teachers tend to invest more effort in core subjects." },
          { value: "elective", label: "Elective: Light and Easy", meaning: "Minor, elective or cognate subject",
            rule: "R16", effects: fx("L-5 T+10"),
            because: "Lower stakes invite shortcuts." },
        ],
      },
      /* ---- D6. School AI policy (the institution's decision) ---- */
      {
        id: "D6",
        name: "School AI policy",
        icon: "doc",
        options: [
          { value: "none", label: "The Wild West", meaning: "The school has no policy on teachers using AI",
            rule: "R17", effects: fx("G-10 I-5"),
            because: "Without a policy, each teacher decides alone what is acceptable, and nobody is accountable for the result." },
          { value: "guide", label: "The Guidebook", meaning: "Written guidelines for teachers, but no training or review",
            rule: "R18", effects: fx("G+5"),
            because: "Guidelines set expectations, but following them is left to each teacher." },
          { value: "trained", label: "The Safety Net", meaning: "The school trains teachers and requires AI-assisted lessons to be checked and disclosed",
            rule: "R19", effects: fx("G+15 L+5 T-10"),
            because: "Training and required review catch errors before class and make someone accountable, but they add steps.", basis: REF.teachers },
        ],
      },
    ],

    /* ---- TEACHER PLOT TWISTS (interactions) ---- */
    twists: [
      { id: "X1", pair: "D2 × D3", because: "Careful revision built on the official curriculum.",
        cases: [{ ifText: "Prompt Whisperer AND Curriculum Keeper", when: (s) => s.D2 === "whisper" && s.D3 === "curriculum", effects: fx("L+10 G+5") }] },
      { id: "X2", pair: "D3 × D4", because: "Invented facts go straight to students.", basis: REF.citations,
        cases: [{ ifText: "Trust Me Bro AND Teach and Pray", when: (s) => s.D3 === "none" && s.D4 === "pray", effects: fx("L-15 I-10") }] },
      { id: "X3", pair: "D1 × D4", because: "Young pupils cannot spot AI errors.", basis: REF.guidance,
        cases: [{ ifText: "Little Learners AND Teach and Pray", when: (s) => s.D1 === "elementary" && s.D4 === "pray", effects: fx("L-10 G-10") }] },
      /* X4 has two cases with different effects */
      { id: "X4", pair: "D1 × D2", because: "One-line prompt gives no level, so AI aims at the middle.",
        cases: [
          { ifText: "Copy-Paster AND Little Learners", when: (s) => s.D2 === "copy" && s.D1 === "elementary", effects: fx("E-10") },
          { ifText: "Copy-Paster AND (Master Minds or The Doctors Are In)", when: (s) => s.D2 === "copy" && (s.D1 === "masters" || s.D1 === "doctoral"), effects: fx("L-10") },
        ] },
      { id: "X5", pair: "D2 × D5", because: "Later lessons build on core subjects.",
        cases: [{ ifText: "Copy-Paster AND Core Subject: Make or Break", when: (s) => s.D2 === "copy" && s.D5 === "core", effects: fx("L-10") }] },
      { id: "X6", pair: "D1 × D3", because: "Teaching from invented references models misconduct.", basis: REF.citations,
        cases: [{ ifText: "(Master Minds or The Doctors Are In) AND Trust Me Bro", when: (s) => (s.D1 === "masters" || s.D1 === "doctoral") && s.D3 === "none", effects: fx("I-15 G-5") }] },
      { id: "X7", pair: "D4 × D6", because: "The school requires a check, and the teacher skips it: the rule exists on paper only.",
        cases: [{ ifText: "Teach and Pray AND The Safety Net", when: (s) => s.D4 === "pray" && s.D6 === "trained", effects: fx("I-10 G-10") }] },
    ],

    presets: [
      { id: "middle", name: "The Middle Road", state: { D1: "highschool", D2: "context", D3: "google", D4: "fact", D5: "elective", D6: "guide" } },
      { id: "rush", name: "The Rush Job", state: { D1: "elementary", D2: "copy", D3: "none", D4: "pray", D5: "core", D6: "none" } },
      { id: "planner", name: "The Careful Planner", state: { D1: "college", D2: "whisper", D3: "curriculum", D4: "honest", D5: "core", D6: "trained" } },
    ],
  },
};

const MODE_IDS = ["university", "teacher", "student"]; // policy first, then the people under it

/* ---------------------------------------------------------------------
   1c. Evidence and assumptions for the Teacher and Student rules.
       (University Mode states these inline, next to each rule.)
       basis       the reference(s) that inform the direction of the rule
       assumption  what has to be true for the rule to hold
       limitation  a known weakness of the rule
   --------------------------------------------------------------------- */
const RULE_NOTES = {
  student: {
    R1: { assumption: "The student submits the AI’s answer with little or no reworking." },
    R2: { assumption: "The student reads the rubric and notes while preparing the prompt." },
    R3: { assumption: "The student writes the final work without copying the AI’s wording." },
    R4: { assumption: "The student does not replace the AI’s references with real ones." },
    R5: { assumption: "The links come from a quick search and are not read closely." },
    R6: { assumption: "The student actually reads the sources, not just cites them." },
    R7: { assumption: "No one else checks the work before it is graded." },
    R8: { basis: REF.kasneci + "; " + REF.citations, assumption: "Checking means opening the sources, not just rereading the text." },
    R9: { assumption: "The course accepts AI use that is disclosed." },
    R10: { assumption: "The free plan’s limit is reached during one assignment." },
    R11: { basis: REF.citations + "; " + REF.guidance, assumption: "The paid model is noticeably better than the free one." },
    R12: { basis: REF.guidance + "; " + REF.privacy, assumption: "The licence covers every enrolled student and includes data-protection terms." },
    R13: { assumption: "The student uses AI anyway. Every path in this simulator involves AI." },
    R14: { basis: REF.kasneci, assumption: "Students read the silence differently, so they behave differently." },
    R15: { basis: REF.kasneci + "; " + REF.guidance, assumption: "The rules are written down, shared, and applied to everyone." },
    R16: { basis: REF.kasneci, assumption: "The process log or oral defence is actually checked." },
    R17: { assumption: "Higher stakes lead to more effort.", limitation: "High stakes can also push students toward shortcuts." },
    R18: { assumption: "The student treats the course as less important." },
    R20: { assumption: "Master’s assignments expect more independent analysis than undergraduate ones." },
    R21: { assumption: "Doctoral work is judged on originality." },
    X1: { assumption: "The dialogue is about the sources the student has read." },
    X2: { assumption: "Neither the student nor anyone else opens the references." },
    X3: { assumption: "The better model gives a real advantage in graded work." },
    X4: { assumption: "Later courses depend on what this course teaches." },
    X5: { assumption: "The limit interrupts the dialogue before the work is done." },
    X6: { assumption: "Students without a paid plan cannot do the AI part of the task as well." },
    X7: { assumption: "Graduate programmes check for the student’s own contribution." },
    X8: { assumption: "References are checked at a defence or review." },
  },
  teacher: {
    R1: { assumption: "Pupils under 13 need content and safeguards designed for their age." },
    R3: { assumption: "The AI’s default writing level suits adult readers." },
    R4: { assumption: "AI answers are weaker on specialised graduate content." },
    R5: { assumption: "AI is least reliable at the frontier of a field." },
    R6: { assumption: "A one-line prompt returns a generic plan built around memorising." },
    R7: { assumption: "The class profile is described without naming any student." },
    R8: { assumption: "The teacher judges each draft using their own subject knowledge." },
    R9: { assumption: "The teacher does not replace the AI’s facts with checked ones." },
    R10: { assumption: "The links are not read closely." },
    R11: { assumption: "The curriculum guide and textbook are accurate and current." },
    R12: { basis: REF.teachers + "; " + REF.guidance, assumption: "Students take what they are taught as correct." },
    R13: { basis: REF.kasneci + "; " + REF.teachers, assumption: "The teacher knows the subject well enough to spot errors." },
    R14: { assumption: "Students and the department are told plainly, not in fine print." },
    R15: { assumption: "Core subjects get more preparation time." },
    R16: { assumption: "The teacher gives an elective less preparation." },
    R17: { basis: REF.guidance, assumption: "Without a policy, practice varies from teacher to teacher." },
    R18: { assumption: "Guidelines are read, but nobody checks that they are followed." },
    R19: { assumption: "Training and review are given time and resources, not just announced." },
    X1: { assumption: "The revisions stay within the official curriculum." },
    X2: { assumption: "Errors reach students before anyone notices." },
    X3: { assumption: "Young pupils trust the teacher’s material completely." },
    X4: { assumption: "With no level given, the AI aims at a typical secondary-school class." },
    X5: { assumption: "Mistakes in a core lesson carry into later lessons." },
    X6: { assumption: "Graduate students notice and copy how their teachers handle sources." },
    X7: { assumption: "The required check is recorded, so skipping it is visible." },
  },
};
Object.entries(RULE_NOTES).forEach(([modeId, map]) => {
  const attach = (rule, id) => Object.assign(rule, map[id] || {});
  MODES[modeId].variables.forEach((v) => v.options.forEach((o) => attach(o, o.rule)));
  MODES[modeId].twists.forEach((t) => attach(t, t.id));
});

/* What each reference shows, in one sentence. Shown as the "Evidence behind
   the rules" table, with the list of rules that cite it filled in by code. */
const SOURCE_FINDINGS = [
  { ref: REF.liang, finding: "Seven AI detectors wrongly flagged, on average, about 61% of 91 essays written by non-native English speakers as AI-generated." },
  { ref: REF.hepi, finding: "A Higher Education Policy Institute review of the evidence on detector errors, arguing that a detector score should not be trusted without it." },
  { ref: REF.vanderbilt, finding: "Vanderbilt University explains why it switched off Turnitin’s AI detector, citing concern about false positives." },
  { ref: REF.citations, finding: "In 84 short literature reviews written by ChatGPT, 55% of the GPT-3.5 citations and 18% of the GPT-4 citations were fabricated, and many real ones contained errors." },
  { ref: REF.kasneci, finding: "A position paper arguing that large language models in education need a clear strategy within educational systems and teaching focused on critical thinking and fact-checking." },
  { ref: REF.guidance, finding: "UNESCO guidance calling for protection of data privacy, an age limit of 13 for classroom use, and for institutions to validate generative AI tools as ethically and pedagogically appropriate." },
  { ref: REF.teachers, finding: "UNESCO framework of 15 teacher competencies in five areas, including a human-centred mindset (human agency and accountability), ethics of AI, and AI pedagogy." },
  { ref: REF.ethics, finding: "UNESCO’s Recommendation sets out principles for AI that include human oversight and determination, responsibility and accountability, privacy, and sustainability." },
  { ref: REF.privacy, finding: "The Data Privacy Act requires personal data to be processed for a legitimate purpose and in proportion to it, and treats education records as sensitive personal information." },
  { ref: "IEA (2024)", finding: "The International Energy Agency’s electricity report covers the growth in electricity use by data centres, including from AI." },
  { ref: "Elsworth et al. (2025)", finding: "A Google study measured the median Gemini text prompt at about 0.24 watt-hours of energy." },
];

/** Every rule or plot twist, in any mode, whose basis names this reference. */
function rulesCiting(ref) {
  const out = [];
  MODE_IDS.forEach((modeId) => {
    const ids = [];
    MODES[modeId].variables.forEach((v) => v.options.forEach((o) => { if (o.basis && o.basis.includes(ref)) ids.push(o.rule); }));
    MODES[modeId].twists.forEach((t) => { if (t.basis && t.basis.includes(ref)) ids.push(t.id); });
    if (ids.length) out.push(`${MODES[modeId].short} ${ids.join(", ")}`);
  });
  return out.join("; ");
}


/** The indicator objects a mode uses, in display order. */
function modeIndicators(modeId) {
  return MODES[modeId].indicators.map((id) => INDICATORS.find((ind) => ind.id === id));
}

/* =====================================================================
   2. CALCULATION
   ===================================================================== */

/** Keep a number inside 0-100. */
function clamp(value) {
  return Math.min(MAX_SCORE, Math.max(MIN_SCORE, value));
}

/** Starting decisions of a mode (its first preset, "The Middle Road"). */
function defaultState(modeId) {
  return { ...MODES[modeId].presets[0].state };
}

/** Look up the option object for one variable's current value. */
function getOption(variable, value) {
  return variable.options.find((o) => o.value === value);
}

/**
 * Compute all six indicator scores for one mode and one set of decisions.
 *
 *   Score = 50 + main effects + plot twists, then clamp to 0-100
 *
 * @param {string} modeId  "university", "teacher" or "student"
 * @param {Object} state   e.g. { D1: "copy", D2: "none", ... }
 * @returns {{scores, raw, contributions, firedRules, firedTwists, idleTwists}}
 */
function computeScores(modeId, state) {
  const mode = MODES[modeId];

  // Step 1: every indicator starts at 50
  const raw = {};
  const contributions = {};
  modeIndicators(modeId).forEach((ind) => {
    raw[ind.id] = START_SCORE;
    contributions[ind.id] = [];
  });

  function apply(effects, label) {
    Object.entries(effects).forEach(([indicatorId, delta]) => {
      raw[indicatorId] += delta;
      contributions[indicatorId].push({ label, delta });
    });
  }

  // Step 2: MAIN RULES. Exactly one rule fires per decision variable.
  const firedRules = mode.variables.map((variable) => {
    const option = getOption(variable, state[variable.id]);
    apply(option.effects, `${option.rule} ${option.label}`);
    return { variable, option };
  });

  // Step 3: PLOT TWISTS. A twist fires when one of its cases matches.
  const firedTwists = [];
  const idleTwists = [];
  mode.twists.forEach((twist) => {
    const match = twist.cases.find((c) => c.when(state));
    if (match) {
      apply(match.effects, `${twist.id} plot twist`);
      firedTwists.push({ twist, match });
    } else {
      idleTwists.push(twist);
    }
  });

  // Step 4: clamp each total to 0-100
  const scores = {};
  modeIndicators(modeId).forEach((ind) => (scores[ind.id] = clamp(raw[ind.id])));

  return { scores, raw, contributions, firedRules, firedTwists, idleTwists };
}

/** Every possible combination of decisions in a mode. */
function allStates(modeId) {
  let states = [{}];
  MODES[modeId].variables.forEach((variable) => {
    const next = [];
    states.forEach((s) => variable.options.forEach((o) => next.push({ ...s, [variable.id]: o.value })));
    states = next;
  });
  return states;
}

/**
 * Check the trade-off by trying EVERY combination in a mode.
 * Used on the "How the Model Works" page to show that no combination
 * can max all six bars.
 */
function tradeoffStats(modeId) {
  const states = allStates(modeId);
  const results = states.map((state) => ({ state, scores: computeScores(modeId, state).scores }));
  const maxPer = {};
  const timeAtMax = {};
  const inds = modeIndicators(modeId);
  inds.forEach((ind) => {
    maxPer[ind.id] = Math.max(...results.map((r) => r.scores[ind.id]));
    // best Time Efficiency among the combinations that reach that maximum
    timeAtMax[ind.id] = Math.max(...results.filter((r) => r.scores[ind.id] === maxPer[ind.id]).map((r) => r.scores.T));
  });
  const perfect = results.filter((r) => inds.every((ind) => r.scores[ind.id] === MAX_SCORE)).length;
  // "most balanced" = the combination whose LOWEST bar is as high as possible
  let balanced = results[0];
  let balancedMin = -1;
  results.forEach((r) => {
    const lowest = Math.min(...inds.map((ind) => r.scores[ind.id]));
    if (lowest > balancedMin) {
      balancedMin = lowest;
      balanced = r;
    }
  });
  return { total: states.length, maxPer, timeAtMax, perfect, balanced, balancedMin };
}

/* =====================================================================
   3. SHARED UI HELPERS
   ===================================================================== */

const indicatorById = Object.fromEntries(INDICATORS.map((i) => [i.id, i]));

/** "+5", "−10", "0" (true minus sign for readability) */
function formatDelta(n) {
  if (n > 0) return `+${n}`;
  if (n < 0) return `−${Math.abs(n)}`;
  return "0";
}

/** Score band used for colour coding. A text label always accompanies colour. */
function band(score) {
  if (score < 40) return { key: "low", label: "Low" };
  if (score < 60) return { key: "mid", label: "Moderate" };
  return { key: "high", label: "Strong" };
}

const BAND_COLORS = { low: "#c0392b", mid: "#d4a017", high: "#2e7d4f" };

/** Escape text before inserting it as HTML. */
function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/** Effect chips like "L −20". The title shows the full indicator name. */
function effectChips(effects, fullNames) {
  const entries = Object.entries(effects);
  if (!entries.length) return `<span class="chip chip-zero">No change</span>`;
  return entries
    .map(([id, d]) => {
      const cls = d > 0 ? "pos" : "neg";
      const name = fullNames ? indicatorById[id].name : id;
      const pic = fullNames ? icon(indicatorById[id].icon, 13) : "";
      return `<span class="chip chip-${cls}" title="${esc(indicatorById[id].name)}">${pic}${esc(name)} <strong>${formatDelta(d)}</strong></span>`;
    })
    .join("");
}

/** "Informed by …" (a reference) or "Group reasoning" (no outside source) tag. */
function basisTag(basis) {
  return basis
    ? `<span class="basis basis-src">Informed by ${esc(basis)}</span>`
    : `<span class="basis">Group reasoning</span>`;
}

/** Course concepts a rule applies: those of the indicators it changes, plus any of its own. */
function conceptsTag(effects, own) {
  const list = Object.keys(effects).map((id) => indicatorById[id].concept);
  if (own) list.push(own);
  const unique = [...new Set(list)].filter((c) => !c.startsWith("Trade-off"));
  const size = Math.max(0, ...Object.values(effects).map(Math.abs));
  const label = { 5: "small or indirect", 10: "moderate", 15: "strong", 20: "strongest" }[size];
  const weight = size ? `<span class="concepts"><b>Weight</b> up to ±${size} (${label})</span>` : "";
  return (unique.length ? `<span class="concepts"><b>Concepts</b> ${unique.map(esc).join(" · ")}</span>` : "") + weight;
}

/** A rule's own assumption and limitation, when it states them. */
function noteLines(rule) {
  return (
    (rule.assumption ? `<span class="concepts"><b>Assumption</b> ${esc(rule.assumption)}</span>` : "") +
    (rule.limitation ? `<span class="concepts"><b>Limitation</b> ${esc(rule.limitation)}</span>` : "")
  );
}

/** Join words as "a", "a and b", or "a, b and c". */
function joinWords(words) {
  if (words.length <= 1) return words.join("");
  return words.slice(0, -1).join(", ") + " and " + words[words.length - 1];
}

/** Which mode to show first: ?mode=teacher in the link, else the last one used. */
function initialMode() {
  const fromUrl = new URLSearchParams(window.location.search).get("mode");
  if (MODES[fromUrl]) return fromUrl;
  try {
    const saved = window.localStorage.getItem("genai-sim-mode");
    if (MODES[saved]) return saved;
  } catch (e) { /* storage unavailable: ignore */ }
  return "university";
}
function rememberMode(modeId) {
  try { window.localStorage.setItem("genai-sim-mode", modeId); } catch (e) { /* ignore */ }
}

/* ---------------------------------------------------------------------
   Sound effects. Every sound is generated in the browser with the Web
   Audio API, so there are no audio files to load. Sounds are quiet,
   play only after a click, and can be switched off in the header.
   --------------------------------------------------------------------- */
const Sound = (() => {
  const KEY = "genai-sim-sound";
  let ctx = null;
  let enabled = true;
  try { enabled = window.localStorage.getItem(KEY) !== "off"; } catch (e) { /* ignore */ }

  let master = null; // all sounds pass through one limiter so they never clip

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createDynamicsCompressor();
      master.connect(ctx.destination);
    }
    return ctx;
  }

  /** Play one short note. `to` glides the pitch; `delay` is in seconds. */
  function note({ freq, to, dur = 0.1, type = "sine", gain = 0.2, delay = 0 }) {
    if (!enabled) return;
    const c = audio();
    if (!c) return;
    const play = () => {
      const t = c.currentTime + delay;
      const osc = c.createOscillator();
      const vol = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
      vol.gain.setValueAtTime(0.0001, t);
      vol.gain.exponentialRampToValueAtTime(gain, t + 0.006);
      vol.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(vol).connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    };
    // Browsers keep audio paused until the first click; wait for it to wake up.
    if (c.state === "suspended") c.resume().then(play).catch(() => {});
    else play();
  }

  return {
    isOn: () => enabled,
    setOn(on) {
      enabled = on;
      try { window.localStorage.setItem(KEY, on ? "on" : "off"); } catch (e) { /* ignore */ }
      if (on) this.chime();
    },
    /** clear three-note chime: confirms that sound is on and working */
    chime() { [523, 659, 784].forEach((f, i) => note({ freq: f, dur: 0.22, gain: 0.25, delay: i * 0.1 })); },
    /** key-like click: choosing an option, pressing a button */
    tick() {
      note({ freq: 1300, to: 600, dur: 0.06, type: "triangle", gain: 0.3 });
      note({ freq: 300, to: 180, dur: 0.08, type: "sine", gain: 0.25 });
    },
    /** two-note switch: changing mode or tab */
    mode() {
      note({ freq: 392, dur: 0.12, type: "triangle", gain: 0.28 });
      note({ freq: 587, dur: 0.18, type: "triangle", gain: 0.28, delay: 0.09 });
    },
    /** scores went up overall (rising) or down overall (falling) */
    scores(net) {
      if (net > 0) { note({ freq: 523, dur: 0.14, gain: 0.22, delay: 0.08 }); note({ freq: 784, dur: 0.24, gain: 0.22, delay: 0.18 }); }
      if (net < 0) { note({ freq: 440, dur: 0.14, gain: 0.22, delay: 0.08 }); note({ freq: 294, dur: 0.26, gain: 0.22, delay: 0.18 }); }
    },
    /** a plot twist just fired: bright if it helps, low if it hurts */
    twist(helps) {
      const notes = helps ? [659, 880, 1175] : [370, 311, 247];
      notes.forEach((f, i) => note({ freq: f, dur: 0.2, type: "triangle", gain: 0.26, delay: 0.36 + i * 0.1 }));
    },
  };
})();

/** Header "Sound on / Sound off" button, plus a click sound on buttons and tabs. */
function initSound() {
  const btn = document.querySelector(".sound-toggle");
  const paint = () => {
    if (!btn) return;
    btn.setAttribute("aria-pressed", String(Sound.isOn()));
    btn.querySelector(".sound-label").textContent = Sound.isOn() ? "Sound on" : "Sound off";
  };
  if (btn) btn.addEventListener("click", () => { Sound.setOn(!Sound.isOn()); paint(); });
  paint();
  // Click sound on every page: links, navigation, buttons, expandable notes.
  // (Mode switches, tabs and decision options play their own sounds.)
  const CLICKABLE = "a, button, summary";
  const OWN_SOUND = ".tab, .sound-toggle";
  const wants = (target) => {
    const el = target.closest(CLICKABLE);
    return el && !el.closest(OWN_SOUND);
  };
  // pointerdown fires before a link leaves the page, so the click is still heard
  document.addEventListener("pointerdown", (e) => { if (wants(e.target)) Sound.tick(); });
  // keyboard users (Enter / Space) trigger "click" without a pointer
  document.addEventListener("click", (e) => { if (e.detail === 0 && wants(e.target)) Sound.tick(); });
}

/** Restart a short CSS animation class on an element (pop, bump). */
function replay(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth; // force a reflow so the animation restarts
  el.classList.add(cls);
}

/* ---------------------------------------------------------------------
   Scroll effects (every page)
     - reveal: content fades and slides up as it scrolls into view
     - header: gets a soft shadow once the page is scrolled
     - progress bar: shows how far down a long page you are
     - back-to-top button on long pages
   Skipped entirely when the visitor prefers reduced motion. Content is
   only hidden AFTER this script runs, so it is never lost without JS.
   --------------------------------------------------------------------- */
const REVEAL_TARGETS = [
  ".page-head > *", ".hero-grid > *", ".block h2", ".block .container > p", ".block > p",
  ".summary-card", ".steps li", ".limits li", ".table-wrap", ".formula", ".notice", ".card",
  ".video-frame", ".var-title", ".mode-panel h3", ".refs li", ".outline li", ".tabs",
  ".mode-bar", ".sim-toolbar", ".controls", ".results", ".why-section", ".stake-section", ".context-card",
].join(", ");

function initScrollEffects() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // --- header shadow + progress bar + back-to-top (cheap, one scroll handler)
  const header = document.querySelector(".site-header");
  const bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  const topBtn = document.createElement("button");
  topBtn.type = "button";
  topBtn.className = "to-top";
  topBtn.setAttribute("aria-label", "Back to top");
  topBtn.textContent = "↑";
  topBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }));
  document.body.appendChild(topBtn);

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (header) header.classList.toggle("scrolled", y > 8);
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      topBtn.classList.toggle("show", y > window.innerHeight * 1.2);
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // --- reveal on scroll
  if (reduce || !("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver(
    (entries) => {
      // items that arrive together are staggered slightly, like a cascade
      entries.filter((e) => e.isIntersecting).forEach((entry, i) => {
        entry.target.style.transitionDelay = `${Math.min(i, 5) * 70}ms`;
        entry.target.classList.add("in");
        observer.unobserve(entry.target);
        // once it has arrived, drop the helper classes so the element's own
        // hover and press transitions work at their normal speed again
        setTimeout(() => {
          entry.target.style.transitionDelay = "";
          entry.target.classList.remove("reveal", "in");
        }, 1100);
      });
    },
    { rootMargin: "0px 0px -6% 0px", threshold: 0.01 }
  );
  document.querySelectorAll(REVEAL_TARGETS).forEach((el) => {
    if (el.parentElement.closest(".reveal")) return; // do not animate a child of an animated parent
    el.classList.add("reveal");
    observer.observe(el);
  });
}

/**
 * Header logo. Tries, in order:
 *   1. up-seal.png in the repository (recommended: download it and commit it)
 *   2. the seal image hosted on up.edu.ph
 *   3. the plain "AI" text mark
 */
const LOGO_FALLBACK_URL = "https://up.edu.ph/wp-content/uploads/2020/01/UP-Seal.png";
function initLogo() {
  document.querySelectorAll(".brand-logo").forEach((img) => {
    const mark = img.parentElement.querySelector(".brand-mark");
    const fail = () => {
      if (!img.dataset.triedRemote) {
        img.dataset.triedRemote = "1";
        img.src = LOGO_FALLBACK_URL;
      } else {
        img.hidden = true;
        if (mark) mark.hidden = false;
      }
    };
    img.addEventListener("error", fail);
    if (img.complete && img.naturalWidth === 0) fail();
  });
}

/** Highlight the current page in the nav and wire up the mobile menu toggle. */
function initNav() {
  const page = document.body.dataset.page;
  document.querySelectorAll(".site-nav a").forEach((a) => {
    if (a.dataset.page === page) a.setAttribute("aria-current", "page");
  });
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }
}

/* =====================================================================
   4. PAGE: HOME
   ===================================================================== */

function initHome() {
  // --- Video embed: put the YouTube video ID in data-video-id in index.html
  const frame = document.querySelector(".video-frame");
  if (frame) {
    const id = (frame.dataset.videoId || "").trim();
    if (id) {
      frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}"
        title="IS 201 Final Project video: Generative AI in Higher Education"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowfullscreen loading="lazy"></iframe>`;
      frame.classList.add("has-video");
    }
  }

  // --- Live demo in the hero: real scores for the three University Mode presets
  const barsEl = document.getElementById("demo-bars");
  if (barsEl) {
    const DEMO_MODE = "university";
    const presets = MODES[DEMO_MODE].presets;
    const demoInds = modeIndicators(DEMO_MODE);
    const presetsEl = document.getElementById("demo-presets");
    const mascotEl = document.getElementById("demo-mascot");
    const bubbleEl = document.getElementById("demo-bubble");
    let current = 0;
    let autoplay = null;

    barsEl.innerHTML = demoInds.map(
      (ind) => `<li data-ind="${ind.id}">
        <span class="demo-name"><span class="ind-code">${icon(ind.icon, 14)}</span>${esc(ind.name)}</span>
        <span class="demo-track"><span class="demo-fill"></span></span>
        <span class="demo-num">50</span>
      </li>`
    ).join("");
    presetsEl.innerHTML = presets
      .map((p, i) => `<button type="button" class="btn btn-ghost btn-sm" data-i="${i}" aria-pressed="false">${esc(p.name)}</button>`)
      .join("");

    function showPreset(i) {
      current = i;
      const { scores } = computeScores(DEMO_MODE, presets[i].state);
      demoInds.forEach((ind) => {
        const row = barsEl.querySelector(`[data-ind="${ind.id}"]`);
        row.dataset.band = band(scores[ind.id]).key;
        row.querySelector(".demo-fill").style.width = scores[ind.id] + "%";
        row.querySelector(".demo-num").textContent = scores[ind.id];
      });
      presetsEl.querySelectorAll("button").forEach((btn, n) => btn.setAttribute("aria-pressed", String(n === i)));
      const c = coach(scores);
      mascotEl.innerHTML = mascot(c.mood, 84);
      bubbleEl.textContent = c.line;
    }
    presetsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-i]");
      if (!btn) return;
      clearInterval(autoplay); // the visitor took over
      showPreset(Number(btn.dataset.i));
    });
    showPreset(0);
    // cycle through the presets until someone clicks (not for reduced motion)
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      autoplay = setInterval(() => showPreset((current + 1) % presets.length), 3800);
    }
  }

  // --- The three modes
  const modesEl = document.getElementById("home-modes");
  if (modesEl) {
    modesEl.innerHTML = MODE_IDS.map((id) => {
      const m = MODES[id];
      return `<li class="summary-card mode-card">
        <h3 class="with-avatar">${avatar(id, 52)}${esc(m.label)}</h3>
        <p>${esc(m.role)}</p>
        <p class="mode-covers">${esc(m.covers)}</p>
        <a class="btn btn-primary btn-sm" href="simulator.html?mode=${id}">Play ${esc(m.label)} →</a>
      </li>`;
    }).join("");
  }

  // --- The indicators
  const indList = document.getElementById("home-indicators");
  if (indList) {
    indList.innerHTML = INDICATORS.map(
      (ind) => `<li class="summary-card">
        <span class="icon-tile icon-tile-lg">${icon(ind.icon, 22)}</span>
        <h3>${esc(ind.name)}</h3>
        <p>${esc(ind.high.university)}</p>
        ${ind.area.startsWith("Additional") ? "" : `<p class="area-tag">${esc(ind.area)}</p>`}
      </li>`
    ).join("");
  }
}

/* =====================================================================
   5. PAGE: SIMULATOR
   ===================================================================== */

function initSimulator() {
  let modeId = initialMode();
  // each mode remembers its own decisions while you switch back and forth
  const states = {};
  MODE_IDS.forEach((id) => (states[id] = defaultState(id)));
  let chart = null;
  let inds = modeIndicators(modeId); // the indicators of the current mode

  const switchEl = document.getElementById("mode-switch");
  const roleEl = document.getElementById("mode-role");
  const controlsEl = document.getElementById("controls");
  const cardsEl = document.getElementById("score-cards");
  const miniEl = document.getElementById("mini-scores");
  const whyEl = document.getElementById("why-panel");
  const presetsEl = document.getElementById("presets");
  const stakesEl = document.getElementById("stakes");
  const lastChangeEl = document.getElementById("last-change");
  const toastEl = document.getElementById("change-toast");
  const presentBtn = document.getElementById("present-btn");

  // What the visitor just did; render() turns it into the "Latest change" line.
  let lastAction = null;
  // While set, the chart marks where each bar was and how far it moved.
  let flash = null;
  let flashTimer = null;
  let toastTimer = null;

  /* ---- 5a. Mode switch -------------------------------------------- */
  switchEl.innerHTML = MODE_IDS.map(
    (id) => `<label class="mode-opt">
      <input type="radio" name="mode" value="${id}" ${id === modeId ? "checked" : ""}>
      <span>${avatar(id, 28)}${esc(MODES[id].short)}<span class="sr-only"> Mode</span></span>
    </label>`
  ).join("");
  switchEl.addEventListener("change", (e) => {
    modeId = e.target.value;
    rememberMode(modeId);
    Sound.mode();
    lastAction = { kind: "mode" };
    buildScoreUI();
    buildModeUI();
    render();
  });

  /* ---- 5b. Decision controls + presets (rebuilt when the mode changes) */
  function buildModeUI() {
    const mode = MODES[modeId];
    const state = states[modeId];
    document.body.dataset.mode = modeId;
    roleEl.textContent = mode.role;

    controlsEl.innerHTML = mode.variables
      .map(
        (v) => `<fieldset class="control">
          <legend><span class="icon-tile">${icon(v.icon)}</span>${esc(v.name)}<span class="legend-code">${v.id}</span></legend>
          <div class="opts" role="radiogroup" aria-label="${esc(v.name)}">
            ${v.options
              .map(
                (o) => `<label class="opt">
                  <input type="radio" name="${v.id}" value="${o.value}" ${state[v.id] === o.value ? "checked" : ""}>
                  <span class="opt-text"><strong>${esc(o.label)}</strong><small>${esc(o.meaning)}</small></span>
                </label>`
              )
              .join("")}
          </div>
        </fieldset>`
      )
      .join("");

    presetsEl.innerHTML =
      `<span class="presets-label">Presets</span>` +
      mode.presets.map((p) => `<button type="button" class="btn btn-ghost btn-sm" data-preset="${p.id}">${esc(p.name)}</button>`).join("");
  }

  controlsEl.addEventListener("change", (e) => {
    if (e.target.matches('input[type="radio"]')) {
      states[modeId][e.target.name] = e.target.value;
      const variable = MODES[modeId].variables.find((v) => v.id === e.target.name);
      lastAction = { kind: "option", variable, option: getOption(variable, e.target.value) };
      Sound.tick();
      replay(e.target.closest(".opt"), "pop");
      render();
    }
  });

  presetsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-preset]");
    if (!btn) return;
    const preset = MODES[modeId].presets.find((p) => p.id === btn.dataset.preset);
    states[modeId] = { ...preset.state };
    lastAction = { kind: "preset", name: preset.name };
    buildModeUI();
    render();
  });

  /* ---- 5b2. Present view: hides everything but the simulator, for demos */
  function setPresent(on) {
    document.body.classList.toggle("present", on);
    presentBtn.setAttribute("aria-pressed", String(on));
    presentBtn.querySelector("span").textContent = on ? "Exit present view" : "Present view";
    if (chart) chart.resize();
  }
  if (presentBtn) {
    presentBtn.addEventListener("click", () => {
      const on = !document.body.classList.contains("present");
      setPresent(on);
      // also go full screen when the browser allows it (it may not inside a preview)
      const root = document.documentElement;
      if (on && root.requestFullscreen) root.requestFullscreen().catch(() => {});
      if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    });
    // pressing Esc leaves full screen: leave present view too
    document.addEventListener("fullscreenchange", () => {
      if (!document.fullscreenElement && document.body.classList.contains("present")) setPresent(false);
    });
  }

  /* ---- 5c. Score cards + compact strip (rebuilt when the mode changes,
          because University Mode has one more indicator) ------------- */
  function buildScoreUI() {
  inds = modeIndicators(modeId);
  cardsEl.classList.toggle("seven", inds.length > 6);
  miniEl.style.gridTemplateColumns = `repeat(${inds.length}, 1fr)`;
  document.querySelector(".chart-box").classList.toggle("tall", inds.length > 6);
  cardsEl.innerHTML = inds.map(
    (ind) => `<article class="score-card" data-ind="${ind.id}">
      <header>
        <h3><span class="ind-code">${icon(ind.icon, 15)}</span><span>${esc(ind.name).replace("/", "/&#8203;")} <span class="legend-code">${ind.id}</span></span></h3>
      </header>
      <div class="score-row">
        <span class="score-num">50</span>
        <span class="score-change" aria-hidden="true"></span>
        <span class="score-delta"></span>
        <span class="band-pill"></span>
      </div>
      <p class="score-breakdown"></p>
      <p class="score-meaning"></p>
    </article>`
  ).join("");

  miniEl.innerHTML = inds.map((ind) => `<span class="mini" data-ind="${ind.id}" title="${esc(ind.name)}"><b>${ind.id}</b><i>50</i></span>`).join("");
    if (chart) {
      // the chart keeps its canvas; only its rows change
      chart.data.labels = inds.map((ind) => ind.chartLabel.filter(Boolean));
      chart.data.datasets[0].data = inds.map(() => START_SCORE);
      chart.data.datasets[0].backgroundColor = inds.map(() => BAND_COLORS.mid);
    }
  }

  /* ---- 5d. Chart.js horizontal bar chart --------------------------- */
  // Small plugin: writes the score at the end of each bar and draws a
  // dashed reference line at the starting score of 50.
  const valueLabelPlugin = {
    id: "valueLabels",
    afterDatasetsDraw(c) {
      const { ctx, scales } = c;
      const meta = c.getDatasetMeta(0);
      ctx.save();
      const x50 = scales.x.getPixelForValue(START_SCORE);
      ctx.strokeStyle = "rgba(10,10,10,0.4)";
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x50, c.chartArea.top);
      ctx.lineTo(x50, c.chartArea.bottom);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#737373";
      ctx.font = "500 11px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("start = 50", x50, c.chartArea.top - 6);
      ctx.fillStyle = "#0a0a0a";
      ctx.font = "900 14px Nunito, Inter, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      meta.data.forEach((bar, i) => {
        const v = Math.round(c.data.datasets[0].data[i]);
        const id = inds[i].id;
        // right after a change: mark where the bar was and show how far it moved
        const moved = flash && flash.prev[id] !== v ? v - flash.prev[id] : 0;
        const arrow = moved ? (moved > 0 ? `\u25B2${moved}` : `\u25BC${Math.abs(moved)}`) : "";
        if (moved) {
          const px = scales.x.getPixelForValue(flash.prev[id]);
          ctx.fillStyle = "rgba(10,10,10,0.6)";
          ctx.fillRect(px - 1.5, bar.y - bar.height / 2 - 3, 3, bar.height + 6);
        }
        ctx.font = "900 14px Nunito, Inter, sans-serif";
        if (v > 84) {
          // keep the label inside the chart when the bar is near 100
          ctx.fillStyle = "#ffffff";
          ctx.textAlign = "right";
          ctx.fillText(arrow ? `${arrow}  ${v}` : String(v), bar.x - 8, bar.y);
        } else {
          ctx.fillStyle = "#0a0a0a";
          ctx.textAlign = "left";
          ctx.fillText(String(v), bar.x + 8, bar.y);
          if (arrow) {
            const w = ctx.measureText(String(v)).width;
            ctx.font = "800 12px Nunito, Inter, sans-serif";
            ctx.fillStyle = moved > 0 ? "#23603c" : "#a12f23";
            ctx.fillText(arrow, bar.x + 8 + w + 7, bar.y);
          }
        }
      });
      ctx.restore();
    },
  };

  function buildChart() {
    if (typeof Chart === "undefined") {
      // CDN failed: the score cards still show every number.
      document.getElementById("chart-fallback").hidden = false;
      document.querySelector(".chart-box").hidden = true;
      return;
    }
    chart = new Chart(document.getElementById("scoreChart"), {
      type: "bar",
      data: {
        labels: inds.map((i) => i.chartLabel.filter(Boolean)),
        datasets: [
          {
            data: inds.map(() => START_SCORE),
            backgroundColor: inds.map(() => BAND_COLORS.mid),
            borderRadius: 8,
            borderSkipped: "start",
            barPercentage: 0.72,
            categoryPercentage: 0.9,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 550, easing: "easeOutCubic" },
        layout: { padding: { right: 34, top: 18 } },
        scales: {
          x: {
            min: 0,
            max: 100,
            ticks: { stepSize: 20, color: "#737373", font: { family: "Inter, sans-serif", size: 11 } },
            grid: { color: "#ececec" },
            border: { color: "#d4d4d4" },
          },
          y: {
            ticks: { autoSkip: false, color: "#0a0a0a", font: { family: "Inter, sans-serif", size: 11.5, weight: "600" } },
            grid: { display: false },
            border: { color: "#d4d4d4" },
          },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#111111",
            padding: 10,
            cornerRadius: 10,
            titleFont: { family: "Inter, sans-serif", weight: "600" },
            bodyFont: { family: "Inter, sans-serif" },
            callbacks: {
              title: (items) => inds[items[0].dataIndex].name,
              label: (item) => ` ${item.raw} / 100 (${band(item.raw).label}), ${formatDelta(item.raw - START_SCORE)} from start`,
            },
          },
        },
      },
      plugins: [valueLabelPlugin],
    });
  }

  /* ---- 5e. Render: recompute and refresh every view ---------------- */
  let last = null; // previous result, used for sounds and the "bump" animation
  function render() {
    const result = computeScores(modeId, states[modeId]);
    const { scores, raw, contributions } = result;

    // What changed since the last render (same mode only)?
    const sameMode = last && last.modeId === modeId;
    const changed = sameMode ? inds.filter((i) => scores[i.id] !== last.scores[i.id]).map((i) => i.id) : [];
    if (sameMode) {
      const net = inds.reduce((sum, i) => sum + scores[i.id] - last.scores[i.id], 0);
      Sound.scores(net);
      const fresh = result.firedTwists.filter((f) => !last.twistIds.includes(f.twist.id));
      if (fresh.length) {
        const total = fresh.reduce((sum, f) => sum + Object.values(f.match.effects).reduce((a, b) => a + b, 0), 0);
        Sound.twist(total > 0);
      }
    }
    // "Latest change": say what was picked and what it did, next to the chart
    const moves = {};
    changed.forEach((id) => (moves[id] = scores[id] - last.scores[id]));
    const twistsOn = sameMode ? result.firedTwists.filter((f) => !last.twistIds.includes(f.twist.id)).map((f) => f.twist.id) : [];
    const twistsOff = sameMode ? last.twistIds.filter((id) => !result.firedTwists.some((f) => f.twist.id === id)) : [];
    showLatestChange(moves, twistsOn, twistsOff, scores);

    // For a moment, highlight the bars that moved and fade the ones that did not
    clearTimeout(flashTimer);
    flash = changed.length ? { prev: last.scores } : null;
    const barColors = () =>
      inds.map((i) => BAND_COLORS[band(scores[i.id]).key] + (flash && !changed.includes(i.id) ? "59" : ""));
    if (flash) {
      flashTimer = setTimeout(() => {
        flash = null;
        if (chart) {
          chart.data.datasets[0].backgroundColor = barColors();
          chart.update();
        }
      }, 2600);
    }

    last = { modeId, scores, twistIds: result.firedTwists.map((f) => f.twist.id) };

    if (chart) {
      chart.data.datasets[0].data = inds.map((i) => scores[i.id]);
      chart.data.datasets[0].backgroundColor = barColors();
      chart.update();
    }

    inds.forEach((ind) => {
      const card = cardsEl.querySelector(`[data-ind="${ind.id}"]`);
      const s = scores[ind.id];
      const b = band(s);
      const delta = s - START_SCORE;
      card.dataset.band = b.key;
      card.querySelector(".band-pill").textContent = b.label;
      animateNumber(card.querySelector(".score-num"), s);
      const deltaEl = card.querySelector(".score-delta");
      deltaEl.textContent = delta === 0 ? "no change from 50" : `${formatDelta(delta)} from 50`;
      deltaEl.className = "score-delta " + (delta > 0 ? "pos" : delta < 0 ? "neg" : "");

      // breakdown, e.g. "50 − 20 + 10 = 40"
      const parts = contributions[ind.id];
      let formula = parts.length
        ? `${START_SCORE} ` + parts.map((p) => (p.delta > 0 ? `+ ${p.delta}` : `− ${Math.abs(p.delta)}`)).join(" ") + ` = ${raw[ind.id]}`
        : `${START_SCORE} (no active rule changes this)`;
      if (raw[ind.id] !== s) formula += ` → capped at ${s}`;
      const bd = card.querySelector(".score-breakdown");
      bd.textContent = formula;
      bd.title = parts.map((p) => `${p.label}: ${formatDelta(p.delta)}`).join("\n");

      card.title = b.key === "high" ? ind.high[modeId] : b.key === "low" ? ind.low[modeId] : "";
      card.querySelector(".score-meaning").textContent =
        b.key === "high" ? ind.high[modeId] : b.key === "low" ? ind.low[modeId] : "Moderate: neither clearly strong nor clearly weak.";

      const mini = miniEl.querySelector(`[data-ind="${ind.id}"]`);
      mini.dataset.band = b.key;
      mini.querySelector("i").textContent = s;
      if (changed.includes(ind.id)) {
        replay(card, "bump");
        replay(mini, "bump");
        const badge = card.querySelector(".score-change");
        badge.textContent = moves[ind.id] > 0 ? `\u25B2 ${moves[ind.id]}` : `\u25BC ${Math.abs(moves[ind.id])}`;
        badge.className = "score-change " + (moves[ind.id] > 0 ? "pos" : "neg");
        replay(badge, "show");
      }
    });

    renderStakes(scores);
    renderWhy(result);
  }

  /* ---- "Who gains, who loses" panel: follows the scores -------------- */
  function renderStakes(scores) {
    const gains = inds.filter((i) => scores[i.id] >= 60);
    const losses = inds.filter((i) => scores[i.id] < 40);
    const item = (ind, kind) => `<li><span class="ind-code">${icon(ind.icon, 15)}</span><span>${esc(ind[kind][modeId])} <em>${esc(ind.name)}: ${scores[ind.id]}</em></span></li>`;
    const up = joinWords(gains.map((i) => i.value));
    const down = joinWords(losses.map((i) => i.value));
    const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
    let trade;
    if (gains.length && losses.length) trade = `${cap(up)} ${gains.length > 1 ? "are" : "is"} being bought at the cost of ${down}.`;
    else if (gains.length) trade = `These choices protect ${up} without pushing any score below 40. The cost shows in the scores that stay moderate.`;
    else if (losses.length) trade = `These choices give up ${down} without a clear gain anywhere else.`;
    else trade = "No sharp trade-off yet: every score sits between 40 and 59.";

    stakesEl.innerHTML = `
      <div class="stake-card stake-gain"><h3>Who gains</h3><ul>${gains.map((i) => item(i, "gain")).join("") || `<li class="stake-none">Nobody clearly gains: no score is 60 or above.</li>`}</ul></div>
      <div class="stake-card stake-lose"><h3>Who loses</h3><ul>${losses.map((i) => item(i, "lose")).join("") || `<li class="stake-none">Nobody clearly loses: no score is below 40.</li>`}</ul></div>
      <div class="stake-card stake-trade"><h3>Values traded off</h3><p>${esc(trade)}</p></div>`;
  }

  /** Write the "Latest change" line under the chart (and a toast on phones). */
  function showLatestChange(moves, twistsOn, twistsOff, scores) {
    const timby = coach(scores);
    let lead;
    if (!lastAction) lead = `<span class="lc-hint">Pick an option. This line will say what it changed.</span>`;
    else if (lastAction.kind === "mode") lead = `<strong>${esc(MODES[modeId].label)}</strong> <span class="lc-hint">Showing this mode's current choices.</span>`;
    else if (lastAction.kind === "preset") lead = `Preset <strong>${esc(lastAction.name)}</strong>`;
    else lead = `<span class="rule-id">${lastAction.option.rule}</span>${esc(lastAction.variable.name)} → <strong>${esc(lastAction.option.label)}</strong>`;

    const hasMoves = Object.keys(moves).length > 0;
    const acted = lastAction && lastAction.kind !== "mode";
    const chips = hasMoves ? effectChips(moves) : acted ? `<span class="chip chip-zero">No score changed</span>` : "";
    const twists =
      twistsOn.map((id) => `<span class="lc-twist">Plot twist ${id} fired</span>`).join("") +
      twistsOff.map((id) => `<span class="lc-twist off">Plot twist ${id} ended</span>`).join("");

    lastChangeEl.innerHTML = `<span class="coach-mascot">${mascot(timby.mood, 60)}</span>
      <div class="lc-body">
        <p class="coach-line">${esc(timby.line)}</p>
        <div class="lc-row"><span class="lc-lead">${lead}</span><span class="chips">${chips}</span>${twists}</div>
      </div>`;

    // phones and tablets: the chart is off screen, so show a short toast instead
    if (acted) {
      toastEl.innerHTML = `<span class="chips">${chips}</span>${twists}`;
      toastEl.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
    }
  }

  /** Count a number up or down smoothly to its new value. */
  function animateNumber(el, target) {
    const from = Number(el.textContent) || 0;
    if (from === target) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.textContent = target;
      return;
    }
    const start = performance.now();
    const dur = 450;
    el._animId = (el._animId || 0) + 1;
    const myId = el._animId;
    function step(now) {
      if (el._animId !== myId) return; // a newer change took over
      const t = Math.min(1, (now - start) / dur);
      el.textContent = Math.round(from + (target - from) * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---- 5f. "Why the scores changed" panel -------------------------- */
  function renderWhy({ firedRules, firedTwists, idleTwists }) {
    const mode = MODES[modeId];
    const rulesHTML = firedRules
      .map(
        ({ variable, option }) => `<li class="why-item">
          <p class="why-if"><span class="rule-id">${option.rule}</span><span class="kw">IF</span> ${esc(variable.name)} = <strong>${esc(option.label)}</strong></p>
          <div class="chips"><span class="kw">THEN</span>${effectChips(option.effects, true)}</div>
          <p class="why-because"><span class="kw">BECAUSE</span> ${esc(option.because)}</p>
        </li>`
      )
      .join("");

    const activeHTML = firedTwists.length
      ? firedTwists
          .map(
            ({ twist, match }) => `<li class="why-item why-interaction">
              <p class="why-if"><span class="rule-id">${twist.id}</span><span class="kw">IF</span> ${esc(match.ifText)}</p>
              <div class="chips"><span class="kw">THEN</span>${effectChips(match.effects, true)} <em class="small">extra</em></div>
              <p class="why-because"><span class="kw">BECAUSE</span> ${esc(twist.because)}</p>
            </li>`
          )
          .join("")
      : `<li class="why-empty">No plot twist is active with the current choices.</li>`;

    const idleHTML = idleTwists
      .map((t) => `<li><strong>${t.id}</strong> needs ${t.cases.map((c) => esc(c.ifText)).join(", or ")}</li>`)
      .join("");

    whyEl.innerHTML = `
      <div class="why-col">
        <h3>Active plot twists <span class="count">${firedTwists.length} of ${mode.twists.length}</span></h3>
        <ul class="why-list">${activeHTML}</ul>
        ${idleTwists.length ? `<details class="idle"><summary>Inactive plot twists (${idleTwists.length})</summary><ul>${idleHTML}</ul></details>` : ""}
      </div>
      <div class="why-col">
        <h3>Main rules in effect <span class="count">${firedRules.length}</span></h3>
        <ul class="why-list why-rules">${rulesHTML}</ul>
      </div>`;
  }

  buildScoreUI();
  buildModeUI();
  buildChart();
  render();
}

/* =====================================================================
   6. PAGE: HOW THE MODEL WORKS
   ===================================================================== */

function initHowItWorks() {
  const tabsEl = document.getElementById("mode-tabs");
  const panelsEl = document.getElementById("mode-panels");
  if (!tabsEl || !panelsEl) return;
  let current = initialMode();

  tabsEl.innerHTML = MODE_IDS.map(
    (id) => `<button type="button" role="tab" class="tab" id="tab-${id}" data-mode="${id}" aria-controls="panel-${id}">${avatar(id, 26)}${esc(MODES[id].short)} rules</button>`
  ).join("");

  panelsEl.innerHTML = MODE_IDS.map((id) => {
    const mode = MODES[id];

    // --- main rules, one table per decision variable
    const ruleTables = mode.variables
      .map(
        (v) => `<h4 class="var-title"><span class="icon-tile">${icon(v.icon)}</span>${esc(v.name)}<span class="legend-code">${v.id}</span></h4>
        <div class="table-wrap"><table class="data-table rule-table main-rules stack">
          <thead><tr><th scope="col">Rule</th><th scope="col">${esc(mode.ifLabel)}</th><th scope="col">THEN</th><th scope="col">BECAUSE</th></tr></thead>
          <tbody>${v.options
            .map(
              (o) => `<tr>
                <th scope="row" class="rule-id-cell">${o.rule}</th>
                <td data-label="IF"><strong>${esc(o.label)}</strong><small>${esc(o.meaning)}</small></td>
                <td data-label="THEN"><span class="chips">${effectChips(o.effects)}</span></td>
                <td data-label="BECAUSE">${esc(o.because)}${basisTag(o.basis)}${conceptsTag(o.effects, o.concept)}${noteLines(o)}</td>
              </tr>`
            )
            .join("")}</tbody>
        </table></div>`
      )
      .join("");

    // --- plot twists
    const twistRows = mode.twists
      .map((t) =>
        t.cases
          .map(
            (c, i) => `<tr>
              ${i === 0 ? `<th scope="row" class="rule-id-cell" rowspan="${t.cases.length}">${t.id}</th><td rowspan="${t.cases.length}" class="nowrap" data-label="Pair">${esc(t.pair)}</td>` : ""}
              <td data-label="IF… AND…">${esc(c.ifText)}</td>
              <td data-label="THEN (extra)"><span class="chips">${effectChips(c.effects)}</span></td>
              ${i === 0 ? `<td rowspan="${t.cases.length}" data-label="BECAUSE">${esc(t.because)}${basisTag(t.basis)}${conceptsTag(Object.assign({}, ...t.cases.map((c) => c.effects)))}${noteLines(t)}</td>` : ""}
            </tr>`
          )
          .join("")
      )
      .join("");

    // --- trade-off check over every combination
    const st = tradeoffStats(id);
    const balancedChoices = mode.variables.map((v) => esc(getOption(v, st.balanced.state[v.id]).label)).join("; ");
    const tradeRows = modeIndicators(id).map(
      (ind) => `<tr><th scope="row"><span class="with-icon"><span class="th-icon">${icon(ind.icon, 16)}</span><span>${ind.id} · ${esc(ind.name)}</span></span></th><td class="mono strong">${st.maxPer[ind.id]}</td><td class="mono">${ind.id === "T" ? "—" : st.timeAtMax[ind.id]}</td></tr>`
    ).join("");

    return `<div class="mode-panel" id="panel-${id}" role="tabpanel" aria-labelledby="tab-${id}">
      <p class="role-line">${avatar(id, 40)}<span><strong>${esc(mode.label)}.</strong> ${esc(mode.role)}</span></p>

      <h3>Main rules (${mode.variables.reduce((n, v) => n + v.options.length, 0)})</h3>
      <p>Each decision fires exactly one main rule. Letters are the indicator codes: ${modeIndicators(id).map((i) => `<strong>${i.id}</strong> ${esc(i.name)}`).join(", ")}.</p>
      ${ruleTables}

      <h3 class="mt">Plot twists: interactions (${mode.twists.length})</h3>
      <p>A plot twist adds extra points, on top of the main rules, when two specific choices are selected together.</p>
      <div class="table-wrap"><table class="data-table rule-table stack">
        <thead><tr><th scope="col">Twist</th><th scope="col">Pair</th><th scope="col">IF… AND…</th><th scope="col">THEN (extra)</th><th scope="col">BECAUSE</th></tr></thead>
        <tbody>${twistRows}</tbody>
      </table></div>

      <h3 class="mt">No perfect score in ${esc(mode.label)}</h3>
      <p>We let the code try all <strong>${st.total.toLocaleString("en-US")}</strong> possible combinations in this mode. <strong>${st.perfect === 0 ? "None of them" : st.perfect + " of them"}</strong> ${st.perfect > 1 ? "reach" : "reaches"} 100 on all six indicators. ${esc(mode.tradeoff)}</p>
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th scope="col">Indicator</th><th scope="col">Highest possible score</th><th scope="col">Best Time Efficiency at that score</th></tr></thead>
        <tbody>${tradeRows}</tbody>
      </table></div>
      <p class="small">The most balanced combination keeps its lowest bar at ${st.balancedMin}: ${balancedChoices}.</p>
    </div>`;
  }).join("");

  // "Evidence behind the rules": one row per reference, with the rules that cite it
  const evidenceEl = document.getElementById("evidence");
  if (evidenceEl) {
    evidenceEl.innerHTML = `<thead><tr><th scope="col">Source</th><th scope="col">What it shows</th><th scope="col">Rules it informs</th></tr></thead><tbody>${SOURCE_FINDINGS.map(
      (f) => `<tr><th scope="row">${esc(f.ref)}</th><td data-label="What it shows">${esc(f.finding)}</td><td data-label="Rules it informs">${esc(rulesCiting(f.ref)) || "—"}</td></tr>`
    ).join("")}</tbody>`;
  }

  // icons in the static indicator table
  document.querySelectorAll("#indicators tbody tr").forEach((row, i) => {
    if (!INDICATORS[i]) return;
    const cell = row.querySelector("td");
    cell.innerHTML = `<span class="with-icon"><span class="th-icon">${icon(INDICATORS[i].icon, 16)}</span><span>${cell.innerHTML}</span></span>`;
  });

  function show(id) {
    current = id;
    MODE_IDS.forEach((m) => {
      document.getElementById(`panel-${m}`).hidden = m !== id;
      const tab = document.getElementById(`tab-${m}`);
      tab.setAttribute("aria-selected", String(m === id));
      tab.classList.toggle("active", m === id);
    });
  }
  tabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-mode]");
    if (btn) {
      // the tabs stay pinned while you read; jump back to the top of the new list
      const pinned = tabsEl.getBoundingClientRect().top < 90;
      show(btn.dataset.mode);
      if (pinned) document.getElementById("mode-panels").scrollIntoView({ block: "start" });
      rememberMode(btn.dataset.mode);
      Sound.mode();
    }
  });
  show(current);
}

/* =====================================================================
   7. BOOT
   ===================================================================== */

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    initLogo();
    initNav();
    initSound();
    const page = document.body.dataset.page;
    if (page === "home") initHome();
    if (page === "simulator") initSimulator();
    if (page === "how") initHowItWorks();
    initScrollEffects(); // after the page content has been built
  });
}

/* Allow the calculation to be tested from Node (ignored in the browser). */
if (typeof module !== "undefined" && module.exports) {
  module.exports = { MODES, MODE_IDS, SOURCE_FINDINGS, rulesCiting, INDICATORS, modeIndicators, computeScores, allStates, tradeoffStats, defaultState, clamp, fx };
}
