import type { ReactNode } from "react";
import bg from "@/assets/workspace-bg.jpg.asset.json";

export function AuthShell({ children, side }: { children: ReactNode; side: ReactNode }) {
  return (
    <div className="relative min-h-screen">
      <img src={bg.url} alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-overlay" />
      <div className="relative mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-6 py-12 lg:grid-cols-[1.1fr_1fr]">
        <div className="text-primary-foreground">{side}</div>
        <div className="rounded-2xl bg-card/95 p-8 shadow-2xl backdrop-blur-sm">{children}</div>
      </div>
    </div>
  );
}
