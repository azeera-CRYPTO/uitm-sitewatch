import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Building2, MapPin, Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { saveSiteLocation, deleteSiteLocation } from "@/lib/site-locations.functions";
import { siteLocationsQuery } from "@/lib/site-locations-query";
import type { SiteLocations } from "@/lib/site-locations";

type Editing = { kind: "zone" | "building"; id?: string; name: string; zone_id?: string };
export function SiteLocationManager({ locations, loading, error }: { locations: SiteLocations; loading: boolean; error: boolean }) {
  const [selected, setSelected] = useState("");
  const [editing, setEditing] = useState<Editing | null>(null);
  const [removing, setRemoving] = useState<Editing | null>(null);
  const zones = locations.zones.filter((z) => z.active);
  const zone = zones.find((z) => z.id === selected) ?? zones[0];
  const buildings = locations.buildings.filter((b) => b.active && b.zone_id === zone?.id);
  const queryClient = useQueryClient();
  const saveFn = useServerFn(saveSiteLocation);
  const deleteFn = useServerFn(deleteSiteLocation);
  const refresh = () => queryClient.invalidateQueries({ queryKey: siteLocationsQuery.queryKey });
  const save = useMutation({ mutationFn: saveFn, onSuccess: async () => { setEditing(null); await refresh(); toast.success("Lokasi disimpan."); }, onError: (e) => toast.error(e.message) });
  const remove = useMutation({ mutationFn: deleteFn, onSuccess: async () => { setRemoving(null); await refresh(); toast.success("Pilihan lokasi dipadam. Laporan lama dikekalkan."); }, onError: (e) => toast.error(e.message) });
  const busy = save.isPending || remove.isPending;
  const actions = (item: Editing) => <div className="flex shrink-0 gap-1">
    <Button size="icon" variant="ghost" title={`Edit ${item.name}`} aria-label={`Edit ${item.name}`} disabled={busy} onClick={() => setEditing(item)}><Pencil /></Button>
    <Button size="icon" variant="ghost" className="text-destructive" title={`Padam ${item.name}`} aria-label={`Padam ${item.name}`} disabled={busy} onClick={() => setRemoving(item)}><Trash2 /></Button>
  </div>;
  return <section className="space-y-4 py-3">
    <h2 className="text-lg font-semibold">Zon & Bangunan</h2>
    {loading ? <div className="flex items-center gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin" />Memuatkan lokasi…</div> : error ? <div className="flex items-center gap-3"><p className="text-sm text-destructive">Senarai lokasi gagal dimuatkan.</p><Button variant="outline" onClick={() => void refresh()}>Cuba semula</Button></div> : <div className="grid gap-6 md:grid-cols-[minmax(240px,1fr)_2fr]">
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-semibold"><MapPin className="h-4 w-4 text-primary" />Zon ({zones.length})</h3><Button size="sm" disabled={busy} onClick={() => setEditing({ kind: "zone", name: "" })}><Plus />Tambah Zon</Button></div>
        <ul className="divide-y border-y">{zones.map((z) => <li key={z.id} className="flex items-center gap-1 py-2"><Button variant={zone?.id === z.id ? "secondary" : "ghost"} aria-pressed={zone?.id === z.id} className="h-auto min-h-9 min-w-0 flex-1 justify-start whitespace-normal break-words text-left" onClick={() => setSelected(z.id)}>{z.name}</Button>{actions({ kind: "zone", id: z.id, name: z.name })}</li>)}</ul>
        {!zones.length && <p className="text-sm text-muted-foreground">Tiada zon aktif.</p>}
      </div>
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex min-w-0 items-center gap-2 font-semibold"><Building2 className="h-4 w-4 shrink-0 text-primary" /><span className="break-words">{zone ? `${zone.name} · ${buildings.length} bangunan` : "Bangunan / Lokasi"}</span></h3><Button size="sm" disabled={busy || !zone} onClick={() => { if (zone) setEditing({ kind: "building", name: "", zone_id: zone.id }); }}><Plus />Tambah Bangunan</Button></div>
        <ul className="divide-y border-y">{buildings.map((b) => <li key={b.id} className="flex items-center justify-between gap-2 py-2"><span className="min-w-0 break-words text-sm">{b.name}</span>{actions({ kind: "building", id: b.id, name: b.name, zone_id: b.zone_id })}</li>)}</ul>
        {!buildings.length && <p className="text-sm text-muted-foreground">{zone ? "Tiada bangunan dalam zon ini." : "Tiada zon dipilih."}</p>}
      </div>
    </div>}
    <Dialog open={!!editing} onOpenChange={(open) => { if (!open && !busy) setEditing(null); }}><DialogContent><DialogHeader><DialogTitle>{editing?.id ? "Edit" : "Tambah"} {editing?.kind === "zone" ? "Zon" : "Bangunan"}</DialogTitle></DialogHeader>{editing && <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate({ data: editing }); }}><div className="space-y-1.5"><Label htmlFor="location-name">{editing.kind === "zone" ? "Nama zon" : "Nama bangunan / lokasi"}</Label><Input id="location-name" autoFocus maxLength={120} required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div><div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => setEditing(null)}>Batal</Button><Button type="submit" disabled={busy || !editing.name.trim()}>{save.isPending && <Loader2 className="animate-spin" />}Simpan</Button></div></form>}</DialogContent></Dialog>
    <Dialog open={!!removing} onOpenChange={(open) => { if (!open && !busy) setRemoving(null); }}><DialogContent><DialogHeader><DialogTitle>Padam {removing?.name}?</DialogTitle></DialogHeader><p className="text-sm">{removing?.kind === "zone" ? "Zon dan semua bangunan di bawahnya tidak lagi tersedia untuk laporan baharu." : "Bangunan ini tidak lagi tersedia untuk laporan baharu."} Maklumat laporan lama kekal dan tidak dipadam.</p><div className="flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => setRemoving(null)}>Batal</Button><Button variant="destructive" disabled={busy} onClick={() => { if (removing?.id) remove.mutate({ data: { kind: removing.kind, id: removing.id } }); }}>{remove.isPending && <Loader2 className="animate-spin" />}Ya, padam</Button></div></DialogContent></Dialog>
  </section>;
}
