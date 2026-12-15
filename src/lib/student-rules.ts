export const GPA_MIN = 0;
export const GPA_MAX = 4;
export const MIN_AGE = 18;
export const GRADUATION_TASKS = 10;

export function isRecommended(passedTasks: number): boolean {
  return passedTasks >= GRADUATION_TASKS;
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function maxBirthDate(today = new Date()): string {
  return iso(new Date(today.getFullYear() - MIN_AGE, today.getMonth(), today.getDate()));
}

export function ageFrom(dob: string, today = new Date()): number {
  const [y, m, d] = dob.split("-").map(Number);
  let age = today.getFullYear() - y!;
  if (today.getMonth() + 1 < m! || (today.getMonth() + 1 === m! && today.getDate() < d!)) age--;
  return age;
}

export function birthDateError(dob: string, today = new Date()): string | null {
  if (!dob) return null;
  return dob > maxBirthDate(today) ? "Must be at least 18 years old to register." : null;
}

export function gpaError(value: string): string | null {
  if (value === "") return "GPA is required";
  const n = Number(value);
  if (!Number.isFinite(n) || n < GPA_MIN || n > GPA_MAX) return "GPA must be between 0.00 and 4.00";
  if (Math.round(n * 100) !== n * 100 && Math.abs(Math.round(n * 100) - n * 100) > 1e-6) return "GPA can have at most 2 decimals";
  return null;
}

export function passedTaskCount(evaluations: { task_id: string; grade: number }[]): number {
  return new Set(evaluations.filter((e) => e.grade >= 70).map((e) => e.task_id)).size;
}
