import { isInterviewScenario } from "@/lib/ai/interview";
import {
  generateLocalInterviewFeedback,
  generateLocalInterviewReply,
} from "@/lib/ai/interview-local";
import type {
  AiConversationProvider,
  SessionFeedbackInput,
  SessionFeedbackOutput,
  TutorReplyInput,
  TutorReplyOutput,
} from "@/lib/ai/types";
import type {
  BetterExpression,
  MistakeFeedback,
  SuggestedVocabularyItem,
} from "@/types/domain";

function detectCommonGentleFix(text: string): {
  correction: string | null;
  explanationEn: string | null;
  explanationAm: string | null;
} {
  const lower = text.toLowerCase();

  if (/\bi am agree\b/.test(lower)) {
    return {
      correction: 'In English, we say "I agree" rather than "I am agree."',
      explanationEn: '"Agree" is already a verb, so it does not need "am" before it.',
      explanationAm: 'በእንግሊዝኛ "agree" ራሱ ግስ ስለሆነ "I am agree" ሳይሆን "I agree" እንላለን።',
    };
  }

  if (/\bmy name are\b/.test(lower)) {
    return {
      correction: 'You can say "My name is..." since "name" is singular.',
      explanationEn: 'Use "is" with singular nouns like "my name".',
      explanationAm: '"My name" ነጠላ ስለሆነ "My name is..." መጠቀም ይመከራል።',
    };
  }

  if (/\bi live in\b.*\bsince\s+\d+/i.test(lower)) {
    return {
      correction: 'You can say "I have lived in... since..." to describe time up to now.',
      explanationEn: 'Use "have lived" with "since" for something that started in the past and continues today.',
      explanationAm: 'ከዚህ ቀደም ተጀምሮ እስካሁን የሚቀጥል ነገርን ለመግለጽ "I have lived ... since ..." እንጠቀማለን።',
    };
  }

  if (/\bi want to improve my english\b/.test(lower)) {
    return {
      correction: null,
      explanationEn: 'Natural expression! You can also say "I\'m working on speaking English more comfortably."',
      explanationAm: 'ጥሩ አገላለጽ ነው! "I\'m working on speaking English more comfortably" ብለውም መግለጽ ይችላሉ።',
    };
  }

  return { correction: null, explanationEn: null, explanationAm: null };
}

function pickScenarioFollowUp(
  scenarioTitle: string,
  turnCount: number,
  userMessage: string
): { reply: string; vocab: SuggestedVocabularyItem[] } {
  const lowerScenario = scenarioTitle.toLowerCase();
  const trimmed = userMessage.trim();
  const lower = trimmed.toLowerCase();
  const hasQuestion = trimmed.includes("?");

  const nameMatch = trimmed.match(/\b(?:my name is|i am called|i'm|call me)\s+([A-Za-z]+)/i);
  if (nameMatch && !/^(a|an|the|so|very|good|fine|happy|tired|busy|nervous|studying|working|agree|from|looking|here)$/i.test(nameMatch[1]!)) {
    const heardName = nameMatch[1]!;
    return {
      reply: `Nice to meet you, ${heardName}! Thanks for introducing yourself. What do you enjoy doing in your free time?`,
      vocab: [
        {
          term: "nice to meet you",
          definition: "A warm, natural greeting when meeting someone for the first time.",
          exampleSentence: `Nice to meet you, ${heardName}!`,
          explanationNote: "ለመጀመሪያ ጊዜ ሰው ስናገኝ የሚነገር ሞቅ ያለ ሰላምታ።",
        },
      ],
    };
  }

  if (/\b(how are you|how's it going|how are things|what about you)\b/.test(lower)) {
    return {
      reply:
        "I am doing great, thank you for asking! It is always nice to chat with you. How is your day going so far?",
      vocab: [
        {
          term: "doing great",
          definition: "A friendly, natural way to say you feel very well.",
          exampleSentence: "I am doing great today, thanks for asking!",
          explanationNote: "ደህና መሆንዎን በተፈጥሯዊ መንገድ ለመግለጽ።",
        },
      ],
    };
  }

  if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b(?:\s+(?:there|again|friend|everyone|selam|daniel|hana|noah))?[!.,\s]*$/.test(lower)) {
    return {
      reply:
        "Hey there! Good to hear from you. How are you feeling today, and what would you like to talk about?",
      vocab: [
        {
          term: "good to hear from you",
          definition: "A friendly phrase showing you are happy someone greeted you.",
          exampleSentence: "Hey! Good to hear from you today.",
          explanationNote: "ሰው ሲያናግረን ደስታችንን ለመግለጽ።",
        },
      ],
    };
  }

  if (/\b(thank you|thanks|appreciate it)\b/.test(lower) && trimmed.split(/\s+/).length <= 6) {
    return {
      reply: "You are very welcome! Is there anything else you would like to talk about or ask?",
      vocab: [
        {
          term: "you are very welcome",
          definition: "A polite, warm reply after someone thanks you.",
          exampleSentence: "You are very welcome! Happy to help anytime.",
          explanationNote: "አመሰግናለሁ ሲባል የሚሰጥ ጨዋ መልስ።",
        },
      ],
    };
  }

  if (/\b(bye|goodbye|see you|have to go)\b/.test(lower)) {
    return {
      reply:
        "It was lovely talking with you today! Whenever you are ready, press End session to see your reflection. Take care!",
      vocab: [
        {
          term: "take care",
          definition: "A warm, friendly way to say goodbye.",
          exampleSentence: "It was great chatting. Take care!",
          explanationNote: "በሰላም ሁን/ሁኚ ለማለት የሚጠቅም አገላለጽ።",
        },
      ],
    };
  }

  if (/\b(i feel|i am feeling|i'm feeling)\s+([a-z]+)/.test(lower)) {
    const feeling = lower.match(/\b(?:i feel|i am feeling|i'm feeling)\s+([a-z]+)/)?.[1] ?? "that way";
    return {
      reply: `Thank you for sharing that you feel ${feeling}. It helps to talk about it. What made you feel ${feeling} today?`,
      vocab: [
        {
          term: "thanks for sharing",
          definition: "A supportive phrase when someone opens up about how they feel.",
          exampleSentence: "Thanks for sharing how your day really went.",
          explanationNote: "አንድ ሰው ስሜቱን ሲገልጽ በአክብሮት ለመመለስ።",
        },
      ],
    };
  }

  if (/\b(i like|i love|i enjoy)\s+([^.!?]+)/i.test(trimmed)) {
    const topic = trimmed.match(/\b(?:i like|i love|i enjoy)\s+([^.!?]+)/i)?.[1]?.trim() ?? "that";
    return {
      reply: `That sounds really nice! ${topic.charAt(0).toUpperCase() + topic.slice(1)} is a great thing to enjoy. What do you like most about it?`,
      vocab: [
        {
          term: "really enjoy",
          definition: "To like doing something a lot.",
          exampleSentence: `I really enjoy ${topic}.`,
          explanationNote: "አንድን ነገር በጣም መውደድን ለመግለጽ።",
        },
      ],
    };
  }

  if (/\b(i live in|i am from|i'm from)\s+([^.!?]+)/i.test(trimmed)) {
    const place = trimmed.match(/\b(?:i live in|i am from|i'm from)\s+([^.!?]+)/i)?.[1]?.trim() ?? "there";
    return {
      reply: `${place} sounds like an interesting place! What is your favorite thing about living in or coming from ${place}?`,
      vocab: [
        {
          term: "favorite thing about",
          definition: "The part of a place or activity you like the most.",
          exampleSentence: `My favorite thing about ${place} is the friendly people.`,
          explanationNote: "ስለ አንድ ቦታ በጣም የሚወዱትን ነገር ለመግለጽ።",
        },
      ],
    };
  }

  if (/\b(i study|i am studying|i'm studying|i work as|i work in)\s+([^.!?]+)/i.test(trimmed)) {
    const field = trimmed.match(/\b(?:i study|i am studying|i'm studying|i work as|i work in)\s+([^.!?]+)/i)?.[1]?.trim() ?? "that field";
    return {
      reply: `That sounds great! How did you first get interested in ${field}?`,
      vocab: [
        {
          term: "get interested in",
          definition: "To start caring about or enjoying a subject or hobby.",
          exampleSentence: `I got interested in ${field} a few years ago.`,
          explanationNote: "ለአንድ ትምህርት ወይም ስራ ፍላጎት ማሳደርን ለመግለጽ።",
        },
      ],
    };
  }

  if (lowerScenario.includes("interview")) {
    const prompts = [
      "Thank you for sharing that clearly. What is one project or responsibility you felt proud of recently?",
      "That sounds like valuable experience. How do you usually handle a challenge when working with a team or under a deadline?",
      "I appreciate how thoughtfully you explained that. What motivates you most about this kind of role?",
    ];
    return {
      reply: prompts[turnCount % prompts.length] ?? prompts[0]!,
      vocab: [
        {
          term: "key strength",
          definition: "An ability or skill that you do particularly well.",
          exampleSentence: "One of my key strengths is staying calm when solving problems.",
          explanationNote: "በስራ ቃለ መጠይቅ ወቅት ጠንካራ ጎንዎን ለመግለጽ የሚጠቅም ሀረግ።",
        },
      ],
    };
  }

  if (lowerScenario.includes("restaurant") || lowerScenario.includes("food")) {
    const prompts = [
      "Of course! Would you like something warm to drink with your meal, or would you prefer still water?",
      "Great choice. Would you like that mild or a little spicy, and do you have any food preferences I should note?",
      "Certainly—I can bring that right away. Is there anything else you would like to ask about our menu?",
    ];
    return {
      reply: prompts[turnCount % prompts.length] ?? prompts[0]!,
      vocab: [
        {
          term: "Could I have...",
          definition: "A polite, natural way to order food or ask for something.",
          exampleSentence: "Could I have a glass of water, please?",
          explanationNote: "በትህትና ምግብ ወይም መጠጥ ለማዘዝ የሚያገለግል አገላለጽ።",
        },
      ],
    };
  }

  if (lowerScenario.includes("university") || lowerScenario.includes("scholarship")) {
    const prompts = [
      "That is a thoughtful perspective. Could you share one specific example from your community or studies that supports your point?",
      "You explained your idea very clearly. How does your academic background connect to the goals you want to pursue next?",
      "Thank you for expanding on that. If someone asks how your work will create impact back home, how would you summarize it in two sentences?",
    ];
    return {
      reply: prompts[turnCount % prompts.length] ?? prompts[0]!,
      vocab: [
        {
          term: "in my perspective",
          definition: "A calm, polite way to introduce your viewpoint in a discussion.",
          exampleSentence: "In my perspective, accessible mentoring helps more students succeed.",
          explanationNote: "በትምህርት ወይም በውይይት ወቅት ሀሳብዎን በተረጋጋ ሁኔታ ለማቅረብ።",
        },
      ],
    };
  }

  if (lowerScenario.includes("directions")) {
    const prompts = [
      "Sure! Walk straight ahead for two blocks, turn left at the corner pharmacy, and you will see it across the street. Would you like to repeat the route back so we can check it together?",
      "No problem at all—it is about a five-minute walk. Just keep the park on your right side. What landmark are you near right now?",
      "You've got it! Let me know if you'd like to practise asking for a bus or train ticket next.",
    ];
    return {
      reply: prompts[turnCount % prompts.length] ?? prompts[0]!,
      vocab: [
        {
          term: "within walking distance",
          definition: "Close enough to reach comfortably on foot.",
          exampleSentence: "The university library is within walking distance from the station.",
          explanationNote: "በእግር መድረስ የሚቻል ቅርብ ርቀትን ለመግለጽ።",
        },
      ],
    };
  }

  if (lowerScenario.includes("colleague")) {
    const prompts = [
      "Thanks for the update! Is there anything blocking your progress today, or do you need input from anyone else on the team?",
      "That makes complete sense. Should we set aside fifteen minutes tomorrow morning to review the draft together?",
      "Sounds like a solid plan. How are things feeling with the timeline for this week?",
    ];
    return {
      reply: prompts[turnCount % prompts.length] ?? prompts[0]!,
      vocab: [
        {
          term: "on track",
          definition: "Making steady progress and likely to finish on schedule.",
          exampleSentence: "Everything is on track for Friday's team review.",
          explanationNote: "ስራው በታቀደለት ሰዓት እየሄደ መሆኑን ለመግለጽ።",
        },
      ],
    };
  }

  if (hasQuestion) {
    return {
      reply:
        "That is a great question! Speaking comfortably starts with short, honest sentences rather than trying to sound textbook-perfect. What is a topic from your daily life you enjoy talking about?",
      vocab: [
        {
          term: "at my own pace",
          definition: "At a speed that feels comfortable and natural for you.",
          exampleSentence: "I like practising English at my own pace.",
          explanationNote: "ያለ ጭንቀት በራስ ፍጥነት መማርን ለመግለጽ።",
        },
      ],
    };
  }

  const defaultPrompts = [
    "It is lovely hearing from you! You expressed that very clearly. What made that part of your day or experience stand out to you?",
    "Thank you for sharing that with me. Tell me a little more—what do you usually enjoy doing when you have free time?",
    "You are doing great keeping the conversation going! How would you describe your main goal for practising English this month?",
  ];

  return {
    reply: defaultPrompts[turnCount % defaultPrompts.length] ?? defaultPrompts[0]!,
    vocab: [
      {
        term: "stand out",
        definition: "To be especially noticeable or memorable.",
        exampleSentence: "One moment from today really stood out to me.",
        explanationNote: "የሚታወስ ወይም ልዩ የሆነ ነገርን ለመግለጽ።",
      },
    ],
  };
}

/**
 * Local built-in guided practice provider used when no external AI endpoint or
 * local Ollama server is configured. Always discloses its mode transparently.
 */
export class DemoLocalProvider implements AiConversationProvider {
  readonly id = "demo-local";
  readonly displayName = "Lingora Guided Practice Engine";
  readonly modelName = "lingora-guided-v1";

  async generateTutorReply(input: TutorReplyInput): Promise<TutorReplyOutput> {
    if (isInterviewScenario(input.scenarioSlug, input.scenarioTitle)) {
      return generateLocalInterviewReply(input);
    }

    const turnCount = input.history.filter((m) => m.role === "user").length;
    const fix = detectCommonGentleFix(input.latestUserMessage);
    const { reply, vocab } = pickScenarioFollowUp(
      input.scenarioTitle,
      turnCount,
      input.latestUserMessage
    );

    const wantsAmharic = input.explanationLanguageCode === "am";
    let explanationNote: string | null = wantsAmharic
      ? fix.explanationAm
      : fix.explanationEn;

    if (input.requestExplanation && !explanationNote) {
      explanationNote = wantsAmharic
        ? "መልስዎ ግልጽ እና ተፈጥሯዊ ነው። አጭር እና ቀላል ዓረፍተ ነገሮችን መጠቀም በራስ መተማመንን ይጨምራል።"
        : "Your message communicates your idea clearly. Using calm, direct sentences is a great way to build natural fluency.";
    }

    const personalizedPrefix =
      turnCount === 0 && input.learnerName
        ? `Thanks for jumping in, ${input.learnerName}. `
        : "";

    return {
      reply: `${personalizedPrefix}${reply}`,
      gentleCorrection: fix.correction,
      explanationNote,
      suggestedFollowUpVocab: vocab,
      providerId: this.id,
      modelName: this.modelName,
    };
  }

  async generateSessionFeedback(
    input: SessionFeedbackInput
  ): Promise<SessionFeedbackOutput> {
    if (isInterviewScenario(input.scenarioSlug, input.scenarioTitle)) {
      return generateLocalInterviewFeedback(input);
    }

    const userMessages = input.history.filter((m) => m.role === "user");
    const totalWords = userMessages.reduce(
      (sum, msg) => sum + msg.content.trim().split(/\s+/).filter(Boolean).length,
      0
    );

    const mistakes: MistakeFeedback[] = [];
    for (const msg of userMessages) {
      const fix = detectCommonGentleFix(msg.content);
      if (fix.correction) {
        mistakes.push({
          original: msg.content,
          gentleNote: fix.correction,
          explanation:
            input.explanationLanguageCode === "am"
              ? fix.explanationAm ?? fix.explanationEn ?? ""
              : fix.explanationEn ?? "",
        });
      }
    }

    const whatWentWell: string[] = [
      `You stayed engaged across ${userMessages.length} ${userMessages.length === 1 ? "turn" : "turns"} and expressed ${totalWords} words in ${input.scenarioTitle}.`,
      "You communicated your main ideas directly without letting hesitation stop you.",
    ];

    if (userMessages.some((m) => m.content.includes("?"))) {
      whatWentWell.push("You asked a question to keep the conversation interactive.");
    }

    const betterExpressions: BetterExpression[] = [
      {
        context: "Buying a moment to think calmly",
        naturalPhrase: "That's a great question—let me think for a second.",
        whyItHelps: "Gives you natural breathing room without feeling rushed.",
      },
      {
        context: "Asking someone to clarify kindly",
        naturalPhrase: "Could you share a bit more about what you mean?",
        whyItHelps: "Sounds polite and confident in interviews, classes, and meetings.",
      },
    ];

    const newVocabulary: SuggestedVocabularyItem[] = [
      {
        term: "build momentum",
        definition: "To gain confidence and steady progress step by step.",
        exampleSentence: "Practising ten minutes a day helps me build momentum.",
        explanationNote:
          input.explanationLanguageCode === "am"
            ? "ቀስ በቀስ በራስ መተማመንን እና እድገትን ማጠናከር።"
            : "Useful when describing steady learning or work progress.",
      },
      {
        term: "follow up",
        definition: "To continue a topic or ask a related question after an answer.",
        exampleSentence: "Let me follow up on what you mentioned earlier.",
        explanationNote:
          input.explanationLanguageCode === "am"
            ? "ቀደም ብሎ የተነሳ ሀሳብን መከታተል ወይም ተጨማሪ ጥያቄ መጠየቅ።"
            : "Very common in workplace calls and interviews.",
      },
    ];

    return {
      whatWentWell,
      importantMistakes: mistakes.slice(0, 3),
      betterExpressions,
      newVocabulary,
      grammarSuggestions: [
        "Keep connecting short sentences with clear linkers like 'because', 'so', and 'for example'.",
        "When talking about ongoing habits or study, present simple ('I practise every morning') works naturally.",
      ],
      recommendedNextActivity:
        "Try another 8-minute session in Everyday Conversations or repeat this scenario using one of your newly saved phrases.",
      encouragementSummary: `Well done, ${input.learnerName}. Every time you put your thoughts into words, speaking gets a little lighter and more natural.`,
      estimatedLevelSnapshot: input.proficiencyLevel,
      providerId: this.id,
    };
  }
}
