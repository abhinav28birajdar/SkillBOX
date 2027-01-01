// These are practice suggestions. Courses and venue listings always come from the catalogue.
const featured = [
  [
    "Football",
    "football-outline",
    "football|soccer|futsal",
    "Make a gate with two markers. Pass through it ten times with each foot and count accurate passes.",
  ],
  [
    "Cricket",
    "baseball-outline",
    "cricket|batting|bowling",
    "Roll a soft ball toward a single target. Try ten deliveries and note where each one finishes.",
  ],
  [
    "Basketball",
    "basketball-outline",
    "basketball|hoops",
    "Alternate twenty low dribbles per hand. When that feels easy, look ahead and repeat.",
  ],
  [
    "Guitar",
    "musical-notes-outline",
    "guitar|ukulele",
    "Try switching between E minor and A minor on guitar. Play each chord for four beats, slowly.",
  ],
  [
    "Photography",
    "camera-outline",
    "photography|camera|photos",
    "Photograph one object in window light from three angles. Compare the shadows before editing.",
  ],
  [
    "Coding",
    "code-slash-outline",
    "coding|javascript|programming|python|software|web development",
    "Build a small practice tracker. Take a list of session lengths and display the total minutes.",
  ],
  [
    "Piano",
    "musical-note-outline",
    "piano|keyboard|keys",
    "Find the C just left of any pair of black keys. Play C, D and E in a slow even pulse.",
  ],
  [
    "Video",
    "videocam-outline",
    "video|filmmaking|videography|editing",
    "Film one movement from a wide angle and again in close-up. Cut the shots together at the same point in the movement.",
  ],
  [
    "Design",
    "color-palette-outline",
    "design|figma|illustration|drawing",
    "Sketch a practice log with one main action. Try two layouts and ask someone which is clearer.",
  ],
  [
    "Tennis",
    "tennisball-outline",
    "tennis|racquet",
    "Bounce a ball on your racket for ten taps. Count your longest run and try again.",
  ],
  [
    "Badminton",
    "fitness-outline",
    "badminton|shuttle",
    "Aim five short serves at a marked area with a practice partner. Compare consistency across two sets.",
  ],
  [
    "Singing",
    "mic-outline",
    "singing|vocals|voice",
    "Hum a comfortable note, pause, then repeat it. Record both and listen for a steady pitch.",
  ],
  [
    "Drums",
    "radio-outline",
    "drums|percussion|rhythm",
    "Tap a steady four-count on a table. Accent the first beat, then try the third.",
  ],
  [
    "Dance",
    "body-outline",
    "dance|dancing",
    "Choose four steps and practice them slowly in a clear space. Repeat the sequence with a steady pulse.",
  ],
  [
    "Cycling",
    "bicycle-outline",
    "cycling|biking",
    "Sketch a short traffic-free practice route and review the bike setup with an experienced coach.",
  ],
  [
    "English",
    "language-outline",
    "english",
    "Choose five useful phrases for a conversation. Record a short introduction and review it tomorrow.",
  ],
  [
    "Data",
    "bar-chart-outline",
    "data|spreadsheets|analytics|excel|sql",
    "Log a week of practice in a spreadsheet. Graph the minutes by day and compare the totals.",
  ],
  [
    "Mathematics",
    "calculator-outline",
    "mathematics|math|algebra|geometry",
    "Write a simple equation with a missing number. Solve it and check by substituting the result.",
  ],
  [
    "Cooking",
    "restaurant-outline",
    "cooking|baking|food",
    "Choose a recipe for four people. Write down the quantities needed for two, then compare ratios.",
  ],
  [
    "Writing",
    "pencil-outline",
    "writing|storytelling|blogging",
    "Write a five-sentence scene. Rewrite it from another person’s perspective and compare the details.",
  ],
  [
    "Chess",
    "extension-puzzle-outline",
    "chess|strategy",
    "Set up a board and practice spotting all legal knight moves from three different squares.",
  ],
  [
    "Public speaking",
    "megaphone-outline",
    "public speaking|presentation|communication",
    "Record a one-minute explanation of a skill you know. Listen for one idea you could make clearer.",
  ],
  [
    "Hiking",
    "trail-sign-outline",
    "hiking|trekking|navigation",
    "Use a local trail map to identify the starting point, distance and elevation changes. Compare two beginner routes.",
  ],
] as const;
const families = [
  [
    "Sports",
    "football-outline",
    "Football|Cricket|Basketball|Tennis|Badminton|Table tennis|Volleyball|Hockey|Rugby|Baseball|Softball|Handball|Kabaddi|Kho kho|Squash|Pickleball|Padel|Futsal|Netball|Swimming|Athletics|Gymnastics|Boxing|Karate|Taekwondo|Judo|Wrestling|Golf|Archery|Skating",
    "Compare a coach’s demonstration with a slow replay. Identify the starting position, movement and finish. Ask a qualified coach to check your technique.",
  ],
  [
    "Musical Instruments",
    "musical-notes-outline",
    "Guitar|Piano|Drums|Violin|Ukulele|Flute|Keyboard|Tabla|Harmonium|Sitar|Veena|Bass guitar|Cello|Viola|Saxophone|Trumpet|Clarinet|Trombone|Harp|Mandolin|Banjo|Harmonica|Cajón|Djembe|Bansuri",
    "Learn the names of the parts and the playing position. With a teacher, make one clear sound and repeat it four times at a steady tempo.",
  ],
  [
    "Singing & Music",
    "mic-outline",
    "Singing|Ear training|Music theory|Songwriting|Vocal harmony|Beatboxing|Music production|Audio mixing|Mastering audio|DJ skills|Hindustani vocals|Carnatic vocals|Choral singing|Sound design|Rhythm training",
    "Make a short original recording with sounds from your environment. Listen for timing, tone and balance. Change one detail and compare.",
  ],
  [
    "Dance",
    "body-outline",
    "Dance|Ballet|Hip hop|Contemporary dance|Jazz dance|Bharatanatyam|Kathak|Odissi|Kuchipudi|Bollywood dance|Bhangra|Garba|Salsa|Bachata|Tango|Waltz|Tap dance|Breaking|Popping|Locking",
    "Count eight beats and mark a simple step slowly in a clear space. Ask a teacher to check your timing before adding turns.",
  ],
  [
    "Art & Creativity",
    "color-palette-outline",
    "Design|Photography|Video|Drawing|Sketching|Watercolor|Oil painting|Acrylic painting|Digital painting|Illustration|Calligraphy|Pottery|Sculpture|Origami|Animation|Graphic design|Fashion design|Interior design|Jewelry design|Printmaking|Collage|Comics|Storyboarding|Embroidery|Paper craft",
    "Choose a familiar object and make three small studies of its silhouette, texture and color. Pick one and develop it into a finished piece.",
  ],
  [
    "Technology",
    "code-slash-outline",
    "Coding|Python|JavaScript|TypeScript|Java|C programming|C++|C sharp|HTML|CSS|React|React Native|Node.js|SQL|Data|Machine learning|Artificial intelligence|Cloud computing|DevOps|Cybersecurity|Computer networking|Linux|Robotics|Electronics|Web development|Mobile development|UI design|UX research|Game development|3D modeling",
    "Diagram a small practice tracker. Choose one feature, make a minimal example and check what happens with empty or invalid input.",
  ],
  [
    "Fitness & Adventure",
    "fitness-outline",
    "Cycling|Hiking|Yoga|Pilates|Strength training|Running|Walking|Calisthenics|Mobility training|Aerobics|Zumba|Rock climbing|Bouldering|Camping|Kayaking|Rowing|Surfing|Skiing|Snowboarding|Orienteering",
    "Map out what equipment, conditions and supervision are needed. Ask a qualified instructor to plan a beginner session before trying new movements.",
  ],
  [
    "Hobbies & Lifestyle",
    "leaf-outline",
    "Cooking|Chess|Baking|Gardening|Knitting|Crochet|Sewing|Woodworking|Flower arranging|Home organization|Candle making|Coffee brewing|Tea tasting|Journaling|Birdwatching|Astronomy|Puzzles|Board games|Magic tricks|Aquascaping|Pet care|Travel planning|Sustainable living|DIY decor|Meditation",
    "Pick one beginner project that fits your budget and time. List three steps, gather the materials and keep a short record of your first attempt.",
  ],
  [
    "Professional Skills",
    "briefcase-outline",
    "Writing|Public speaking|Mathematics|Project management|Product management|Leadership|Teamwork|Negotiation|Time management|Critical thinking|Creative thinking|Problem solving|Decision making|Business communication|Sales|Marketing|Digital marketing|Branding|Copywriting|Content strategy|Entrepreneurship|Customer service|Accounting|Spreadsheets|Presentation design|Interview skills|Resume writing|Coaching|Event management|Research methods",
    "Use a sample project such as a community workshop. Write the objective, propose a decision and explain its trade-offs to a peer. Revise based on feedback.",
  ],
  [
    "Languages",
    "language-outline",
    "English|Hindi|Marathi|Tamil|Telugu|Kannada|Malayalam|Bengali|Gujarati|Punjabi|Urdu|Spanish|French|German|Italian|Portuguese|Mandarin Chinese|Japanese|Korean|Arabic",
    "Practice introducing yourself and asking one simple question. Record yourself, compare with a fluent speaker and repeat tomorrow without notes.",
  ],
] as const;
export type Skill = readonly [
  string,
  (typeof featured)[number][1] | (typeof families)[number][1],
  string,
  string,
];
const normalize = (v: string) =>
  v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/c\+\+/g, "cpp")
    .replace(/c#/g, "c sharp")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
export const topicGroups = families.map(([name, icon, list, tip]) => ({
  name,
  icon,
  topics: list
    .split("|")
    .map(
      (subject): Skill =>
        featured.find(([label]) => label === subject) ?? [
          subject,
          icon,
          normalize(subject),
          tip,
        ],
    ),
}));
export const skills: Skill[] = [
  ...featured,
  ...topicGroups
    .flatMap((g) => g.topics)
    .filter((item) => !featured.some((t) => t[0] === item[0])),
];
const labels = skills
  .map((item) => ({ item, key: " " + normalize(item[0]) + " " }))
  .sort((a, b) => b.key.length - a.key.length);
export function matchSkill(query: string) {
  const key = " " + normalize(query) + " ";
  return (
    labels.find((r) => key.includes(r.key))?.item ??
    skills.find(([, , aliases]) =>
      aliases.split("|").some((alias) => key.includes(" " + alias + " ")),
    )
  );
}
export function filterTopics(query: string) {
  const term = normalize(query);
  return topicGroups
    .map((g) => ({
      ...g,
      topics:
        !term || normalize(g.name).includes(term)
          ? g.topics
          : g.topics.filter(([label]) => normalize(label).includes(term)),
    }))
    .filter((g) => g.topics.length);
}
export type Advice = { text: string; topics: Skill[] };
export function advise(
  input: string,
  interests: string,
  previous?: Skill,
): Advice {
  const q = normalize(input),
    direct = matchSkill(input);
  const choice =
    direct ||
    (/\b(that|it|this skill|practice|plan|next|more|teach|coach)\b/.test(q)
      ? previous
      : undefined);
  if (choice) {
    const [title, , , drill] = choice;
    if (
      !/\bteach me\b/.test(q) &&
      /\b(teach|coach|record|upload|create a lesson)\b/.test(q)
    )
      return {
        text:
          "For a " +
          title +
          " lesson, open Coach studio and choose Create course. State one goal, film a full demonstration, then add a close-up and a practice task. " +
          drill +
          " Ask before filming anyone. If you’re new to coaching, apply from Profile first.",
        topics: [choice],
      };
    if (/\b(week|plan|schedule|next)\b/.test(q))
      return {
        text:
          "Your first week of " +
          title +
          "\n\nDay 1 · " +
          drill +
          "\nDay 3 · Repeat the drill and record one thing that changed.\nDay 5 · Get feedback from a peer or coach.\nDay 7 · Compare with your first attempt and set a new goal.",
        topics: [choice],
      };
    return {
      text:
        title +
        " · A first exercise\n" +
        drill +
        "\n\nTry asking for a weekly plan or how to teach it.",
      topics: [choice],
    };
  }
  const category = topicGroups.find((g) =>
    (" " + q + " ").includes(" " + normalize(g.name) + " "),
  );
  if (category)
    return {
      topics: category.topics.slice(0, 8),
      text:
        "Explore " +
        category.name +
        ". Choose a topic for a first exercise or browse all skills.",
    };
  const group = /\b(sport|sports|outdoor|outdoors|team|games)\b/.test(q)
    ? [0, 1, 2, 9, 10, 14, 22]
    : /\b(instruments|instrument|music|musical)\b/.test(q)
      ? [3, 6, 11, 12]
      : /\b(tech|technology|career|computer|digital)\b/.test(q)
        ? [5, 8, 16, 7]
        : /\b(creative|art|arts)\b/.test(q)
          ? [4, 7, 8, 19]
          : [];
  if (group.length)
    return {
      topics: group.map((i) => skills[i]),
      text: "Pick a skill to try a first exercise. I can also help you outline a lesson or find a coach.",
    };
  const favorite = matchSkill(interests);
  const topics = [
    ...new Set([
      ...(favorite ? [favorite] : []),
      skills[0],
      skills[3],
      skills[5],
      skills[7],
    ]),
  ];
  if (
    /\b(what|choose|beginner|year|start|skill|skills|learn|recommend|suggest)\b/.test(
      q,
    )
  )
    return {
      topics,
      text:
        (favorite
          ? "Your profile mentions " + favorite[0] + ". " + favorite[3] + "\n\n"
          : "") +
        "Choose a goal for " +
        new Date().getFullYear() +
        ". For teamwork, try football. For music, start with guitar. To build a small app, try coding. To share what you learn, try video. Which one sounds good?",
    };
  return {
    topics,
    text: "I can suggest practice ideas for sports, music, technology and creative skills. Pick a topic below or search the course catalogue for your own subject.",
  };
}
