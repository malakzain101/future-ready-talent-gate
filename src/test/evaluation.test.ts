import { describe, expect, it } from "vitest";
import { parseRequirements, requirementGrade, solutionPassed } from "@/lib/evaluation";

describe("automatic task evaluation", () => {
  it("passes a solution at exactly 70 percent of requirements", () => {
    expect(solutionPassed(requirementGrade(7, 10))).toBe(true);
  });

  it("does not pass below 70 percent of requirements", () => {
    expect(solutionPassed(requirementGrade(6, 10))).toBe(false);
  });

  it("treats each non-empty requirements line as a separate requirement", () => {
    expect(parseRequirements("Responsive layout\n\nKeyboard navigation\nForm validation")).toHaveLength(3);
  });
});
