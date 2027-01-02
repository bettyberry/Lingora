import { z } from "zod";

export const proficiencyLevelSchema = z.enum([
  "beginner",
  "elementary",
  "intermediate",
  "upper_intermediate",
  "advanced",
]);

export const learningGoalSchema = z.enum([
  "job_interviews",
  "university_academic",
  "scholarships",
  "remote_work",
  "professional_meetings",
  "everyday_communication",
  "international_travel",
]);

export const learningStyleSchema = z.enum([
  "gentle_conversation",
  "structured_practice",
  "goal_focused",
]);

export const signInSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const signUpSchema = z.object({
  preferredName: z
    .string()
    .trim()
    .min(2, "Please share a preferred name (at least 2 characters).")
    .max(60, "Preferred name must be 60 characters or less."),
  email: z.string().trim().email("Please enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
});

export const resetPasswordRequestSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

export const updatePasswordSchema = z.object({
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
});

export const onboardingSchema = z.object({
  preferredName: z
    .string()
    .trim()
    .min(2, "Please enter the name you would like us to use.")
    .max(60, "Name must be 60 characters or fewer."),
  explanationLanguageCode: z.enum(["am", "en"]),
  targetLanguageCode: z.enum(["en"]),
  proficiencyLevel: proficiencyLevelSchema,
  learningGoals: z
    .array(learningGoalSchema)
    .min(1, "Choose at least one goal so we can tailor your practice.")
    .max(7),
  learningStyle: learningStyleSchema,
  aiDisclosureAccepted: z.literal(true, {
    errorMap: () => ({
      message: "Please confirm you understand how Lingora processes AI conversations.",
    }),
  }),
});

export const createConversationSchema = z.object({
  scenarioSlug: z.string().trim().min(1).max(100),
  difficultyLevel: proficiencyLevelSchema.optional(),
  explanationLanguageCode: z.enum(["am", "en"]).optional(),
  personaSlug: z.string().trim().min(1).max(100).optional(),
});

export const updateConversationSchema = z.object({
  difficultyLevel: proficiencyLevelSchema.optional(),
  personaSlug: z.string().trim().min(1).max(100).optional(),
});

export const sendMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Write a short reply before sending.")
    .max(2000, "Please keep each message under 2,000 characters."),
  requestExplanation: z.boolean().optional().default(false),
  modality: z.enum(["text", "voice"]).optional().default("text"),
});

export const endConversationSchema = z.object({
  durationSeconds: z.number().int().min(0).max(14400).optional(),
});

export const saveVocabularySchema = z.object({
  term: z.string().trim().min(1).max(120),
  partOfSpeech: z.string().trim().max(40).nullable().optional(),
  definition: z.string().trim().min(1).max(600),
  exampleSentence: z.string().trim().min(1).max(600),
  explanationLanguageCode: z.string().trim().max(10).nullable().optional(),
  explanationTranslation: z.string().trim().max(400).nullable().optional(),
  languageCode: z.string().trim().min(2).max(10).default("en"),
  sourceConversationId: z.string().uuid().nullable().optional(),
  personalNote: z.string().trim().max(400).nullable().optional(),
});

export const updateVocabularyStatusSchema = z.object({
  status: z.enum(["saved", "reviewing", "learned"]),
  personalNote: z.string().trim().max(400).nullable().optional(),
});

export const privacySettingsSchema = z.object({
  transcriptRetentionDays: z.union([
    z.literal(7),
    z.literal(30),
    z.literal(90),
    z.literal(365),
  ]),
  preferredName: z.string().trim().min(2).max(60).optional(),
  explanationLanguageCode: z.enum(["am", "en"]).optional(),
  proficiencyLevel: proficiencyLevelSchema.optional(),
  learningStyle: learningStyleSchema.optional(),
  learningGoals: z.array(learningGoalSchema).min(1).max(7).optional(),
});

export const confidenceCheckInSchema = z.object({
  score: z.number().int().min(1).max(5),
  note: z.string().trim().max(300).optional(),
});

export const dailyGoalMinutesSchema = z.union([
  z.literal(5),
  z.literal(10),
  z.literal(15),
  z.literal(20),
  z.literal(30),
]);

export const localProfilePrefsSchema = z.object({
  dailyGoalMinutes: dailyGoalMinutesSchema.default(10),
  notificationsEnabled: z.boolean().default(true),
  soundEffectsEnabled: z.boolean().default(true),
  voicePracticeEnabled: z.boolean().default(true),
  avatarDataUrl: z
    .string()
    .refine(
      (val) =>
        val.startsWith("data:image/") ||
        val.startsWith("/") ||
        val.startsWith("https://"),
      "Avatar must be a valid image URL or data URI."
    )
    .nullable()
    .default(null),
});

export const favoriteScenariosSchema = z.array(z.string().trim().min(1).max(100));

export const adminUserActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("suspend"),
    reason: z.string().trim().max(240).optional(),
  }),
  z.object({
    action: z.literal("unsuspend"),
  }),
  z.object({
    action: z.literal("set_role"),
    role: z.enum(["admin", "learner"]),
  }),
  z.object({
    action: z.literal("update_level"),
    proficiencyLevel: proficiencyLevelSchema,
  }),
  z.object({
    action: z.literal("clear_history"),
  }),
]);

export type OnboardingInput = z.infer<typeof onboardingSchema>;
export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type SaveVocabularyInput = z.infer<typeof saveVocabularySchema>;
export type PrivacySettingsInput = z.infer<typeof privacySettingsSchema>;
export type LocalProfilePrefsInput = z.infer<typeof localProfilePrefsSchema>;
export type AdminUserActionInput = z.infer<typeof adminUserActionSchema>;
