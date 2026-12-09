CREATE TABLE public.site_zones (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.site_zones TO authenticated;
GRANT ALL ON public.site_zones TO service_role;
ALTER TABLE public.site_zones ENABLE ROW LEVEL SECURITY;
CREATE POLICY "signed in zone read" ON public.site_zones FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "admin zone insert" ON public.site_zones FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin zone update" ON public.site_zones FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE UNIQUE INDEX site_zones_active_name ON public.site_zones (lower(btrim(name))) WHERE active;
CREATE TABLE public.site_buildings (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 zone_id uuid NOT NULL REFERENCES public.site_zones(id),
 name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.site_buildings TO authenticated;
GRANT ALL ON public.site_buildings TO service_role;
ALTER TABLE public.site_buildings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "signed in building read" ON public.site_buildings FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "admin building insert" ON public.site_buildings FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin building update" ON public.site_buildings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE UNIQUE INDEX site_buildings_active_name ON public.site_buildings (zone_id, lower(btrim(name))) WHERE active;
INSERT INTO public.site_zones (name) VALUES ('ZON 1'), ('ZON 2'), ('ZON 3');
INSERT INTO public.site_buildings (zone_id, name)
SELECT z.id, v.building FROM (VALUES
 ('ZON 1','Bangunan Pentadbiran'), ('ZON 1','Blok Akademik A & B'), ('ZON 1','Pusat Islam / Medan Ilmu'), ('ZON 1','Pos Utama Polis Bantuan'), ('ZON 1','BPF / Unit Kenderaan'), ('ZON 1','Blok Akademik D'), ('ZON 1','Dewan Badminton UiTM'), ('ZON 1','Pusat Pelajar / Premier Lounge'),
 ('ZON 2','Kolej Tun Razak'), ('ZON 2','Kolej Tunku Abdul Rahman'), ('ZON 2','Dewan Profesional'), ('ZON 2','Pusat Kesihatan'), ('ZON 2','Bengkel FSSR'), ('ZON 2','Pejabat Unit Kaunseling'), ('ZON 2','Perpustakaan Tengku Anis'), ('ZON 2','Blok Akademik C'), ('ZON 2','Birda'),
 ('ZON 3','Kolej Dato Onn'), ('ZON 3','Pejabat Unit Sukan'), ('ZON 3','Kolej Tun Hussein Onn'), ('ZON 3','Food Court THO (Surau)'), ('ZON 3','Kolej Tun Dr Mahathir'), ('ZON 3','Rumah Universiti'), ('ZON 3','Pejabat Polis Bantuan')
) AS v(zone, building) JOIN public.site_zones z ON z.name = v.zone;
CREATE FUNCTION public.validate_report_location() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
 IF TG_OP = 'UPDATE' THEN
  IF NEW.zone IS NOT DISTINCT FROM OLD.zone AND NEW.building IS NOT DISTINCT FROM OLD.building THEN RETURN NEW; END IF;
 END IF;
 IF NOT EXISTS (SELECT 1 FROM public.site_zones z JOIN public.site_buildings b ON b.zone_id = z.id WHERE z.active AND b.active AND z.name = NEW.zone AND b.name = NEW.building) THEN
  RAISE EXCEPTION 'Pilih zon dan bangunan aktif yang sepadan.';
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER validate_report_location BEFORE INSERT OR UPDATE ON public.reports FOR EACH ROW EXECUTE FUNCTION public.validate_report_location();
CREATE FUNCTION public.notify_site_locations() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 PERFORM realtime.send('{}'::jsonb, 'locations_changed', 'site-locations', true);
 RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.notify_site_locations() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER notify_site_zones AFTER INSERT OR UPDATE ON public.site_zones FOR EACH STATEMENT EXECUTE FUNCTION public.notify_site_locations();
CREATE TRIGGER notify_site_buildings AFTER INSERT OR UPDATE ON public.site_buildings FOR EACH STATEMENT EXECUTE FUNCTION public.notify_site_locations();
CREATE POLICY "signed in location notifications" ON realtime.messages FOR SELECT TO authenticated USING (realtime.topic() = 'site-locations' AND auth.uid() IS NOT NULL);
