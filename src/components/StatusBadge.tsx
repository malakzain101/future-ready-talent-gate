export function StatusBadge({ s }: { s: string }) {
  const cls = s === "Accepted" ? "bg-success text-primary-foreground" : s === "Pending" ? "bg-secondary text-secondary-foreground" : "bg-destructive/15 text-destructive";
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>{s}</span>;
}
