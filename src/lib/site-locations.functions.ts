import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertLocationAdmin, locationSaveSchema, locationDeleteSchema } from "./site-locations";

export const saveSiteLocation = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => locationSaveSchema.parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    assertLocationAdmin(role.error ? false : role.data);
    if (data.kind === "building") {
      if (!data.zone_id) throw new Error("Pilih zon dahulu.");
      const zone = await context.supabase.from("site_zones").select("id").eq("id", data.zone_id).eq("active", true).single();
      if (zone.error) throw new Error("Zon tidak lagi aktif.");
      const fields = { name: data.name, zone_id: data.zone_id };
      const result = data.id
        ? await context.supabase.from("site_buildings").update(fields).eq("id", data.id).eq("zone_id", data.zone_id).eq("active", true).select("id").single()
        : await context.supabase.from("site_buildings").insert(fields).select("id").single();
      if (result.error) throw new Error(result.error.code === "23505" ? "Nama bangunan sudah wujud dalam zon ini." : "Bangunan gagal disimpan.");
    } else {
      const result = data.id
        ? await context.supabase.from("site_zones").update({ name: data.name }).eq("id", data.id).eq("active", true).select("id").single()
        : await context.supabase.from("site_zones").insert({ name: data.name }).select("id").single();
      if (result.error) throw new Error(result.error.code === "23505" ? "Nama zon sudah wujud." : "Zon gagal disimpan.");
    }
    return { ok: true };
  });
export const deleteSiteLocation = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => locationDeleteSchema.parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    assertLocationAdmin(role.error ? false : role.data);
    const table = data.kind === "zone" ? "site_zones" : "site_buildings";
    const result = await context.supabase.from(table).update({ active: false }).eq("id", data.id).eq("active", true).select("id").single();
    if (result.error) throw new Error("Pilihan gagal dipadam atau sudah tidak aktif.");
    return { ok: true };
  });
