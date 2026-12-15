import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import kodarLogo from "@/assets/kodar-logo.png.asset.json";

export function CompanyLogo({ path, name, className = "size-10" }: { path: string | null | undefined; name: string; className?: string }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setUrl(null);
    if (!path) return () => { active = false; };
    void supabase.storage.from("company-logos").createSignedUrl(path, 3600).then(({ data }) => {
      if (active) setUrl(data?.signedUrl ?? null);
    });
    return () => { active = false; };
  }, [path]);

  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "C";
  return (
    <Avatar className={className}>
      <AvatarImage src={url ?? kodarLogo.url} alt={url ? `${name} logo` : "Kodar logo"} className="object-cover" />
      <AvatarFallback className="bg-secondary font-display text-lg text-secondary-foreground">{initials}</AvatarFallback>
    </Avatar>
  );
}
