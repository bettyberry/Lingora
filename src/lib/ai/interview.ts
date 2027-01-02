import { z } from "zod";
import type { ConversationTurn } from "@/lib/ai/types";

export const INTERVIEW_SCENARIO_SLUG = "job-interview-practice";

export interface InterviewFieldConfig {
  id:
    | "full_stack_developer"
    | "frontend_developer"
    | "backend_developer"
    | "software_engineer"
    | "ui_ux_designer"
    | "data_scientist"
    | "other";
  label: string;
  shortLabel: string;
  starterReply: string;
  topics: ReadonlyArray<string>;
}

export const INTERVIEW_FIELDS: ReadonlyArray<InterviewFieldConfig> = [
  {
    id: "full_stack_developer",
    label: "Full-Stack Developer",
    shortLabel: "Full-Stack",
    starterReply:
      "I would like to practice a Full-Stack Developer interview.",
    topics: [
      "JavaScript and TypeScript (closures, async/await, event loop, generics, type safety)",
      "React and Next.js (rendering strategies, Server vs Client Components, state management, hooks, performance)",
      "Node.js and Express (middleware, streams, error handling, concurrency)",
      "REST APIs and HTTP (status codes, idempotency, pagination, versioning, caching headers)",
      "Authentication and authorization (JWT vs sessions, OAuth2, RBAC, refresh tokens)",
      "SQL and MongoDB (schema design, ACID transactions, normalization vs embedding, joins vs aggregation)",
      "Database optimization (indexing, N+1 queries, query plans, connection pooling, caching with Redis)",
      "System design and architecture (scalability, load balancing, queues, microservices vs modular monolith, observability)",
      "Security (OWASP Top 10, XSS, CSRF, SQL/NoSQL injection, secrets management, CORS, rate limiting)",
      "Git, Docker, and deployment (branching, rebasing, multi-stage Docker builds, CI/CD, zero-downtime deploys)",
      "Real-world development scenarios (debugging production incidents, code reviews, trade-offs under deadlines)",
    ],
  },
  {
    id: "frontend_developer",
    label: "Frontend Developer",
    shortLabel: "Frontend",
    starterReply: "I would like to practice a Frontend Developer interview.",
    topics: [
      "HTML5 semantics and web accessibility (WCAG, ARIA, keyboard navigation)",
      "CSS architecture, Flexbox, Grid, responsive design, and animations",
      "JavaScript and TypeScript fundamentals",
      "React hooks, rendering lifecycle, state management, and Next.js",
      "Web performance (Core Web Vitals, code splitting, memoization, bundle optimization)",
      "Browser storage, CORS, security (XSS/CSP), and API integration",
      "Testing (unit, integration, E2E) and design-system collaboration",
    ],
  },
  {
    id: "backend_developer",
    label: "Backend Developer",
    shortLabel: "Backend",
    starterReply: "I would like to practice a Backend Developer interview.",
    topics: [
      "Server-side runtimes, API design (REST/GraphQL), and HTTP semantics",
      "Authentication, authorization, and API security",
      "Relational (PostgreSQL/SQL) and NoSQL (MongoDB) modeling and optimization",
      "Caching, message queues, background jobs, and rate limiting",
      "Distributed systems, scalability, fault tolerance, and observability",
      "Testing, Docker, CI/CD, and production debugging",
    ],
  },
  {
    id: "software_engineer",
    label: "Software Engineer",
    shortLabel: "Software Eng.",
    starterReply: "I would like to practice a Software Engineer interview.",
    topics: [
      "Data structures, algorithms, and complexity trade-offs",
      "Object-oriented and functional design patterns",
      "System design, modularity, and maintainability",
      "Testing strategies, debugging, and code quality",
      "Concurrency, networking basics, and version control workflows",
      "Cross-functional communication and behavioral STAR stories",
    ],
  },
  {
    id: "ui_ux_designer",
    label: "UI/UX Designer",
    shortLabel: "UI/UX Design",
    starterReply: "I would like to practice a UI/UX Designer interview.",
    topics: [
      "User research methods, personas, and journey mapping",
      "Information architecture, wireframing, and prototyping",
      "Visual hierarchy, typography, color contrast, and design systems",
      "Accessibility and inclusive design",
      "Usability testing, metrics, and iterating from feedback",
      "Collaborating with engineers and defending design trade-offs",
    ],
  },
  {
    id: "data_scientist",
    label: "Data Scientist",
    shortLabel: "Data Science",
    starterReply: "I would like to practice a Data Scientist interview.",
    topics: [
      "Probability, statistics, hypothesis testing, and A/B experiments",
      "Data cleaning, feature engineering, and exploratory analysis",
      "Supervised and unsupervised ML models, bias-variance, and regularization",
      "Evaluation metrics (precision/recall, ROC-AUC, RMSE) and data leakage",
      "SQL, Python data pipelines, and model deployment/monitoring",
      "Communicating findings clearly to non-technical stakeholders",
    ],
  },
  {
    id: "other",
    label: "Other (custom field)",
    shortLabel: "Other",
    starterReply:
      "I would like to practice an interview for a different field: ",
    topics: [
      "Core domain fundamentals and practical problem-solving",
      "Tools, workflows, and real-world scenario questions",
      "Collaboration, stakeholder communication, and decision trade-offs",
      "Behavioral storytelling using the STAR method",
    ],
  },
];

export const INTERVIEW_EXPERIENCE_LEVELS = [
  { id: "entry", label: "Entry-level / Intern" },
  { id: "junior", label: "Junior (0–2 years)" },
  { id: "mid", label: "Mid-level (2–5 years)" },
  { id: "senior", label: "Senior (5+ years)" },
] as const;

export const interviewSetupSchema = z.object({
  fieldId: z.enum([
    "full_stack_developer",
    "frontend_developer",
    "backend_developer",
    "software_engineer",
    "ui_ux_designer",
    "data_scientist",
    "other",
  ]),
  customField: z.string().trim().max(80).optional(),
  experienceLevel: z.enum(["entry", "junior", "mid", "senior"]).optional(),
});

export const interviewCoachingSchema = z.object({
  technicalScore: z.number().int().min(1).max(5).nullable().optional(),
  englishScore: z.number().int().min(1).max(5).nullable().optional(),
  technicalNote: z.string().trim().max(500).nullable().optional(),
  originalPhrase: z.string().trim().max(300).nullable().optional(),
  betterExpression: z.string().trim().max(350).nullable().optional(),
  whyItHelps: z.string().trim().max(350).nullable().optional(),
  nextDifficulty: z
    .enum(["foundational", "intermediate", "advanced"])
    .nullable()
    .optional(),
  followUpType: z
    .enum(["discovery", "probe", "hint", "deep_dive", "next_topic"])
    .nullable()
    .optional(),
});

export const interviewWeakAnswerRewriteSchema = z.object({
  originalAnswer: z.string().trim().min(1),
  improvedAnswer: z.string().trim().min(1),
  whyItIsStronger: z.string().trim().min(1),
});

export const interviewAssessmentSchema = z.object({
  fieldDetected: z.string().trim().default("General Professional"),
  experienceDetected: z.string().trim().default("Not specified"),
  technicalKnowledge: z.string().trim().default(""),
  englishGrammar: z.string().trim().default(""),
  professionalVocabulary: z.string().trim().default(""),
  communicationClarity: z.string().trim().default(""),
  answerStructure: z.string().trim().default(""),
  areasOfImprovement: z.array(z.string().trim()).default([]),
  recommendedExpressions: z.array(z.string().trim()).default([]),
  topicsToStudy: z.array(z.string().trim()).default([]),
  weakAnswerRewrites: z.array(interviewWeakAnswerRewriteSchema).default([]),
  practicalExercises: z.array(z.string().trim()).default([]),
});

export type InterviewCoaching = z.infer<typeof interviewCoachingSchema>;
export type InterviewAssessment = z.infer<typeof interviewAssessmentSchema>;

export interface DetectedInterviewContext {
  field: InterviewFieldConfig | null;
  fieldLabel: string | null;
  experienceLevel: string | null;
  userAnswerCount: number;
}

export function isInterviewScenario(
  scenarioSlug?: string | null,
  scenarioTitle?: string | null
): boolean {
  if (scenarioSlug === INTERVIEW_SCENARIO_SLUG) {
    return true;
  }
  const slugLower = (scenarioSlug ?? "").toLowerCase();
  if (slugLower.includes("interview")) {
    return true;
  }
  const titleLower = (scenarioTitle ?? "").toLowerCase();
  // Match job/mock interview scenarios without misclassifying university seminars
  return titleLower.includes("job interview") || titleLower === "interview";
}

export function extractInterviewContextFromHistory(
  history: ConversationTurn[],
  latestUserMessage = ""
): DetectedInterviewContext {
  const userTurns = history
    .filter((m) => m.role === "user")
    .map((m) => m.content);
  if (latestUserMessage.trim()) {
    userTurns.push(latestUserMessage.trim());
  }

  const combined = userTurns.join("\n").toLowerCase();

  let matchedField: InterviewFieldConfig | null = null;
  let fieldLabel: string | null = null;

  if (/\bfull[\s-]?stack\b/.test(combined)) {
    matchedField =
      INTERVIEW_FIELDS.find((f) => f.id === "full_stack_developer") ?? null;
  } else if (/\bfront[\s-]?end\b/.test(combined)) {
    matchedField =
      INTERVIEW_FIELDS.find((f) => f.id === "frontend_developer") ?? null;
  } else if (/\bback[\s-]?end\b/.test(combined)) {
    matchedField =
      INTERVIEW_FIELDS.find((f) => f.id === "backend_developer") ?? null;
  } else if (/\bui\s*\/?\s*ux\b|\bproduct designer\b|\bux designer\b|\bui designer\b/.test(combined)) {
    matchedField =
      INTERVIEW_FIELDS.find((f) => f.id === "ui_ux_designer") ?? null;
  } else if (/\bdata scien|\bmachine learning\b|\bml engineer\b|\bdata analyst\b/.test(combined)) {
    matchedField =
      INTERVIEW_FIELDS.find((f) => f.id === "data_scientist") ?? null;
  } else if (/\bsoftware engineer|\bswe\b|\bsoftware developer\b/.test(combined)) {
    matchedField =
      INTERVIEW_FIELDS.find((f) => f.id === "software_engineer") ?? null;
  } else {
    const customMatch = userTurns
      .join(" ")
      .match(
        /\b(?:different field|custom field|interview for|practice as a|practice for|role is|applying for)\s*:?\s*([A-Za-z][A-Za-z0-9\s/&+-]{2,40})/i
      );
    if (customMatch?.[1]) {
      matchedField = INTERVIEW_FIELDS.find((f) => f.id === "other") ?? null;
      fieldLabel = customMatch[1].trim().replace(/[.,!?]+$/, "");
    }
  }

  if (matchedField && !fieldLabel) {
    fieldLabel = matchedField.label;
  }

  let experienceLevel: string | null = null;
  if (/\b(senior|lead|principal|staff|5\s*\+\s*years|6\s*years|7\s*years|8\s*years)\b/.test(combined)) {
    experienceLevel = "Senior";
  } else if (/\b(mid[\s-]?level|intermediate|2\s*[-–to]+\s*5\s*years|3\s*years|4\s*years)\b/.test(combined)) {
    experienceLevel = "Mid-level";
  } else if (/\b(junior|0\s*[-–to]+\s*2\s*years|1\s*year|2\s*years|recent grad|graduate|entry[\s-]?level|intern|beginner|student|no experience)\b/.test(combined)) {
    experienceLevel = /\b(intern|entry[\s-]?level|no experience|student)\b/.test(combined)
      ? "Entry-level"
      : "Junior";
  }

  return {
    field: matchedField,
    fieldLabel,
    experienceLevel,
    userAnswerCount: userTurns.length,
  };
}
