import type { CaseStudyContent } from "@/lib/case-studies/types";

const ADR_BASE = "https://github.com/adithiB/atlas/blob/main/docs/adr";

/**
 * DRAFT FOR ADITHI'S REVIEW.
 *
 * Sourced from atlas/README.md and atlas/docs/adr/README.md (both read in
 * full for this draft) plus atlas/docs/portfolio-plan.md. Two claims from
 * portfolio-plan.md's original résumé bullet were checked against the repo
 * and did NOT hold up, so they are corrected here rather than carried
 * forward — see the chat message accompanying this draft for the full note:
 *
 * 1. "independent CI/CD pipelines per module" — the actual
 *    `.github/workflows/ci.yml` is one unified job
 *    (`nx run-many -t eslint:lint test build`) across all packages, not
 *    per-module pipelines.
 * 2. "zero-redeploy module registration" — true only for updating an
 *    *already-registered* module's entry (a static-file edit to
 *    `module-registry.json`, per ADR-0006). Onboarding a genuinely new
 *    remote requires editing two source-committed allow-lists (shell +
 *    API CORS), confirmed in ADR-0006's 2026-07-16 amendment — that's a
 *    code change and a redeploy, not zero-redeploy.
 */
export const atlasCaseStudy: CaseStudyContent = {
  slug: "atlas",
  name: "Atlas",
  repoUrl: "https://github.com/adithiB/atlas",
  problem: [
    "Atlas is a polyglot micro-frontend platform: an Angular host composing an Angular remote (via Native Federation) and a React remote (via a plain ESM boundary) over a shared NestJS API, plus a federated AI deploy-summary module. It's the pattern platform-infra teams reach for once a single frontend monolith starts blocking every team's release — each remote is owned, built, and deployed independently, and the host's only job is composing them at runtime.",
    "This is a direct extension of real Module Federation work on the PADO Model Store platform at Samsung Electro-Mechanics, taken further: a second framework crossing the same boundary, and a stricter version-identity story than the original had to solve.",
  ],
  architecture: {
    paragraphs: [
      "Five independently-built, independently-deployed origins. The browser is the only thing that talks to all of them — nothing is proxied through the shell. \"Independently-deployed\" is a specific, checkable claim here, not architecture-diagram language: each of the four Netlify sites is configured to build only its own package directory directly from the repo (npm ci && nx build <project>), and Render builds the API on its own trigger — a change to remote-admin alone redeploys only remote-admin. A single unified CI job (lint/test/build across every package) gates correctness on every push, but that's a separate concern from deployment, which stays genuinely per-origin.",
      "Two federation transports are used deliberately, not by accident. remote-monitoring and ai-assistant are Angular, so they cross the boundary via Native Federation and share @angular/* as a runtime singleton with the host — fast, but it requires exact version-identity enforcement, which is handled by a build-time CI gate rather than Native Federation's own strictVersion option (which is schema-only and never evaluated at runtime). remote-admin is React, so it crosses as a plain ESM module (mount/unmount) sharing nothing with the host — immune by construction to the shared-singleton failure the Angular path has to guard against explicitly.",
    ],
    diagram: {
      caption:
        "Deployed topology — transcribed from atlas/README.md's own architecture diagram, not redrawn from memory.",
      tiers: [
        {
          id: "browser",
          nodes: [{ id: "browser", label: "Browser" }],
        },
        {
          id: "netlify",
          nodes: [
            { id: "shell", label: "shell", sublabel: "Angular host" },
            {
              id: "remote-monitoring",
              label: "remote-monitoring",
              sublabel: "Angular · Native Federation",
            },
            {
              id: "remote-admin",
              label: "remote-admin",
              sublabel: "React · plain ESM",
            },
            {
              id: "ai-assistant",
              label: "ai-assistant",
              sublabel: "Angular · Native Federation",
            },
          ],
        },
        {
          id: "api-tier",
          nodes: [{ id: "api", label: "api", sublabel: "NestJS · Render (Docker)" }],
        },
      ],
      edges: [
        { from: "browser", to: "shell", label: "index.html + env.js" },
        {
          from: "browser",
          to: "api",
          label: "GET /api/module-registry",
          note: "HttpOnly cookie, role-filtered",
        },
        {
          from: "browser",
          to: "remote-monitoring",
          label: "fetch(remoteEntry.json)",
          note: "no SRI hook",
        },
        {
          from: "browser",
          to: "remote-admin",
          label: "fetch(url, { integrity }) then import()",
          note: "SRI-enforced",
        },
        {
          from: "browser",
          to: "ai-assistant",
          label: "fetch(remoteEntry.json)",
          note: "no SRI hook",
        },
        { from: "remote-monitoring", to: "api", label: "GET /api/monitoring/resources" },
        { from: "remote-admin", to: "api", label: "GET /api/admin/team-memberships" },
        {
          from: "ai-assistant",
          to: "api",
          label: "GET /api/ai-assistant/deploy-summary/:module",
          note: "503 in prod, no Ollama",
        },
      ],
    },
  },
  decisions: [
    {
      claim:
        "Two federation transports, deliberately: Angular remotes share runtime singletons via Native Federation, enforced by a build-time CI gate; the React remote crosses as a plain ESM module instead.",
      adrLabel: "ADR-0004",
      adrHref: `${ADR_BASE}/0004-cross-framework-remote-strategy.md`,
    },
    {
      claim:
        "The module registry is runtime-fetched, origin-allow-listed, and SRI-checked — not a hardcoded manifest. A malformed or disallowed entry drops just that one entry rather than failing the whole registry.",
      adrLabel: "ADR-0006",
      adrHref: `${ADR_BASE}/0006-runtime-module-registry.md`,
    },
    {
      claim:
        "Role-gated remote loading is enforced server-side, at the registry endpoint — an unauthorized browser never even requests a bundle it can't load. Auth is a dev IdP stub standing in for Cognito behind a documented two-file swap seam.",
      adrLabel: "ADR-0007",
      adrHref: `${ADR_BASE}/0007-dev-idp-stub-and-role-gated-remote-loading.md`,
    },
    {
      claim:
        "The shell treats a remote failing to load, a remote loading but erroring at runtime, and the shell's own bootstrap failing as three structurally different states, each with its own recovery UI — not one collapsed error screen.",
      adrLabel: "ADR-0002",
      adrHref: `${ADR_BASE}/0002-shell-failure-modes.md`,
    },
  ],
  tradeoffs: [
    "kind, Helm, and ArgoCD are designed but not built for this portfolio demo — the federation boundary is fully demonstrable on independently-deployed static origins without an orchestration layer. The demo instead deploys to Netlify (four frontends, built from source) and Render (the API, Docker-built server-side), after Docker Desktop proved structurally unusable on the dev machine. The reasoning behind the K8s boundary held; only the deployment mechanism changed — and every Dockerfile is still proven working via a real local `docker compose build && up`.",
      "A genuine bug only a full local Docker Compose run caught, not a code review: remote-admin's nginx config silently dropped its CORS header on the one URL that actually needed it (an nginx `add_header` inheritance gotcha). Fixed and verified — the kind of bug that argues for actually running the full stack before calling infrastructure code done, not just reading the config.",
    "One honestly-unfixed gap: Platform Health's module cards show \"Status unknown\" in production because DeployHistoryService reads deploy info via `git log` at request time, and `.dockerignore` correctly excludes `.git` from the Docker build context — there's nothing for it to read inside a running container. What I'd change: give DeployHistoryService a build-time-injected version/commit-hash env var instead of a runtime `git log` call, so it works inside a container that never has `.git`.",
    "The AI deploy-summary card intentionally shows its real \"Summary unavailable\" (503) state on the public deploy — no LLM daemon runs in production. Ollama is free and local by design, and this project runs no paid APIs anywhere; the honest degraded state is the deliberate choice, not a gap.",
  ],
  results: {
    paragraphs: [
      "Live and running as five independently-deployed origins — start at the shell URL, which composes the other three remotes at runtime. Render's free tier spins down after inactivity, so the first API request after a quiet period takes roughly 10–15s to cold-start.",
    ],
    links: [
      { label: "Shell (Angular host)", href: "https://atlas-adithi-shell.netlify.app" },
      {
        label: "remote-monitoring (Angular)",
        href: "https://atlas-adithi-monitoring.netlify.app",
      },
      { label: "remote-admin (React)", href: "https://atlas-adithi-admin.netlify.app" },
      { label: "ai-assistant (Angular)", href: "https://atlas-adithi-ai.netlify.app" },
      { label: "API (NestJS)", href: "https://atlas-eebz.onrender.com" },
      { label: "Source", href: "https://github.com/adithiB/atlas" },
    ],
    resumeBullets: [
      "Designed and built a polyglot micro-frontend platform (Angular host + React remote) using Module Federation, including a federated AI deploy-summary module, with a runtime-fetched, origin-allow-listed, SRI-checked module registry and role-gated remote loading enforced server-side.",
      "Enforced shared-dependency version-identity for federated Angular remotes with a build-time CI gate, after finding Native Federation's own strictVersion option is schema-only and never evaluated at runtime.",
    ],
  },
};
