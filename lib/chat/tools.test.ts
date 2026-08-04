import { describe, expect, it } from "vitest";

import { CASE_STUDY_SECTIONS, PROJECTS } from "@/lib/site";

import { executeLinkToSection, LINK_TO_SECTION_DECLARATION } from "@/lib/chat/tools";

describe("executeLinkToSection", () => {
  it("resolves a valid project/section pair to the correct deep link and label", () => {
    const result = executeLinkToSection({ project: "cogent", section: "results" });

    expect(result).toEqual({
      ok: true,
      href: "/projects#cogent-results",
      label: "Cogent-AI — Results",
    });
  });

  it("resolves every real (project, section) combination without error", () => {
    for (const project of PROJECTS) {
      for (const section of CASE_STUDY_SECTIONS) {
        const result = executeLinkToSection({ project: project.slug, section: section.slug });
        expect(result.ok).toBe(true);
      }
    }
  });

  it("rejects a hallucinated project slug instead of producing a link", () => {
    const result = executeLinkToSection({ project: "nonexistent-project", section: "architecture" });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("nonexistent-project");
      expect(result.error).toContain("atlas");
      expect(result.error).toContain("cogent");
    }
  });

  it("rejects a hallucinated section slug instead of producing a link", () => {
    const result = executeLinkToSection({ project: "atlas", section: "nonexistent-section" });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("nonexistent-section");
      expect(result.error).toContain("problem");
      expect(result.error).toContain("results");
    }
  });

  it("checks project validity before section validity", () => {
    const result = executeLinkToSection({ project: "bogus", section: "also-bogus" });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("bogus");
      expect(result.error).not.toContain("also-bogus");
    }
  });
});

describe("LINK_TO_SECTION_DECLARATION", () => {
  it("enumerates exactly the live project slugs — the closure that makes a hallucinated slug unemittable", () => {
    expect(LINK_TO_SECTION_DECLARATION.parameters.properties.project.enum).toEqual(
      PROJECTS.map((p) => p.slug),
    );
  });

  it("enumerates exactly the live case-study section slugs", () => {
    expect(LINK_TO_SECTION_DECLARATION.parameters.properties.section.enum).toEqual(
      CASE_STUDY_SECTIONS.map((s) => s.slug),
    );
  });

  it("requires both project and section", () => {
    expect(LINK_TO_SECTION_DECLARATION.parameters.required).toEqual(["project", "section"]);
  });
});
