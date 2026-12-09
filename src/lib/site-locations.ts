import { z } from "zod";

export type SiteZone = { id: string; name: string; active: boolean };
export type SiteBuilding = { id: string; zone_id: string; name: string; active: boolean };
export type SiteLocations = { zones: SiteZone[]; buildings: SiteBuilding[] };
export const emptyLocations: SiteLocations = { zones: [], buildings: [] };
export const locationSaveSchema = z.object({
  kind: z.enum(["zone", "building"]), id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(120), zone_id: z.string().uuid().optional(),
}).refine((v) => v.kind === "zone" || !!v.zone_id, "Pilih zon dahulu.");
export const locationDeleteSchema = z.object({ kind: z.enum(["zone", "building"]), id: z.string().uuid() });
export function assertLocationAdmin(admin: boolean | null) {
  if (admin !== true) throw new Error("Hanya admin boleh mengurus zon dan bangunan.");
}
export function zoneNames(locations: SiteLocations, historical: string[] = []) {
  return [...new Set([...locations.zones.filter((z) => z.active).map((z) => z.name), ...historical.filter(Boolean)])];
}
export function buildingNames(locations: SiteLocations, zone: string, original?: { zone: string; building: string }) {
  const activeZone = locations.zones.find((z) => z.active && z.name === zone);
  const names = locations.buildings.filter((b) => b.active && b.zone_id === activeZone?.id).map((b) => b.name);
  if (original?.zone === zone && original.building) names.push(original.building);
  return [...new Set(names)];
}
export function validLocation(locations: SiteLocations, zone: string, building: string, original?: { zone: string; building: string }) {
  if (original?.zone === zone && original.building === building) return true;
  return zoneNames(locations).includes(zone) && buildingNames(locations, zone).includes(building);
}
