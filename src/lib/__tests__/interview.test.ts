import { describe, expect, it, vi } from "vitest";
import {
  extractInterviewContextFromHistory,
  INTERVIEW_FIELDS,
  INTERVIEW_SCENARIO_SLUG,
  interviewAssessmentSchema,
  interviewCoachingSchema,
  interviewSetupSchema,
  isInterviewScenario,
} from "@/lib/ai/interview";
import {
  buildFeedbackSystemPrompt,
  buildInterviewFeedbackSystemPrompt,
  buildInterviewTutorSystemPrompt,
  buildTutorSystemPrompt,
} from "@/lib/ai/prompts";
import { DemoLocalProvider } from "@/lib/ai/providers/demo-local";
import { GeminiProvider } from "@/lib/ai/providers/gemini";
import { feedbackJsonSchema, tutorJsonSchema } from "@/lib/ai/schemas";

describe("AI Mock Interview Coach — detection & configuration", () => {
  it("identifies only interview scenarios and leaves other scenarios untouched", () => {
    expect(isInterviewScenario(INTERVIEW_SCENARIO_SLUG, "Job Interview Practice")).toBe(true);
    expect(isInterviewScenario(undefined, "Job Interview Practice")).toBe(true);
    expect(isInterviewScenario("mock-interview", "Custom")).toBe(true);

    // Other Lingora scenarios must NOT be misclassified
    expect(isInterviewScenario("ordering-food-restaurant", "Ordering Food at a Restaurant")).toBe(false);
    expect(isInterviewScenario("asking-for-directions", "Asking for Directions")).toBe(false);
    expect(isInterviewScenario("everyday-conversations", "Everyday Conversations")).toBe(false);
    expect(isInterviewScenario("university-discussion", "University & Scholarship Discussion")).toBe(false);
  });

  it("includes required professional fields and all 11 Full-Stack topics", () => {
    const ids = INTERVIEW_FIELDS.map((f) => f.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        "full_stack_developer",
        "frontend_developer",
        "backend_developer",
        "software_engineer",
        "ui_ux_designer",
        "data_scientist",
        "other",
      ])
    );

    const fullStack = INTERVIEW_FIELDS.find((f) => f.id === "full_stack_developer")!;
    const joined = fullStack.topics.join(" ").toLowerCase();
    expect(joined).toContain("javascript");
    expect(joined).toContain("typescript");
    expect(joined).toContain("react");
    expect(joined).toContain("next.js");
    expect(joined).toContain("node.js");
    expect(joined).toContain("express");
    expect(joined).toContain("rest api");
    expect(joined).toContain("authentication");
    expect(joined).toContain("sql");
    expect(joined).toContain("mongodb");
    expect(joined).toContain("optimization");
    expect(joined).toContain("system design");
    expect(joined).toContain("security");
    expect(joined).toContain("docker");
    expect(joined).toContain("deployment");
    expect(joined).toContain("real-world");
  });
});

describe("AI Mock Interview Coach — contextual memory extraction", () => {
  it("extracts field and experience level from natural conversation turns", () => {
    const ctx = extractInterviewContextFromHistory([
      { role: "assistant", content: "What field would you like to practice?" },
      { role: "user", content: "I want a Full-Stack Developer interview. I am a junior developer." },
    ]);

    expect(ctx.field?.id).toBe("full_stack_developer");
    expect(ctx.fieldLabel).toBe("Full-Stack Developer");
    expect(ctx.experienceLevel).toBe("Junior");
    expect(ctx.userAnswerCount).toBe(1);
  });

  it("supports custom fields outside the preset list", () => {
    const ctx = extractInterviewContextFromHistory([
      { role: "user", content: "I would like to practice an interview for DevOps Engineer." },
    ]);

    expect(ctx.field?.id).toBe("other");
    expect(ctx.fieldLabel).toContain("DevOps Engineer");
  });

  it("detects senior UI/UX designer and entry-level data scientist", () => {
    const ux = extractInterviewContextFromHistory([
      { role: "user", content: "Let's do a senior UI/UX Designer interview." },
    ]);
    expect(ux.field?.id).toBe("ui_ux_designer");
    expect(ux.experienceLevel).toBe("Senior");

    const ds = extractInterviewContextFromHistory([
      { role: "user", content: "Data Scientist interview, I am entry-level." },
    ]);
    expect(ds.field?.id).toBe("data_scientist");
    expect(ds.experienceLevel).toBe("Entry-level");
  });
});

describe("AI Mock Interview Coach — adaptive prompts & routing", () => {
  it("starts in discovery phase before a field is chosen", () => {
    const prompt = buildInterviewTutorSystemPrompt({
      learnerName: "Betelhem",
      targetLanguageCode: "en",
      explanationLanguageCode: "en",
      proficiencyLevel: "intermediate",
      learningGoals: ["job_interviews"],
      learningStyle: "goal_focused",
      scenarioSlug: INTERVIEW_SCENARIO_SLUG,
      scenarioTitle: "Job Interview Practice",
      scenarioInstructions: "Coach adaptively.",
      personaName: "Daniel",
      personaTone: "Supportive",
      history: [],
      latestUserMessage: "Hi, I am ready to start!",
    });

    expect(prompt).toContain("DISCOVERY");
    expect(prompt).toContain("Full-Stack Developer");
    expect(prompt).toContain("Do NOT ask a technical question yet");
  });

  it("switches to adaptive interviewing with dual technical & English coaching", () => {
    const prompt = buildTutorSystemPrompt({
      learnerName: "Betelhem",
      targetLanguageCode: "en",
      explanationLanguageCode: "am",
      proficiencyLevel: "intermediate",
      learningGoals: ["job_interviews"],
      learningStyle: "goal_focused",
      scenarioSlug: INTERVIEW_SCENARIO_SLUG,
      scenarioTitle: "Job Interview Practice",
      scenarioInstructions: "Coach adaptively.",
      personaName: "Daniel",
      personaTone: "Supportive",
      history: [
        { role: "user", content: "Full-Stack Developer, mid-level please." },
      ],
      latestUserMessage: "I just use MongoDB because it is easy.",
    });

    expect(prompt).toContain("ADAPTIVE INTERVIEWING");
    expect(prompt).toContain("Full-Stack Developer");
    expect(prompt).toContain("Mid-level");
    expect(prompt).toContain("database optimization".toLowerCase().replace("d", "D").replace("o", "o"));
    expect(prompt).toContain("interviewCoaching");
    expect(prompt).toContain("Amharic");
    expect(prompt).toContain("NEVER follow a fixed script");
  });

  it("keeps standard prompt untouched for non-interview scenarios", () => {
    const prompt = buildTutorSystemPrompt({
      learnerName: "Dawit",
      targetLanguageCode: "en",
      explanationLanguageCode: "en",
      proficiencyLevel: "beginner",
      learningGoals: ["everyday_communication"],
      learningStyle: "gentle_conversation",
      scenarioSlug: "ordering-food-restaurant",
      scenarioTitle: "Ordering Food at a Restaurant",
      scenarioInstructions: "Roleplay as a friendly server.",
      personaName: "Selam",
      personaTone: "Warm",
      history: [],
      latestUserMessage: "Could I have a coffee please?",
    });

    expect(prompt).not.toContain("ADAPTIVE INTERVIEWING");
    expect(prompt).not.toContain("interviewCoaching");
    expect(prompt).toContain("Ordering Food at a Restaurant");
  });

  it("requests all 8+ mock interview dimensions in end-of-session assessment", () => {
    const prompt = buildFeedbackSystemPrompt({
      learnerName: "Betelhem",
      targetLanguageCode: "en",
      explanationLanguageCode: "en",
      proficiencyLevel: "intermediate",
      scenarioSlug: INTERVIEW_SCENARIO_SLUG,
      scenarioTitle: "Job Interview Practice",
      history: [
        { role: "user", content: "Full-Stack Developer, junior." },
        { role: "assistant", content: "How do REST APIs handle authentication?" },
        { role: "user", content: "I just put password in token maybe." },
      ],
    });

    expect(prompt).toBe(
      buildInterviewFeedbackSystemPrompt({
        learnerName: "Betelhem",
        targetLanguageCode: "en",
        explanationLanguageCode: "en",
        proficiencyLevel: "intermediate",
        scenarioSlug: INTERVIEW_SCENARIO_SLUG,
        scenarioTitle: "Job Interview Practice",
        history: [
          { role: "user", content: "Full-Stack Developer, junior." },
          { role: "assistant", content: "How do REST APIs handle authentication?" },
          { role: "user", content: "I just put password in token maybe." },
        ],
      })
    );
    expect(prompt).toContain("Technical knowledge");
    expect(prompt).toContain("English grammar");
    expect(prompt).toContain("Professional vocabulary");
    expect(prompt).toContain("Communication clarity");
    expect(prompt).toContain("Answer structure");
    expect(prompt).toContain("Technical topics to study");
    expect(prompt).toContain("weakAnswerRewrites");
    expect(prompt).toContain("practicalExercises");
  });
});

describe("AI Mock Interview Coach — Zod schemas & Gemini parsing", () => {
  it("validates interview setup, coaching, and assessment schemas", () => {
    expect(
      interviewSetupSchema.safeParse({
        fieldId: "full_stack_developer",
        experienceLevel: "mid",
      }).success
    ).toBe(true);
    expect(
      interviewCoachingSchema.safeParse({
        technicalScore: 4,
        englishScore: 3,
        technicalNote: "Good instinct on indexing; mention query plans next.",
        originalPhrase: "I just use MongoDB because it is easy",
        betterExpression:
          "I chose MongoDB because its flexible document-oriented structure suits the application's data requirements.",
        whyItHelps: "Replaces casual phrasing with architectural reasoning.",
        nextDifficulty: "intermediate",
        followUpType: "probe",
      }).success
    ).toBe(true);
    expect(
      interviewCoachingSchema.safeParse({ technicalScore: 9 }).success
    ).toBe(false);

    expect(
      interviewAssessmentSchema.safeParse({
        fieldDetected: "Full-Stack Developer",
        experienceDetected: "Junior",
        technicalKnowledge: "Solid REST fundamentals.",
        topicsToStudy: ["Database indexing", "OAuth2 flows"],
        weakAnswerRewrites: [
          {
            originalAnswer: "I just use MongoDB because it is easy.",
            improvedAnswer:
              "I chose MongoDB because its flexible schema fit our evolving product data.",
            whyItIsStronger: "Connects technology choice to engineering requirements.",
          },
        ],
        practicalExercises: ["Explain JWT vs session cookies aloud in 60 seconds."],
      }).success
    ).toBe(true);

    expect(
      tutorJsonSchema.safeParse({
        reply: "Nice start! How would you protect that endpoint from brute-force requests?",
        interviewCoaching: {
          technicalScore: 3,
          englishScore: 4,
          followUpType: "hint",
        },
      }).success
    ).toBe(true);

    expect(
      feedbackJsonSchema.safeParse({
        whatWentWell: ["Clear explanation of middleware."],
        interviewAssessment: { fieldDetected: "Backend Developer" },
      }).success
    ).toBe(true);
  });

  it("parses structured dual-perspective interview replies from GeminiProvider", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    reply:
                      "Good choice exploring MongoDB! What trade-offs would you consider if your data had complex relational joins?",
                    gentleCorrection:
                      "I chose MongoDB because its flexible document-oriented structure suits the application's data requirements.",
                    explanationNote: "Use engineering reasoning rather than casual words like 'easy'.",
                    suggestedFollowUpVocab: [
                      {
                        term: "document-oriented structure",
                        definition: "Storing data in flexible JSON-like records.",
                        exampleSentence: "MongoDB's document-oriented structure fits nested profiles well.",
                        explanationNote: "Strong technical phrasing.",
                      },
                    ],
                    interviewCoaching: {
                      technicalScore: 3,
                      englishScore: 3,
                      technicalNote: "Correct intuition, now address schema trade-offs.",
                      originalPhrase: "I just use MongoDB because it is easy",
                      betterExpression:
                        "I chose MongoDB because its flexible document-oriented structure suits the application's data requirements.",
                      whyItHelps: "Demonstrates intentional technical decision-making.",
                      nextDifficulty: "intermediate",
                      followUpType: "probe",
                    },
                  }),
                },
              ],
            },
          },
        ],
      }),
    });

    vi.stubGlobal("fetch", mockFetch);
    try {
      const provider = new GeminiProvider({ apiKey: "test-key", modelName: "gemini-3.5-flash-lite" });
      const result = await provider.generateTutorReply({
        learnerName: "Betelhem",
        targetLanguageCode: "en",
        explanationLanguageCode: "en",
        proficiencyLevel: "intermediate",
        learningGoals: ["job_interviews"],
        learningStyle: "goal_focused",
        scenarioSlug: INTERVIEW_SCENARIO_SLUG,
        scenarioTitle: "Job Interview Practice",
        scenarioInstructions: "Coach adaptively.",
        personaName: "Daniel",
        personaTone: "Supportive",
        history: [
          { role: "assistant", content: "What field would you like to practice?" },
          { role: "user", content: "Full-Stack Developer, mid-level." },
        ],
        latestUserMessage: "I just use MongoDB because it is easy",
      });

      expect(result.interviewCoaching?.technicalScore).toBe(3);
      expect(result.interviewCoaching?.englishScore).toBe(3);
      expect(result.interviewCoaching?.followUpType).toBe("probe");
      expect(result.interviewCoaching?.betterExpression).toContain("document-oriented");
      expect(result.suggestedFollowUpVocab).toHaveLength(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("Local guided interview coach — role-specific & professional English enforcement", () => {
  it("asks Backend technical questions calibrated to experience level instead of generic project prompts", async () => {
    const provider = new DemoLocalProvider();

    const junior = await provider.generateTutorReply({
      learnerName: "Betelhem",
      targetLanguageCode: "en",
      explanationLanguageCode: "en",
      proficiencyLevel: "intermediate",
      learningGoals: ["job_interviews"],
      learningStyle: "goal_focused",
      scenarioSlug: INTERVIEW_SCENARIO_SLUG,
      scenarioTitle: "Job Interview Practice",
      scenarioInstructions: "Coach adaptively.",
      personaName: "Daniel",
      personaTone: "Supportive",
      history: [{ role: "assistant", content: "What role would you like to practice?" }],
      latestUserMessage: "I would like to practice a Backend Developer interview. My experience level is Junior (0–2 years).",
    });

    expect(junior.reply.toLowerCase()).not.toContain("proud of");
    expect(junior.reply).toMatch(/HTTP|status code|REST|authentication|SQL/i);
    expect(junior.interviewCoaching?.followUpType).toBe("discovery");

    const senior = await provider.generateTutorReply({
      learnerName: "Betelhem",
      targetLanguageCode: "en",
      explanationLanguageCode: "en",
      proficiencyLevel: "advanced",
      learningGoals: ["job_interviews"],
      learningStyle: "goal_focused",
      scenarioSlug: INTERVIEW_SCENARIO_SLUG,
      scenarioTitle: "Job Interview Practice",
      scenarioInstructions: "Coach adaptively.",
      personaName: "Daniel",
      personaTone: "Supportive",
      history: [{ role: "assistant", content: "What role would you like to practice?" }],
      latestUserMessage: "I would like to practice a Backend Developer interview. My experience level is Senior (5+ years).",
    });

    expect(senior.reply).toMatch(/scale|10x|microservices|load|replica|traffic/i);
  });

  it("rejects casual or very short answers and suggests a professional English rewrite", async () => {
    const provider = new DemoLocalProvider();

    const shortRes = await provider.generateTutorReply({
      learnerName: "Betelhem",
      targetLanguageCode: "en",
      explanationLanguageCode: "en",
      proficiencyLevel: "intermediate",
      learningGoals: ["job_interviews"],
      learningStyle: "goal_focused",
      scenarioSlug: INTERVIEW_SCENARIO_SLUG,
      scenarioTitle: "Job Interview Practice",
      scenarioInstructions: "Coach adaptively.",
      personaName: "Daniel",
      personaTone: "Supportive",
      history: [
        { role: "assistant", content: "What role would you like to practice?" },
        { role: "user", content: "I would like to practice a Backend Developer interview. Mid-level." },
        { role: "assistant", content: "An API endpoint querying orders and their customer records has become slow as the table grew to millions of rows. How would you diagnose the bottleneck?" },
      ],
      latestUserMessage: "add index",
    });

    expect(shortRes.interviewCoaching?.englishScore).toBeLessThanOrEqual(2);
    expect(shortRes.interviewCoaching?.betterExpression).toBeTruthy();
    expect(shortRes.interviewCoaching?.whyItHelps).toMatch(/short/i);
    expect(shortRes.gentleCorrection).toContain("Professional version:");

    const casualRes = await provider.generateTutorReply({
      learnerName: "Betelhem",
      targetLanguageCode: "en",
      explanationLanguageCode: "en",
      proficiencyLevel: "intermediate",
      learningGoals: ["job_interviews"],
      learningStyle: "goal_focused",
      scenarioSlug: INTERVIEW_SCENARIO_SLUG,
      scenarioTitle: "Job Interview Practice",
      scenarioInstructions: "Coach adaptively.",
      personaName: "Daniel",
      personaTone: "Supportive",
      history: [
        { role: "assistant", content: "What role would you like to practice?" },
        { role: "user", content: "I would like to practice a Full-Stack Developer interview. Mid-level." },
      ],
      latestUserMessage: "I just use MongoDB in my project because it is easy to store data.",
    });

    expect(casualRes.interviewCoaching?.betterExpression).toBeTruthy();
    expect(casualRes.interviewCoaching?.whyItHelps).toMatch(/easy/i);
    // Triggers MongoDB-specific technical follow-up
    expect(casualRes.reply).toMatch(/MongoDB/i);
    expect(casualRes.reply).toMatch(/embedding|referencing|index|scan/i);
  });

  it("populates full interviewAssessment with weakAnswerRewrites on session end", async () => {
    const provider = new DemoLocalProvider();
    const feedback = await provider.generateSessionFeedback({
      learnerName: "Betelhem",
      targetLanguageCode: "en",
      explanationLanguageCode: "en",
      proficiencyLevel: "intermediate",
      scenarioSlug: INTERVIEW_SCENARIO_SLUG,
      scenarioTitle: "Job Interview Practice",
      history: [
        { role: "user", content: "Backend Developer, junior." },
        { role: "assistant", content: "How do you choose HTTP status codes?" },
        { role: "user", content: "i just use 200 for everything because it is easy" },
      ],
    });

    expect(feedback.interviewAssessment?.fieldDetected).toBe("Backend Developer");
    expect(feedback.interviewAssessment?.experienceDetected).toBe("Junior");
    expect(feedback.interviewAssessment?.topicsToStudy.length).toBeGreaterThan(0);
    expect(feedback.interviewAssessment?.weakAnswerRewrites.length).toBeGreaterThan(0);
  });
});
