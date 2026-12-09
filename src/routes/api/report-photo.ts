import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { isValidInternalPhotoPath } from "@/lib/media";

function photoResponse(body: BodyInit | null, status: number) {
  return new Response(body, {
    status,
    headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}

export const Route = createFileRoute("/api/report-photo")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authorization = request.headers.get("authorization");
        if (!authorization?.startsWith("Bearer ")) return photoResponse(null, 401);
        const token = authorization.slice(7);
        if (!token || token.split(".").length !== 3) return photoResponse(null, 401);

        let path: unknown;
        try {
          path = (await request.json() as { path?: unknown }).path;
        } catch {
          return photoResponse(null, 400);
        }
        if (typeof path !== "string" || !isValidInternalPhotoPath(path)) return photoResponse(null, 400);

        const url = process.env["SUPABASE_URL"];
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
        if (!url || !key) return photoResponse(null, 500);

        const supabase = createClient<Database>(url, key, {
          global: {
            headers: { Authorization: `Bearer ${token}` },
            fetch: (input, init) => {
              const headers = new Headers(typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined);
              if (init?.headers) new Headers(init.headers).forEach((value, name) => headers.set(name, value));
              if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
              headers.set("apikey", key);
              return fetch(input, { ...init, headers });
            },
          },
          auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
        });

        // getUser revalidates the account with Auth on every download. Unlike a
        // bearer signed URL, deleting the account therefore ends access now.
        const { data: userData, error: userError } = await supabase.auth.getUser(token);
        if (userError || !userData.user) return photoResponse(null, 401);

        // Both this lookup and the storage download run as the caller under RLS.
        const { data: linkedReport, error: reportError } = await supabase
          .from("reports").select("id").eq("photo_path", path).limit(1).maybeSingle();
        if (reportError || !linkedReport) return photoResponse(null, 404);

        const { data: file, error: fileError } = await supabase.storage.from("report-photos").download(path);
        if (fileError || !file) return photoResponse(null, 404);
        if (!file.type.startsWith("image/")) return photoResponse(null, 415);

        return new Response(file, {
          headers: {
            "Cache-Control": "private, no-store",
            "Content-Type": file.type,
            "Content-Disposition": "inline",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
