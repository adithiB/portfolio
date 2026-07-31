import {
  CASE_STUDY_SECTIONS,
  caseStudySectionId,
  type CaseStudySection,
  PROJECTS,
  type ProjectSlug,
} from "@/lib/site";

const PROJECT_SLUGS = PROJECTS.map((p) => p.slug) as readonly ProjectSlug[];
const SECTION_SLUGS = CASE_STUDY_SECTIONS.map(
  (s) => s.slug,
) as readonly CaseStudySection["slug"][];

/**
 * Gemini function declaration for `link_to_section` — spec §10's one tool.
 * `enum` on both params is the closure that makes a hallucinated slug
 * impossible to *emit* in the first place, not just something we'd catch
 * after the fact.
 */
export const LINK_TO_SECTION_DECLARATION = {
  name: "link_to_section",
  description:
    "Return a deep link to a specific section of one of Adithi's case studies (Atlas or Cogent-AI), so the visitor can read the full detail themselves. Call this whenever an answer references something documented in a specific case-study section.",
  parameters: {
    type: "OBJECT",
    properties: {
      project: {
        type: "STRING",
        enum: PROJECT_SLUGS as string[],
        description: "Which project's case study to link into.",
      },
      section: {
        type: "STRING",
        enum: SECTION_SLUGS as string[],
        description:
          "Which section of that case study: problem, architecture, decisions, tradeoffs, or results.",
      },
    },
    required: ["project", "section"],
  },
} as const;

export type LinkToSectionArgs = {
  readonly project: string;
  readonly section: string;
};

export type LinkToSectionResult =
  | { readonly ok: true; readonly href: string; readonly label: string }
  | { readonly ok: false; readonly error: string };

/**
 * Pure — no I/O, no network, no filesystem. This is what makes the
 * function-calling loop structurally incapable of hanging (spec §10,
 * decision 2): there is no failure mode here that isn't a validation
 * result, so a malformed or hallucinated call fails fast with a message
 * the model can react to, rather than stalling the request.
 */
export function executeLinkToSection(args: LinkToSectionArgs): LinkToSectionResult {
  const project = PROJECT_SLUGS.find((slug) => slug === args.project);
  if (!project) {
    return {
      ok: false,
      error: `Unknown project "${args.project}". Valid values: ${PROJECT_SLUGS.join(", ")}.`,
    };
  }

  const section = SECTION_SLUGS.find((slug) => slug === args.section);
  if (!section) {
    return {
      ok: false,
      error: `Unknown section "${args.section}". Valid values: ${SECTION_SLUGS.join(", ")}.`,
    };
  }

  const projectName = PROJECTS.find((p) => p.slug === project)?.name ?? project;
  const sectionLabel =
    CASE_STUDY_SECTIONS.find((s) => s.slug === section)?.label ?? section;

  return {
    ok: true,
    href: `/projects#${caseStudySectionId(project, section)}`,
    label: `${projectName} — ${sectionLabel}`,
  };
}
