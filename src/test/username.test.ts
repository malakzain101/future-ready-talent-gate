import { describe, expect, it } from "vitest";
import { isValidUsername, normalizeUsername } from "@/lib/username";

describe("student username rules", () => {
  it("requires a username", () => expect(isValidUsername("")).toBe(false));
  it("accepts lowercase letters, numbers, and underscores", () => expect(isValidUsername("student_2026")).toBe(true));
  it("normalizes surrounding spaces and uppercase letters", () => expect(normalizeUsername("  Student_2026  ")).toBe("student_2026"));
  it("rejects spaces inside the username", () => expect(isValidUsername("student 2026")).toBe(false));
  it("rejects names shorter than three characters", () => expect(isValidUsername("ab")).toBe(false));
  it("rejects names longer than thirty characters", () => expect(isValidUsername("a".repeat(31))).toBe(false));
});
