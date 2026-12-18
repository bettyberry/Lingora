export type ProficiencyLevel =
  | "beginner"
  | "elementary"
  | "intermediate"
  | "upper_intermediate"
  | "advanced";

export type LearningStyle =
  | "gentle_conversation"
  | "structured_practice"
  | "goal_focused";

export type LearningGoal =
  | "job_interviews"
  | "university_academic"
  | "scholarships"
  | "remote_work"
  | "professional_meetings"
  | "everyday_communication"
  | "international_travel";

export type ConversationStatus = "active" | "completed" | "archived";
export type ConversationMode = "text" | "voice" | "video";
export type MessageRole = "user" | "assistant" | "system";
export type MessageModality = "text" | "voice";
export type VocabularyStatus = "saved" | "reviewing" | "learned";

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  scriptDirection: "ltr" | "rtl";
  isLearningEnabled: boolean;
  isExplanationEnabled: boolean;
  sortOrder: number;
}

export interface UserProfile {
  id: string;
  preferredName: string | null;
  onboardingCompleted: boolean;
  transcriptRetentionDays: 7 | 30 | 90 | 365;
  aiDisclosureAcceptedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LearningPreferences {
  id: string;
  userId: string;
  explanationLanguageCode: string;
  targetLanguageCode: string;
  proficiencyLevel: ProficiencyLevel;
  estimatedLevel: ProficiencyLevel;
  learningGoals: LearningGoal[];
  learningStyle: LearningStyle;
  createdAt: string;
  updatedAt: string;
}

export interface AiPersona {
  id: string;
  slug: string;
  name: string;
  gender: "girl" | "boy";
  avatarUrl: string;
  roleTitle: string;
  tone: string;
  bio: string;
  systemPromptTemplate: string;
}

export interface Scenario {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: "everyday" | "career" | "academic" | "travel";
  targetLanguageCode: string;
  recommendedLevel: ProficiencyLevel;
  personaId: string | null;
  persona?: AiPersona | null;
  openingPrompt: string;
  suggestedStarters: string[];
  learningObjectives?: string[];
  contextInstructions: string;
  estimatedMinutes: number;
  sortOrder: number;
}

export interface ConfidenceCheckIn {
  score: number;
  note?: string;
  recordedAt: string;
}

export interface Conversation {
  id: string;
  userId: string;
  scenarioId: string | null;
  personaId: string | null;
  targetLanguageCode: string;
  explanationLanguageCode: string;
  difficultyLevel: ProficiencyLevel;
  title: string;
  status: ConversationStatus;
  durationSeconds: number;
  messageCount: number;
  aiProviderUsed: string | null;
  startedAt: string;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
  scenario?: Scenario | null;
  persona?: AiPersona | null;
}

export interface Message {
  id: string;
  conversationId: string;
  userId: string;
  role: MessageRole;
  content: string;
  explanationNote: string | null;
  gentleCorrection: string | null;
  modality: MessageModality;
  audioUrl: string | null;
  createdAt: string;
}

export interface MistakeFeedback {
  original: string;
  gentleNote: string;
  explanation: string;
}

export interface BetterExpression {
  context: string;
  naturalPhrase: string;
  whyItHelps: string;
}

export interface SuggestedVocabularyItem {
  term: string;
  definition: string;
  exampleSentence: string;
  explanationNote: string;
}

export interface Assessment {
  id: string;
  conversationId: string;
  userId: string;
  whatWentWell: string[];
  importantMistakes: MistakeFeedback[];
  betterExpressions: BetterExpression[];
  newVocabulary: SuggestedVocabularyItem[];
  grammarSuggestions: string[];
  recommendedNextActivity: string;
  encouragementSummary: string;
  estimatedLevelSnapshot: ProficiencyLevel | null;
  createdAt: string;
}

export interface VocabularyItem {
  id: string;
  languageCode: string;
  term: string;
  partOfSpeech: string | null;
  definition: string;
  exampleSentence: string;
  explanationLanguageCode: string | null;
  explanationTranslation: string | null;
  createdAt: string;
}

export interface UserVocabularyEntry {
  id: string;
  userId: string;
  vocabularyId: string;
  sourceConversationId: string | null;
  status: VocabularyStatus;
  personalNote: string | null;
  reviewCount: number;
  lastReviewedAt: string | null;
  learnedAt: string | null;
  createdAt: string;
  updatedAt: string;
  vocabulary: VocabularyItem;
}

export interface DailyProgress {
  id: string;
  userId: string;
  practiceDate: string;
  sessionsCompleted: number;
  practiceSeconds: number;
  messagesSent: number;
  wordsSaved: number;
  wordsLearned: number;
}
