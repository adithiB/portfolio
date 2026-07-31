/**
 * Structured background facts for the chat widget's grounding corpus —
 * spec §10.
 *
 * NEEDS A HUMAN EYEBALL AGAINST public/resume.pdf BEFORE DEPLOY. The PDF's
 * text is glyph-encoded (a custom font subset with no readable ToUnicode
 * map), so it could not be extracted and diffed programmatically. This file
 * is instead built from sources already verified this build: CLAUDE.md's
 * About Me, docs/portfolio-plan.md's positioning/résumé sections, and both
 * case studies' own `resumeBullets`. If resume.pdf still contains either
 * corrected claim below, the PDF is the thing to fix, not this file:
 *   - Atlas: "independent CI/CD pipelines per module" (actual: one unified
 *     Nx job) or "zero-redeploy module registration" (true only for
 *     updating an already-registered entry, per ADR-0006's amendment).
 *   - Cogent-AI: "AWS Lambda" or "Postgres + DynamoDB" (DynamoDB was
 *     rejected — ADR-0002; no Lambda was built).
 */
export const PROFILE_FACTS = `
Name: Adithi Balaji
Role: Frontend / Platform Engineer, ~2 years at Samsung Electro-Mechanics (Bengaluru) — building the PADO Model Store platform, real Module Federation / micro-frontend experience.
Core stack: Angular, TypeScript, Module Federation (micro-frontends), REST APIs, Docker, Kubernetes, CI/CD, AI-integrated applications. Also works comfortably in React/Next.js and NestJS, as shown by the two portfolio projects below.

Relocation: Moving to Australia on a MATES (Subclass 403) visa — full work rights, no sponsorship required. Open to any city (Sydney, Melbourne, Perth, Canberra, Brisbane); not location-optimizing, first offer wins.

Contact: email adithibalaji.dev@gmail.com, GitHub github.com/adithiB, LinkedIn linkedin.com/in/adithibalaji, résumé available on the site (/resume.pdf).

Positioning: "Frontend / Platform Engineer — Module Federation, AI-Integrated Systems, AWS." Specificity over generic "frontend developer" framing.

Career highlights at Samsung Electro-Mechanics: team placed first in the yearly company review; nominated Quarter's Best Performer; built the PADO Model Store, a Module Federation platform in production use.

Why these two portfolio projects: Atlas extends the real Module Federation work from Samsung one step further (a second framework crossing the same boundary, a stricter version-identity story). Cogent-AI demonstrates a different but complementary skill set — full-stack data platform work and a cost/compute-capped AI feature — in the same LLM-observability category as funded products like Helicone, Langfuse, and PromptLayer.

Résumé bullets (Atlas): Designed and built a polyglot micro-frontend platform (Angular host + React remote) using Module Federation, including a federated AI deploy-summary module, with a runtime-fetched, origin-allow-listed, SRI-checked module registry and role-gated remote loading enforced server-side. Enforced shared-dependency version-identity for federated Angular remotes with a build-time CI gate, after finding Native Federation's own strictVersion option is schema-only and never evaluated at runtime.

Résumé bullets (Cogent-AI): Built a full-stack multi-tenant LLM observability platform (Next.js, NestJS, Postgres) with a natural-language query assistant bound to five allow-listed, schema-validated functions and a pre-compute token budget enforced before any model call. Designed org-scoped RBAC enforced at the data-access layer — not the route — so a non-HTTP caller of the data layer (the NL-query assistant) is covered by the same tenant-isolation guarantee as every HTTP endpoint.

Why three separate AI integrations (Atlas's deploy-summary remote, Cogent's NL-query assistant, this chat widget) instead of one shared service: each is scoped to its own context — deploy summaries, data queries, résumé Q&A — a deliberate architectural choice, not redundancy.
`.trim();
