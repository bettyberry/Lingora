export interface LessonWordItem {
  term: string;
  partOfSpeech: string;
  definition: string;
  exampleSentence: string;
  amharicNote: string;
}

export interface VocabularyCategoryLesson {
  id: "food" | "travel" | "animals" | "hobbies" | "daily";
  label: string;
  lessonTitle: string;
  durationLabel: string;
  bgTint: string;
  accentColor: string;
  words: LessonWordItem[];
}

export const VOCABULARY_CATEGORY_LESSONS: ReadonlyArray<VocabularyCategoryLesson> = [
  {
    id: "food",
    label: "Food & Drink",
    lessonTitle: "Fruits and Food",
    durationLabel: "~5 min",
    bgTint: "bg-[#FFF1EB]",
    accentColor: "text-[#EA580C]",
    words: [
      {
        term: "fresh produce",
        partOfSpeech: "noun phrase",
        definition: "Fruits and vegetables that were recently harvested and not canned or frozen.",
        exampleSentence: "The neighborhood market has great fresh produce every Saturday.",
        amharicNote: "ትኩስ ፍራፍሬ እና አትክልት",
      },
      {
        term: "savory",
        partOfSpeech: "adjective",
        definition: "Having a rich, salty, or spiced flavor rather than being sweet.",
        exampleSentence: "I usually prefer a savory breakfast like eggs instead of sweet pastries.",
        amharicNote: "ጣፋጭ ያልሆነ ግን ጣዕም ያለው (ጨዋማ ወይም ቅመም ያለው)",
      },
      {
        term: "refreshing",
        partOfSpeech: "adjective",
        definition: "Making you feel cool, energized, and comfortable, especially on a warm day.",
        exampleSentence: "A cold glass of lemon water feels very refreshing after a walk.",
        amharicNote: "መንፈስን የሚያድስ ወይም የሚያቀዘቅዝ",
      },
      {
        term: "appetite",
        partOfSpeech: "noun",
        definition: "The natural feeling of wanting to eat food.",
        exampleSentence: "Walking through the park gave me a good appetite for lunch.",
        amharicNote: "የምግብ ፍላጎት",
      },
    ],
  },
  {
    id: "travel",
    label: "Travel",
    lessonTitle: "Airport & City Travel",
    durationLabel: "~5 min",
    bgTint: "bg-[#EAF4FF]",
    accentColor: "text-[#0284C7]",
    words: [
      {
        term: "boarding pass",
        partOfSpeech: "noun",
        definition: "A printed or digital ticket that allows you to enter an airplane.",
        exampleSentence: "Please keep your passport and boarding pass ready at the gate.",
        amharicNote: "ወደ አውሮፕላን መግቢያ ካርድ",
      },
      {
        term: "within walking distance",
        partOfSpeech: "idiom",
        definition: "Close enough to reach easily on foot without taking transport.",
        exampleSentence: "Our hotel is within walking distance of the train station.",
        amharicNote: "በእግር ሊደረስበት የሚችል ቅርብ ርቀት",
      },
      {
        term: "itinerary",
        partOfSpeech: "noun",
        definition: "A planned schedule of places to visit and times for a trip.",
        exampleSentence: "Let's check tomorrow's itinerary before we book the museum tickets.",
        amharicNote: "የጉዞ ዕቅድ እና የጊዜ ሰሌዳ",
      },
      {
        term: "local landmark",
        partOfSpeech: "noun phrase",
        definition: "A famous building or place that is easy to recognize in a city.",
        exampleSentence: "Turn right at the clock tower—it's a well-known local landmark.",
        amharicNote: "ታዋቂ የከተማ ምልክት ወይም ቦታ",
      },
    ],
  },
  {
    id: "animals",
    label: "Animals",
    lessonTitle: "Nature & Animals",
    durationLabel: "~4 min",
    bgTint: "bg-[#F3ECFF]",
    accentColor: "text-[#653AE4]",
    words: [
      {
        term: "curious",
        partOfSpeech: "adjective",
        definition: "Eager to explore, notice things, or learn more about something.",
        exampleSentence: "The owl looked curious as it listened to the sounds in the forest.",
        amharicNote: "ለማወቅ ጉጉት ያለው",
      },
      {
        term: "habitat",
        partOfSpeech: "noun",
        definition: "The natural home or environment where an animal or plant lives.",
        exampleSentence: "Protecting forest habitats helps wild birds thrive safely.",
        amharicNote: "የእንስሳት ወይም የእፅዋት ተፈጥሯዊ መኖሪያ",
      },
      {
        term: "gentle",
        partOfSpeech: "adjective",
        definition: "Calm, kind, and soft in movement or behavior.",
        exampleSentence: "She spoke in a gentle voice so the puppy wouldn't feel scared.",
        amharicNote: "ረጋ ያለ እና ደግ",
      },
    ],
  },
  {
    id: "hobbies",
    label: "Hobbies",
    lessonTitle: "Creative Hobbies",
    durationLabel: "~5 min",
    bgTint: "bg-[#FFF8E6]",
    accentColor: "text-[#D97706]",
    words: [
      {
        term: "unwind",
        partOfSpeech: "verb",
        definition: "To relax and let go of stress after work or study.",
        exampleSentence: "Painting in the evening helps me unwind after a busy day.",
        amharicNote: "ከድካም በኋላ ዘና ማለት",
      },
      {
        term: "pick up a skill",
        partOfSpeech: "idiom",
        definition: "To learn a new ability gradually through practice.",
        exampleSentence: "I started baking last month and I'm slowly picking up the skill.",
        amharicNote: "አዲስ ክህሎት ቀስ በቀስ መማር",
      },
      {
        term: "rewarding",
        partOfSpeech: "adjective",
        definition: "Making you feel happy and satisfied because your effort was worthwhile.",
        exampleSentence: "Learning to play guitar can feel challenging at first, yet very rewarding.",
        amharicNote: "የሚያስደስት እና ፍሬያማ",
      },
    ],
  },
  {
    id: "daily",
    label: "Home & Daily Life",
    lessonTitle: "Everyday Home Routines",
    durationLabel: "~5 min",
    bgTint: "bg-[#ECF2FF]",
    accentColor: "text-[#4338CA]",
    words: [
      {
        term: "tidy up",
        partOfSpeech: "phrasal verb",
        definition: "To make a room or space neat by putting things back in place.",
        exampleSentence: "I usually tidy up my desk before I start studying English.",
        amharicNote: "ቤትን ወይም ጠረጴዛን ማስተካከል እና ማጽዳት",
      },
      {
        term: "catch up on",
        partOfSpeech: "phrasal verb",
        definition: "To do something you didn't have time to finish earlier.",
        exampleSentence: "On Sunday mornings I like to catch up on my reading.",
        amharicNote: "ያመለጠን ስራ ወይም ንባብ ማካካስ",
      },
      {
        term: "on schedule",
        partOfSpeech: "prepositional phrase",
        definition: "Happening at the planned or expected time.",
        exampleSentence: "Everything is on schedule for our afternoon meeting.",
        amharicNote: "በተያዘለት ሰዓት መሠረት",
      },
    ],
  },
];
