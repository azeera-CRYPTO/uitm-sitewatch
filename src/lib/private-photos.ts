import { supabase } from "@/integrations/supabase/client";
import { isValidInternalPhotoPath } from "./media";

/** Fetch legacy private photos as local object URLs, reauthorizing every file. */
export async function loadPrivatePhotoUrls(paths: string[]): Promise<Record<string, string>> {
  const unique = [...new Set(paths.filter(isValidInternalPhotoPath))];
  if (!unique.length) return {};
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return {};

  const entries = await Promise.all(unique.map(async (path) => {
    try {
      const response = await fetch("/api/report-photo", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ path }),
        cache: "no-store",
      });
      if (!response.ok) return null;
      const blob = await response.blob();
      return [path, URL.createObjectURL(blob)] as const;
    } catch {
      return null;
    }
  }));
  return Object.fromEntries(entries.flatMap((entry) => entry ? [entry] : []));
}

export function revokePrivatePhotoUrls(photos: Record<string, string>) {
  Object.values(photos).forEach((url) => { if (url.startsWith("blob:")) URL.revokeObjectURL(url); });
}
