import { useEffect } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { emptyLocations, type SiteLocations } from "./site-locations";

export const siteLocationsQuery = queryOptions({
  queryKey: ["site-locations"], staleTime: 0,
  queryFn: async (): Promise<SiteLocations> => {
    const [zones, buildings] = await Promise.all([
      supabase.from("site_zones").select("id,name,active").order("name"),
      supabase.from("site_buildings").select("id,zone_id,name,active").order("name"),
    ]);
    if (zones.error || buildings.error) throw new Error("Senarai zon dan bangunan gagal dimuatkan.");
    return { zones: zones.data ?? [], buildings: buildings.data ?? [] };
  },
});
export function useSiteLocations(realtime = false) {
  const queryClient = useQueryClient();
  const query = useQuery(siteLocationsQuery);
  useEffect(() => {
    if (!realtime) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let subscribed = false;
    const invalidate = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void queryClient.invalidateQueries({ queryKey: siteLocationsQuery.queryKey }), 100);
    };
    const channel = supabase.channel("site-locations", { config: { private: true } })
      .on("broadcast", { event: "locations_changed" }, invalidate)
      .subscribe((status) => {
        if (status !== "SUBSCRIBED") return;
        const state = queryClient.getQueryState(siteLocationsQuery.queryKey);
        if (subscribed || (state?.fetchStatus !== "fetching" && Date.now() - (state?.dataUpdatedAt ?? 0) > 10000)) invalidate();
        subscribed = true;
      });
    return () => { clearTimeout(timer); void supabase.removeChannel(channel); };
  }, [queryClient, realtime]);
  return { ...query, data: query.data ?? emptyLocations };
}
