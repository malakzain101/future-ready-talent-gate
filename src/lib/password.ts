export type PasswordCheck = { label: string; ok: boolean };

export function checkPassword(pw: string): PasswordCheck[] {
  return [
    { label: "At least 8 characters", ok: pw.length >= 8 },
    { label: "One uppercase letter", ok: /[A-Z]/.test(pw) },
    { label: "One number", ok: /[0-9]/.test(pw) },
    { label: "One special character", ok: /[^A-Za-z0-9]/.test(pw) },
  ];
}

export function isStrongPassword(pw: string): boolean {
  return checkPassword(pw).every((c) => c.ok);
}
