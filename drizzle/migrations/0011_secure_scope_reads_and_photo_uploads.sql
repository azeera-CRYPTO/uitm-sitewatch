DROP POLICY IF EXISTS "authenticated scope read" ON public.contractor_scopes;
CREATE POLICY "authenticated scope read"
ON public.contractor_scopes
FOR SELECT
TO authenticated
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "anyone upload report photos" ON storage.objects;
CREATE POLICY "authenticated upload own report photos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'report-photos'
  AND owner_id = (SELECT auth.uid()::text)
  AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
);