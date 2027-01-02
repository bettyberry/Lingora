import { beforeEach, describe, expect, it } from "vitest";
import { buildTutorSystemPrompt } from "@/lib/ai/prompts";
import { DemoLocalProvider } from "@/lib/ai/providers/demo-local";
import { extractJsonObject } from "@/lib/ai/providers/ollama";
import {
  DEFAULT_SCENARIOS,
  SUPPORTED_LANGUAGES,
} from "@/lib/constants/catalog";
import { checkRateLimit, resetRateLimitsForTest } from "@/lib/security/rate-limit";
import {
  confidenceCheckInSchema,
  favoriteScenariosSchema,
  localProfilePrefsSchema,
  onboardingSchema,
  privacySettingsSchema,
  saveVocabularySchema,
  sendMessageSchema,
} from "@/lib/validation/schemas";

describe("Lingora validation schemas", () => {
  it("validates onboarding input with Amharic explanation and goals", () => {
    const result = onboardingSchema.safeParse({
      preferredName: "Selamawit",
      explanationLanguageCode: "am",
      targetLanguageCode: "en",
      proficiencyLevel: "elementary",
      learningGoals: ["job_interviews", "scholarships"],
      learningStyle: "gentle_conversation",
      aiDisclosureAccepted: true,
    });
    expect(result.success).toBe(true);
  });

  it("rejects onboarding if AI disclosure is not accepted", () => {
    const result = onboardingSchema.safeParse({
      preferredName: "Dawit",
      explanationLanguageCode: "en",
      targetLanguageCode: "en",
      proficiencyLevel: "beginner",
      learningGoals: ["everyday_communication"],
      learningStyle: "gentle_conversation",
      aiDisclosureAccepted: false,
    });
    expect(result.success).toBe(false);
  });

  it("rejects empty messages and accepts valid learner replies", () => {
    expect(sendMessageSchema.safeParse({ content: "   " }).success).toBe(false);
    expect(
      sendMessageSchema.safeParse({
        content: "Hello, I want to practise introducing myself.",
        requestExplanation: true,
      }).success
    ).toBe(true);
  });

  it("validates vocabulary saving and retention options", () => {
    expect(
      saveVocabularySchema.safeParse({
        term: "build momentum",
        definition: "To gain confidence step by step",
        exampleSentence: "Practising every day helps me build momentum.",
      }).success
    ).toBe(true);

    expect(
      privacySettingsSchema.safeParse({ transcriptRetentionDays: 90 }).success
    ).toBe(true);
    expect(
      privacySettingsSchema.safeParse({ transcriptRetentionDays: 999 }).success
    ).toBe(false);
  });

  it("validates confidence check-ins, local profile preferences, and favorite scenarios", () => {
    expect(confidenceCheckInSchema.safeParse({ score: 4, note: "Felt calm" }).success).toBe(true);
    expect(confidenceCheckInSchema.safeParse({ score: 6 }).success).toBe(false);

    expect(
      localProfilePrefsSchema.safeParse({
        dailyGoalMinutes: 15,
        notificationsEnabled: true,
        soundEffectsEnabled: false,
        voicePracticeEnabled: true,
        avatarDataUrl: "/images/avatars/profile-default.jpg",
      }).success
    ).toBe(true);
    expect(
      localProfilePrefsSchema.safeParse({ dailyGoalMinutes: 999 }).success
    ).toBe(false);
    expect(
      localProfilePrefsSchema.safeParse({ avatarDataUrl: "javascript:alert(1)" }).success
    ).toBe(false);

    expect(
      favoriteScenariosSchema.safeParse(["ordering-food-restaurant", "job-interview-practice"]).success
    ).toBe(true);
    expect(favoriteScenariosSchema.safeParse(["", "valid"]).success).toBe(false);
  });
});

describe("Lingora AI abstraction & prompts", () => {
  it("builds a supportive Lingora tutor prompt adapted to level and explanation language", () => {
    const prompt = buildTutorSystemPrompt({
      learnerName: "Abebe",
      targetLanguageCode: "en",
      explanationLanguageCode: "am",
      proficiencyLevel: "beginner",
      learningGoals: ["job_interviews"],
      learningStyle: "gentle_conversation",
      scenarioTitle: "Job Interview Practice",
      scenarioInstructions: "Ask one clear question at a time.",
      personaName: "Daniel",
      personaTone: "Supportive, clear, professional",
      history: [],
      latestUserMessage: "Hello",
      requestExplanation: true,
    });

    expect(prompt).toContain("Lingora");
    expect(prompt).toContain("Amharic");
    expect(prompt).toContain("Beginner");
    expect(prompt).toContain("Never judge");
  });

  it("extracts JSON cleanly from fenced LLM responses", () => {
    const parsed = extractJsonObject(
      '```json\n{"reply":"Hello!","gentleCorrection":null}\n```'
    ) as { reply: string };
    expect(parsed.reply).toBe("Hello!");
  });

  it("generates gentle replies and Amharic explanation notes in DemoLocalProvider", async () => {
    const provider = new DemoLocalProvider();
    const reply = await provider.generateTutorReply({
      learnerName: "Hanna",
      targetLanguageCode: "en",
      explanationLanguageCode: "am",
      proficiencyLevel: "elementary",
      learningGoals: ["everyday_communication"],
      learningStyle: "gentle_conversation",
      scenarioTitle: "Everyday Conversations",
      scenarioInstructions: "Chat warmly.",
      personaName: "Selam",
      personaTone: "Warm",
      history: [],
      latestUserMessage: "I am agree with your idea.",
      requestExplanation: true,
    });

    expect(reply.gentleCorrection).toContain("I agree");
    expect(reply.explanationNote).toContain("agree");
    expect(reply.reply.length).toBeGreaterThan(10);
  });

  it("generates supportive end-of-session feedback without discouraging labels", async () => {
    const provider = new DemoLocalProvider();
    const feedback = await provider.generateSessionFeedback({
      learnerName: "Hanna",
      targetLanguageCode: "en",
      explanationLanguageCode: "en",
      proficiencyLevel: "elementary",
      scenarioTitle: "Job Interview Practice",
      history: [
        { role: "assistant", content: "Could you tell me about yourself?" },
        { role: "user", content: "I studied computer science and like building apps." },
      ],
    });

    expect(feedback.whatWentWell.length).toBeGreaterThan(0);
    expect(feedback.betterExpressions.length).toBeGreaterThan(0);
    expect(feedback.newVocabulary.length).toBeGreaterThan(0);
    expect(feedback.encouragementSummary).not.toMatch(/failed|poor english/i);
  });
});

describe("Lingora catalog & rate limiter", () => {
  beforeEach(() => {
    resetRateLimitsForTest();
  });

  it("includes all 7 core scenarios and initial Amharic/English explanation support", () => {
    expect(DEFAULT_SCENARIOS.length).toBe(7);
    const en = SUPPORTED_LANGUAGES.find((l) => l.code === "en");
    const am = SUPPORTED_LANGUAGES.find((l) => l.code === "am");
    expect(en?.isLearningEnabled).toBe(true);
    expect(am?.isExplanationEnabled).toBe(true);
  });

  it("enforces rate limit window per key", () => {
    expect(checkRateLimit("user-1", 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit("user-1", 2, 10_000).allowed).toBe(true);
    const blocked = checkRateLimit("user-1", 2, 10_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });
});
