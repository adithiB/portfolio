import { atlasCaseStudy } from "@/lib/case-studies/atlas";
import { cogentCaseStudy } from "@/lib/case-studies/cogent";
import type { CaseStudyContent } from "@/lib/case-studies/types";
import { PROFILE_FACTS } from "@/lib/chat/profile";

/**
 * Serialises one case study's *existing, already-verified* content into a
 * plain-text digest - never re-authored. If the case study prose changes,
 * this changes with it automatically on next build, so the widget's answers
 * cannot drift from the page it deep-links into (spec §10, decision 3).
 */
function serialiseCaseStudy(content: CaseStudyContent): string {
  const decisions = content.decisions
    .map((d) => `- ${d.claim} (${d.adrLabel})`)
    .join("\n");

  const resultLinks = content.results.links
    .map((l) => `- ${l.label}: ${l.href}`)
    .join("\n");

  return `
## ${content.name}

### Problem / context
${content.problem.join("\n\n")}

### Architecture
${content.architecture.paragraphs.join("\n\n")}

### Key decisions
${decisions}

### Tradeoffs & what I'd change
${content.tradeoffs.join("\n\n")}

### Results / status
${content.results.paragraphs.join("\n\n")}

Links:
${resultLinks}
`.trim();
}

/**
 * The full grounding corpus - résumé facts + both case studies - assembled
 * once at module load as a build-time constant, not fetched at request time
 * (spec §10, decision 3). ~17KB of source text, well under Flash's context
 * window; the binding free-tier constraint is requests/day, not tokens, so
 * prompt-stuffing this costs nothing in the currency that's actually scarce.
 */
export const GROUNDING_CORPUS = `
# Background

${PROFILE_FACTS}

# Case studies

${serialiseCaseStudy(atlasCaseStudy)}

${serialiseCaseStudy(cogentCaseStudy)}
`.trim();
