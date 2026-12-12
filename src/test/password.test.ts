import { describe, expect, it } from "vitest";
import { isStrongPassword } from "@/lib/password";

describe("password rules", () => {
  it("accepts upper + number + special", () => expect(isStrongPassword("Intern#2026")).toBe(true));
  it("rejects without uppercase", () => expect(isStrongPassword("intern#2026")).toBe(false));
  it("rejects without number", () => expect(isStrongPassword("Intern#abcd")).toBe(false));
  it("rejects without special character", () => expect(isStrongPassword("Intern2026")).toBe(false));
});
