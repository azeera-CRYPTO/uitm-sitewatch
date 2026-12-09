<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Staff report mutations use authenticated server functions with explicit ownership checks and RLS; database triggers preserve original capture fields to prevent direct API tampering.
- Photo cleanup uses the Storage API only after verifying and deleting the caller-owned report; legacy date-based photo paths are supported.
- Shared Google sign-in returns to the public home page and restores only a fixed same-origin destination after session establishment.
- Generate report PDFs in the browser through a shared export control; use native file sharing when supported and a download plus WhatsApp message fallback, because WhatsApp links cannot attach local files.
- Represent missing report photos as null and filter empty paths before storage calls so optional evidence does not create invalid uploads or cleanup requests.
- Admin bulk report deletion uses an authenticated server function with a server-verified admin role and RLS; clean only photos returned by successful deletions and not referenced by remaining reports to prevent unintended removal.
- Keep map pin types and status filtering in a browser-safe module; lazy-load Leaflet and its clustering plugin behind ClientOnly, enabling clustering only for the admin map so staff GPS previews stay focused.
- Contractor scope CRUD and admin report edits use authenticated, role-verified server functions and RLS; submit only intentionally changed report fields. Report owners may enter and edit their own scope/company; database triggers retain ownership boundaries and original capture data.
- Executive PDF exports are browser-generated from the exact dashboard-filtered rows using shared aggregation rules; company names are per-report free text, not a separate directory.
- Reporter profile categories are descriptive, never authorization roles; shared conditional validation and authenticated profile saves enforce staff/contractor details. Report insertion snapshots identity from the authenticated profile in a database trigger, while legacy reports remain unchanged.

- Category/status catalogues use admin-authorized server mutations and RLS; retire choices without rewriting report snapshots, validate changed selections in a database trigger, and use status groups plus prior-name aliases for map/statistics/PDF consistency.
- Report photos are compressed in the browser (WebP, max 500px, 60%) and uploaded to Cloudinary via an unsigned preset; the database stores only the URL, while legacy internal-storage paths stay readable and are cleaned only on delete.
- Location catalogues use authenticated admin server mutations and RLS, with retired rows and immutable report text snapshots; validate only new or changed location pairs in a database trigger so historical reports remain editable.
- Location queries share a private, data-free realtime doorbell and invalidate on changes/reconnects so all signed-in forms see current choices without polling.
