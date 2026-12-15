import { describe, expect, it } from "vitest";
import { ageFrom, birthDateError, gpaError, passedTaskCount, isRecommended } from "@/lib/student-rules";

const today = new Date(2026, 11, 14);
describe("student rules", () => {
  it("accepts a student who turns 18 today", () => expect(birthDateError("2008-12-14", today)).toBeNull());
  it("rejects a student one day under 18", () => expect(birthDateError("2008-12-15", today)).toBe("Must be at least 18 years old to register."));
  it("rejects a future birth date", () => expect(birthDateError("2030-01-01", today)).not.toBeNull());
  it("computes age before the birthday", () => expect(ageFrom("2000-12-20", today)).toBe(25));
  it("rejects GPA above 4.00", () => expect(gpaError("4.01")).not.toBeNull());
  it("rejects negative GPA", () => expect(gpaError("-0.5")).not.toBeNull());
  it("accepts GPA 4.00", () => expect(gpaError("4.00")).toBeNull());
  it("counts only grades of 70 or more", () => expect(passedTaskCount([{ task_id: "a", grade: 70 }, { task_id: "b", grade: 69 }])).toBe(1));
  it("does not recommend a student with only nine passed tasks", () => expect(isRecommended(9)).toBe(false));
  it("recommends a student from ten passed tasks onward", () => {
    expect(isRecommended(10)).toBe(true);
    expect(isRecommended(11)).toBe(true);
  });
  it("counts a passed task only once", () => expect(passedTaskCount([{ task_id: "a", grade: 70 }, { task_id: "a", grade: 90 }])).toBe(1));
});
