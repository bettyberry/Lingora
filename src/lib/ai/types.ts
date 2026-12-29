import type {
  InterviewAssessment,
  InterviewCoaching,
} from "@/lib/ai/interview";
import type {
  BetterExpression,
  LearningGoal,
  LearningStyle,
  MistakeFeedback,
  ProficiencyLevel,
  SuggestedVocabularyItem,
} from "@/types/domain";

export interface ConversationTurn {
  role: "user" | "assistant";
  content: string;
}

export interface TutorReplyInput {
  learnerName: string;
  targetLanguageCode: string;
  explanationLanguageCode: string;
  proficiencyLevel: ProficiencyLevel;
  learningGoals: LearningGoal[];
  learningStyle: LearningStyle;
  scenarioSlug?: string;
  scenarioTitle: string;
  scenarioInstructions: string;
  personaName: string;
  personaTone: string;
  history: ConversationTurn[];
  latestUserMessage: string;
  requestExplanation?: boolean;
}

export interface TutorReplyOutput {
  reply: string;
  gentleCorrection: string | null;
  explanationNote: string | null;
  suggestedFollowUpVocab: SuggestedVocabularyItem[];
  interviewCoaching?: InterviewCoaching | null;
  providerId: string;
  modelName: string;
}

export interface SessionFeedbackInput {
  learnerName: string;
  targetLanguageCode: string;
  explanationLanguageCode: string;
  proficiencyLevel: ProficiencyLevel;
  scenarioSlug?: string;
  scenarioTitle: string;
  history: ConversationTurn[];
}

export interface SessionFeedbackOutput {
  whatWentWell: string[];
  importantMistakes: MistakeFeedback[];
  betterExpressions: BetterExpression[];
  newVocabulary: SuggestedVocabularyItem[];
  grammarSuggestions: string[];
  recommendedNextActivity: string;
  encouragementSummary: string;
  estimatedLevelSnapshot: ProficiencyLevel;
  interviewAssessment?: InterviewAssessment | null;
  providerId: string;
}

export interface AiConversationProvider {
  readonly id: string;
  readonly displayName: string;
  readonly modelName: string;
  generateTutorReply(input: TutorReplyInput): Promise<TutorReplyOutput>;
  generateSessionFeedback(
    input: SessionFeedbackInput
  ): Promise<SessionFeedbackOutput>;
}

/**
 * Future Phase 4: Speech-to-Text provider contract (e.g. Whisper / faster-whisper).
 * Kept strictly behind capability checks; microphone permission is never
 * requested until a real STT pipeline is active and user initiates voice mode.
 */
export interface VoiceSpeechToTextProvider {
  readonly id: string;
  readonly isConfigured: boolean;
  transcribeAudio(params: {
    audioBytes: ArrayBuffer;
    mimeType: string;
    languageCode: string;
  }): Promise<{ text: string; confidence?: number }>;
}

/**
 * Future Phase 4: Text-to-Speech provider contract (e.g. Kokoro TTS).
 */
export interface VoiceTextToSpeechProvider {
  readonly id: string;
  readonly isConfigured: boolean;
  synthesizeSpeech(params: {
    text: string;
    languageCode: string;
    speed?: number;
  }): Promise<{ audioBytes: ArrayBuffer; mimeType: string }>;
}

/**
 * Future Phase 5: AI Avatar state machine contract.
 */
export type AvatarVisualState = "idle" | "listening" | "speaking" | "thinking";

export interface AvatarCapabilityDescriptor {
  isEnabled: boolean;
  supportedStates: AvatarVisualState[];
  supportsLipSync: boolean;
}
