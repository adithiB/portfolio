import type { CaseStudyContent } from "@/lib/case-studies/types";

const ADR_BASE = "https://github.com/adithiB/cogent/blob/main/docs/adr";

/**
 * DRAFT FOR ADITHI'S REVIEW.
 *
 * Sourced from cogent/README.md and cogent/docs/adr/README.md (both read in
 * full for this draft) plus cogent/docs/known-issues.md. One claim from
 * portfolio-plan.md's original résumé bullet did NOT hold up against the
 * repo and is corrected here rather than carried forward - see the chat
 * message accompanying this draft:
 *
 * "polyglot persistence (Postgres + DynamoDB)" and "AWS Lambda" - ADR-0002
 * explicitly REJECTS DynamoDB ("DynamoDB was rejected, deliberately.
 * Postgres with named aggregation functions") and the actual deploy
 * topology (README, confirmed) is Vercel (web) + Render (API, Docker) +
 * Neon (Postgres) - no Lambda anywhere in what was built. This looks like a
 * planning-doc bullet that predates ADR-0002 and was never updated after
 * the pivot.
 */
export const cogentCaseStudy: CaseStudyContent = {
  slug: "cogent",
  name: "Cogent-AI",
  repoUrl: "https://github.com/adithiB/cogent",
  problem: [
    "Cogent-AI is a multi-tenant LLM cost and observability platform - ingest usage events from your services, read them back as an itemized statement, set budget alerts, and ask questions about your spend in plain English.",
    "The natural-language assistant is the point of the project, not a bolted-on feature: an LLM that maps a question onto a closed set of allow-listed query functions, with tenant isolation and a compute ceiling that hold by construction rather than by prompt instruction.",
  ],
  architecture: {
    paragraphs: [
      "Three managed services, one of which the browser never talks to directly. The browser calls the API directly - nothing is proxied through Next.js - which makes web and API genuinely cross-site; both auth cookies carry SameSite=None; Secure in the deployed environment because of that.",
      "The NL-query assistant runs against a local Ollama daemon rather than a hosted model API. No paid APIs are used anywhere in the project, and no free-tier host can reliably run the required local model without idle-suspend cold starts. Production therefore exposes the assistant's real 503 degraded state rather than faking a working demo; the assistant works end-to-end against the local stack.",
    ],
    diagram: {
      caption:
        "Deployed topology - transcribed from cogent/README.md's own architecture diagram, not redrawn from memory.",
      tiers: [
        {
          id: "actors",
          nodes: [
            { id: "browser", label: "Browser" },
            {
              id: "services",
              label: "Your services",
              sublabel: "machine-to-machine",
            },
          ],
        },
        {
          id: "app",
          nodes: [
            {
              id: "web",
              label: "web",
              sublabel: "Next.js App Router · Vercel",
            },
            { id: "api", label: "api", sublabel: "NestJS · Render (Docker)" },
          ],
        },
        {
          id: "data",
          nodes: [
            { id: "db", label: "Postgres", sublabel: "Neon - pooled" },
            {
              id: "ollama",
              label: "Ollama",
              sublabel: "llama3.2:3B - local only, not in prod",
            },
          ],
        },
      ],
      edges: [
        { from: "browser", to: "web", label: "static + RSC payloads" },
        {
          from: "browser",
          to: "api",
          label: "fetch, credentials: include",
          note: "httpOnly cookie, SameSite=None",
        },
        {
          from: "services",
          to: "api",
          label: "POST /v1/events",
          note: "Bearer API key",
        },
        { from: "api", to: "db", label: "" },
        {
          from: "api",
          to: "ollama",
          label: "POST /api/chat with tools",
          note: "unreachable in prod, real 503",
        },
      ],
    },
  },
  decisions: [
    {
      claim:
        "Tenant isolation is enforced at the query layer, not the route - every data-access function takes a mandatory TenantScope, constructed only by the token verifier, because the NL-query assistant is a non-HTTP caller of the data layer that a route guard alone wouldn't cover.",
      adrLabel: "ADR-0001",
      adrHref: `${ADR_BASE}/0001-hand-rolled-jwt-and-org-scoped-rbac.md`,
    },
    {
      claim:
        'Auth is hand-rolled and hybrid, not "stateless JWT": a 15-minute HS256 access token plus an opaque, database-backed refresh token with reuse detection, which re-reads membership on every refresh so a demotion or removal takes effect within one refresh interval with no denylist.',
      adrLabel: "ADR-0001",
      adrHref: `${ADR_BASE}/0001-hand-rolled-jwt-and-org-scoped-rbac.md`,
    },
    {
      claim:
        "DynamoDB was rejected deliberately - Postgres with named aggregation functions and money stored as integer micro-dollars end to end, so billing math never touches a float. Choosing not to introduce another database was the judgment call, not adding one for its own sake.",
      adrLabel: "ADR-0002",
      adrHref: `${ADR_BASE}/0002-usage-event-persistence-single-path-ingestion-and-named-aggregation-layer.md`,
    },
    {
      claim:
        "The NL-query assistant's allow-list is the tool set: five schema-validated tools, no code path where model output becomes SQL, and intent (point vs. slice) is derived server-side so the model can't assert a discriminator it doesn't control.",
      adrLabel: "ADR-0003, ADR-0004",
      adrHref: `${ADR_BASE}/0004-nl-query-assistant-function-calling-intent-and-cost-cap.md`,
    },
    {
      claim:
        "The cost ceiling was originally designed as a $0.02-per-query dollar cap on a hosted model - then, before that code shipped, the amendment records the premise was wrong for a no-paid-API project and re-derives the guardrail as a compute budget (a pre-compute token gate plus a measured wall-clock timeout) instead of quietly rewriting the original claim away.",
      adrLabel: "ADR-0004 (amendment)",
      adrHref: `${ADR_BASE}/0004-nl-query-assistant-function-calling-intent-and-cost-cap.md`,
    },
  ],
  tradeoffs: [
    "SQS-backed async ingestion is designed but not built - the ingestion endpoint is one synchronous path (POST /v1/events, Bearer API key resolving the org from the key, never from the payload). At demo data volume one path suffices; at the scale this product targets, the queue is the first thing I'd add, and the 201→202 contract change it forces is already named in ADR-0002.",
    "Postgres Row-Level Security and a Redis jti denylist (to close the ≤15-minute access-token revocation window) are both designed, not built - the window is an accepted residual for this data, with the escalation path named in ADR-0001 rather than left unexamined.",
    "The hourly query-count throttle is deliberately not built: the per-query compute ceiling already closes the cost hole, and a volume throttle is a control the demo never actually exercises - building it now would be effort spent ahead of a real need.",
    "The NL-query assistant's e2e tests exposed a test-harness gap rather than an authentication defect: createNestApplication() bypassed main.ts and therefore never registered cookie-parser, causing authenticated requests to fail with 401 before reaching the real auth path. The production path was verified independently; the fix belongs in the e2e bootstrap rather than the authentication implementation.",
  ],
  results: {
    demoImages: [
      {
        src: "/case-studies/cogent/assistant-point-answer.png",
        width: 2880,
        height: 1800,
        alt: "The NL-query assistant answering a real question about spend, with a mapped: provenance tag and a real token/latency usage meter",
        caption:
          "The assistant answering a real question against real ingested usage data - captured against a live local Ollama daemon, not mocked.",
      },
      {
        src: "/case-studies/cogent/assistant-slice-answer.png",
        width: 2880,
        height: 1800,
        alt: "The NL-query assistant answering a grouped 'slice' question, with the statement below re-scoped to match",
        caption:
          'A grouped ("slice") question - the statement below the answer re-scopes to match, live.',
      },
    ],
    paragraphs: [
      "Live on Vercel (web) and Render (API), backed by Neon Postgres. Sign-up creates a tenant - the org you create is yours alone. Render's free tier spins down when idle, so the first request after a quiet period takes 10–15s to cold-start.",
      "The NL-query assistant shows its real 'Couldn't reach the query service' state on the public deploy because the local Ollama daemon is not available in production. The screenshots above were captured against the working local stack with a live model and real ingested data.",
    ],
    links: [
      { label: "Web (Next.js)", href: "https://cogent-web-theta.vercel.app" },
      { label: "API (NestJS)", href: "https://cogent-api.onrender.com" },
      { label: "Source", href: "https://github.com/adithiB/cogent" },
      {
        label: "Demo walkthrough",
        href: "https://github.com/adithiB/cogent/blob/main/docs/demo-walkthrough.md",
      },
    ],
    resumeBullets: [
      "Built a full-stack multi-tenant LLM observability platform (Next.js, NestJS, Postgres) with a natural-language query assistant bound to five allow-listed, schema-validated functions and a pre-compute token budget enforced before any model call.",
      "Designed org-scoped RBAC enforced at the data-access layer - not the route - so a non-HTTP caller of the data layer (the NL-query assistant) is covered by the same tenant-isolation guarantee as every HTTP endpoint.",
    ],
  },
};
