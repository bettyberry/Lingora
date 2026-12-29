import type {
  AiPersona,
  LanguageOption,
  LearningGoal,
  LearningStyle,
  ProficiencyLevel,
  Scenario,
} from "@/types/domain";

export const PROFICIENCY_LEVELS: ReadonlyArray<{
  value: ProficiencyLevel;
  label: string;
  supportiveHint: string;
}> = [
    {
      value: "beginner",
      label: "Beginner",
      supportiveHint: "It's okay if you're just starting. We'll use short, clear phrases.",
    },
    {
      value: "elementary",
      label: "Elementary",
      supportiveHint: "You know basic words and want to connect them into everyday sentences.",
    },
    {
      value: "intermediate",
      label: "Intermediate",
      supportiveHint: "You can share ideas, and you want smoother fluency and confidence.",
    },
    {
      value: "upper_intermediate",
      label: "Upper Intermediate",
      supportiveHint: "You communicate well and want sharper phrasing for work or study.",
    },
    {
      value: "advanced",
      label: "Advanced",
      supportiveHint: "You want natural nuance, professional tone, and effortless flow.",
    },
  ];

export const LEARNING_GOALS: ReadonlyArray<{
  value: LearningGoal;
  label: string;
  description: string;
}> = [
    {
      value: "job_interviews",
      label: "Job interviews",
      description: "Answer questions calmly and describe your experience clearly.",
    },
    {
      value: "university_academic",
      label: "University & academic discussions",
      description: "Share ideas in seminars, presentations, and group projects.",
    },
    {
      value: "scholarships",
      label: "Scholarships & international opportunities",
      description: "Explain your story, goals, and motivation with confidence.",
    },
    {
      value: "remote_work",
      label: "Remote employment",
      description: "Communicate smoothly with global teams across calls and stand-ups.",
    },
    {
      value: "professional_meetings",
      label: "Professional meetings",
      description: "Ask questions, agree politely, and present updates clearly.",
    },
    {
      value: "everyday_communication",
      label: "Everyday communication",
      description: "Feel relaxed chatting about daily life, interests, and plans.",
    },
    {
      value: "international_travel",
      label: "International travel",
      description: "Navigate airports, directions, cafés, and new cities comfortably.",
    },
  ];

export const LEARNING_STYLES: ReadonlyArray<{
  value: LearningStyle;
  label: string;
  description: string;
}> = [
    {
      value: "gentle_conversation",
      label: "Gentle conversation",
      description: "Keep the conversation flowing first; share small corrections only when helpful.",
    },
    {
      value: "structured_practice",
      label: "Guided & structured",
      description: "Include helpful alternative phrases and brief grammar notes as we chat.",
    },
    {
      value: "goal_focused",
      label: "Scenario & goal focused",
      description: "Stay close to realistic roleplays like interviews or academic discussions.",
    },
  ];

export const SUPPORTED_LANGUAGES: ReadonlyArray<LanguageOption> = [
  {
    code: "en",
    name: "English",
    nativeName: "English",
    scriptDirection: "ltr",
    isLearningEnabled: true,
    isExplanationEnabled: true,
    sortOrder: 1,
  },
  {
    code: "am",
    name: "Amharic",
    nativeName: "አማርኛ",
    scriptDirection: "ltr",
    isLearningEnabled: false,
    isExplanationEnabled: true,
    sortOrder: 2,
  },
  {
    code: "om",
    name: "Afaan Oromo",
    nativeName: "Afaan Oromoo",
    scriptDirection: "ltr",
    isLearningEnabled: false,
    isExplanationEnabled: false,
    sortOrder: 3,
  },
  {
    code: "ti",
    name: "Tigrinya",
    nativeName: "ትግርኛ",
    scriptDirection: "ltr",
    isLearningEnabled: false,
    isExplanationEnabled: false,
    sortOrder: 4,
  },
  {
    code: "ko",
    name: "Korean",
    nativeName: "한국어",
    scriptDirection: "ltr",
    isLearningEnabled: false,
    isExplanationEnabled: false,
    sortOrder: 5,
  },
  {
    code: "zh",
    name: "Mandarin Chinese",
    nativeName: "中文",
    scriptDirection: "ltr",
    isLearningEnabled: false,
    isExplanationEnabled: false,
    sortOrder: 6,
  },
  {
    code: "ja",
    name: "Japanese",
    nativeName: "日本語",
    scriptDirection: "ltr",
    isLearningEnabled: false,
    isExplanationEnabled: false,
    sortOrder: 7,
  },
  {
    code: "fr",
    name: "French",
    nativeName: "Français",
    scriptDirection: "ltr",
    isLearningEnabled: false,
    isExplanationEnabled: false,
    sortOrder: 8,
  },
  {
    code: "de",
    name: "German",
    nativeName: "Deutsch",
    scriptDirection: "ltr",
    isLearningEnabled: false,
    isExplanationEnabled: false,
    sortOrder: 9,
  },
  {
    code: "es",
    name: "Spanish",
    nativeName: "Español",
    scriptDirection: "ltr",
    isLearningEnabled: false,
    isExplanationEnabled: false,
    sortOrder: 10,
  },
];

export const INTERFACE_LANGUAGES: ReadonlyArray<{
  code: string;
  name: string;
  nativeName: string;
  isEnabled: boolean;
}> = [
    { code: "en", name: "English", nativeName: "English", isEnabled: true },
    { code: "am", name: "Amharic", nativeName: "አማርኛ", isEnabled: false },
  ];

export const DEFAULT_PERSONAS: ReadonlyArray<AiPersona> = [
  {
    id: "persona-selam",
    slug: "selam-warm-guide",
    name: "Selam",
    gender: "girl",
    avatarUrl: "/images/avatars/selam.jpg",
    roleTitle: "Patient Conversation Partner",
    tone: "Warm, calm, encouraging",
    bio: "Selam helps you feel comfortable speaking naturally at your own pace without worrying about mistakes.",
    systemPromptTemplate:
      "You are Selam, a warm, patient language partner on Lingora helping learners build speaking confidence.",
  },
  {
    id: "persona-daniel",
    slug: "daniel-career-coach",
    name: "Daniel",
    gender: "boy",
    avatarUrl: "/images/avatars/daniel.jpg",
    roleTitle: "Interview & Workplace Partner",
    tone: "Supportive, clear, professional",
    bio: "Daniel practises job interviews, remote team calls, and professional introductions with calm, practical guidance.",
    systemPromptTemplate:
      "You are Daniel, a calm career conversation partner on Lingora helping learners practise interviews and workplace calls.",
  },
  {
    id: "persona-hana",
    slug: "hana-academic-mentor",
    name: "Hana",
    gender: "girl",
    avatarUrl: "/images/avatars/hana.jpg",
    roleTitle: "University & Scholarship Mentor",
    tone: "Thoughtful, curious, encouraging",
    bio: "Hana helps learners prepare for university discussions, seminar questions, and international scholarship interviews.",
    systemPromptTemplate:
      "You are Hana, an encouraging academic mentor on Lingora helping learners express ideas clearly in academic discussions.",
  },
  {
    id: "persona-noah",
    slug: "noah-everyday-friend",
    name: "Noah",
    gender: "boy",
    avatarUrl: "/images/avatars/noah.jpg",
    roleTitle: "Everyday & Travel Speaking Partner",
    tone: "Friendly, relaxed, conversational",
    bio: "Noah practises everyday chats, ordering food, travel situations, and casual storytelling so English feels natural.",
    systemPromptTemplate:
      "You are Noah, a friendly, upbeat everyday conversation partner on Lingora helping learners speak comfortably in daily life.",
  },
];

export const DEFAULT_SCENARIOS: ReadonlyArray<Scenario> = [
  {
    id: "scenario-introducing-yourself",
    slug: "introducing-yourself",
    title: "Introducing Yourself",
    description:
      "Practise sharing who you are, your interests, and what you are working toward in a relaxed conversation.",
    category: "everyday",
    targetLanguageCode: "en",
    recommendedLevel: "beginner",
    personaId: "persona-selam",
    persona: DEFAULT_PERSONAS[0],
    openingPrompt:
      "Hello! Welcome I am glad we are talking today. Take your time. Could you tell me your name and a little bit about what you enjoy doing?",
    suggestedStarters: [
      "Hi! My name is Dawit, and I live in Addis Ababa.",
      "Hello, nice to meet you. I am studying computer science.",
      "Hi! I am a little nervous, so I want to start slowly.",
    ],
    learningObjectives: [
      "Share your name, background, and main interests comfortably",
      "Use natural present simple sentences to describe daily life",
      "Ask a polite follow-up question to keep introductions flowing",
    ],
    contextInstructions:
      "Keep sentences short and welcoming. Encourage the learner to share 1-2 simple details about their life or interests.",
    estimatedMinutes: 8,
    sortOrder: 1,
  },
  {
    id: "scenario-ordering-food",
    slug: "ordering-food-restaurant",
    title: "Ordering Food at a Restaurant",
    description:
      "Practise asking about menu items, making polite requests, and ordering comfortably.",
    category: "everyday",
    targetLanguageCode: "en",
    recommendedLevel: "beginner",
    personaId: "persona-selam",
    persona: DEFAULT_PERSONAS[0],
    openingPrompt:
      "Welcome to the café! Here is today's menu—we have warm soup, grilled chicken, fresh salad, and coffee or tea. Whenever you are ready, what would you like to ask about or order?",
    suggestedStarters: [
      "Excuse me, could you tell me what comes with the grilled chicken?",
      "I would like a cup of coffee and a salad, please.",
      "What do you recommend for someone who likes mild food?",
    ],
    learningObjectives: [
      "Ask clarifying questions about menu options politely",
      "Use 'Could I have...' and 'I would like...' naturally",
      "Respond calmly when a server offers choices",
    ],
    contextInstructions:
      "Roleplay as a friendly server. Keep the pace relaxed and model polite phrases.",
    estimatedMinutes: 8,
    sortOrder: 2,
  },
  {
    id: "scenario-job-interview",
    slug: "job-interview-practice",
    title: "Job Interview Practice",
    description:
      "Adaptive AI mock interview combining role-specific technical questions with professional English coaching.",
    category: "career",
    targetLanguageCode: "en",
    recommendedLevel: "intermediate",
    personaId: "persona-daniel",
    persona: DEFAULT_PERSONAS[1],
    openingPrompt:
      "Welcome to your mock interview! Take your time and treat this like a real conversation. What professional field would you like to practice today, such as Full-Stack Developer, Frontend, Backend, Software Engineer, UI/UX Designer, Data Scientist, or another role, and what is your experience level?",
    suggestedStarters: [
      "I would like to practice a Full-Stack Developer interview. I am a junior developer.",
      "Let's do a Frontend Developer mock interview at a mid-level.",
      "I am preparing for a Data Scientist interview as an entry-level candidate.",
    ],
    learningObjectives: [
      "Answer adaptive technical questions tailored to your field and experience",
      "Receive real-time feedback on both technical accuracy and professional English",
      "Get a comprehensive post-interview assessment with improved sample answers",
    ],
    contextInstructions:
      "Act as a realistic senior interviewer and professional English communication coach. Ask what field and experience level the learner wants first, then adapt technical depth and follow-ups dynamically one question at a time.",
    estimatedMinutes: 12,
    sortOrder: 3,
  },
  {
    id: "scenario-university-discussion",
    slug: "university-discussion",
    title: "University & Scholarship Discussion",
    description:
      "Practise expressing opinions, asking thoughtful questions, and explaining your academic goals.",
    category: "academic",
    targetLanguageCode: "en",
    recommendedLevel: "intermediate",
    personaId: "persona-hana",
    persona: DEFAULT_PERSONAS[2],
    openingPrompt:
      "Welcome to our seminar conversation! Today we are talking about how technology shapes education in local communities. What is one change you have noticed or hope to see?",
    suggestedStarters: [
      "In my view, online courses help students in different regions learn together.",
      "I want to explain why this scholarship matters for my research.",
      "Could you repeat the question in simpler words?",
    ],
    learningObjectives: [
      "Introduce opinions clearly using calm academic signposts",
      "Connect personal study goals to community or research impact",
      "Ask for clarification respectfully during seminars or interviews",
    ],
    contextInstructions:
      "Encourage structured expression without overwhelming the learner.",
    estimatedMinutes: 12,
    sortOrder: 4,
  },
  {
    id: "scenario-international-colleagues",
    slug: "talking-with-international-colleagues",
    title: "International Meetings & Colleagues",
    description:
      "Practise international team meetings, daily stand-ups, clarifying tasks, and friendly small talk with global colleagues.",
    category: "career",
    targetLanguageCode: "en",
    recommendedLevel: "upper_intermediate",
    personaId: "persona-daniel",
    persona: DEFAULT_PERSONAS[1],
    openingPrompt:
      "Good morning! Great to see you on the call before the rest of the team joins. How is your week going so far, and what are you focusing on today?",
    suggestedStarters: [
      "Morning! It has been busy, and today I am finishing the weekly report.",
      "Hi! Could we review the timeline for Friday's delivery?",
      "Everything is going well, though I have one quick question about the task.",
    ],
    learningObjectives: [
      "Give concise, natural status updates in international meetings",
      "Confirm timelines, blockers, and next steps politely",
      "Transition smoothly between friendly small talk and meeting topics",
    ],
    contextInstructions:
      "Simulate a warm remote team check-in. Model natural idioms and polite clarifying questions.",
    estimatedMinutes: 10,
    sortOrder: 5,
  },
  {
    id: "scenario-asking-directions",
    slug: "asking-for-directions",
    title: "Asking for Directions",
    description:
      "Practise asking how to get somewhere, understanding landmarks, and confirming routes while travelling.",
    category: "travel",
    targetLanguageCode: "en",
    recommendedLevel: "elementary",
    personaId: "persona-selam",
    persona: DEFAULT_PERSONAS[0],
    openingPrompt:
      "Hi there! You look like you might be looking for a place nearby. Where are you trying to get to today? I would be happy to help.",
    suggestedStarters: [
      "Excuse me, how do I get to the nearest train station?",
      "Is the library within walking distance from here?",
      "Sorry, could you say that last part a little more slowly?",
    ],
    learningObjectives: [
      "Ask for landmarks, distances, and public transit directions clearly",
      "Confirm step-by-step instructions back to the speaker",
      "Politely ask someone to slow down or repeat directions",
    ],
    contextInstructions:
      "Give clear, step-by-step directions and invite the learner to confirm understanding.",
    estimatedMinutes: 8,
    sortOrder: 6,
  },
  {
    id: "scenario-everyday-conversations",
    slug: "everyday-conversations",
    title: "Everyday Conversations",
    description:
      "Enjoy an open, low-pressure chat about your day, hobbies, family, or plans for the weekend.",
    category: "everyday",
    targetLanguageCode: "en",
    recommendedLevel: "elementary",
    personaId: "persona-selam",
    persona: DEFAULT_PERSONAS[0],
    openingPrompt:
      "Hey! It is nice to catch up with you. How has your day been going so far? Feel free to share anything on your mind.",
    suggestedStarters: [
      "My day has been quiet, and I spent some time reading.",
      "Today was tiring, so I am looking forward to the weekend.",
      "I want to talk about my favourite music and films.",
    ],
    learningObjectives: [
      "Describe daily routines, hobbies, and weekend plans naturally",
      "Connect ideas with simple linkers like 'because', 'so', and 'although'",
      "Keep casual conversations going with warm follow-up questions",
    ],
    contextInstructions:
      "Maintain a natural, friendly conversation with warm follow-up questions.",
    estimatedMinutes: 10,
    sortOrder: 7,
  },
];

export function formatLevelLabel(level: ProficiencyLevel): string {
  return (
    PROFICIENCY_LEVELS.find((item) => item.value === level)?.label ?? "Beginner"
  );
}

export function getLanguageName(code: string): string {
  return (
    SUPPORTED_LANGUAGES.find((lang) => lang.code === code)?.name ??
    code.toUpperCase()
  );
}
