import {
  extractInterviewContextFromHistory,
  type InterviewAssessment,
  type InterviewCoaching,
  type InterviewFieldConfig,
} from "@/lib/ai/interview";
import type {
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

type ExperienceTier = "entry" | "mid" | "senior";

interface InterviewQuestionItem {
  id: string;
  topic: string;
  prompt: string;
  expectedTerms: ReadonlyArray<string>;
  hint: string;
  sampleProfessionalAnswer: string;
  vocab: SuggestedVocabularyItem;
}

const QUESTION_BANK: Record<
  Exclude<InterviewFieldConfig["id"], "other">,
  Record<ExperienceTier, ReadonlyArray<InterviewQuestionItem>>
> = {
  backend_developer: {
    entry: [
      {
        id: "be-entry-rest-status",
        topic: "REST API design and HTTP status codes",
        prompt:
          "Let's start with backend fundamentals. How do you choose between HTTP status codes like 200, 201, 400, 401, 403, and 404 when designing a REST API endpoint?",
        expectedTerms: ["200", "201", "400", "401", "403", "404", "validation", "unauthorized", "forbidden", "created"],
        hint: "Think about the difference between a client mistake (4xx), missing authentication (401) vs missing permission (403), and successfully creating a new resource (201).",
        sampleProfessionalAnswer:
          "I return 201 Created after successfully creating a resource, 400 Bad Request for validation errors, 401 Unauthorized when authentication is missing, and 403 Forbidden when an authenticated user lacks permission.",
        vocab: {
          term: "HTTP status code semantics",
          definition: "Using accurate status codes so API clients clearly understand whether a request succeeded or why it failed.",
          exampleSentence: "I follow HTTP status code semantics, returning 401 for unauthenticated requests and 403 for forbidden access.",
          explanationNote: "የ API ምላሾችን በትክክለኛ HTTP status code መግለጽ።",
        },
      },
      {
        id: "be-entry-auth-basics",
        topic: "Password security and authentication",
        prompt:
          "When building user login on the backend, how should you store passwords safely, and how does session-based authentication differ from JWT?",
        expectedTerms: ["hash", "bcrypt", "argon2", "salt", "jwt", "session", "cookie", "stateless", "token"],
        hint: "Never store plain-text passwords—mention one-way hashing with a salt (like bcrypt or Argon2), then compare server-stored sessions with signed JWT tokens.",
        sampleProfessionalAnswer:
          "I never store plain-text passwords; I hash them with a slow, salted algorithm such as bcrypt or Argon2. Sessions store state server-side using HTTP-only cookies, whereas JWTs are stateless signed tokens.",
        vocab: {
          term: "salted password hashing",
          definition: "Adding random unique data before hashing each password so identical passwords produce different hashes.",
          exampleSentence: "We protect user credentials using salted password hashing with Argon2.",
          explanationNote: "የይለፍ ቃልን በደህንነት ለማስቀመጥ የሚጠቀም ዘዴ።",
        },
      },
      {
        id: "be-entry-sql-joins",
        topic: "Relational database modeling",
        prompt:
          "Suppose you are modeling users and orders in PostgreSQL. How would you connect those tables with primary and foreign keys, and what is the difference between INNER JOIN and LEFT JOIN?",
        expectedTerms: ["primary key", "foreign key", "one-to-many", "inner join", "left join", "null", "orders", "users"],
        hint: "Think about which table holds the `user_id` foreign key and what happens to users who have not placed any orders yet.",
        sampleProfessionalAnswer:
          "I define a one-to-many relationship using a user_id foreign key on the orders table. An INNER JOIN returns only users with matching orders, while a LEFT JOIN returns all users including those with no orders yet.",
        vocab: {
          term: "referential integrity",
          definition: "Ensuring foreign keys always point to valid existing records in another table.",
          exampleSentence: "Foreign key constraints enforce referential integrity between our users and orders tables.",
          explanationNote: "በዳታቤዝ ሰንጠረዦች መካከል ትክክለኛ ግንኙነትን መጠበቅ።",
        },
      },
      {
        id: "be-entry-error-validation",
        topic: "Input validation and error handling",
        prompt:
          "How do you validate incoming request payloads on the server and handle unexpected errors without exposing sensitive stack traces to clients?",
        expectedTerms: ["validation", "schema", "zod", "middleware", "error", "stack trace", "log", "sanitize", "500"],
        hint: "Mention validating data shapes with a schema library on the server, returning structured 4xx errors, and logging internal details while returning a generic 500 message.",
        sampleProfessionalAnswer:
          "I validate every incoming payload against a strict schema before business logic runs, returning structured 400 errors for invalid input. For unexpected failures, I log full details internally and send clients a safe 500 message.",
        vocab: {
          term: "centralized error handling",
          definition: "Routing backend errors through one consistent handler so responses stay safe and predictable.",
          exampleSentence: "We implemented centralized error-handling middleware to prevent leaking internal stack traces.",
          explanationNote: "ስህተቶችን በአንድ ማዕከላዊ ቦታ በአስተማማኝ ሁኔታ ማስተናገድ።",
        },
      },
    ],
    mid: [
      {
        id: "be-mid-db-indexing",
        topic: "Database optimization and N+1 queries",
        prompt:
          "An API endpoint querying orders and their customer records has become slow as the table grew to millions of rows. How would you diagnose the bottleneck, fix an N+1 query, and decide which indexes to add?",
        expectedTerms: ["explain", "index", "n+1", "join", "eager", "query plan", "composite", "cardinality", "batch"],
        hint: "Start with inspecting the query execution plan (e.g., EXPLAIN ANALYZE), describe replacing per-row queries with a join or batched fetch, and note indexing columns used in WHERE, JOIN, and ORDER BY.",
        sampleProfessionalAnswer:
          "I would start with EXPLAIN ANALYZE to inspect the execution plan and check for sequential scans. I would eliminate N+1 queries using eager loading or batched joins, then add targeted composite indexes matching our filter and sort columns.",
        vocab: {
          term: "query execution plan",
          definition: "The database engine's breakdown of how it reads tables, uses indexes, and executes joins.",
          exampleSentence: "Checking the query execution plan revealed a full table scan on the orders table.",
          explanationNote: "ዳታቤዙ መጠይቁን እንዴት እንደሚያከናውን የሚያሳይ ትንታኔ።",
        },
      },
      {
        id: "be-mid-caching-redis",
        topic: "Caching strategies and invalidation",
        prompt:
          "How would you design a Redis caching layer for a read-heavy backend endpoint, and how do you handle cache invalidation or stale data when records are updated?",
        expectedTerms: ["redis", "cache-aside", "ttl", "invalidat", "stale", "write-through", "stampede", "hit", "miss"],
        hint: "Walk through cache-aside (check Redis -> fall back to DB -> populate with TTL) and explain whether you delete or update the key on writes.",
        sampleProfessionalAnswer:
          "I typically use a cache-aside pattern with Redis and a sensible TTL. On writes, I invalidate the affected cache key inside or right after the database commit to minimize stale reads.",
        vocab: {
          term: "cache-aside pattern",
          definition: "Reading from cache first, loading from the database on a miss, and storing the result back in cache.",
          exampleSentence: "We reduced database load significantly by applying the cache-aside pattern with Redis.",
          explanationNote: "መጀመሪያ ከ cache ማንበብ፣ ከሌለ ከዳታቤዝ አምጥቶ ማስቀመጥ።",
        },
      },
      {
        id: "be-mid-idempotency-transactions",
        topic: "Idempotency and ACID transactions",
        prompt:
          "When designing a payment or order-creation API, how do you guarantee idempotency if a client retries a timed-out request, and how do ACID transactions protect against race conditions?",
        expectedTerms: ["idempotency", "idempotent", "key", "unique", "transaction", "acid", "lock", "atomic", "retry", "isolation"],
        hint: "Mention accepting an idempotency key with a unique database constraint, and wrapping balance/order updates in an atomic transaction with appropriate isolation or row locking.",
        sampleProfessionalAnswer:
          "I require a client-generated idempotency key stored with a unique constraint so retries return the original result rather than duplicating charges. I wrap state updates in an ACID transaction with row-level locking to prevent race conditions.",
        vocab: {
          term: "idempotency key",
          definition: "A unique identifier sent with a request so safely repeating it never creates duplicate side effects.",
          exampleSentence: "Requiring an idempotency key prevented duplicate charges during network retries.",
          explanationNote: "ተመሳሳይ ጥያቄ ቢደገምም ሁለት ጊዜ እንዳይፈጸም የሚከላከል ልዩ ቁልፍ።",
        },
      },
      {
        id: "be-mid-queues-rate-limit",
        topic: "Background jobs and rate limiting",
        prompt:
          "Why would you offload tasks like email delivery or report generation to a message queue instead of running them inside the HTTP request, and how would you protect that API with rate limiting?",
        expectedTerms: ["queue", "async", "worker", "retry", "dead-letter", "latency", "rate limit", "token bucket", "sliding window", "429"],
        hint: "Connect queues to lower response latency, automatic retries, and fault isolation, then name a rate-limiting algorithm (token bucket or sliding window) returning HTTP 429.",
        sampleProfessionalAnswer:
          "Offloading slow side effects to a message queue keeps API latency low and lets background workers retry transient failures reliably. To prevent abuse, I enforce Redis-backed sliding-window rate limiting and return 429 Too Many Requests.",
        vocab: {
          term: "dead-letter queue",
          definition: "A separate queue holding messages that repeatedly failed processing so engineers can inspect and replay them.",
          exampleSentence: "Failed webhook events are routed to a dead-letter queue after three retries.",
          explanationNote: "በተደጋጋሚ ያልተሳኩ መልዕክቶች ለምርመራ የሚቀመጡበት ወረፋ።",
        },
      },
    ],
    senior: [
      {
        id: "be-senior-scaling",
        topic: "Distributed systems and horizontal scaling",
        prompt:
          "If a single backend service and PostgreSQL instance must scale to handle 10x traffic over the next year, how would you sequence the architectural changes and what trade-offs would you weigh before introducing microservices?",
        expectedTerms: ["stateless", "load balanc", "read replica", "connection pool", "partition", "shard", "monolith", "microservice", "cache", "bottleneck"],
        hint: "Prioritize measuring bottlenecks first, horizontal stateless scaling, read replicas/connection pooling, caching, and keeping a modular monolith until team or scaling boundaries justify microservices.",
        sampleProfessionalAnswer:
          "I would begin by profiling bottlenecks before splitting services prematurely. I'd scale stateless API nodes behind a load balancer, introduce connection pooling and read replicas, add caching, and keep a modular monolith unless independent deployment clearly outweighs distributed complexity.",
        vocab: {
          term: "modular monolith",
          definition: "A single deployable application cleanly organized into isolated domain modules before committing to microservices.",
          exampleSentence: "Starting with a modular monolith kept our operations simple while preserving clear service boundaries.",
          explanationNote: "አንድ ላይ የሚጫን ነገር ግን በግልጽ ክፍሎች የተከፋፈለ የስርዓት አወቃቀር።",
        },
      },
      {
        id: "be-senior-resilience",
        topic: "Fault tolerance and observability",
        prompt:
          "One downstream third-party dependency starts experiencing intermittent timeouts during peak load. How do you prevent cascading failures across your backend and detect the issue quickly in production?",
        expectedTerms: ["timeout", "circuit breaker", "backoff", "jitter", "bulkhead", "trace", "metrics", "slo", "alert", "correlation"],
        hint: "Cover strict timeouts, retries with exponential backoff and jitter, circuit breakers, plus distributed tracing and SLO-based alerting.",
        sampleProfessionalAnswer:
          "I isolate slow dependencies with strict timeouts, circuit breakers, and bounded retries using exponential backoff with jitter. For observability, I rely on structured logs, distributed traces, and SLO-based alerts on p95 latency and error rates.",
        vocab: {
          term: "cascading failure",
          definition: "When one slow or failing component exhausts resources and causes healthy upstream services to fail too.",
          exampleSentence: "Circuit breakers stopped the payment timeout from triggering a cascading failure across checkout.",
          explanationNote: "የአንድ ክፍል ብልሽት ሌሎች ክፍሎችን ተከታትሎ እንዲያቆም የሚያደርግ ችግር።",
        },
      },
      {
        id: "be-senior-migrations",
        topic: "Zero-downtime schema migrations",
        prompt:
          "How do you safely rename or split a heavily used production database column with zero downtime while old and new backend instances are running simultaneously?",
        expectedTerms: ["expand", "contract", "dual", "backfill", "feature flag", "rollback", "lock", "index", "concurrently"],
        hint: "Describe the expand-and-contract pattern: add new column, dual-write, backfill in batches, switch reads, and remove the old column only after old code is retired.",
        sampleProfessionalAnswer:
          "I follow the expand-and-contract pattern: add the new column, deploy dual-writes, backfill historical rows in small throttled batches, switch reads after verification, and drop the deprecated column in a later release.",
        vocab: {
          term: "expand-and-contract pattern",
          definition: "A multi-step migration strategy keeping database schemas backward-compatible during rolling deployments.",
          exampleSentence: "We renamed the column with zero downtime using the expand-and-contract pattern.",
          explanationNote: "ስርዓቱ ሳይቆም የዳታቤዝ መዋቅርን ደረጃ በደረጃ የመቀየር ዘዴ።",
        },
      },
    ],
  },
  full_stack_developer: {
    entry: [
      {
        id: "fs-entry-lifecycle",
        topic: "End-to-end request lifecycle",
        prompt:
          "Walk me through what happens end to end when a user submits a form in a React or Next.js app that saves data through a Node.js API to a database.",
        expectedTerms: ["event", "fetch", "http", "post", "json", "validation", "middleware", "query", "status", "response", "state"],
        hint: "Trace the flow step by step: client submit & validation -> HTTP POST -> server validation & auth -> DB insert -> status code/JSON response -> UI state update.",
        sampleProfessionalAnswer:
          "On submit, the client prevents default reload, validates inputs, and sends an HTTP POST request with JSON. The backend authenticates and re-validates the payload, writes to the database, returns 201 Created, and the UI updates its state accordingly.",
        vocab: {
          term: "end-to-end request lifecycle",
          definition: "The complete path of data from a user action in the browser through the server, database, and back to the UI.",
          exampleSentence: "Understanding the end-to-end request lifecycle helps me debug both frontend and backend issues faster.",
          explanationNote: "ጥያቄ ከብራውዘር ተነስቶ ሰርቨርና ዳታቤዝ አልፎ የሚመለስበት ሙሉ ሂደት።",
        },
      },
      {
        id: "fs-entry-rsc",
        topic: "React and Next.js rendering",
        prompt:
          "In Next.js App Router, how do you decide whether a component should be a Server Component or a Client Component?",
        expectedTerms: ["server component", "client component", "use client", "state", "hook", "bundle", "secret", "data", "interactivity"],
        hint: "Explain that Server Components are great for data fetching, keeping secrets server-side, and smaller JS bundles, while Client Components are needed for browser APIs, hooks, and interactive event handlers.",
        sampleProfessionalAnswer:
          "I default to Server Components for data fetching and static markup to minimize client-side JavaScript and protect server credentials. I add 'use client' only to leaf components that need hooks, event handlers, or browser APIs.",
        vocab: {
          term: "hydration overhead",
          definition: "The extra JavaScript work required in the browser to make server-rendered HTML interactive.",
          exampleSentence: "Keeping most sections as Server Components reduces hydration overhead and improves load speed.",
          explanationNote: "በብራውዘር ላይ HTML ን ተግባራዊ ለማድረግ የሚያስፈልግ ተጨማሪ ስራ።",
        },
      },
      {
        id: "fs-entry-sql-nosql",
        topic: "SQL vs MongoDB schema choice",
        prompt:
          "How would you choose between a relational database like PostgreSQL and a document database like MongoDB for a new full-stack application?",
        expectedTerms: ["relation", "join", "transaction", "acid", "schema", "flexible", "document", "embed", "consistency"],
        hint: "Avoid saying 'because it is easy'. Compare structured relational data needing joins/ACID transactions with flexible, self-contained document data.",
        sampleProfessionalAnswer:
          "I choose PostgreSQL when data is highly relational and requires joins and strong ACID transactions. I consider MongoDB when records are naturally self-contained documents whose structure evolves frequently.",
        vocab: {
          term: "data modeling trade-offs",
          definition: "Weighing consistency, query patterns, and flexibility when choosing how to structure stored data.",
          exampleSentence: "I evaluated our data modeling trade-offs before selecting PostgreSQL over MongoDB.",
          explanationNote: "የዳታ አወቃቀር ምርጫ ጥቅሞችንና ጉዳቶችን ማመዛዘን።",
        },
      },
    ],
    mid: [
      {
        id: "fs-mid-auth-security",
        topic: "Authentication and web security",
        prompt:
          "How would you design authentication across a Next.js frontend and backend API, and how do you protect against both XSS and CSRF attacks?",
        expectedTerms: ["httponly", "cookie", "samesite", "jwt", "refresh", "xss", "csrf", "csp", "sanitize", "token"],
        hint: "Discuss HTTP-only, Secure, SameSite cookies vs localStorage, short-lived access tokens with refresh rotation, plus escaping/CSP for XSS and SameSite/CSRF tokens for CSRF.",
        sampleProfessionalAnswer:
          "I store session tokens or refresh tokens in HttpOnly, Secure, SameSite cookies rather than localStorage to mitigate XSS theft. I also enforce strict input validation, output escaping, and CSP headers while relying on SameSite cookies and CSRF tokens for state-changing requests.",
        vocab: {
          term: "defense in depth",
          definition: "Layering multiple security safeguards so a single mistake does not compromise the entire system.",
          exampleSentence: "Combining HttpOnly cookies, CSP headers, and server validation gives our auth flow defense in depth.",
          explanationNote: "በርካታ የደህንነት ንብርብሮችን አብሮ መጠቀም።",
        },
      },
      {
        id: "fs-mid-perf-db",
        topic: "Full-stack performance and database indexing",
        prompt:
          "A dashboard page takes four seconds to load for active users. How would you investigate and optimize both the frontend rendering and the backend database queries?",
        expectedTerms: ["explain", "index", "n+1", "cache", "parallel", "promise.all", "waterfall", "bundle", "lazy", "pagination"],
        hint: "Mention eliminating sequential request waterfalls with Promise.all, fixing N+1 queries and adding indexes, caching slow aggregates, and code-splitting heavy client components.",
        sampleProfessionalAnswer:
          "I would profile the waterfall first, parallelize independent API or database calls with Promise.all, and resolve N+1 queries using joins and targeted indexes. On the frontend, I'd paginate large lists and dynamically import heavy client widgets.",
        vocab: {
          term: "request waterfall",
          definition: "Sequential data fetches that wait for each previous request to finish instead of running in parallel.",
          exampleSentence: "Parallelizing our queries eliminated a three-step request waterfall on the dashboard.",
          explanationNote: "ጥያቄዎች አንድ በአንድ እየተጠባበቁ ፍጥነትን የሚቀንሱበት ሂደት።",
        },
      },
      {
        id: "fs-mid-docker-cicd",
        topic: "Docker, CI/CD, and production debugging",
        prompt:
          "How do you structure a reliable CI/CD pipeline and Docker build for a full-stack app, and how do you handle a bug that only happens in production?",
        expectedTerms: ["multi-stage", "docker", "lint", "typecheck", "test", "env", "secret", "log", "staging", "rollback"],
        hint: "Talk about multi-stage Docker images, automated lint/typecheck/test gates, environment separation, structured logs/reproduction steps, and fast rollback plans.",
        sampleProfessionalAnswer:
          "I use multi-stage Docker builds to keep images small and run lint, typecheck, and automated tests in CI before deploying. For production-only bugs, I correlate structured logs and traces, verify environment differences, and prepare a quick rollback if impact is high.",
        vocab: {
          term: "multi-stage Docker build",
          definition: "Separating build dependencies from the lean final runtime image for smaller, safer deployments.",
          exampleSentence: "Switching to a multi-stage Docker build cut our production image size by over 60%.",
          explanationNote: "መጨረሻ ላይ የሚሰራጨውን Docker image አነስተኛና ደህንነቱ የተጠበቀ ለማድረግ የሚጠቀም ዘዴ።",
        },
      },
    ],
    senior: [
      {
        id: "fs-senior-architecture",
        topic: "Full-stack system design and trade-offs",
        prompt:
          "You are leading a real-time collaborative app serving 50,000 concurrent users. How would you architect the frontend state sync, backend API layer, database, and caching—and what trade-offs would you document first?",
        expectedTerms: ["websocket", "sse", "optimistic", "conflict", "redis", "pub/sub", "replica", "latency", "consistency", "observability"],
        hint: "Connect optimistic UI updates, WebSockets/SSE backed by Redis Pub/Sub for horizontal scaling, consistency vs latency trade-offs, and end-to-end observability.",
        sampleProfessionalAnswer:
          "I would pair optimistic client updates with WebSockets or SSE fanned out through Redis Pub/Sub across stateless API nodes. I'd document consistency and conflict-resolution trade-offs early and instrument latency and drop rates from day one.",
        vocab: {
          term: "optimistic UI update",
          definition: "Updating the interface immediately before server confirmation, then rolling back gracefully if the request fails.",
          exampleSentence: "Optimistic UI updates made collaborative edits feel instantaneous even on slower networks.",
          explanationNote: "የሰርቨር ምላሽ ሳይጠበቅ UI ን ወዲያው ማዘመን (ስህተት ካለ መመለስ)።",
        },
      },
      {
        id: "fs-senior-incident",
        topic: "Incident response and engineering leadership",
        prompt:
          "Tell me how you would lead a team through a high-severity production outage caused by a recent deployment, from mitigation through post-mortem.",
        expectedTerms: ["rollback", "mitigate", "communicate", "root cause", "post-mortem", "blameless", "metric", "guardrail", "test"],
        hint: "Focus on restoring service first (rollback/feature flag), clear stakeholder communication, finding the root cause, and running a blameless post-mortem with concrete preventive actions.",
        sampleProfessionalAnswer:
          "My first priority is mitigating user impact via rollback or feature flag while keeping stakeholders updated on a fixed cadence. Afterward, I facilitate a blameless post-mortem to document the root cause and add automated guardrails so it cannot recur.",
        vocab: {
          term: "blameless post-mortem",
          definition: "A structured incident review focused on improving systems and safeguards rather than blaming individuals.",
          exampleSentence: "Our blameless post-mortem identified a missing migration check and prevented repeat outages.",
          explanationNote: "ግለሰቦችን ከመውቀስ ይልቅ ስርዓቱን ለማሻሻል የሚደረግ የችግር ግምገማ።",
        },
      },
    ],
  },
  frontend_developer: {
    entry: [
      {
        id: "fe-entry-accessibility",
        topic: "Semantic HTML and accessibility",
        prompt:
          "Why does semantic HTML matter for accessibility, and what checks do you do to ensure a form or modal is usable with only a keyboard?",
        expectedTerms: ["aria", "label", "focus", "tab", "keyboard", "screen reader", "contrast", "button", "semantic"],
        hint: "Mention proper `<button>`/`<label>` elements, keyboard Tab/Escape focus management, ARIA attributes, and color contrast.",
        sampleProfessionalAnswer:
          "Semantic HTML provides built-in meaning for screen readers and keyboard navigation. For modals and forms, I verify logical tab order, explicit label associations, Escape-key closing, focus trapping, and WCAG contrast.",
        vocab: {
          term: "focus management",
          definition: "Controlling where keyboard focus moves when dialogs, menus, or views open and close.",
          exampleSentence: "Proper focus management ensures keyboard users do not get lost behind an open modal.",
          explanationNote: "በኪቦርድ ለሚጠቀሙ ሰዎች የ focus አቅጣጫን በትክክል መምራት።",
        },
      },
      {
        id: "fe-entry-react-hooks",
        topic: "React state and hooks",
        prompt:
          "Can you explain the difference between state and props in React, and a common mistake developers make with `useEffect`?",
        expectedTerms: ["state", "props", "immutable", "dependency", "infinite", "cleanup", "derived", "re-render"],
        hint: "Compare mutable component-owned state with read-only passed props, and mention missing/incorrect dependency arrays, missing cleanup, or using `useEffect` for derived state.",
        sampleProfessionalAnswer:
          "Props are read-only inputs passed from a parent, whereas state is managed internally and triggers re-renders on updates. A common useEffect pitfall is omitting dependencies or storing derived values in effects instead of computing them during render.",
        vocab: {
          term: "derived state",
          definition: "A value calculated directly from existing props or state during render rather than duplicated in separate state.",
          exampleSentence: "Computing filtered lists as derived state removed unnecessary re-renders.",
          explanationNote: "ከነባር state ወይም props በቀጥታ የሚሰላ እሴት።",
        },
      },
    ],
    mid: [
      {
        id: "fe-mid-web-vitals",
        topic: "Web performance and Core Web Vitals",
        prompt:
          "A marketing and dashboard app has poor LCP and CLS scores on mobile. How would you diagnose and improve Core Web Vitals?",
        expectedTerms: ["lcp", "cls", "inp", "lighthouse", "image", "lazy", "code split", "font", "size", "bundle"],
        hint: "Tie LCP to hero image optimization/preloading and JS bundle size, and CLS to explicit width/height reservations and font loading.",
        sampleProfessionalAnswer:
          "I would audit with Lighthouse and real-user metrics. To improve LCP, I'd optimize and preload the hero image while code-splitting below-the-fold bundles; to fix CLS, I'd reserve explicit dimensions on images and use font-display swap.",
        vocab: {
          term: "layout shift",
          definition: "Unexpected movement of visible page content while assets load, harming usability.",
          exampleSentence: "Reserving image dimensions eliminated cumulative layout shift on our hero banner.",
          explanationNote: "ገጽ ሲጫን ይዘቶች ሳይታሰብ የሚንቀሳቀሱበት ችግር።",
        },
      },
    ],
    senior: [
      {
        id: "fe-senior-design-system",
        topic: "Frontend architecture and design systems",
        prompt:
          "How would you architect a shared React component library and state layer across multiple product teams without slowing down feature delivery?",
        expectedTerms: ["token", "version", "accessibility", "storybook", "contract", "bundle", "tree-shak", "migration", "boundary"],
        hint: "Cover design tokens, accessible headless primitives, semantic versioning, visual/unit testing, and incremental adoption paths.",
        sampleProfessionalAnswer:
          "I'd build accessible, tree-shakable primitives backed by design tokens, documented with live examples and automated accessibility tests. Semantic versioning and codemods help teams upgrade incrementally without stalling product roadmaps.",
        vocab: {
          term: "design tokens",
          definition: "Named variables representing colors, spacing, typography, and radii shared across code and design.",
          exampleSentence: "Design tokens kept our web and mobile themes visually consistent across squads.",
          explanationNote: "ቀለም፣ ክፍተት እና ፊደልን በጋራ የሚገልጹ ተለዋዋጮች።",
        },
      },
    ],
  },
  software_engineer: {
    entry: [
      {
        id: "se-entry-complexity",
        topic: "Data structures and time complexity",
        prompt:
          "How do you decide when to use a hash map versus an array or set, and how do you explain time complexity trade-offs simply?",
        expectedTerms: ["o(1)", "o(n)", "lookup", "order", "memory", "space", "hash", "duplicate"],
        hint: "Contrast O(1) average key lookup in a hash map/set with ordered indexed access in arrays and extra memory overhead.",
        sampleProfessionalAnswer:
          "I use a hash map or set when fast O(1) lookup or deduplication matters, and an array when preserving order or sequential iteration is key—always weighing speed against extra memory usage.",
        vocab: {
          term: "time-space trade-off",
          definition: "Using additional memory to make lookups or computations significantly faster.",
          exampleSentence: "Indexing results in a hash map is a classic time-space trade-off that turns O(n²) into O(n).",
          explanationNote: "ፍጥነትን ለመጨመር ተጨማሪ memory የመጠቀም ምርጫ።",
        },
      },
    ],
    mid: [
      {
        id: "se-mid-testing-design",
        topic: "Testing strategy and maintainability",
        prompt:
          "How do you decide what belongs in unit tests, integration tests, and end-to-end tests so your test suite catches real bugs without becoming slow or brittle?",
        expectedTerms: ["unit", "integration", "e2e", "mock", "contract", "flaky", "critical", "confidence", "speed"],
        hint: "Connect fast isolated unit tests for pure logic, integration tests for DB/API boundaries, and focused E2E tests for critical user journeys.",
        sampleProfessionalAnswer:
          "I keep fast unit tests focused on pure business logic, rely heavily on integration tests around database and API contracts, and reserve E2E tests for a small set of critical user flows to avoid flaky pipelines.",
        vocab: {
          term: "flaky test",
          definition: "A test that inconsistently passes or fails without any code change, eroding team trust.",
          exampleSentence: "Replacing arbitrary sleeps with explicit assertions eliminated our flaky E2E tests.",
          explanationNote: "ኮድ ሳይቀየር አንዴ የሚያልፍ አንዴ የሚወድቅ ፈተና።",
        },
      },
    ],
    senior: [
      {
        id: "se-senior-tradeoffs",
        topic: "Architecture trade-offs and maintainability",
        prompt:
          "Describe how you evaluate whether to refactor legacy code versus building a new module from scratch under a tight product deadline.",
        expectedTerms: ["incremental", "strangler", "risk", "test", "business", "deadline", "debt", "scope", "metric"],
        hint: "Explain assessing business risk, wrapping legacy behavior in characterization tests, and favoring incremental refactoring over risky big-bang rewrites.",
        sampleProfessionalAnswer:
          "I generally avoid full rewrites under tight deadlines and favor incremental refactoring behind automated characterization tests. I quantify the operational risk and tie technical-debt work directly to delivery speed or reliability metrics.",
        vocab: {
          term: "characterization test",
          definition: "A test written to capture the current behavior of legacy code before refactoring safely.",
          exampleSentence: "Adding characterization tests gave us confidence to refactor the billing module incrementally.",
          explanationNote: "የነባር ኮድ ባህሪን ከማሻሻል በፊት የሚያረጋግጥ ፈተና።",
        },
      },
    ],
  },
  ui_ux_designer: {
    entry: [
      {
        id: "ux-entry-process",
        topic: "UX research and wireframing",
        prompt:
          "When starting a redesign of a confusing signup flow, what research or usability steps do you take before opening your final visual design tool?",
        expectedTerms: ["research", "interview", "journey", "drop-off", "wireframe", "prototype", "usability", "test", "analytics"],
        hint: "Mention reviewing drop-off data, interviewing users, mapping friction points, sketching low-fidelity wireframes, and testing a clickable prototype.",
        sampleProfessionalAnswer:
          "I start by reviewing funnel analytics and conducting brief user interviews to locate where friction occurs. Next, I map the user flow, sketch low-fidelity wireframes, and validate assumptions with quick usability tests before high-fidelity UI.",
        vocab: {
          term: "friction point",
          definition: "A step in a user flow that causes confusion, hesitation, or drop-off.",
          exampleSentence: "Usability testing revealed that unclear password rules were our biggest friction point.",
          explanationNote: "ተጠቃሚን ግራ የሚያጋባ ወይም የሚያስቆም የፍሰት ደረጃ።",
        },
      },
    ],
    mid: [
      {
        id: "ux-mid-tradeoffs",
        topic: "Defending design decisions",
        prompt:
          "How do you collaborate with engineers and stakeholders when a proposed design is too expensive to ship before a deadline?",
        expectedTerms: ["prioritize", "mvp", "phased", "constraint", "evidence", "usability", "impact", "trade-off", "scope"],
        hint: "Focus on protecting core user value, proposing a phased MVP solution grounded in user evidence, and documenting follow-up polish.",
        sampleProfessionalAnswer:
          "I anchor the discussion in core user impact rather than personal preference. Together with engineering, I propose a phased MVP that solves the main usability problem now while documenting lower-priority enhancements for the next iteration.",
        vocab: {
          term: "phased rollout",
          definition: "Shipping essential value first and delivering advanced refinements in subsequent iterations.",
          exampleSentence: "We agreed on a phased rollout to hit the launch date without sacrificing accessibility.",
          explanationNote: "ስራውን በደረጃ በደረጃ መልቀቅ።",
        },
      },
    ],
    senior: [
      {
        id: "ux-senior-metrics",
        topic: "Measuring UX impact",
        prompt:
          "How do you connect a design-system investment or UX overhaul to measurable business and product outcomes for leadership?",
        expectedTerms: ["metric", "conversion", "retention", "support", "task", "cycle", "velocity", "accessibility", "baseline"],
        hint: "Pair baseline user metrics (task completion, drop-off, support tickets) with engineering velocity gains.",
        sampleProfessionalAnswer:
          "I establish a clear baseline before redesigning—tracking task-completion rate, error rate, and support volume—alongside engineering velocity gained from reusable components, so leadership sees both user and business impact.",
        vocab: {
          term: "task completion rate",
          definition: "The percentage of users who successfully finish a specific goal without getting stuck.",
          exampleSentence: "Simplifying onboarding lifted our first-session task completion rate by 18%.",
          explanationNote: "ተጠቃሚዎች አንድን ተግባር በተሳካ ሁኔታ የሚጨርሱበት መጠን።",
        },
      },
    ],
  },
  data_scientist: {
    entry: [
      {
        id: "ds-entry-metrics",
        topic: "Model evaluation metrics",
        prompt:
          "If a fraud-detection dataset has only 1% positive cases, why is accuracy misleading, and which evaluation metrics would you report instead?",
        expectedTerms: ["imbalance", "precision", "recall", "f1", "roc", "pr-auc", "false negative", "false positive"],
        hint: "Explain why predicting 'not fraud' for everything gives 99% accuracy, then compare precision, recall, F1, and PR-AUC.",
        sampleProfessionalAnswer:
          "With severe class imbalance, predicting the majority class achieves 99% accuracy while catching zero fraud. I would report precision, recall, F1-score, and PR-AUC, tuning the threshold based on the cost of false negatives versus false positives.",
        vocab: {
          term: "class imbalance",
          definition: "When one target category appears far more often than another in a dataset.",
          exampleSentence: "Because of severe class imbalance, accuracy masked how poorly the model detected fraud.",
          explanationNote: "በመረጃ ውስጥ አንዱ ምድብ ከሌላው እጅግ በጣም የሚበልጥበት ሁኔታ።",
        },
      },
    ],
    mid: [
      {
        id: "ds-mid-leakage",
        topic: "Data leakage and experiment validity",
        prompt:
          "A model performs amazingly in cross-validation but drops sharply in production. How do you check for data leakage and distribution shift?",
        expectedTerms: ["leakage", "split", "temporal", "pipeline", "shift", "drift", "feature", "scale", "target"],
        hint: "Mention checking whether preprocessing/imputation happened before splitting, looking for future-informed features, and comparing training vs production feature distributions.",
        sampleProfessionalAnswer:
          "I first verify that scaling, encoding, and target-based features are fit strictly inside each training fold and respect temporal order. Next, I compare training and production feature distributions to detect drift or schema bugs.",
        vocab: {
          term: "data leakage",
          definition: "When information unavailable at prediction time accidentally enters training data, inflating validation scores.",
          exampleSentence: "Splitting data chronologically eliminated the subtle data leakage in our churn model.",
          explanationNote: "በትንበያ ወቅት የማይገኝ መረጃ በስልጠና ውስጥ በስህተት መግባቱ።",
        },
      },
    ],
    senior: [
      {
        id: "ds-senior-stakeholders",
        topic: "ML monitoring and stakeholder decisions",
        prompt:
          "How do you design an A/B experiment and ongoing monitoring plan to verify a recommendation model creates real business value rather than short-term click spikes?",
        expectedTerms: ["guardrail", "cohort", "significance", "retention", "latency", "drift", "power", "holdout", "baseline"],
        hint: "Pair primary KPIs with guardrail metrics (retention, latency, revenue), proper sample-size power, and continuous drift alerts.",
        sampleProfessionalAnswer:
          "I size the experiment for statistical power with a clean randomized holdout and track guardrail metrics like retention, latency, and refunds alongside primary clicks. In production, I monitor prediction drift and re-evaluate against the baseline continuously.",
        vocab: {
          term: "guardrail metric",
          definition: "A secondary metric monitored during an experiment to ensure optimizing the primary goal does not cause hidden harm.",
          exampleSentence: "Tracking unsubscribe rate as a guardrail metric caught overly aggressive recommendations.",
          explanationNote: "ዋና ግብን ስናሻሽል ሌላ ጉዳት እንዳይፈጠር የሚቆጣጠር መለኪያ።",
        },
      },
    ],
  },
};

function resolveExperienceTier(detected: string | null, proficiencyLevel: string): ExperienceTier {
  const lower = (detected ?? "").toLowerCase();
  if (lower.includes("senior")) return "senior";
  if (lower.includes("mid")) return "mid";
  if (lower.includes("entry") || lower.includes("junior")) return "entry";

  if (proficiencyLevel === "advanced") return "senior";
  if (proficiencyLevel === "upper_intermediate" || proficiencyLevel === "intermediate") {
    return "mid";
  }
  return "entry";
}

interface EnglishEvaluation {
  englishScore: number;
  originalPhrase: string | null;
  betterExpression: string | null;
  whyItHelps: string | null;
  explanationAm: string | null;
  isWeakOrShort: boolean;
  isDontKnow: boolean;
}

function evaluateProfessionalEnglish(
  text: string,
  activeQuestion: InterviewQuestionItem | null,
  fieldLabel: string
): EnglishEvaluation {
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;

  // Handle "I don't know" honestly and coach how to answer professionally in interviews
  if (
    /\b(i don'?t know|idk|no idea|not sure|i have no clue)\b/.test(lower) ||
    lower === "no"
  ) {
    return {
      englishScore: 2,
      originalPhrase: trimmed,
      betterExpression:
        activeQuestion
          ? `I haven't implemented ${activeQuestion.topic.toLowerCase()} in depth yet, but my approach would be to start by ${activeQuestion.hint.charAt(0).toLowerCase()}${activeQuestion.hint.slice(1)}`
          : "I haven't worked directly with that in production yet, but here is how I would reason through it step by step.",
      whyItHelps:
        'Never stop at just "I don\'t know" in an interview. Acknowledge the gap honestly, then show structured reasoning and willingness to learn.',
      explanationAm:
        'በቃለ መጠይቅ "I don\'t know" ብቻ አይበሉ። ያላወቁትን በቅንነት ይግለጹና እንዴት እንደሚያስቡበት በግልጽ ያሳዩ።',
      isWeakOrShort: true,
      isDontKnow: true,
    };
  }

  // Flag very short / non-elaborated answers on technical questions
  if (wordCount > 0 && wordCount < 7) {
    return {
      englishScore: 2,
      originalPhrase: trimmed,
      betterExpression: activeQuestion
        ? activeQuestion.sampleProfessionalAnswer
        : `In my recent ${fieldLabel} work, I focused on designing a clear solution using measurable technical decisions and trade-offs.`,
      whyItHelps:
        "This answer is too short for a real interview. Expand with a complete sentence naming the concept, why you chose it, and the result or trade-off.",
      explanationAm:
        "መልስዎ ለቃለ መጠይቅ በጣም አጭር ነው። ዋናውን ቴክኒካል ሀሳብ፣ ምክንያት እና ውጤት በሙሉ ዓረፍተ ነገር ያብራሩ።",
      isWeakOrShort: true,
      isDontKnow: false,
    };
  }

  // Specific casual / non-professional phrasing rules
  const casualPatterns: ReadonlyArray<{
    test: RegExp;
    extract: (t: string) => string;
    better: string;
    why: string;
    am: string;
    score: number;
  }> = [
    {
      test: /\b(because it is easy|because it'?s easy|very easy|it is simple|just easy)\b/i,
      extract: (t) => t.match(/[^.!?]*(?:because it'?s? easy|very easy|it is simple|just easy)[^.!?]*/i)?.[0]?.trim() ?? t,
      better:
        "I selected this technology because it aligned well with our requirements, reduced complexity, and let the team ship reliably.",
      why:
        'Avoid saying "because it is easy." Interviewers look for engineering reasoning based on requirements, scalability, or maintainability.',
      am:
        '"because it is easy" የሚለውን መደበኛ ያልሆነ አገላለጽ ያስወግዱ። ምርጫዎን ከፍላጎት፣ ከአስተማማኝነት እና ከጥገና ቀላልነት ጋር ያገናኙ።',
      score: 3,
    },
    {
      test: /\bi\s+(?:just\s+)?(?:made|did|create|build)\s+(?:a\s+|an\s+|some\s+)?(?:website|web app|app|project|backend|api)\b/i,
      extract: (t) => t.match(/[^.!?]*\bi\s+(?:just\s+)?(?:made|did|create|build)\s+(?:a\s+|an\s+|some\s+)?(?:website|web app|app|project|backend|api)[^.!?]*/i)?.[0]?.trim() ?? t,
      better:
        "I designed and implemented a production-style application with clear API boundaries, validation, and database modeling.",
      why:
        'Replace casual verbs like "I made" or "I did" with strong action verbs such as "designed," "implemented," or "architected," and name the technical components.',
      am:
        '"I made" ወይም "I did" ከማለት ይልቅ "I designed and implemented..." የሚሉ ሙያዊ ቃላትን ይጠቀሙ።',
      score: 3,
    },
    {
      test: /\b(just use|just put|just do|just store)\b/i,
      extract: (t) => t.match(/[^.!?]*\b(?:just use|just put|just do|just store)[^.!?]*/i)?.[0]?.trim() ?? t,
      better:
        activeQuestion?.sampleProfessionalAnswer ??
        "I intentionally chose this approach to balance security, performance, and maintainability.",
      why:
        'The word "just" sounds uncertain or oversimplified in technical interviews. Explain the deliberate decision and trade-off instead.',
      am:
        '"just" የሚለው ቃል ውሳኔዎን ያልታሰበበት ያስመስላል። ምክንያቱንና ቴክኒካል ጥቅሙን በግልጽ ይግለጹ።',
      score: 3,
    },
    {
      test: /\b(stuff|things|a lot of things|kind of|sort of|maybe|i guess)\b/i,
      extract: (t) => t.match(/[^.!?]*\b(?:stuff|things|a lot of things|kind of|sort of|maybe|i guess)[^.!?]*/i)?.[0]?.trim() ?? t,
      better:
        activeQuestion?.sampleProfessionalAnswer ??
        "Based on my experience, I prioritize clear components, well-defined trade-offs, and measurable performance improvements.",
      why:
        'Vague fillers like "stuff," "things," "maybe," or "I guess" weaken credibility. Use precise nouns and confident phrasing.',
      am:
        '"stuff"፣ "things"፣ "maybe" ወይም "I guess" ያሉ ግልጽ ያልሆኑ ቃላትን በትክክለኛ ሙያዊ ቃላት ይተኩ።',
      score: 3,
    },
    {
      test: /\bi am agree\b/i,
      extract: () => "I am agree",
      better: "I agree with that approach because...",
      why: '"Agree" is already a verb, so omit "am" before it.',
      am: '"agree" ራሱ ግስ ስለሆነ "I am agree" ሳይሆን "I agree" እንላለን።',
      score: 3,
    },
    {
      test: /\bmore better\b/i,
      extract: () => "more better",
      better: "more effective / significantly better",
      why: 'Avoid double comparatives like "more better." Use "better" or "more effective."',
      am: '"more better" አይባልም፤ "better" ወይም "more effective" ይጠቀሙ።',
      score: 3,
    },
    {
      test: /\bfix(?:ed)?\s+bug(s)?\b/i,
      extract: (t) => t.match(/[^.!?]*\bfix(?:ed)?\s+bug(s)?[^.!?]*/i)?.[0]?.trim() ?? t,
      better:
        "I diagnosed the root cause of the issue and resolved it with regression tests to prevent it from recurring.",
      why: 'Saying "diagnosed the root cause and resolved..." sounds far more senior and structured than "fixed bugs."',
      am: '"fixed bugs" ከማለት ይልቅ "diagnosed the root cause and resolved..." ማለት ሙያዊ ነው።',
      score: 3,
    },
    {
      test: /\b(good|nice|cool|bad)\b/i,
      extract: (t) => t.match(/[^.!?]*\b(?:good|nice|cool|bad)\b[^.!?]*/i)?.[0]?.trim() ?? t,
      better:
        "That approach is effective and maintainable, though under high load we should watch out for performance bottlenecks.",
      why:
        'Try upgrading generic adjectives ("good," "nice," "cool," "bad") to precise engineering words like "reliable," "scalable," "maintainable," or "error-prone."',
      am:
        '"good"፣ "nice" ወይም "cool" ያሉ ቀላል ቃላትን በ "reliable"፣ "scalable" ወይም "maintainable" ይተኩ።',
      score: 3,
    },
  ];

  for (const rule of casualPatterns) {
    if (rule.test.test(trimmed)) {
      return {
        englishScore: rule.score,
        originalPhrase: rule.extract(trimmed).slice(0, 180),
        betterExpression: rule.better,
        whyItHelps: rule.why,
        explanationAm: rule.am,
        isWeakOrShort: true,
        isDontKnow: false,
      };
    }
  }

  // Long answer lacking structure/connectors
  if (
    wordCount >= 12 &&
    !/\b(because|for example|therefore|however|trade-?off|specifically|first|then|result|impact|since)\b/i.test(
      trimmed
    )
  ) {
    return {
      englishScore: 3,
      originalPhrase: null,
      betterExpression: activeQuestion
        ? activeQuestion.sampleProfessionalAnswer
        : "Try structuring your answer as: Context -> Action & technical choice -> Trade-off -> Outcome.",
      whyItHelps:
        "Good effort expressing a fuller thought! Connect your points with professional transitions like 'specifically,' 'because,' 'one trade-off is,' and 'as a result' so interviewers can follow your reasoning easily.",
      explanationAm:
        "ጥሩ ጥረት ነው! ሀሳብዎን በ 'because'፣ 'specifically'፣ 'one trade-off is' እና 'as a result' በማገናኘት በግልጽ ያዋቅሩት።",
      isWeakOrShort: false,
      isDontKnow: false,
    };
  }

  return {
    englishScore: wordCount >= 18 ? 4 : 3,
    originalPhrase: null,
    betterExpression:
      wordCount < 18 && activeQuestion
        ? activeQuestion.sampleProfessionalAnswer
        : null,
    whyItHelps:
      wordCount < 18 && activeQuestion
        ? "Clear sentence! Here is an even stronger way to phrase this answer in a professional interview using precise technical vocabulary."
        : null,
    explanationAm:
      wordCount < 18 && activeQuestion
        ? "ግልጽ መልስ ነው! በቃለ መጠይቅ የበለጠ ሙያዊ ለመምሰል ይህን አገላለጽ ይሞክሩ።"
        : null,
    isWeakOrShort: false,
    isDontKnow: false,
  };
}

function getQuestionsForField(
  fieldId: InterviewFieldConfig["id"] | null,
  tier: ExperienceTier,
  customLabel: string
): ReadonlyArray<InterviewQuestionItem> {
  if (!fieldId || fieldId === "other") {
    return [
      {
        id: "custom-fundamentals",
        topic: `${customLabel} fundamentals`,
        prompt: `Let's start with a core ${customLabel} question. What technical concept or workflow do you rely on most in your daily work, and what trade-offs do you watch out for?`,
        expectedTerms: ["because", "trade-off", "process", "quality", "measure", "impact", "system", "design"],
        hint: "Name the specific concept or tool, explain why you choose it over an alternative, and share one limitation you manage.",
        sampleProfessionalAnswer: `In ${customLabel}, I prioritize structured requirements and measurable validation because they reduce costly rework while keeping quality consistent.`,
        vocab: {
          term: "key trade-off",
          definition: "A balance between two competing priorities such as speed versus reliability.",
          exampleSentence: "The key trade-off was balancing delivery speed against long-term maintainability.",
          explanationNote: "በሁለት አስፈላጊ ነገሮች መካከል የሚደረግ ማመዛዘን።",
        },
      },
      {
        id: "custom-debug",
        topic: `${customLabel} problem solving`,
        prompt: `Walk me through how you diagnose a complex failure or unexpected result in ${customLabel} from first report to final fix.`,
        expectedTerms: ["reproduce", "root cause", "metric", "log", "verify", "prevent", "test"],
        hint: "Describe reproducing the issue, isolating the root cause, verifying the fix, and adding a safeguard.",
        sampleProfessionalAnswer:
          "I first reproduce the issue systematically, isolate the root cause using evidence and logs, deploy a verified fix, and add preventive checks.",
        vocab: {
          term: "root cause analysis",
          definition: "Investigating the underlying reason a problem occurred rather than patching symptoms.",
          exampleSentence: "Root cause analysis helped us resolve the recurring delay permanently.",
          explanationNote: "የችግሩን ዋና ምንጭ የመመርመር ሂደት።",
        },
      },
    ];
  }

  const byField = QUESTION_BANK[fieldId];
  const primary = byField[tier];
  const secondary =
    tier === "senior"
      ? byField.mid
      : tier === "mid"
      ? byField.entry
      : byField.mid;
  return [...primary, ...secondary];
}

function findLastAskedQuestion(
  history: TutorReplyInput["history"],
  questions: ReadonlyArray<InterviewQuestionItem>
): InterviewQuestionItem | null {
  for (let i = history.length - 1; i >= 0; i -= 1) {
    const turn = history[i]!;
    if (turn.role !== "assistant") continue;
    const match = questions.find((q) => turn.content.includes(q.prompt.slice(0, 40)));
    if (match) return match;
  }
  return null;
}

function detectTechFollowUp(
  text: string,
  alreadyAskedText: string,
  tier: ExperienceTier
): InterviewQuestionItem | null {
  const lower = text.toLowerCase();
  const candidates: Array<{ pattern: RegExp; item: InterviewQuestionItem }> = [
    {
      pattern: /\bmongodb\b/,
      item: {
        id: "tech-mongodb",
        topic: "MongoDB schema design and indexing",
        prompt:
          "You mentioned MongoDB. In a production backend, how do you decide between embedding documents versus referencing them, and how would you prevent slow collection scans?",
        expectedTerms: ["embed", "referenc", "index", "aggregate", "size", "update", "query", "growth"],
        hint: "Discuss 16MB document growth, read vs write frequency, and creating compound indexes matching your query filters.",
        sampleProfessionalAnswer:
          "I embed data that is always read together and bounded in size, and reference documents that grow unbounded or are updated independently. I also create compound indexes aligned with query filters to avoid collection scans.",
        vocab: {
          term: "compound index",
          definition: "An index spanning multiple fields together to speed up filtered and sorted database queries.",
          exampleSentence: "Adding a compound index on userId and createdAt eliminated our slow MongoDB queries.",
          explanationNote: "በርካታ ዓምዶችን አጣምሮ መጠይቅን የሚያፋጥን index።",
        },
      },
    },
    {
      pattern: /\b(postgres|postgresql|mysql|sql)\b/,
      item: {
        id: "tech-sql",
        topic: "SQL transactions and indexing",
        prompt:
          tier === "entry"
            ? "You mentioned SQL. What is the difference between a primary key, a foreign key, and an index on a frequently searched column?"
            : "You mentioned SQL. How do ACID transactions protect data integrity under concurrent writes, and when could adding too many indexes actually hurt performance?",
        expectedTerms: ["acid", "atomic", "isolation", "write", "overhead", "index", "lock", "primary", "foreign"],
        hint: "Connect indexes to faster reads vs slower inserts/updates and storage overhead.",
        sampleProfessionalAnswer:
          "ACID transactions ensure concurrent updates remain consistent and atomic. While indexes speed up reads, excessive indexing adds write overhead on every INSERT and UPDATE and consumes extra disk and memory.",
        vocab: {
          term: "write overhead",
          definition: "The extra CPU and I/O cost incurred when writes must update indexes or constraints too.",
          exampleSentence: "We dropped unused indexes to reduce write overhead during peak order imports.",
          explanationNote: "ዳታ ሲጻፍ index ለማዘመን የሚወስድ ተጨማሪ ጊዜና ሀብት።",
        },
      },
    },
    {
      pattern: /\b(node\.?js|express)\b/,
      item: {
        id: "tech-node",
        topic: "Node.js event loop and async handling",
        prompt:
          "You mentioned Node.js. Because the event loop is single-threaded, what happens if a route runs heavy synchronous CPU work, and how would you fix it in production?",
        expectedTerms: ["block", "event loop", "worker", "queue", "async", "latency", "thread", "stream"],
        hint: "Explain that blocking the event loop delays every other concurrent request, and mention worker threads, background queues, or streaming.",
        sampleProfessionalAnswer:
          "Heavy synchronous CPU work blocks the single-threaded event loop and stalls all concurrent requests. I offload that work to worker threads, a background job queue, or a dedicated service so HTTP handlers remain non-blocking.",
        vocab: {
          term: "event loop blocking",
          definition: "Stalling Node.js from serving concurrent requests by running slow synchronous code on the main thread.",
          exampleSentence: "Moving PDF generation to a background worker prevented event loop blocking.",
          explanationNote: "በ Node.js ዋና thread ላይ ከባድ ስራ በመስራት ሌሎች ጥያቄዎችን ማዘግየት።",
        },
      },
    },
    {
      pattern: /\b(jwt|oauth|auth|login)\b/,
      item: {
        id: "tech-auth",
        topic: "JWT security and token rotation",
        prompt:
          "You mentioned authentication. What is the security risk of storing a JWT in `localStorage`, and how do you handle revoking a compromised token?",
        expectedTerms: ["xss", "httponly", "cookie", "refresh", "expiry", "blacklist", "denylist", "rotat", "short-lived"],
        hint: "Contrast XSS exposure in localStorage with HttpOnly cookies, short-lived access tokens, and refresh-token rotation or revocation lists.",
        sampleProfessionalAnswer:
          "Storing JWTs in localStorage exposes them to XSS attacks. I prefer short-lived access tokens paired with HttpOnly, Secure, SameSite refresh cookies and server-side rotation or a Redis denylist for immediate revocation.",
        vocab: {
          term: "refresh token rotation",
          definition: "Issuing a new refresh token on each use and invalidating the old one to detect theft.",
          exampleSentence: "Refresh token rotation lets us revoke compromised sessions quickly.",
          explanationNote: "የተሰረቀ token ለመለየትና ለማቆም refresh token በየጊዜው መቀየር።",
        },
      },
    },
  ];

  for (const candidate of candidates) {
    if (
      candidate.pattern.test(lower) &&
      !alreadyAskedText.includes(candidate.item.prompt.slice(0, 35).toLowerCase())
    ) {
      return candidate.item;
    }
  }
  return null;
}

export function generateLocalInterviewReply(input: TutorReplyInput): TutorReplyOutput {
  const ctx = extractInterviewContextFromHistory(input.history, input.latestUserMessage);
  const tier = resolveExperienceTier(ctx.experienceLevel, input.proficiencyLevel);
  const wantsAmharic = input.explanationLanguageCode === "am";
  const allAssistantText = input.history
    .filter((m) => m.role === "assistant")
    .map((m) => m.content)
    .join("\n")
    .toLowerCase();

  // Phase 1: Field not selected yet
  if (!ctx.fieldLabel) {
    const reply =
      `Welcome, ${input.learnerName}! Before we begin, which role would you like to practice (for example, Backend Developer, Full-Stack Developer, Frontend Developer, Software Engineer, UI/UX Designer, or Data Scientist) and what is your experience level (Entry-level, Junior, Mid-level, or Senior)?`;
    return {
      reply,
      gentleCorrection: null,
      explanationNote: wantsAmharic
        ? "በመጀመሪያ መለማመድ የሚፈልጉትን የስራ ዘርፍ እና የልምድ ደረጃ ይምረጡ።"
        : "Pick a role and experience level so I can ask targeted technical questions and coach your professional English.",
      suggestedFollowUpVocab: [
        {
          term: "specialize in",
          definition: "To focus deeply on a particular engineering area or domain.",
          exampleSentence: "I specialize in backend development with Node.js and PostgreSQL.",
          explanationNote: "በአንድ የስራ ዘርፍ ላይ ማተኮርን ለመግለጽ።",
        },
      ],
      interviewCoaching: {
        technicalScore: null,
        englishScore: null,
        technicalNote: null,
        originalPhrase: null,
        betterExpression: null,
        whyItHelps: null,
        nextDifficulty: null,
        followUpType: "discovery",
      },
      providerId: "demo-local",
      modelName: "lingora-guided-v2",
    };
  }

  const fieldLabel = ctx.fieldLabel;
  const fieldQuestions = getQuestionsForField(ctx.field?.id ?? null, tier, fieldLabel);

  // Detect if this turn is just the user selecting their field & experience level
  const isSetupTurn =
    ctx.userAnswerCount === 1 &&
    (/\b(practice|interview|would like|want to|let'?s do|focus on)\b/i.test(input.latestUserMessage) ||
      input.latestUserMessage.trim().split(/\s+/).length <= 12);

  if (isSetupTurn) {
    const firstQuestion = fieldQuestions[0]!;
    const expNote = ctx.experienceLevel
      ? `${ctx.experienceLevel} ${fieldLabel}`
      : `${fieldLabel}`;
    const askExp = ctx.experienceLevel
      ? ""
      : " (Also let me know if you are Entry-level, Junior, Mid-level, or Senior so I can adjust the depth.)";

    return {
      reply: `Great, let's run a realistic ${expNote} interview and sharpen your professional English as we go.${askExp} ${firstQuestion.prompt}`,
      gentleCorrection: null,
      explanationNote: wantsAmharic
        ? `ለ ${fieldLabel} የተዘጋጀ ቴክኒካል ጥያቄ። በሙሉ እና ሙያዊ ዓረፍተ ነገሮች ለመመለስ ይሞክሩ።`
        : `Answer in complete, professional sentences using concrete ${fieldLabel} terms. I will evaluate both your technical depth and your English phrasing.`,
      suggestedFollowUpVocab: [firstQuestion.vocab],
      interviewCoaching: {
        technicalScore: null,
        englishScore: null,
        technicalNote: `Interview configured for ${expNote} covering real-world ${firstQuestion.topic.toLowerCase()} and follow-ups.`,
        originalPhrase: null,
        betterExpression: null,
        whyItHelps: null,
        nextDifficulty:
          tier === "senior" ? "advanced" : tier === "mid" ? "intermediate" : "foundational",
        followUpType: "discovery",
      },
      providerId: "demo-local",
      modelName: "lingora-guided-v2",
    };
  }

  // Substantive interview turn: evaluate BOTH technical content & professional English
  const lastQuestion = findLastAskedQuestion(input.history, fieldQuestions);
  const englishEval = evaluateProfessionalEnglish(
    input.latestUserMessage,
    lastQuestion,
    fieldLabel
  );

  const lowerMsg = input.latestUserMessage.toLowerCase();
  const matchedTerms = lastQuestion
    ? lastQuestion.expectedTerms.filter((term) => lowerMsg.includes(term.toLowerCase()))
    : [];
  const missingTerms = lastQuestion
    ? lastQuestion.expectedTerms
        .filter((term) => !lowerMsg.includes(term.toLowerCase()))
        .slice(0, 3)
    : [];

  let technicalScore = 3;
  let technicalNote = "";
  let followUpType: InterviewCoaching["followUpType"] = "next_topic";

  if (englishEval.isDontKnow) {
    technicalScore = 1;
    followUpType = "hint";
    technicalNote = lastQuestion
      ? `Key hint for ${lastQuestion.topic}: ${lastQuestion.hint}`
      : `Try breaking the ${fieldLabel} problem down into requirements, data flow, and trade-offs.`;
  } else if (lastQuestion) {
    if (matchedTerms.length >= 3) {
      technicalScore = matchedTerms.length >= 5 ? 5 : 4;
      technicalNote = `Strong coverage of ${lastQuestion.topic} (${matchedTerms.slice(0, 3).join(", ")}).${
        missingTerms.length > 0
          ? ` To sound even stronger, also mention ${missingTerms.slice(0, 2).join(" and ")}.`
          : ""
      }`;
      followUpType = "next_topic";
    } else if (matchedTerms.length >= 1) {
      technicalScore = 3;
      technicalNote = `You touched on ${matchedTerms.join(", ")}. For a stronger ${ctx.experienceLevel ?? "interview"} ${fieldLabel} answer, also cover ${missingTerms.join(", ")}.`;
      followUpType = "probe";
    } else {
      technicalScore = 2;
      technicalNote = `Your answer did not yet address core ${lastQuestion.topic} concepts. In a ${fieldLabel} interview, mention terms like ${missingTerms.join(", ")}.`;
      followUpType = "hint";
    }
  } else {
    const wordCount = input.latestUserMessage.trim().split(/\s+/).filter(Boolean).length;
    technicalScore = wordCount >= 18 ? 3 : 2;
    technicalNote = `Include concrete ${fieldLabel} terms, architectural decisions, and measurable trade-offs instead of general statements.`;
    followUpType = "probe";
  }

  // Pick next question: prefer specific tech mentioned by user, otherwise next unasked field question
  const techFollowUp = detectTechFollowUp(
    input.latestUserMessage,
    allAssistantText,
    tier
  );
  const nextUnasked =
    fieldQuestions.find(
      (q) => !allAssistantText.includes(q.prompt.slice(0, 40).toLowerCase())
    ) ?? fieldQuestions[ctx.userAnswerCount % fieldQuestions.length]!;

  const nextQuestion =
    englishEval.isDontKnow && lastQuestion
      ? lastQuestion
      : techFollowUp ?? nextUnasked;

  // Build crisp, honest, coaching-first reply
  let leadIn = "";
  if (englishEval.isDontKnow && lastQuestion) {
    leadIn = `No problem, that happens in real interviews. Here is a quick hint: ${lastQuestion.hint} Try answering again in your own professional words using the suggested phrasing below.`;
  } else if (englishEval.isWeakOrShort && englishEval.betterExpression) {
    leadIn = `Let's make that answer much stronger and more professional for a ${fieldLabel} interview. Try phrasing it more specifically—check the Professional English suggestion below before continuing.`;
  } else if (technicalScore <= 2 && lastQuestion) {
    leadIn = `Thanks for answering. For a ${ctx.experienceLevel ?? ""} ${fieldLabel} role, an interviewer will expect more technical depth around ${missingTerms.slice(0, 2).join(" and ")}.`;
  } else {
    leadIn = `Good point${matchedTerms.length > 0 ? ` mentioning ${matchedTerms[0]}` : ""}. Check the coaching note below for an even more polished way to phrase it.`;
  }

  const reply =
    englishEval.isDontKnow && lastQuestion
      ? leadIn
      : `${leadIn} ${nextQuestion.prompt}`;

  const gentleCorrection = englishEval.betterExpression
    ? `Professional version: "${englishEval.betterExpression}"`
    : null;

  const explanationNote = wantsAmharic
    ? englishEval.explanationAm ?? "ጥሩ ሙከራ ነው፤ ትክክለኛ ቴክኒካል ቃላትን በመጨመር መልስዎን ያጠናክሩ።"
    : englishEval.whyItHelps ??
      (input.requestExplanation
        ? `In ${fieldLabel} interviews, combine clear technical reasoning with concise, confident phrasing.`
        : null);

  return {
    reply,
    gentleCorrection,
    explanationNote,
    suggestedFollowUpVocab: [nextQuestion.vocab],
    interviewCoaching: {
      technicalScore,
      englishScore: englishEval.englishScore,
      technicalNote,
      originalPhrase: englishEval.originalPhrase,
      betterExpression: englishEval.betterExpression,
      whyItHelps: englishEval.whyItHelps,
      nextDifficulty:
        technicalScore >= 4
          ? "advanced"
          : technicalScore >= 3
          ? "intermediate"
          : "foundational",
      followUpType,
    },
    providerId: "demo-local",
    modelName: "lingora-guided-v2",
  };
}

export function generateLocalInterviewFeedback(
  input: SessionFeedbackInput
): SessionFeedbackOutput {
  const ctx = extractInterviewContextFromHistory(input.history);
  const fieldLabel = ctx.fieldLabel ?? "Technical Role";
  const tier = resolveExperienceTier(ctx.experienceLevel, input.proficiencyLevel);
  const questions = getQuestionsForField(ctx.field?.id ?? null, tier, fieldLabel);
  const userMessages = input.history.filter((m) => m.role === "user");
  const totalWords = userMessages.reduce(
    (sum, m) => sum + m.content.trim().split(/\s+/).filter(Boolean).length,
    0
  );

  const weakAnswerRewrites: InterviewAssessment["weakAnswerRewrites"] = [];
  const importantMistakes: MistakeFeedback[] = [];

  for (let i = 0; i < userMessages.length; i += 1) {
    const msg = userMessages[i]!;
    const evalResult = evaluateProfessionalEnglish(
      msg.content,
      questions[i % questions.length] ?? null,
      fieldLabel
    );
    if (evalResult.isWeakOrShort && evalResult.betterExpression) {
      weakAnswerRewrites.push({
        originalAnswer: msg.content,
        improvedAnswer: evalResult.betterExpression,
        whyItIsStronger:
          evalResult.whyItHelps ??
          "Replaces casual or short wording with structured, role-specific language.",
      });
      importantMistakes.push({
        original: evalResult.originalPhrase ?? msg.content,
        gentleNote: evalResult.betterExpression,
        explanation:
          input.explanationLanguageCode === "am"
            ? evalResult.explanationAm ?? evalResult.whyItHelps ?? ""
            : evalResult.whyItHelps ?? "",
      });
    }
  }

  const betterExpressions: BetterExpression[] = [
    {
      context: "Explaining a technology choice professionally",
      naturalPhrase:
        "I selected this stack because it matched our query patterns, scalability requirements, and maintainability goals.",
      whyItHelps: 'Much stronger than "I used it because it is easy."',
    },
    {
      context: "Handling an unfamiliar technical question",
      naturalPhrase:
        "I haven't worked with that in production yet, but here is how I would reason through the trade-offs step by step.",
      whyItHelps: "Demonstrates honesty and structured engineering thinking.",
    },
  ];

  const topicsToStudy = questions.slice(0, 4).map((q) => q.topic);

  return {
    whatWentWell: [
      `Completed ${userMessages.length} ${userMessages.length === 1 ? "turn" : "turns"} (${totalWords} words) in a ${fieldLabel} mock interview.`,
      "Engaged directly with role-specific technical questions and practiced professional phrasing.",
    ],
    importantMistakes: importantMistakes.slice(0, 3),
    betterExpressions,
    newVocabulary: questions.slice(0, 3).map((q) => q.vocab),
    grammarSuggestions: [
      "Avoid filler words like 'just', 'stuff', 'things', and 'maybe' during technical explanations.",
      "Structure answers as Context -> Decision -> Trade-off -> Outcome using clear connectors.",
    ],
    recommendedNextActivity: `Retry the ${fieldLabel} interview at the ${ctx.experienceLevel ?? "next"} level and aim to use at least 3 technical terms per answer.`,
    encouragementSummary: `Nice work practicing ${fieldLabel} speaking, ${input.learnerName}. Reviewing the rewritten answers below will rapidly sharpen how confident and senior you sound.`,
    estimatedLevelSnapshot: input.proficiencyLevel,
    interviewAssessment: {
      fieldDetected: fieldLabel,
      experienceDetected: ctx.experienceLevel ?? "Not specified",
      technicalKnowledge: `Practiced core ${fieldLabel} concepts (${topicsToStudy.slice(0, 2).join(" and ")}). Add specific architectural terms and trade-offs for stronger scores.`,
      englishGrammar:
        importantMistakes.length > 0
          ? "Watch for short fragments or casual verbs; replace them with complete professional sentences."
          : "Sentences were generally clear; focus on tightening precision and technical phrasing.",
      professionalVocabulary:
        "Replace generic words like 'made', 'easy', 'good', and 'stuff' with precise engineering verbs and nouns.",
      communicationClarity:
        "Keep answers focused: state your direct answer in sentence one, then explain why and one trade-off.",
      answerStructure:
        "Use a clear pattern: Context -> Technical decision -> Reason/trade-off -> Measurable impact.",
      areasOfImprovement: [
        `Expand answers with exact ${fieldLabel} terminology`,
        "Eliminate casual or overly brief replies",
        "Explain trade-offs rather than just naming tools",
      ],
      recommendedExpressions: betterExpressions.map((b) => b.naturalPhrase),
      topicsToStudy,
      weakAnswerRewrites: weakAnswerRewrites.slice(0, 3),
      practicalExercises: [
        `Record a 45-second answer for: "${questions[0]!.prompt}"`,
        "Rewrite two casual sentences from this session using action verbs (designed, implemented, optimized).",
      ],
    },
    providerId: "demo-local",
  };
}
