import { describe, it, expect } from "vitest";
import { assertLocationAdmin, buildingNames, locationSaveSchema, validLocation, zoneNames, type SiteLocations } from "@/lib/site-locations";
import { ownReportEditSchema } from "@/lib/report-rules";
const locations: SiteLocations = {
  zones: [{ id: "z4", name: "ZON 4", active: true }, { id: "z1", name: "ZON 1", active: false }],
  buildings: [{ id: "b4", zone_id: "z4", name: "Makmal Baharu", active: true }, { id: "b1", zone_id: "z1", name: "Bangunan Pentadbiran", active: true }, { id: "b2", zone_id: "z4", name: "Makmal Lama", active: false }],
};
describe("Zon & Bangunan", () => {
  it("allows only admin to manage the catalogue", () => {
    expect(() => assertLocationAdmin(true)).not.toThrow();
    expect(() => assertLocationAdmin(false)).toThrow();
    expect(() => assertLocationAdmin(null)).toThrow();
  });
  it("offers a newly added ZON 4 and its own buildings", () => {
    expect(zoneNames(locations)).toEqual(["ZON 4"]);
    expect(buildingNames(locations, "ZON 4")).toEqual(["Makmal Baharu"]);
    expect(validLocation(locations, "ZON 4", "Makmal Baharu")).toBe(true);
  });
  it("rejects buildings belonging to a different zone", () => {
    expect(validLocation(locations, "ZON 4", "Bangunan Pentadbiran")).toBe(false);
  });
  it("hides every building below a deleted zone for new reports", () => {
    expect(buildingNames(locations, "ZON 1")).toEqual([]);
    expect(validLocation(locations, "ZON 1", "Bangunan Pentadbiran")).toBe(false);
  });
  it("hides individually retired buildings from new reports", () => {
    expect(validLocation(locations, "ZON 4", "Makmal Lama")).toBe(false);
  });
  it("retains unchanged historical location pairs when editing old reports", () => {
    const old = { zone: "ZON 1", building: "Bangunan Pentadbiran" };
    expect(zoneNames(locations, [old.zone])).toEqual(["ZON 4", "ZON 1"]);
    expect(buildingNames(locations, old.zone, old)).toEqual([old.building]);
    expect(validLocation(locations, old.zone, old.building, old)).toBe(true);
    expect(validLocation(locations, "ZON 4", old.building, old)).toBe(false);
  });
  it("requires a zone when saving a building", () => {
    expect(locationSaveSchema.safeParse({ kind: "building", name: "Makmal" }).success).toBe(false);
    expect(locationSaveSchema.safeParse({ kind: "building", name: "Makmal", zone_id: "00000000-0000-4000-8000-000000000001" }).success).toBe(true);
  });
  it("accepts new dynamic location names for owner edits instead of fixed zones", () => {
    const input = { id: "00000000-0000-4000-8000-000000000001", category: "Pemeriksaan", status: "Selesai", zone: "ZON 4", building: "Makmal Baharu", notes: "" };
    expect(ownReportEditSchema.parse(input).zone).toBe("ZON 4");
  });
});
