export const TASK_PASS_MARK = 70;

export function parseRequirements(value: string): string[] {
  return value.split("\n").map((line) => line.trim()).filter(Boolean);
}

export function requirementGrade(met: number, total: number): number {
  if (total <= 0 || met < 0 || met > total) throw new Error("Invalid requirement counts");
  return Math.round((met / total) * 100);
}

export function solutionPassed(grade: number): boolean {
  return grade >= TASK_PASS_MARK;
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export type RequirementResult = { requirement: string; met: boolean; evidence: string };

export function readRequirementResults(value: unknown): RequirementResult[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    return typeof row["requirement"] === "string" && typeof row["met"] === "boolean" && typeof row["evidence"] === "string"
      ? [{ requirement: row["requirement"], met: row["met"], evidence: row["evidence"] }]
      : [];
  });
}
